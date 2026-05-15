'use client'

import React, { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { Image } from 'lucide-react'

interface MarkdownPreviewProps {
  content: string
  className?: string
  style?: React.CSSProperties
}

interface MarkdownPattern {
  regex: RegExp
  transform: (match: RegExpExecArray) => ReactNode
}

export function MarkdownPreview({ content, className, style }: MarkdownPreviewProps) {
  const processMarkdown = (text: string) => {
    const lines = text.split('\n')
    const processedLines: string[] = []
    let currentBlock = ''

    lines.forEach((line) => {
      const headerMatch = line.match(/^(#{1,6})\s(.+)$/)
      if (headerMatch) {
        if (currentBlock) {
          processedLines.push(currentBlock)
          currentBlock = ''
        }
        processedLines.push(`§header§${line}§`)
      } else {
        if (!line.trim()) {
          if (currentBlock) {
            processedLines.push(currentBlock)
            currentBlock = ''
          }
          processedLines.push('§empty§')
        } 
        else {
          currentBlock += (currentBlock ? '\n' : '') + line
        }
      }
    })

    if (currentBlock) {
      processedLines.push(currentBlock)
    }

    return processedLines.map((block, blockIndex) => {
      if (block.startsWith('§header§')) {
        const headerLine = block.slice(8, -1)
        const headerMatch = headerLine.match(/^(#{1,6})\s(.+)$/)
        if (headerMatch) {
          const [, hashes, content] = headerMatch
          const level = hashes.length
          const fontSize = {
            1: '2em',
            2: '1.5em',
            3: '1.25em',
            4: '1em',
            5: '0.875em',
            6: '0.85em'
          }[level]

          return (
            <div
              key={blockIndex}
              className={cn(
                "font-bold leading-tight",
                level === 1 && "mt-6 first:mt-0 mb-4",
                level === 2 && "mt-5 first:mt-0 mb-3",
                level === 3 && "mt-4 first:mt-0 mb-2",
                (level === 4 || level === 5 || level === 6) && "mt-3 first:mt-0 mb-1"
              )}
              style={{ fontSize }}
            >
              {processInlineMarkdown(content)}
            </div>
          )
        }
      }

      if (block.startsWith('```')) {
        const lines = block.split('\n')
        const language = lines[0].slice(3)
        const code = lines.slice(1, -1).join('\n')
        return (
          <pre key={blockIndex} className="bg-muted-foreground/10 border border-muted-foreground/20 p-4 rounded-md my-4 overflow-x-auto">
            <code className="text-sm font-mono">{code}</code>
          </pre>
        )
      }

      if (block.startsWith('>')) {
        const content = block.replace(/^>\s?/gm, '')
        return (
          <blockquote 
            key={blockIndex}
            className="border-l-4 border-muted-foreground/20 pl-4 my-4 italic text-muted-foreground"
          >
            {processInlineMarkdown(content)}
          </blockquote>
        )
      }

      if (block.match(/^[\-*_]{3,}$/)) {
        return <hr key={blockIndex} className="my-4 border-muted-foreground/20" />
      }

      if (block.match(/^[-*+]\s/m)) {
        const items = block.split('\n').map(item => item.replace(/^[-*+]\s/, ''))
        return (
          <ul key={blockIndex} className="list-disc list-inside my-4 space-y-2">
            {items.map((item, i) => (
              <li key={i}>{processInlineMarkdown(item)}</li>
            ))}
          </ul>
        )
      }

      if (block.match(/^\d+\.\s/m)) {
        const items = block.split('\n').map(item => item.replace(/^\d+\.\s/, ''))
        return (
          <ol key={blockIndex} className="list-decimal list-inside my-4 space-y-2">
            {items.map((item, i) => (
              <li key={i}>{processInlineMarkdown(item)}</li>
            ))}
          </ol>
        )
      }

      if (block === '§empty§') {
        return <p key={blockIndex} className="my-0 whitespace-pre-wrap">&nbsp;</p>
      }

      return (
        <p key={blockIndex} className="my-0 whitespace-pre-wrap">
          {processInlineMarkdown(block)}
        </p>
      )
    })
  }

  const patterns: MarkdownPattern[] = [
    {
      regex: /!\[(.*?)\]\((.*?)\)/g,
      transform: (match) => {
        const [, alt, src] = match
        return (
          <span key={src} className="inline-flex items-center">
            {src.startsWith('http') ? (
              <img src={src} alt={alt} className="max-w-full h-auto rounded-md" />
            ) : (
              <span className="inline-flex items-center text-muted-foreground">
                <Image className="h-4 w-4 mr-1" />
                {alt || 'image'}
              </span>
            )}
          </span>
        )
      }
    },
    {
      regex: /\[(.*?)\]\((.*?)\)/g,
      transform: (match) => {
        const [, text, url] = match
        return (
          <a 
            key={url}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent/80 hover:text-accent hover:underline"
          >
            {text}
          </a>
        )
      }
    },
    {
      regex: /(?<!!?\[.*?\]\()(?<!href="|src=")(https?:\/\/[^\s<]+[^<.,:;"')\]\s])/g,
      transform: (match) => {
        const [url] = match
        return (
          <a 
            key={url}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent/80 hover:text-accent hover:underline"
          >
            {url}
          </a>
        )
      }
    },
    {
      regex: /\*\*\*(.*?)\*\*\*/g,
      transform: (match) => {
        const [, text] = match
        return <strong key={text} className="font-bold italic">{text}</strong>
      }
    },
    {
      regex: /\*\*(.*?)\*\*/g,
      transform: (match) => {
        const [, text] = match
        return <strong key={text} className="font-bold">{text}</strong>
      }
    },
    {
      regex: /\*(.*?)\*/g,
      transform: (match) => {
        const [, text] = match
        return <em key={text} className="italic">{text}</em>
      }
    },
    {
      regex: /`([^`]+)`/g,
      transform: (match) => {
        const [, code] = match
        return (
          <code key={code} className="bg-muted-foreground/20 p-1 rounded text-sm font-mono">
            {code}
          </code>
        )
      }
    },
    {
      regex: /~~(.*?)~~/g,
      transform: (match) => {
        const [, text] = match
        return <del key={text} className="line-through">{text}</del>
      }
    }
  ]

  const processInlineMarkdown = (text: string): (string | ReactNode)[] => {
    const segments: (string | ReactNode)[] = [text]
    
    patterns.forEach(({ regex, transform }) => {
      for (let i = 0; i < segments.length; i++) {
        const segment = segments[i]
        if (typeof segment !== 'string') continue

        const parts: (string | ReactNode)[] = []
        let lastIndex = 0
        let match: RegExpExecArray | null

        while ((match = regex.exec(segment)) !== null) {
          if (match.index > lastIndex) {
            parts.push(segment.slice(lastIndex, match.index))
          }
          parts.push(transform(match))
          lastIndex = regex.lastIndex
        }

        if (lastIndex < segment.length) {
          parts.push(segment.slice(lastIndex))
        }

        segments.splice(i, 1, ...parts)
        i += parts.length - 1
      }
    })

    return segments
  }

  return (
    <div className={cn("whitespace-pre-wrap break-words max-w-full overflow-x-hidden", className)} style={{ ...style, overflowWrap: 'break-word' }}>
      {processMarkdown(content)}
    </div>
  )
} 