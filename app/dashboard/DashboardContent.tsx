'use client'

import { useEffect, useState, useCallback, useRef, CSSProperties, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { removeAccountCookie, getAccountCookie } from '@/lib/cookies'
import { Input } from '@/components/ui/input'
import { CircleDashed, Circle, Menu, PlusIcon, Loader2, RotateCw, ChevronRight, ChevronUp, X, ArrowUpLeft, Eye, PencilLine } from 'lucide-react'
import { ErrorMessage } from '@/components/ui/error-message'
import { TreeView } from '@/components/TreeView'
import { useEncryption } from '@/contexts/EncryptionContext'
import { EncryptedFolder, EncryptedNote } from '@/types/notes'
import { decryptObject, encryptObject } from '@/lib/encryption'
import { cn } from '@/lib/utils'
import * as Icons from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useSettings } from '@/hooks/useSettings'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { Skeleton } from '@/components/ui/skeleton'
import { MarkdownPreview } from '@/components/MarkdownPreview'

interface DashboardContentProps {
  initialData: {
    folders: EncryptedFolder[];
    notes: EncryptedNote[];
  };
}

type SaveStatus = 'saved' | 'unsaved'

function DynamicIcon({ icon, className, style }: { icon: string | undefined; className?: string; style?: CSSProperties }) {
  const IconComponent = icon ? (Icons[icon as keyof typeof Icons] as LucideIcon) : Icons.File
  return <IconComponent className={className} style={style} />
}

export function DashboardContent({ initialData }: DashboardContentProps) {
  const router = useRouter()
  const { key: encryptionKey, setEncryptionKey } = useEncryption()
  const [accountNumber, setAccountNumber] = useState<string | null>(null)
  const [isVerified, setIsVerified] = useState(false)
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [logoutLoading, setLogoutLoading] = useState(false)
  const [error, setError] = useState('')
  const [folders, setFolders] = useState<EncryptedFolder[]>(initialData.folders)
  const [notes, setNotes] = useState<EncryptedNote[]>(initialData.notes)
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null)
  const [noteContent, setNoteContent] = useState('')
  const [lastSavedContent, setLastSavedContent] = useState('')
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved')
  const [saveTimeout, setSaveTimeout] = useState<NodeJS.Timeout | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isLoadingContent, setIsLoadingContent] = useState(false)
  const [isCreatingNote, setIsCreatingNote] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isTyping, setIsTyping] = useState(false)
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const lastCheckedContent = useRef<string>('')
  const contentCache = useRef<Record<string, { content: string, lastSaved: string }>>({})
  const { settings, getPadding } = useSettings()
  const [isMobile, setIsMobile] = useState(false)
  const [renderKey, setRenderKey] = useState(0)
  const [showScrollToTop, setShowScrollToTop] = useState(false)
  const [isFloatingMenuExpanded, setIsFloatingMenuExpanded] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('floatingMenuExpanded')
      return saved !== null ? saved === 'true' : true
    }
    return true
  })
  const [isPreviewMode, setIsPreviewMode] = useState(false)

  useEffect(() => {
    localStorage.setItem('floatingMenuExpanded', isFloatingMenuExpanded.toString())
  }, [isFloatingMenuExpanded])

  const getParentFolderIds = (noteId: string): string[] => {
    const parentFolders: string[] = []
    let currentNote = notes.find(n => n.id === noteId)
    
    while (currentNote?.folder_id) {
      parentFolders.push(currentNote.folder_id)
      const parentFolder = folders.find(f => f.id === currentNote?.folder_id)
      if (!parentFolder) break
      currentNote = { folder_id: parentFolder.parent_id } as EncryptedNote
    }
    
    return parentFolders
  }

  useEffect(() => {
    setIsMobile(window.innerWidth < 1024)
  }, [])

  useEffect(() => {
    setRenderKey(prev => prev + 1)
  }, [settings])

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 1024)
    }

    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (saveStatus === 'unsaved') {
        e.preventDefault()
        e.returnValue = ''
        return ''
      }
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [saveStatus])

  useMemo(() => {
    const mobilePadding = getPadding(true)
    const desktopPadding = getPadding(false)
    
    return {
      paddingLeft: mobilePadding,
      paddingRight: mobilePadding,
      '@media (min-width: 1024px)': {
        paddingLeft: desktopPadding,
        paddingRight: desktopPadding
      }
    }
  }, [getPadding])

  useEffect(() => {
    if (selectedNoteId && noteContent !== '') {
      contentCache.current[selectedNoteId] = {
        content: noteContent,
        lastSaved: lastSavedContent
      }
    }
  }, [selectedNoteId, noteContent, lastSavedContent])

  const handleContentUpdate = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    let currentContent = e.target.value
    
    const today = new Date()
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    const formatDate = (date: Date) => {
      const day = date.getDate().toString().padStart(2, '0')
      const month = (date.getMonth() + 1).toString().padStart(2, '0')
      const year = date.getFullYear()
      return `${day}.${month}.${year}`
    }

    currentContent = currentContent
      .replace(/@today\b/g, formatDate(today))
      .replace(/@tomorrow\b/g, formatDate(tomorrow))
    
    setNoteContent(currentContent)
    
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current)
    }
    
    setIsTyping(true)
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false)
    }, 1000)
  }, [])

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current)
      }
    }
  }, [])

  const selectedNote = notes.find(note => note.id === selectedNoteId)

  const getBreadcrumbPath = (note: EncryptedNote | null) => {
    if (!note || !encryptionKey) return []

    const path = []
    let currentFolderId = note.folder_id

    while (currentFolderId) {
      const folder = folders.find(f => f.id === currentFolderId)
      if (!folder) break

      const decryptedTitle = decryptObject({ title: folder.encrypted_title }, encryptionKey).title
      path.unshift(decryptedTitle)
      currentFolderId = folder.parent_id
    }

    const noteTitle = decryptObject({ title: note.encrypted_title }, encryptionKey).title
    path.push(noteTitle)

    return path
  }

  const fetchNoteContent = async (noteId: string) => {
    if (!encryptionKey) return

    if (contentCache.current[noteId]) {
      setNoteContent(contentCache.current[noteId].content)
      setLastSavedContent(contentCache.current[noteId].lastSaved)
      lastCheckedContent.current = contentCache.current[noteId].content
      return
    }

    setIsLoadingContent(true)
    try {
      const response = await fetch(`/api/notes/${noteId}/content`)
      if (!response.ok) throw new Error('Failed to fetch note content')
      
      const { encrypted_content } = await response.json()
      const decrypted = decryptObject({ content: encrypted_content }, encryptionKey)
      setNoteContent(decrypted.content)
      setLastSavedContent(decrypted.content)
      lastCheckedContent.current = decrypted.content
      contentCache.current[noteId] = {
        content: decrypted.content,
        lastSaved: decrypted.content
      }
    } catch (error) {
      console.error('Error fetching note content:', error)
      setNoteContent('')
      setLastSavedContent('')
      lastCheckedContent.current = ''
    } finally {
      setIsLoadingContent(false)
    }
  }

  const handleNoteSelect = useCallback(async (noteId: string | null, skipContentFetch: boolean = false) => {
    if (selectedNoteId === noteId) return
    
    setShowScrollToTop(false)
    
    if (selectedNoteId && noteContent !== '') {
      contentCache.current[selectedNoteId] = {
        content: noteContent,
        lastSaved: lastSavedContent
      }
    }

    if (noteId) {
      window.history.pushState({}, '', `/dashboard/${noteId}`)
    } else {
      window.history.pushState({}, '', '/dashboard')
    }

    if (!skipContentFetch && noteId) {
      setIsLoadingContent(true)
    }
    
    setSelectedNoteId(noteId)
    setIsMobileMenuOpen(false)
    
    if (!skipContentFetch && noteId) {
      try {
        if (contentCache.current[noteId]) {
          const cachedContent = contentCache.current[noteId]
          setNoteContent(cachedContent.content)
          setLastSavedContent(cachedContent.lastSaved)
          lastCheckedContent.current = cachedContent.content
        } else {
          await fetchNoteContent(noteId)
        }
      } finally {
        setIsLoadingContent(false)
      }
    }
  }, [selectedNoteId, noteContent, lastSavedContent, fetchNoteContent])

  useEffect(() => {
    const pathParts = window.location.pathname.split('/')
    const noteId = pathParts[pathParts.length - 1]
    if (noteId && noteId !== 'dashboard' && notes.some(note => note.id === noteId)) {
      handleNoteSelect(noteId)
    }
  }, [notes])

  useEffect(() => {
    const number = getAccountCookie()
    if (!number) {
      router.push('/login')
      return
    }
    setAccountNumber(number)

    const storedPassword = localStorage.getItem('encryptionPassword')
    if (storedPassword) {
      try {
        setEncryptionKey(storedPassword)
        setIsVerified(true)
      } catch (error) {
        console.error('Failed to load with stored password:', error)
        localStorage.removeItem('encryptionPassword')
      }
    }
  }, [router, setEncryptionKey])

  useEffect(() => {
    if (selectedNote && encryptionKey) {
      if (contentCache.current[selectedNote.id]) {
        const cachedContent = contentCache.current[selectedNote.id]
        setNoteContent(cachedContent.content)
        setLastSavedContent(cachedContent.lastSaved)
        lastCheckedContent.current = cachedContent.content
      } else {
        const decrypted = decryptObject({
          content: selectedNote.encrypted_content
        }, encryptionKey)
        setNoteContent(decrypted.content)
        setLastSavedContent(decrypted.content)
        lastCheckedContent.current = decrypted.content
        contentCache.current[selectedNote.id] = {
          content: decrypted.content,
          lastSaved: decrypted.content
        }
      }
    } else {
      setNoteContent('')
      setLastSavedContent('')
      lastCheckedContent.current = ''
    }
  }, [selectedNote, encryptionKey])

  const handleVerifyPassword = async () => {
    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/check_password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ password }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Invalid password')
      }

      setEncryptionKey(password)
      localStorage.setItem('encryptionPassword', password)

      setIsVerified(true)
    } catch (error) {
      console.error('Error verifying password:', error)
      setError(error instanceof Error ? error.message : 'Failed to verify password')
      if (error instanceof Error && error.message.includes('401')) {
        router.push('/login')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleCreateFolder = async (parentId?: string) => {
    if (!encryptionKey) return

    const encrypted = encryptObject({ title: 'new folder' }, encryptionKey)

    try {
      const response = await fetch('/api/folders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          encrypted_title: encrypted.title,
          parent_id: parentId || null
        }),
      })

      if (!response.ok) throw new Error('Failed to create folder')

      const folder = await response.json()
      setFolders([...folders, folder])
    } catch (error) {
      console.error('Error creating folder:', error)
    }
  }

  const handleCreateNote = async (folderId: string | null) => {
    if (!encryptionKey) return
    setIsCreatingNote(true)

    const encrypted = encryptObject({
      title: 'new note',
      content: '',
    }, encryptionKey)

    try {
      const response = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          encrypted_title: encrypted.title,
          encrypted_content: encrypted.content,
          folder_id: folderId,
        }),
      })

      if (!response.ok) throw new Error('Failed to create note')

      const note = await response.json()
      setNotes([...notes, note])
      contentCache.current[note.id] = {
        content: '',
        lastSaved: ''
      }
      setNoteContent('')
      setLastSavedContent('')
      lastCheckedContent.current = ''
      await handleNoteSelect(note.id)
    } catch (error) {
      console.error('Error creating note:', error)
    } finally {
      setIsCreatingNote(false)
    }
  }

  const handleUpdateNote = useCallback(async () => {
    if (!encryptionKey || !selectedNoteId || isSaving) return

    if (noteContent === lastSavedContent) {
      setSaveStatus('saved')
      return
    }

    setIsSaving(true)

    try {
      const encrypted = encryptObject({
        content: noteContent,
      }, encryptionKey)

      const response = await fetch(`/api/notes/${selectedNoteId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          encrypted_content: encrypted.content,
        }),
      })

      if (!response.ok) throw new Error('Failed to update note')

      setLastSavedContent(noteContent)
      contentCache.current[selectedNoteId] = {
        content: noteContent,
        lastSaved: noteContent
      }
      setSaveStatus('saved')
    } catch (error) {
      console.error('Error updating note:', error)
      setSaveStatus('unsaved')
    } finally {
      setIsSaving(false)
    }
  }, [encryptionKey, selectedNoteId, noteContent, isSaving, lastSavedContent])

  useEffect(() => {
    if (!selectedNoteId || !encryptionKey) return

    if (noteContent === lastSavedContent) {
      setSaveStatus('saved')
      return
    }

    setSaveStatus('unsaved')

    if (saveTimeout) {
      clearTimeout(saveTimeout)
    }

    if (isTyping) return

    const timeout = setTimeout(() => {
      handleUpdateNote()
    }, 1000)

    setSaveTimeout(timeout)

    return () => {
      clearTimeout(timeout)
    }
  }, [noteContent, selectedNoteId, handleUpdateNote, encryptionKey, lastSavedContent, isTyping])

  const handleDeleteNote = async (noteId: string) => {
    try {
      if (selectedNoteId === noteId) {
        const currentNote = notes.find(n => n.id === noteId)
        const siblingNotes = notes.filter(n => n.folder_id === currentNote?.folder_id)
          .sort((a, b) => a.order - b.order)
        
        const currentIndex = siblingNotes.findIndex(n => n.id === noteId)
        
        const nextNote = siblingNotes[currentIndex + 1] || siblingNotes[currentIndex - 1]

        if (nextNote) {
          await handleNoteSelect(nextNote.id, true)
          
          if (contentCache.current[nextNote.id]) {
            setNoteContent(contentCache.current[nextNote.id].content)
            setLastSavedContent(contentCache.current[nextNote.id].lastSaved)
            lastCheckedContent.current = contentCache.current[nextNote.id].content
          } else {
            const fetchContent = async () => {
              await fetchNoteContent(nextNote.id)
            }
            setTimeout(fetchContent, 0)
          }
        } else {
          setSelectedNoteId(null)
          setNoteContent('')
          setLastSavedContent('')
          lastCheckedContent.current = ''
          window.history.pushState({}, '', '/dashboard')
        }
      }

      const response = await fetch(`/api/notes/${noteId}`, {
        method: 'DELETE',
      })

      if (!response.ok) throw new Error('Failed to delete note')

      setNotes(notes.filter(n => n.id !== noteId))
      delete contentCache.current[noteId]
    } catch (error) {
      console.error('Error deleting note:', error)
    }
  }

  const handleDeleteFolder = async (folderId: string) => {
    try {
      const response = await fetch(`/api/folders/${folderId}`, {
        method: 'DELETE',
      })

      if (!response.ok) throw new Error('Failed to delete folder')

      setFolders(folders.filter(f => f.id !== folderId))
      setNotes(notes.filter(n => n.folder_id !== folderId))
    } catch (error) {
      console.error('Error deleting folder:', error)
    }
  }

  const handleEditFolder = async (folderId: string, data: { name: string; color: string; icon: string }) => {
    if (!encryptionKey) return
    const folder = folders.find(f => f.id === folderId)
    if (!folder) return

    const encrypted = encryptObject({ title: data.name }, encryptionKey)

    try {
      const response = await fetch(`/api/folders/${folderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          encrypted_title: encrypted.title,
          color: data.color,
          icon: data.icon,
        }),
      })

      if (!response.ok) throw new Error('Failed to update folder')

      const updatedFolder = await response.json()
      setFolders(folders.map(f => f.id === folderId ? updatedFolder : f))
    } catch (error) {
      console.error('Error updating folder:', error)
    }
  }

  const handleEditNote = async (noteId: string, data: { name: string; color: string; icon: string }) => {
    if (!encryptionKey) return
    const note = notes.find(n => n.id === noteId)
    if (!note) return

    const encrypted = encryptObject({ title: data.name }, encryptionKey)

    try {
      const response = await fetch(`/api/notes/${noteId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          encrypted_title: encrypted.title,
          color: data.color,
          icon: data.icon,
        }),
      })

      if (!response.ok) throw new Error('Failed to update note')

      const updatedNote = await response.json()
      setNotes(notes.map(n => n.id === noteId ? { ...updatedNote, encrypted_content: note.encrypted_content } : n))
    } catch (error) {
      console.error('Error updating note:', error)
    }
  }

  const handleLogout = () => {
    setLogoutLoading(true)
    removeAccountCookie()
    localStorage.removeItem('encryptionPassword')
    router.push('/login')
  }

  const handleMoveNote = async (noteId: string, direction: 'up' | 'down') => {
    const note = notes.find(n => n.id === noteId)
    if (!note) return

    const itemsAtSameLevel = [
      ...notes.filter(n => n.folder_id === note.folder_id),
      ...folders.filter(f => f.parent_id === note.folder_id)
    ].sort((a, b) => a.order - b.order)

    const currentIndex = itemsAtSameLevel.findIndex(item => 
      'encrypted_content' in item && item.id === noteId
    )
    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1

    if (targetIndex < 0 || targetIndex >= itemsAtSameLevel.length) return

    const targetItem = itemsAtSameLevel[targetIndex]
    const targetOrder = targetItem.order
    const currentOrder = note.order

    let updatedNotes = [...notes]
    let updatedFolders = [...folders]

    const currentNoteIndex = updatedNotes.findIndex(n => n.id === noteId)
    updatedNotes[currentNoteIndex] = { ...note, order: targetOrder }

    if ('encrypted_content' in targetItem) {
      const targetNoteIndex = updatedNotes.findIndex(n => n.id === targetItem.id)
      updatedNotes[targetNoteIndex] = { ...targetItem, order: currentOrder }
    } else {
      const targetFolderIndex = updatedFolders.findIndex(f => f.id === targetItem.id)
      updatedFolders[targetFolderIndex] = { ...targetItem, order: currentOrder }
    }

    updatedNotes.sort((a, b) => a.order - b.order)
    updatedFolders.sort((a, b) => a.order - b.order)

    setNotes(updatedNotes)
    setFolders(updatedFolders)

    requestAnimationFrame(async () => {
      try {
        const response = await fetch(`/api/notes/${noteId}/order`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ direction }),
        })

        if (!response.ok && response.status !== 204) {
          throw new Error('Failed to move note')
        }
      } catch (error) {
        console.error('Error moving note:', error)
        const notesResponse = await fetch('/api/notes')
        if (notesResponse.ok) {
          const updatedNotes = await notesResponse.json()
          setNotes(updatedNotes)
        }
        const foldersResponse = await fetch('/api/folders')
        if (foldersResponse.ok) {
          const updatedFolders = await foldersResponse.json()
          setFolders(updatedFolders)
        }
      }
    })
  }

  const handleMoveFolder = async (folderId: string, direction: 'up' | 'down') => {
    const folder = folders.find(f => f.id === folderId)
    if (!folder) return

    const itemsAtSameLevel = [
      ...notes.filter(n => n.folder_id === folder.parent_id),
      ...folders.filter(f => f.parent_id === folder.parent_id)
    ].sort((a, b) => a.order - b.order)

    const currentIndex = itemsAtSameLevel.findIndex(item => 
      !('encrypted_content' in item) && item.id === folderId
    )
    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1

    if (targetIndex < 0 || targetIndex >= itemsAtSameLevel.length) return

    const targetItem = itemsAtSameLevel[targetIndex]
    const targetOrder = targetItem.order
    const currentOrder = folder.order

    let updatedFolders = [...folders]
    let updatedNotes = [...notes]

    const currentFolderIndex = updatedFolders.findIndex(f => f.id === folderId)
    updatedFolders[currentFolderIndex] = { ...folder, order: targetOrder }

    if (!('encrypted_content' in targetItem)) {
      const targetFolderIndex = updatedFolders.findIndex(f => f.id === targetItem.id)
      updatedFolders[targetFolderIndex] = { ...targetItem, order: currentOrder }
    } else {
      const targetNoteIndex = updatedNotes.findIndex(n => n.id === targetItem.id)
      updatedNotes[targetNoteIndex] = { ...targetItem, order: currentOrder }
    }

    updatedFolders.sort((a, b) => a.order - b.order)
    updatedNotes.sort((a, b) => a.order - b.order)

    setFolders(updatedFolders)
    setNotes(updatedNotes)

    requestAnimationFrame(async () => {
      try {
        const response = await fetch(`/api/folders/${folderId}/order`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ direction }),
        })

        if (!response.ok) {
          throw new Error('Failed to move folder')
        }
      } catch (error) {
        console.error('Error moving folder:', error)
        const foldersResponse = await fetch('/api/folders')
        if (foldersResponse.ok) {
          const updatedFolders = await foldersResponse.json()
          setFolders(updatedFolders)
        }
        const notesResponse = await fetch('/api/notes')
        if (notesResponse.ok) {
          const updatedNotes = await notesResponse.json()
          setNotes(updatedNotes)
        }
      }
    })
  }

  useEffect(() => {
    const loadRootNotes = async () => {
      if (!encryptionKey) return

      const rootNotes = notes.filter(note => !note.folder_id)
      const notesToLoad = rootNotes.filter(note => !contentCache.current[note.id])

      if (notesToLoad.length === 0) return

      try {
        const contentPromises = notesToLoad.map(async (note) => {
          const response = await fetch(`/api/notes/${note.id}/content`)
          if (!response.ok) throw new Error(`Failed to fetch note content for ${note.id}`)
          
          const { encrypted_content } = await response.json()
          const decrypted = decryptObject({ content: encrypted_content }, encryptionKey)
          
          return {
            noteId: note.id,
            content: decrypted.content
          }
        })

        const results = await Promise.all(contentPromises)
        
        results.forEach(({ noteId, content }) => {
          contentCache.current[noteId] = {
            content,
            lastSaved: content
          }
        })
      } catch (error) {
        console.error('Error loading root notes content:', error)
      }
    }

    loadRootNotes()
  }, [notes, encryptionKey])

  const handleRefreshContent = async () => {
    if (!selectedNoteId || !encryptionKey || isRefreshing) return
    
    setIsRefreshing(true)
    setIsLoadingContent(true)

    try {
      contentCache.current = {}
      
      const response = await fetch(`/api/notes/${selectedNoteId}/content`)
      if (!response.ok) throw new Error('Failed to fetch note content')
      
      const { encrypted_content } = await response.json()
      const decrypted = decryptObject({ content: encrypted_content }, encryptionKey)
      
      setNoteContent(decrypted.content)
      setLastSavedContent(decrypted.content)
      lastCheckedContent.current = decrypted.content
      
      contentCache.current[selectedNoteId] = {
        content: decrypted.content,
        lastSaved: decrypted.content
      }

      if (textareaRef.current) {
        textareaRef.current.value = decrypted.content
      }
    } catch (error) {
      console.error('Error refreshing note content:', error)
      if (contentCache.current[selectedNoteId]) {
        setNoteContent(contentCache.current[selectedNoteId].content)
        setLastSavedContent(contentCache.current[selectedNoteId].lastSaved)
        lastCheckedContent.current = contentCache.current[selectedNoteId].content
      }
    } finally {
      setIsRefreshing(false)
      setIsLoadingContent(false)
    }
  }

  const prefetchNoteContent = useCallback(async (noteId: string) => {
    if (!encryptionKey || contentCache.current[noteId]) return

    try {
      const response = await fetch(`/api/notes/${noteId}/content`)
      if (!response.ok) return
      
      const { encrypted_content } = await response.json()
      const decrypted = decryptObject({ content: encrypted_content }, encryptionKey)
      
      contentCache.current[noteId] = {
        content: decrypted.content,
        lastSaved: decrypted.content
      }
    } catch (error) {
      console.error('Error prefetching note content:', error)
    }
  }, [encryptionKey])

  const handleNoteHover = useCallback((noteId: string | null) => {
    if (!noteId || contentCache.current[noteId]) return
    
    const prefetch = () => prefetchNoteContent(noteId)
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(prefetch)
    } else {
      setTimeout(prefetch, 1000)
    }
  }, [prefetchNoteContent])

  const handleFolderContentPrefetch = useCallback(async (folderId: string) => {
    if (!encryptionKey) return

    const folderNotes = notes.filter(note => note.folder_id === folderId)
    const notesToPrefetch = folderNotes.filter(note => !contentCache.current[note.id])

    await Promise.all(notesToPrefetch.map(note => prefetchNoteContent(note.id)))
  }, [notes, prefetchNoteContent])

  const getFlattenedNotes = useCallback((): EncryptedNote[] => {
    const flatNotes: EncryptedNote[] = []
    
    const processFolder = (folderId: string | null) => {
      const itemsAtLevel = [
        ...notes.filter(n => n.folder_id === folderId),
        ...folders.filter(f => f.parent_id === folderId)
      ].sort((a, b) => a.order - b.order)

      itemsAtLevel.forEach(item => {
        if ('encrypted_content' in item) {
          flatNotes.push(item)
        } else {
          processFolder(item.id)
        }
      })
    }

    processFolder(null)
    return flatNotes
  }, [notes, folders])

  const getAdjacentNote = useCallback((direction: 'up' | 'down'): string | null => {
    const flattenedNotes = getFlattenedNotes()
    
    if (!selectedNoteId && direction === 'down') {
      return flattenedNotes[0]?.id || null
    }

    if (!selectedNoteId) return null

    const currentIndex = flattenedNotes.findIndex(n => n.id === selectedNoteId)
    if (currentIndex === -1) return null

    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1

    if (targetIndex < 0 || targetIndex >= flattenedNotes.length) return null

    return flattenedNotes[targetIndex].id
  }, [selectedNoteId, getFlattenedNotes])

  useEffect(() => {
    const handleHotkeys = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase()

      if (e.ctrlKey && !e.altKey && !e.shiftKey) {
        switch (key) {
          case 's': // Save
            e.preventDefault()
            if (selectedNoteId && !isSaving) {
              handleUpdateNote()
            }
            break
          case 'y': // Preview mode
            e.preventDefault()
            setIsPreviewMode(!isPreviewMode)
            break
          case 'arrowdown': // Next note
            e.preventDefault()
            const nextDownNoteId = getAdjacentNote('down')
            if (nextDownNoteId) handleNoteSelect(nextDownNoteId)
            break
          case 'arrowup': // Previous note
            e.preventDefault()
            const nextUpNoteId = getAdjacentNote('up')
            if (nextUpNoteId) handleNoteSelect(nextUpNoteId)
            break
          case 'n': // New note
            e.preventDefault()
            handleCreateNote(null)
            break
          case 'f': // New folder
            e.preventDefault()
            handleCreateFolder(undefined)
            break
          case 'r': // Refresh
            if (selectedNoteId) {
              e.preventDefault()
              handleRefreshContent()
            }
            break
          case 'q': // Close note
            e.preventDefault()
            handleNoteSelect(null)
            break
        }
      }
    }

    window.addEventListener('keydown', handleHotkeys)
    return () => window.removeEventListener('keydown', handleHotkeys)
  }, [
    getAdjacentNote, 
    handleNoteSelect, 
    selectedNoteId, 
    handleRefreshContent, 
    isPreviewMode,
    handleCreateNote,
    handleCreateFolder,
    handleUpdateNote,
    isSaving
  ])

  useEffect(() => {
    const handleScroll = () => {
      if (textareaRef.current) {
        setShowScrollToTop(textareaRef.current.scrollTop > 500)
      }
    }

    const textarea = textareaRef.current
    if (textarea) {
      setShowScrollToTop(textarea.scrollTop > 500)
      textarea.addEventListener('scroll', handleScroll)
    }

    return () => {
      if (textarea) {
        textarea.removeEventListener('scroll', handleScroll)
      }
    }
  }, [])

  useEffect(() => {
    if (textareaRef.current) {
      setShowScrollToTop(textareaRef.current.scrollTop > 500)
    }
  }, [selectedNoteId, isPreviewMode])

  const handleScrollToTop = () => {
    if (textareaRef.current) {
      textareaRef.current.scrollTo({
        top: 0
      })
    }
  }

  const renderTextarea = useCallback(() => (
    <textarea
      key={`${selectedNote?.id}-${renderKey}`}
      ref={textareaRef}
      className="w-full h-full resize-none focus:outline-none p-8 max-lg:absolute max-lg:top-10 max-lg:left-0 max-lg:right-0 font-sans text-base leading-normal"
      style={{
        paddingLeft: getPadding(isMobile),
        paddingRight: getPadding(isMobile),
        WebkitFontSmoothing: 'antialiased',
        height: '100%',
      }}
      placeholder="write something..."
      value={noteContent}
      onChange={handleContentUpdate}
      autoComplete="off"
      spellCheck={false}
      wrap="soft"
      enterKeyHint="enter"
      inputMode="text"
    />
  ), [
    selectedNote?.id,
    renderKey,
    getPadding,
    isMobile,
    noteContent,
    handleContentUpdate
  ])

  useEffect(() => {
    if (selectedNoteId && !isPreviewMode && textareaRef.current && !isMobile) {
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.focus()
          const length = textareaRef.current.value.length
          textareaRef.current.setSelectionRange(length, length)
        }
      }, 0)
    }
  }, [selectedNoteId, isPreviewMode, isMobile])

  if (!accountNumber) {
    return null
  }

  if (!isVerified) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="w-full max-w-sm space-y-4 p-4">
          <div className="space-y-2 text-center">
            <h1 className="text-2xl font-bold">unlock dashboard</h1>
            <p className="text-sm text-muted-foreground">
              enter your password to decrypt your notes
            </p>
          </div>
          <div className="space-y-2">
            {error && <ErrorMessage message={error} />}
            <Input
              type="password"
              placeholder="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleVerifyPassword()
                }
              }}
            />
            <Button
              className="w-full"
              onClick={handleVerifyPassword}
              disabled={loading || logoutLoading}
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "unlock"
              )}
            </Button>
            <Button
              variant="outline"
              className="w-full"
              onClick={handleLogout}
              disabled={loading || logoutLoading}
            >
              {logoutLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : null}
              logout
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="h-[100vh] flex flex-col max-lg:flex-row">
        {/* Mobile Menu Button */}
      <div 
        className="lg:hidden border-r border-b p-4 h-10 w-14 flex items-center justify-center"
      >
        <Button
          variant="ghost"
          size="sm"
          className={cn(
            "w-8 h-8 p-0 max-lg:w-14 max-lg:h-10 text-muted-foreground",
          )}
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        >
          <Menu className="h-4 w-4" />
          <span className="sr-only">Toggle menu</span>
        </Button>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <div
          className={cn(
            "fixed inset-y-0 left-0 transform lg:relative lg:translate-x-0 transition-transform duration-50 ease-in-out z-30 w-3/4 sm:w-64 bg-background border-r h-[100vh] lg:h-full",
            isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
          )}
        >
          <TreeView
            folders={folders}
            notes={notes}
            selectedNoteId={selectedNoteId}
            onSelectNote={handleNoteSelect}
            onCreateFolder={handleCreateFolder}
            onCreateNote={handleCreateNote}
            onDeleteFolder={handleDeleteFolder}
            onDeleteNote={handleDeleteNote}
            onEditFolder={handleEditFolder}
            onEditNote={handleEditNote}
            onMoveFolder={handleMoveFolder}
            onMoveNote={handleMoveNote}
            onNoteHover={handleNoteHover}
            contentCache={contentCache}
            accountNumber={accountNumber || ''}
            parentFolderIds={getParentFolderIds(selectedNoteId || '')}
            onFolderHover={handleFolderContentPrefetch}
          />
        </div>

        {/* Mobile Overlay */}
        {isMobileMenuOpen && (
          <div
            className="fixed inset-0 bg-black/50 z-20 lg:hidden"
            onClick={() => setIsMobileMenuOpen(false)}
          />
        )}

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <div 
            className="h-10 flex items-center justify-between px-4 border-b z-10"
            style={{
              ...(selectedNote?.color ? { 
                backgroundColor: `${selectedNote.color}10`,
                borderBottom: `1px solid ${selectedNote.color}20`
              } : {}),
              ...(isMobile ? {} : {
                paddingLeft: getPadding(false),
                paddingRight: getPadding(false)
              })
            }}
          >
            <div className="flex items-center gap-2 min-w-0 flex-1">
              {selectedNote && (
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <DynamicIcon icon={selectedNote.icon} className="h-4 w-4 flex-shrink-0" style={selectedNote.color ? { color: selectedNote.color } : undefined} />
                  <div 
                    className="flex items-center gap-1 min-w-0 flex-1" 
                    style={selectedNote.color ? { color: selectedNote.color } : { color: 'var(--muted-foreground)' }}
                  >
                    {getBreadcrumbPath(selectedNote).map((part, index, array) => (
                      <div key={index} className="flex items-center min-w-0">
                        <span className="text-sm font-medium truncate">
                          {part}
                        </span>
                        {index < array.length - 1 && (
                          <ChevronRight className="mx-1 mt-1.25 flex-shrink-0 h-3 w-3 my-auto" />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              {isSaving ? (
                <CircleDashed 
                  className="h-3 w-3 animate-spin" 
                  style={selectedNote?.color 
                    ? { color: `${selectedNote.color}80` }
                    : { color: 'var(--muted-foreground-50)' }
                  }
                />
              ) : (
                <Circle 
                  className="h-3 w-3"
                  style={saveStatus === 'saved'
                    ? selectedNote?.color
                      ? { 
                          color: `${selectedNote.color}`,
                          fill: `${selectedNote.color}`
                        }
                      : { 
                          color: 'var(--muted-foreground)',
                          fill: 'var(--muted-foreground)'
                        }
                    : selectedNote?.color
                      ? { 
                          color: `${selectedNote.color}50`,
                          fill: `${selectedNote.color}50`
                        }
                      : {
                          color: 'var(--muted-foreground-50)',
                          fill: 'var(--muted-foreground-50)'
                        }
                  }
                />
              )}
            </div>
          </div>
          <div className="flex-1 lg:relative overflow-hidden">
            {selectedNote ? (
              <>
                {/* Floating utility box */}
                <div
                  className={cn(
                    "fixed bottom-4 right-4 z-10",
                    "bg-background/80 backdrop-blur-sm shadow-lg border",
                    "flex items-center overflow-hidden"
                  )}
                  style={{
                    width: isFloatingMenuExpanded 
                      ? showScrollToTop 
                        ? '210px'
                        : '170px'
                      : '34px',
                    ...selectedNote?.color ? {
                      borderColor: `${selectedNote.color}10`,
                      backgroundColor: `${selectedNote.color}10`,
                    } : {}
                  }}
                >
                  <div 
                    className={cn(
                      "flex items-center w-full relative",
                      isFloatingMenuExpanded ? "p-2" : "p-0"
                    )}
                  >
                    <div 
                      className="flex items-center gap-2"
                      style={{
                        position: 'absolute',
                        right: '48px',
                        opacity: isFloatingMenuExpanded ? 1 : 0,
                        pointerEvents: isFloatingMenuExpanded ? 'auto' : 'none'
                      }}
                    >
                      <Tooltip delayDuration={500}>
                        <TooltipTrigger asChild>
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => setIsPreviewMode(!isPreviewMode)}
                            className="h-8 w-8 shadow-lg border bg-background"
                            style={selectedNote?.color ? {
                              borderColor: `${selectedNote.color}10`,
                              color: selectedNote.color,
                              backgroundColor: `${selectedNote.color}10`
                            } : undefined}
                          >
                            {isPreviewMode ? (
                              <PencilLine 
                                className="h-4 w-4"
                                style={selectedNote?.color ? { color: selectedNote.color } : undefined}
                              />
                            ) : (
                              <Eye
                                className="h-4 w-4"
                                style={selectedNote?.color ? { color: selectedNote.color } : undefined}
                              />
                            )}
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-[200px] text-xs text-center">
                          {isPreviewMode ? 'edit mode' : 'preview mode'} [ctrl+y]
                        </TooltipContent>
                      </Tooltip>
                      <Tooltip delayDuration={500}>
                        <TooltipTrigger asChild>
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => handleNoteSelect(null)}
                            className="h-8 w-8 shadow-lg border bg-background"
                            style={selectedNote?.color ? {
                              borderColor: `${selectedNote.color}10`,
                              color: selectedNote.color,
                              backgroundColor: `${selectedNote.color}10`
                            } : undefined}
                          >
                            <X 
                              className="h-4 w-4"
                              style={selectedNote?.color ? { color: selectedNote.color } : undefined}
                            />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-[200px] text-xs text-center">
                          close note [ctrl+q]
                        </TooltipContent>
                      </Tooltip>
                      {showScrollToTop && (
                        <Tooltip delayDuration={500}>
                          <TooltipTrigger asChild>
                            <Button
                              variant="outline"
                              size="icon"
                              onClick={handleScrollToTop}
                              className="h-8 w-8 shadow-lg border bg-background"
                              style={selectedNote?.color ? {
                                borderColor: `${selectedNote.color}10`,
                                color: selectedNote.color,
                                backgroundColor: `${selectedNote.color}10`
                              } : undefined}
                            >
                              <ChevronUp 
                                className="h-4 w-4"
                                style={selectedNote?.color ? { color: selectedNote.color } : undefined}
                              />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent className="max-w-[200px] text-xs text-center">
                            scroll to top
                          </TooltipContent>
                        </Tooltip>
                      )}
                      <Tooltip delayDuration={500}>
                        <TooltipTrigger asChild>
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => handleRefreshContent()}
                            disabled={isRefreshing}
                            className="h-8 w-8 shadow-lg border bg-background"
                            style={selectedNote?.color ? {
                              borderColor: `${selectedNote.color}10`,
                              color: selectedNote.color,
                              backgroundColor: `${selectedNote.color}10`
                            } : undefined}
                          >
                            {isRefreshing ? (
                              <Loader2 
                                className="h-3 w-3 animate-spin"
                                style={selectedNote?.color ? { color: selectedNote.color } : undefined}
                              />
                            ) : (
                              <RotateCw 
                                className="h-4 w-4"
                                style={selectedNote?.color ? { color: selectedNote.color } : undefined}
                              />
                            )}
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-[150px] text-xs text-center">
                          refresh notes [ctrl+r]
                        </TooltipContent>
                      </Tooltip>
                    </div>

                    <Button
                      variant={isFloatingMenuExpanded ? "outline" : "ghost"}
                      size="icon"
                      onClick={() => setIsFloatingMenuExpanded(!isFloatingMenuExpanded)}
                      className={cn(
                        "h-8 w-8 flex-shrink-0 flex items-center justify-center ml-auto",
                        isFloatingMenuExpanded && "shadow-lg border bg-background",
                        selectedNote?.color 
                          ? "hover:bg-[var(--hover-bg)]" 
                          : "hover:bg-accent hover:text-accent-foreground"
                      )}
                      style={selectedNote?.color ? {
                        color: selectedNote.color,
                        '--hover-bg': `${selectedNote.color}10`,
                        ...(isFloatingMenuExpanded ? {
                          borderColor: `${selectedNote.color}10`,
                          backgroundColor: `${selectedNote.color}10`
                        } : {})
                      } as any : undefined}
                    >
                      <div className="w-4 h-4 relative flex items-center justify-center">
                        {isFloatingMenuExpanded ? (
                          <ArrowUpLeft
                            className="h-4 w-4 absolute rotate-180"
                            style={selectedNote?.color ? { color: selectedNote.color } : undefined}
                          />
                        ) : (
                          <ArrowUpLeft
                            className="h-4 w-4 absolute"
                            style={selectedNote?.color ? { color: selectedNote.color } : undefined}
                          />
                        )}
                      </div>
                    </Button>
                  </div>
                </div>
                {isLoadingContent ? (
                  <div className="h-full w-full p-8 max-lg:absolute max-lg:top-10 max-lg:left-0 max-lg:right-0" style={{
                    paddingLeft: getPadding(isMobile),
                    paddingRight: getPadding(isMobile),
                  }}>
                    <div className="space-y-3">
                      {Array.from({ length: 4 }).map((_, i) => (
                        <Skeleton 
                          key={i} 
                          className={`h-4 rounded ${i % 3 === 0 ? 'w-full' : i % 3 === 1 ? 'w-4/5' : 'w-3/5'}`}
                          style={selectedNote?.color ? { backgroundColor: `${selectedNote.color}20` } : undefined} 
                        />
                      ))}
                    </div>
                  </div>
                ) : isPreviewMode ? (
                  <MarkdownPreview
                    content={noteContent}
                    className="w-full h-full p-8 max-lg:absolute max-lg:top-10 max-lg:left-0 max-lg:right-0 overflow-x-hidden font-sans text-base leading-normal"
                    style={{
                      paddingLeft: getPadding(isMobile),
                      paddingRight: getPadding(isMobile),
                      WebkitFontSmoothing: 'antialiased',
                      height: '100%',
                    }}
                  />
                ) : (
                  renderTextarea()
                )}
              </>
            ) : (
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-muted-foreground w-full text-center">
                <div className="flex flex-col items-center">
                  <p>select or create a note to start writing</p>
                  <Button 
                    size="sm" 
                    className="mt-4"
                    onClick={() => handleCreateNote(null)}
                    disabled={isCreatingNote}
                  >
                    {isCreatingNote ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        creating...
                      </>
                    ) : (
                      <>
                        <PlusIcon className="h-4 w-4" />
                        new note
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}