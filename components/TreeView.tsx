'use client'

import { useState, useRef, useEffect, useCallback, useMemo, memo } from 'react'
import * as Icons from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { EncryptedFolder, EncryptedNote } from '@/types/notes'
import { useEncryption } from '@/contexts/EncryptionContext'
import { decryptObject } from '@/lib/encryption'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu"
import { EditItemDialog } from '@/components/EditItemDialog'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { SettingsDialog } from '@/components/SettingsDialog'
import { useRouter } from 'next/navigation'
import { removeAccountCookie } from '@/lib/cookies'

interface EditItemData {
  name: string
  color: string
  icon: string
}

interface TreeViewProps {
  folders: EncryptedFolder[]
  notes: EncryptedNote[]
  selectedNoteId: string | null
  onSelectNote: (noteId: string) => void
  onCreateFolder: (parentId?: string) => void
  onCreateNote: (folderId: string | null) => void
  onDeleteFolder: (folderId: string) => void
  onDeleteNote: (noteId: string) => void
  onEditFolder: (folderId: string, data: EditItemData) => void
  onEditNote: (noteId: string, data: EditItemData) => void
  onMoveFolder: (folderId: string, direction: 'up' | 'down') => Promise<void>
  onMoveNote: (noteId: string, direction: 'up' | 'down') => Promise<void>
  onNoteHover?: (noteId: string | null) => void
  onFolderHover?: (folderId: string) => Promise<void>
  contentCache: React.MutableRefObject<Record<string, { content: string, lastSaved: string }>>
  accountNumber: string
  parentFolderIds?: string[]
}

interface TreeItemProps {
  label: string
  icon: React.ReactNode
  isExpanded?: boolean
  onToggle?: () => void
  onSelect?: () => void
  contextMenu?: React.ReactNode
  isSelected?: boolean
  level: number
  showToggle?: boolean
  onEdit?: (newName: string) => void
  color?: string
  onMouseEnter?: () => void
  onFolderHover?: () => void
}

function FolderMenu({ 
  folder,
  onCreateNote,
  onCreateFolder,
  onEditFolder,
  onDeleteFolder,
  localName,
  onUpdateLocalName,
  onMoveFolder,
  canMoveUp,
  canMoveDown,
}: { 
  folder: EncryptedFolder
  onCreateNote: (folderId: string) => void
  onCreateFolder: (parentId: string) => void
  onEditFolder: (folderId: string, data: EditItemData) => void
  onDeleteFolder: (folderId: string) => void
  localName: string
  onUpdateLocalName: (name: string) => void
  onMoveFolder?: (folderId: string, direction: 'up' | 'down') => Promise<void>
  canMoveUp: boolean
  canMoveDown: boolean
}) {
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)

  const handleSave = (data: EditItemData) => {
    onUpdateLocalName(data.name)
    onEditFolder(folder.id, data)
  }

  const handleDelete = (e: React.MouseEvent) => {
    if (e.shiftKey) {
      onDeleteFolder(folder.id)
    } else {
      setShowDeleteDialog(true)
    }
  }

  return (
    <>
      <ContextMenuContent
        className="w-52 rounded-none bg-card text-foreground"
      >
        <ContextMenuItem
          className="rounded-none px-3 py-1.5 text-xs"
          onClick={() => onCreateNote(folder.id)}
        >
          <Icons.FileText className="mr-2 h-3.5 w-3.5" />
          new note
        </ContextMenuItem>
        <ContextMenuItem
          className="rounded-none px-3 py-1.5 text-xs"
          onClick={() => onCreateFolder(folder.id)}
        >
          <Icons.FolderPlus className="mr-2 h-3.5 w-3.5" />
          new folder
        </ContextMenuItem>
        <ContextMenuSeparator className="my-[2px]" />
        {onMoveFolder && (
          <>
            <ContextMenuItem
              className={cn(
                "rounded-none px-3 py-1.5 text-xs",
                !canMoveUp && "pointer-events-none opacity-50"
              )}
              onClick={() => onMoveFolder(folder.id, 'up')}
            >
              <Icons.ArrowUp className="mr-2 h-3.5 w-3.5" />
              move up
            </ContextMenuItem>
            <ContextMenuItem
              className={cn(
                "rounded-none px-3 py-1.5 text-xs",
                !canMoveDown && "pointer-events-none opacity-50"
              )}
              onClick={() => onMoveFolder(folder.id, 'down')}
            >
              <Icons.ArrowDown className="mr-2 h-3.5 w-3.5" />
              move down
            </ContextMenuItem>
          </>
        )}
        <ContextMenuItem
          className="rounded-none px-3 py-1.5 text-xs"
          onClick={() => setShowEditDialog(true)}
        >
          <Icons.Pencil className="mr-2 h-3.5 w-3.5" />
          edit folder
        </ContextMenuItem>
        <ContextMenuItem 
          className="rounded-none px-3 py-1.5 text-xs text-accent"
          onClick={handleDelete}
        >
          <Icons.Trash2 className="mr-2 h-3.5 w-3.5" />
          delete folder
        </ContextMenuItem>
      </ContextMenuContent>

      <EditItemDialog
        open={showEditDialog}
        onOpenChange={setShowEditDialog}
        title={`edit "${localName}"`}
        type="folder"
        initialName={localName}
        initialColor={folder.color || ''}
        initialIcon={folder.icon || 'Folder'}
        onSave={handleSave}
      />

      <ConfirmDialog
        open={showDeleteDialog}
        onOpenChange={setShowDeleteDialog}
        title={`delete "${localName}"`}
        description={`Are you sure you want to delete "${localName}" and all its contents? This action cannot be undone.`}
        onConfirm={() => onDeleteFolder(folder.id)}
      />
    </>
  )
}

function NoteMenu({ 
  note,
  onEditNote,
  onDeleteNote,
  localName,
  onUpdateLocalName,
  onMoveNote,
  canMoveUp,
  canMoveDown,
}: { 
  note: EncryptedNote
  onEditNote: (noteId: string, data: EditItemData) => void
  onDeleteNote: (noteId: string) => void
  localName: string
  onUpdateLocalName: (name: string) => void
  onMoveNote?: (noteId: string, direction: 'up' | 'down') => Promise<void>
  canMoveUp: boolean
  canMoveDown: boolean
}) {
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)

  const handleSave = (data: EditItemData) => {
    onUpdateLocalName(data.name)
    onEditNote(note.id, data)
  }

  const handleDelete = (e: React.MouseEvent) => {
    if (e.shiftKey) {
      onDeleteNote(note.id)
    } else {
      setShowDeleteDialog(true)
    }
  }

  return (
    <>
      <ContextMenuContent
        className="w-52 rounded-none bg-card text-foreground"
      >
        {onMoveNote && (
          <>
            <ContextMenuItem
              className={cn(
                "rounded-none px-3 py-1.5 text-xs",
                !canMoveUp && "pointer-events-none opacity-50"
              )}
              onClick={() => onMoveNote(note.id, 'up')}
            >
              <Icons.ArrowUp className="mr-2 h-3.5 w-3.5" />
              move up
            </ContextMenuItem>
            <ContextMenuItem
              className={cn(
                "rounded-none px-3 py-1.5 text-xs",
                !canMoveDown && "pointer-events-none opacity-50"
              )}
              onClick={() => onMoveNote(note.id, 'down')}
            >
              <Icons.ArrowDown className="mr-2 h-3.5 w-3.5" />
              move down
            </ContextMenuItem>
          </>
        )}
        <ContextMenuItem
          className="rounded-none px-3 py-1.5 text-xs"
          onClick={() => setShowEditDialog(true)}
        >
          <Icons.Pencil className="mr-2 h-3.5 w-3.5" />
          edit note
        </ContextMenuItem>
        <ContextMenuItem 
          className="rounded-none px-3 py-1.5 text-xs text-accent"
          onClick={handleDelete}
        >
          <Icons.Trash2 className="mr-2 h-3.5 w-3.5" />
          delete note
        </ContextMenuItem>
      </ContextMenuContent>

      <EditItemDialog
        open={showEditDialog}
        onOpenChange={setShowEditDialog}
        title={`edit "${localName}"`}
        type="file"
        initialName={localName}
        initialColor={note.color || ''}
        initialIcon={note.icon || 'File'}
        onSave={handleSave}
      />

      <ConfirmDialog
        open={showDeleteDialog}
        onOpenChange={setShowDeleteDialog}
        title={`delete "${localName}"`}
        description={`Are you sure you want to delete "${localName}"? This action cannot be undone.`}
        onConfirm={() => onDeleteNote(note.id)}
      />
    </>
  )
}

function RootMenu({
  onCreateNote,
  onCreateFolder,
}: {
  onCreateNote: () => void
  onCreateFolder: () => void
}) {
  return (
    <ContextMenuContent
      className="w-52 rounded-none bg-card text-foreground"
    >
      <ContextMenuItem
        className="rounded-none px-3 py-1.5 text-xs flex items-center justify-between group"
        onClick={() => onCreateNote()}
      >
        <div className="flex items-center">
          <Icons.FileText className="mr-2 h-3.5 w-3.5" />
          <p>new note</p>
        </div>
        <p className="text-xs text-muted-foreground group-hover:text-background">
          [ctrl+n]
        </p>
      </ContextMenuItem>
      <ContextMenuItem
        className="rounded-none px-3 py-1.5 text-xs flex items-center justify-between group"
        onClick={() => onCreateFolder()}
      >
        <div className="flex items-center">
          <Icons.FolderPlus className="mr-2 h-3.5 w-3.5" />
          <p>new folder</p>
        </div>
        <p className="text-xs text-muted-foreground group-hover:text-background">
          [ctrl+f]
        </p>
      </ContextMenuItem>
    </ContextMenuContent>
  )
}

function TreeItem({
  label: initialLabel,
  icon,
  isExpanded,
  onToggle,
  onSelect,
  contextMenu,
  isSelected,
  level,
  showToggle = false,
  onEdit,
  color,
  onMouseEnter,
  onFolderHover,
}: TreeItemProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [editValue, setEditValue] = useState(initialLabel)
  const [isContextMenuOpen, setIsContextMenuOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setEditValue(initialLabel)
  }, [initialLabel])

  const hoverStyle = color ? {
    '--hover-bg': `${color}10`,
    '--active-bg': `${color}20`,
    '--indicator-bg': color,
  } as React.CSSProperties : undefined

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (onEdit && !showToggle) {
      setIsEditing(true)
      setEditValue(initialLabel)

      setTimeout(() => {
        inputRef.current?.focus()
        inputRef.current?.select()
      }, 0)
    }

    if (!showToggle && onSelect) {
      onSelect()
    }
  }

  const saveChanges = () => {
    if (editValue.trim() && editValue !== initialLabel) {
      onEdit?.(editValue.trim())
    }
    setIsEditing(false)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      saveChanges()
    } else if (e.key === 'Escape') {
      setIsEditing(false)
      setEditValue(initialLabel)
    }
  }

  const handleBlur = () => {
    saveChanges()
  }

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault()

    if (e.button === 0) {
      if (showToggle && onToggle) {
        onToggle()
      } else if (onSelect && !isSelected) {
        onSelect()
      }
    }
  }

  const handleMouseEnter = () => {
    onMouseEnter?.()
    if (showToggle) {
      onFolderHover?.()
    }
  }

  return (
    <ContextMenu onOpenChange={setIsContextMenuOpen}>
      <ContextMenuTrigger>
        <div
          className={cn(
            'flex items-center h-7 cursor-pointer relative',
            (isSelected || isContextMenuOpen)
              ? '[--active-bg:var(--hover-bg)] bg-[var(--active-bg,hsl(var(--accent)/0.2))] hover:bg-[var(--active-bg,hsl(var(--accent)/0.2))]' 
              : 'group hover:bg-[var(--hover-bg,hsl(var(--accent)/0.1))]'
          )}
          style={{ 
            paddingLeft: `${level * 8}px`,
            ...hoverStyle
          }}
          onMouseDown={handleMouseDown}
          onDoubleClick={handleDoubleClick}
          onMouseEnter={handleMouseEnter}
        >
          {(isSelected || isContextMenuOpen) && (
            <div className="absolute left-0 top-0 bottom-0 w-0.5" style={{ backgroundColor: color || 'hsl(var(--accent))' }} />
          )}
          
          {showToggle ? (
            <div className={cn(
              "w-4 h-4 flex items-center justify-center",
              color ? "text-foreground" : "text-muted-foreground group-hover:text-foreground"
            )}
            style={color ? { color } : undefined}
            >
              {isExpanded ? (
                <Icons.ChevronDown className="h-3 w-3" />
              ) : (
                <Icons.ChevronRight className="h-3 w-3" />
              )}
            </div>
          ) : (
            <div className="w-4" />
          )}
          <div 
            className={cn(
              "flex items-center flex-1 min-w-0",
              color ? "text-foreground" : "text-muted-foreground group-hover:text-foreground"
            )}
            style={color ? { color } : undefined}
          >
            {icon}
            {isEditing ? (
              <input
                ref={inputRef}
                type="text"
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                onKeyDown={handleKeyDown}
                onBlur={handleBlur}
                className="ml-1 flex-1 bg-transparent text-sm outline-none border-none focus:ring-0 p-0"
                style={{ color: 'inherit' }}
              />
            ) : (
              <span className="ml-1 flex-1 truncate text-sm min-w-0">{initialLabel}</span>
            )}
          </div>
        </div>
      </ContextMenuTrigger>
      {contextMenu}
    </ContextMenu>
  )
}

interface FolderNodeProps {
  folder: EncryptedFolder
  notes: EncryptedNote[]
  folders: EncryptedFolder[]
  level: number
  selectedNoteId: string | null
  expandedFolders: Set<string>
  onToggleFolder: (folderId: string) => void
  onSelectNote: (noteId: string) => void
  onCreateFolder: (parentId?: string) => void
  onCreateNote: (folderId: string | null) => void
  onDeleteFolder: (folderId: string) => void
  onDeleteNote: (noteId: string) => void
  onEditFolder: (folderId: string, data: { name: string; color: string; icon: string }) => void
  onEditNote: (noteId: string, data: { name: string; color: string; icon: string }) => void
  decryptTitle: (encryptedTitle: { encrypted: string; iv: string }) => string
  loadFolderNotes: (folderId: string) => Promise<void>
}

function DynamicIcon({ icon, className }: { icon: string | undefined; className?: string }) {
  const IconComponent = icon ? (Icons[icon as keyof typeof Icons] as LucideIcon) : Icons.File
  return <IconComponent className={className} />
}

function NoteItem({
  note,
  decryptTitle,
  onEditNote,
  onDeleteNote,
  onSelectNote,
  selectedNoteId,
  level,
  onMoveNote,
  notesInSameFolder,
  onNoteHover,
}: {
  note: EncryptedNote
  decryptTitle: (encryptedTitle: { encrypted: string; iv: string }) => string
  onEditNote: (noteId: string, data: EditItemData) => void
  onDeleteNote: (noteId: string) => void
  onSelectNote: (noteId: string) => void
  selectedNoteId: string | null
  level: number
  onMoveNote?: (noteId: string, direction: 'up' | 'down') => Promise<void>
  notesInSameFolder: EncryptedNote[]
  onNoteHover?: (noteId: string) => void
}) {
  const [localNoteName, setLocalNoteName] = useState(decryptTitle(note.encrypted_title))

  useEffect(() => {
    const decryptedTitle = decryptTitle(note.encrypted_title)
    if (decryptedTitle !== localNoteName) {
      setLocalNoteName(decryptedTitle)
    }
  }, [note.encrypted_title, decryptTitle, localNoteName])

  const handleEditNote = useCallback((newName: string) => {
    setLocalNoteName(newName)
    onEditNote(note.id, { name: newName, color: note.color || '', icon: note.icon || 'File' })
  }, [note.id, note.color, note.icon, onEditNote])

  const { canMoveUp, canMoveDown } = useMemo(() => {
    const currentIndex = notesInSameFolder.findIndex(n => n.id === note.id)
    return {
      canMoveUp: currentIndex > 0,
      canMoveDown: currentIndex < notesInSameFolder.length - 1
    }
  }, [note.id, notesInSameFolder])

  const contextMenu = useMemo(() => (
    <NoteMenu
      note={note}
      onEditNote={onEditNote}
      onDeleteNote={onDeleteNote}
      localName={localNoteName}
      onUpdateLocalName={setLocalNoteName}
      onMoveNote={onMoveNote}
      canMoveUp={canMoveUp}
      canMoveDown={canMoveDown}
    />
  ), [note, onEditNote, onDeleteNote, localNoteName, onMoveNote, canMoveUp, canMoveDown])

  const handleSelect = useCallback(() => {
    onSelectNote(note.id)
  }, [note.id, onSelectNote])

  const handleMouseEnter = useCallback(() => {
    onNoteHover?.(note.id)
  }, [note.id, onNoteHover])

  return (
    <TreeItem
      label={localNoteName}
      icon={<DynamicIcon icon={note.icon} className="h-3 w-3" />}
      onSelect={handleSelect}
      contextMenu={contextMenu}
      isSelected={selectedNoteId === note.id}
      level={level}
      color={note.color}
      onEdit={handleEditNote}
      onMouseEnter={handleMouseEnter}
    />
  )
}

const MemoizedNoteItem = memo(NoteItem)

function FolderNode({
  folder,
  notes,
  folders,
  level,
  selectedNoteId,
  expandedFolders,
  onToggleFolder,
  onSelectNote,
  onCreateFolder,
  onCreateNote,
  onDeleteFolder,
  onDeleteNote,
  onEditFolder,
  onEditNote,
  decryptTitle,
  onMoveFolder,
  onMoveNote,
  onNoteHover,
  onFolderHover,
  loadFolderNotes,
}: FolderNodeProps & {
  onMoveFolder?: (folderId: string, direction: 'up' | 'down') => Promise<void>
  onMoveNote?: (noteId: string, direction: 'up' | 'down') => Promise<void>
  onNoteHover?: (noteId: string) => void
  onFolderHover?: (folderId: string) => void
}) {
  const isExpanded = expandedFolders.has(folder.id)
  
  const folderItems = [
    ...notes
      .filter(note => note.folder_id === folder.id)
      .map(note => ({ type: 'note' as const, item: note })),
    ...folders
      .filter(f => f.parent_id === folder.id)
      .map(f => ({ type: 'folder' as const, item: f }))
  ].sort((a, b) => (a.item.order || 0) - (b.item.order || 0))

  const [localFolderName, setLocalFolderName] = useState(decryptTitle(folder.encrypted_title))

  const itemsAtSameLevel = [
    ...notes
      .filter(note => note.folder_id === folder.parent_id)
      .map(note => ({ type: 'note' as const, item: note })),
    ...folders
      .filter(f => f.parent_id === folder.parent_id)
      .map(f => ({ type: 'folder' as const, item: f }))
  ].sort((a, b) => (a.item.order || 0) - (b.item.order || 0))

  const currentIndex = itemsAtSameLevel.findIndex(i => 
    i.type === 'folder' && i.item.id === folder.id
  )
  const canMoveUp = currentIndex > 0
  const canMoveDown = currentIndex < itemsAtSameLevel.length - 1

  useEffect(() => {
    setLocalFolderName(decryptTitle(folder.encrypted_title))
  }, [folder.encrypted_title, decryptTitle])

  const handleEditFolder = (newName: string) => {
    setLocalFolderName(newName)
    onEditFolder(folder.id, { name: newName, color: folder.color || '', icon: folder.icon || 'Folder' })
  }

  const handleFolderHover = useCallback(() => {
    if (!expandedFolders.has(folder.id)) {
      loadFolderNotes(folder.id)
    }
  }, [expandedFolders])

  return (
    <div>
      <TreeItem
        label={localFolderName}
        icon={<DynamicIcon icon={folder.icon} className="h-3 w-3" />}
        isExpanded={isExpanded}
        onToggle={() => onToggleFolder(folder.id)}
        contextMenu={
          <FolderMenu
            folder={folder}
            onCreateNote={onCreateNote}
            onCreateFolder={onCreateFolder}
            onEditFolder={onEditFolder}
            onDeleteFolder={onDeleteFolder}
            localName={localFolderName}
            onUpdateLocalName={setLocalFolderName}
            onMoveFolder={onMoveFolder}
            canMoveUp={canMoveUp}
            canMoveDown={canMoveDown}
          />
        }
        level={level}
        showToggle={true}
        color={folder.color}
        onEdit={handleEditFolder}
        onFolderHover={handleFolderHover}
      />
      
      {isExpanded && (
        <div className="relative">
          {folderItems.map(({ type, item }) => (
            type === 'note' ? (
              <MemoizedNoteItem
                key={item.id}
                note={item}
                decryptTitle={decryptTitle}
                onEditNote={onEditNote}
                onDeleteNote={onDeleteNote}
                onSelectNote={onSelectNote}
                selectedNoteId={selectedNoteId}
                level={level + 1}
                onMoveNote={onMoveNote}
                notesInSameFolder={folderItems.filter(i => i.type === 'note').map(i => i.item as EncryptedNote)}
                onNoteHover={onNoteHover}
              />
            ) : (
              <FolderNode
                key={item.id}
                folder={item}
                notes={notes}
                folders={folders}
                level={level + 1}
                selectedNoteId={selectedNoteId}
                expandedFolders={expandedFolders}
                onToggleFolder={onToggleFolder}
                onSelectNote={onSelectNote}
                onCreateFolder={onCreateFolder}
                onCreateNote={onCreateNote}
                onDeleteFolder={onDeleteFolder}
                onDeleteNote={onDeleteNote}
                onEditFolder={onEditFolder}
                onEditNote={onEditNote}
                decryptTitle={decryptTitle}
                onMoveFolder={onMoveFolder}
                onMoveNote={onMoveNote}
                onNoteHover={onNoteHover}
                onFolderHover={handleFolderHover}
                loadFolderNotes={loadFolderNotes}
              />
            )
          ))}
        </div>
      )}
    </div>
  )
}

export function TreeView({
  folders,
  notes,
  selectedNoteId,
  onSelectNote,
  onCreateFolder,
  onCreateNote,
  onDeleteFolder,
  onDeleteNote,
  onEditFolder,
  onEditNote,
  onMoveFolder,
  onMoveNote,
  onNoteHover,
  contentCache,
  accountNumber,
  parentFolderIds = []
}: TreeViewProps) {
  const { key: encryptionKey } = useEncryption()
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(`expandedFolders_${accountNumber}`)
      return saved ? new Set(JSON.parse(saved)) : new Set()
    }
    return new Set()
  })
  const [localFolders, setLocalFolders] = useState(folders)
  const [localNotes, setLocalNotes] = useState(notes)
  const [showSettings, setShowSettings] = useState(false)
  const router = useRouter()
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    setLocalFolders(folders)
  }, [folders])

  useEffect(() => {
    setLocalNotes(notes)
  }, [notes])

  const debouncedSave = useCallback((folderSet: Set<string>) => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current)
    }

    saveTimeoutRef.current = setTimeout(() => {
      if (typeof window !== 'undefined') {
        requestIdleCallback(() => {
          localStorage.setItem(`expandedFolders_${accountNumber}`, JSON.stringify(Array.from(folderSet)))
        }, { timeout: 1000 })
      }
    }, 1000)
  }, [accountNumber])

  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current)
      }
    }
  }, [])

  useEffect(() => {
    if (parentFolderIds.length > 0) {
      const newExpandedFolders = new Set([...expandedFolders, ...parentFolderIds])
      setExpandedFolders(newExpandedFolders)
      debouncedSave(newExpandedFolders)
    }
  }, [parentFolderIds])

  const expandFolder = useCallback((folderId: string) => {
    if (!expandedFolders.has(folderId)) {
      const newExpandedFolders = new Set(expandedFolders).add(folderId)
      setExpandedFolders(newExpandedFolders)
      debouncedSave(newExpandedFolders)
    }
  }, [expandedFolders, debouncedSave])

  const loadFolderNotes = useCallback(async (folderId: string) => {
    if (!encryptionKey) return

    const folderNotes = notes.filter(note => note.folder_id === folderId)
    const notesToLoad = folderNotes.filter(note => !contentCache.current[note.id])

    if (notesToLoad.length > 0) {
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
        console.error('Error loading folder notes content:', error)
      }
    }
  }, [notes, encryptionKey, contentCache])

  const handleFolderHover = useCallback((folderId: string) => {
    if (!expandedFolders.has(folderId)) {
      loadFolderNotes(folderId)
    }
  }, [expandedFolders, loadFolderNotes])

  const toggleFolder = useCallback(async (folderId: string) => {
    const newExpanded = new Set(expandedFolders)
    const isCurrentlyExpanded = newExpanded.has(folderId)
    
    if (isCurrentlyExpanded) {
      newExpanded.delete(folderId)
    } else {
      newExpanded.add(folderId)
    }
    setExpandedFolders(newExpanded)
    debouncedSave(newExpanded)

    if (!isCurrentlyExpanded) {
      loadFolderNotes(folderId)
    }
  }, [expandedFolders, loadFolderNotes, debouncedSave])

  const handleCreateNote = useCallback((folderId: string | null) => {
    if (folderId) {
      expandFolder(folderId)
    }
    onCreateNote(folderId)
  }, [onCreateNote, expandFolder])

  const handleCreateFolder = useCallback((parentId?: string) => {
    if (parentId) {
      expandFolder(parentId)
    }
    onCreateFolder(parentId)
  }, [onCreateFolder, expandFolder])

  const handleDeleteNote = useCallback((noteId: string) => {
    setLocalNotes(prev => prev.filter(n => n.id !== noteId))
    if (selectedNoteId === noteId) {
      onSelectNote('')
    }
    onDeleteNote(noteId)
  }, [selectedNoteId, onSelectNote, onDeleteNote])

  const handleEditFolder = (folderId: string, data: EditItemData) => {
    setLocalFolders(prev => prev.map(f => 
      f.id === folderId 
        ? { 
            ...f, 
            encrypted_title: { encrypted: data.name, iv: '' },
            color: data.color,
            icon: data.icon
          }
        : f
    ))
    onEditFolder(folderId, data)
  }

  const handleEditNote = (noteId: string, data: EditItemData) => {
    setLocalNotes(prev => prev.map(n => 
      n.id === noteId 
        ? { 
            ...n, 
            encrypted_title: { encrypted: data.name, iv: '' },
            color: data.color,
            icon: data.icon
          }
        : n
    ))
    onEditNote(noteId, data)
  }

  const handleDeleteFolder = (folderId: string) => {
    setLocalFolders(prev => prev.filter(f => f.id !== folderId))
    setLocalNotes(prev => prev.filter(n => n.folder_id !== folderId))
    if (selectedNoteId && localNotes.find(n => n.folder_id === folderId && n.id === selectedNoteId)) {
      onSelectNote('')
    }
    onDeleteFolder(folderId)
  }

  const decryptTitle = useCallback((encryptedTitle: { encrypted: string; iv: string }) => {
    if (!encryptionKey) return ''
    if (!encryptedTitle.iv) return encryptedTitle.encrypted
    return decryptObject({ title: encryptedTitle }, encryptionKey).title
  }, [encryptionKey])

  const rootItems = useMemo(() => {
    return [
      ...localNotes
        .filter(note => !note.folder_id)
        .map(note => ({ type: 'note' as const, item: note })),
      ...localFolders
        .filter(folder => !folder.parent_id)
        .map(folder => ({ type: 'folder' as const, item: folder }))
    ].sort((a, b) => (a.item.order || 0) - (b.item.order || 0))
  }, [localNotes, localFolders])

  return (
    <div className="h-full flex flex-col bg-background ">
      <ContextMenu>
        <ContextMenuTrigger>
          <div className="p-2 flex items-center justify-between border-b border-border h-10">
            <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Vault</span>
            <button
              className="h-6 w-6 flex items-center justify-center hover:bg-accent hover:text-background group"
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                const event = new MouseEvent('contextmenu', {
                  bubbles: true,
                  clientX: e.currentTarget.getBoundingClientRect().right,
                  clientY: e.currentTarget.getBoundingClientRect().bottom,
                })
                e.currentTarget.dispatchEvent(event)
              }}
            >
              <Icons.Plus className="h-4 w-4 text-muted-foreground group-hover:text-background" />
            </button>
          </div>
        </ContextMenuTrigger>
        <RootMenu
          onCreateNote={() => handleCreateNote(null)}
          onCreateFolder={() => handleCreateFolder(undefined)}
        />
      </ContextMenu>
      
      <div className="flex-1 overflow-auto">
        {rootItems.map(({ type, item }) => (
          type === 'note' ? (
            <MemoizedNoteItem
              key={item.id}
              note={item}
              decryptTitle={decryptTitle}
              onEditNote={handleEditNote}
              onDeleteNote={handleDeleteNote}
              onSelectNote={onSelectNote}
              selectedNoteId={selectedNoteId}
              level={2}
              onMoveNote={onMoveNote}
              notesInSameFolder={rootItems.filter(i => i.type === 'note').map(i => i.item as EncryptedNote)}
              onNoteHover={onNoteHover}
            />
          ) : (
            <FolderNode
              key={item.id}
              folder={item}
              notes={localNotes}
              folders={localFolders}
              level={2}
              selectedNoteId={selectedNoteId}
              expandedFolders={expandedFolders}
              onToggleFolder={toggleFolder}
              onSelectNote={onSelectNote}
              onCreateFolder={handleCreateFolder}
              onCreateNote={handleCreateNote}
              onDeleteFolder={handleDeleteFolder}
              onDeleteNote={handleDeleteNote}
              onEditFolder={handleEditFolder}
              onEditNote={handleEditNote}
              decryptTitle={decryptTitle}
              onMoveFolder={onMoveFolder}
              onMoveNote={onMoveNote}
              onNoteHover={onNoteHover}
              onFolderHover={handleFolderHover}
              loadFolderNotes={loadFolderNotes}
            />
          )
        ))}
      </div>

      <div className="p-2 border-t border-border">
        <button
          onClick={() => setShowSettings(true)}
          className="w-full h-8 flex cursor-pointer items-center gap-2 px-2 text-sm text-muted-foreground hover:bg-accent hover:text-background"
        >
          <Icons.Settings className="h-4 w-4" />
          settings
        </button>
      </div>

      <SettingsDialog 
        open={showSettings}
        onOpenChange={setShowSettings}
        onLogout={() => {
          removeAccountCookie()
          localStorage.removeItem('encryptionPassword')
          router.push('/login')
        }}
        accountNumber={accountNumber}
      />
    </div>
  )
}

export default memo(TreeView)