'use client'

import { useEffect, useState } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import {
  Bold,
  Check,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Underline,
  Undo2,
  Unlink,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

interface RichTextEditorProps {
  id?: string
  value: string
  placeholder?: string
  disabled?: boolean
  hasError?: boolean
  onChange: (html: string) => void
}

function normalizeInitialContent(raw: string): string {
  const trimmed = raw.trim()
  if (trimmed === '') return ''
  if (/<\/?[a-z][\s\S]*>/i.test(trimmed)) return raw
  // Convert legacy plain text with newlines into clean HTML paragraphs for editing.
  return trimmed
    .split(/\n{2,}/)
    .map((block) => `<p>${block.replace(/\n/g, '<br>')}</p>`)
    .join('')
}

export function RichTextEditor({
  id,
  value,
  placeholder = 'Write a rich product description — add highlights, bullet lists, specs, and formatting...',
  disabled = false,
  hasError = false,
  onChange,
}: RichTextEditorProps) {
  const [isLinkOpen, setIsLinkOpen] = useState(false)
  const [linkUrl, setLinkUrl] = useState('')
  const [, setToolbarTick] = useState(0)

  const editor = useEditor({
    immediatelyRender: false,
    editable: !disabled,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: {
          openOnClick: false,
          HTMLAttributes: {
            rel: 'noopener noreferrer nofollow',
            target: '_blank',
          },
        },
      }),
      Placeholder.configure({
        placeholder,
      }),
    ],
    content: normalizeInitialContent(value),
    editorProps: {
      attributes: {
        ...(id ? { id } : {}),
        class:
          'tiptap ProseMirror min-h-[210px] max-h-[420px] overflow-y-auto px-3.5 py-3 text-sm focus:outline-none',
      },
    },
    onUpdate: ({ editor: instance }) => {
      onChange(instance.isEmpty ? '' : instance.getHTML())
    },
    onSelectionUpdate: () => {
      setToolbarTick((n) => n + 1)
    },
    onTransaction: () => {
      setToolbarTick((n) => n + 1)
    },
  })

  useEffect(() => {
    if (!editor) return
    editor.setEditable(!disabled)
  }, [editor, disabled])

  function openLinkEditor() {
    if (!editor) return
    const existing = String(editor.getAttributes('link').href ?? '')
    setLinkUrl(existing)
    setIsLinkOpen((open) => !open)
  }

  function applyLink() {
    if (!editor) return
    const trimmed = linkUrl.trim()
    if (trimmed === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run()
    } else {
      const normalized = /^https?:\/\//i.test(trimmed) || /^mailto:/i.test(trimmed)
        ? trimmed
        : `https://${trimmed}`
      editor.chain().focus().extendMarkRange('link').setLink({ href: normalized }).run()
    }
    setIsLinkOpen(false)
  }

  function ToolbarBtn({
    label,
    isActive = false,
    isDisabled = false,
    onClick,
    children,
  }: {
    label: string
    isActive?: boolean
    isDisabled?: boolean
    onClick: () => void
    children: React.ReactNode
  }) {
    return (
      <button
        type="button"
        title={label}
        aria-label={label}
        aria-pressed={isActive}
        disabled={disabled || !editor || isDisabled}
        onMouseDown={(e) => {
          // Keep selection inside ProseMirror when clicking toolbar buttons.
          e.preventDefault()
        }}
        onClick={onClick}
        className={cn(
          'inline-flex h-8 w-8 items-center justify-center rounded-md text-xs transition-colors cursor-pointer disabled:opacity-40 disabled:pointer-events-none',
          isActive
            ? 'bg-primary text-primary-foreground shadow-xs'
            : 'text-muted-foreground hover:bg-muted hover:text-foreground',
        )}
      >
        {children}
      </button>
    )
  }

  return (
    <div
      className={cn(
        'rounded-lg border border-input bg-background ring-offset-background transition-shadow focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2',
        hasError && 'border-destructive focus-within:ring-destructive',
        disabled && 'opacity-60 pointer-events-none',
      )}
    >
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-0.5 border-b border-border bg-muted/35 px-2 py-1.5 rounded-t-lg">
        <ToolbarBtn
          label="Bold"
          isActive={Boolean(editor?.isActive('bold'))}
          onClick={() => editor?.chain().focus().toggleBold().run()}
        >
          <Bold className="h-4 w-4" />
        </ToolbarBtn>
        <ToolbarBtn
          label="Italic"
          isActive={Boolean(editor?.isActive('italic'))}
          onClick={() => editor?.chain().focus().toggleItalic().run()}
        >
          <Italic className="h-4 w-4" />
        </ToolbarBtn>
        <ToolbarBtn
          label="Underline"
          isActive={Boolean(editor?.isActive('underline'))}
          onClick={() => editor?.chain().focus().toggleUnderline().run()}
        >
          <Underline className="h-4 w-4" />
        </ToolbarBtn>
        <ToolbarBtn
          label="Strikethrough"
          isActive={Boolean(editor?.isActive('strike'))}
          onClick={() => editor?.chain().focus().toggleStrike().run()}
        >
          <Strikethrough className="h-4 w-4" />
        </ToolbarBtn>

        <span className="mx-1 h-5 w-px bg-border" />

        <ToolbarBtn
          label="Heading 2"
          isActive={Boolean(editor?.isActive('heading', { level: 2 }))}
          onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
        >
          <Heading2 className="h-4 w-4" />
        </ToolbarBtn>
        <ToolbarBtn
          label="Heading 3"
          isActive={Boolean(editor?.isActive('heading', { level: 3 }))}
          onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}
        >
          <Heading3 className="h-4 w-4" />
        </ToolbarBtn>

        <span className="mx-1 h-5 w-px bg-border" />

        <ToolbarBtn
          label="Bullet list"
          isActive={Boolean(editor?.isActive('bulletList'))}
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
        >
          <List className="h-4 w-4" />
        </ToolbarBtn>
        <ToolbarBtn
          label="Numbered list"
          isActive={Boolean(editor?.isActive('orderedList'))}
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered className="h-4 w-4" />
        </ToolbarBtn>
        <ToolbarBtn
          label="Blockquote"
          isActive={Boolean(editor?.isActive('blockquote'))}
          onClick={() => editor?.chain().focus().toggleBlockquote().run()}
        >
          <Quote className="h-4 w-4" />
        </ToolbarBtn>

        <span className="mx-1 h-5 w-px bg-border" />

        <ToolbarBtn
          label="Insert link"
          isActive={isLinkOpen || Boolean(editor?.isActive('link'))}
          onClick={openLinkEditor}
        >
          <Link2 className="h-4 w-4" />
        </ToolbarBtn>
        <ToolbarBtn
          label="Clear formatting"
          onClick={() => editor?.chain().focus().unsetAllMarks().clearNodes().run()}
        >
          <RemoveFormatting className="h-4 w-4" />
        </ToolbarBtn>

        <div className="ml-auto flex items-center gap-0.5">
          <ToolbarBtn
            label="Undo"
            isDisabled={!editor?.can().undo()}
            onClick={() => editor?.chain().focus().undo().run()}
          >
            <Undo2 className="h-4 w-4" />
          </ToolbarBtn>
          <ToolbarBtn
            label="Redo"
            isDisabled={!editor?.can().redo()}
            onClick={() => editor?.chain().focus().redo().run()}
          >
            <Redo2 className="h-4 w-4" />
          </ToolbarBtn>
        </div>
      </div>

      {/* Inline URL Popover Bar */}
      {isLinkOpen ? (
        <div className="flex items-center gap-2 border-b border-border bg-muted/20 px-3 py-2">
          <Input
            type="url"
            placeholder="https://example.com/specs"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                applyLink()
              } else if (e.key === 'Escape') {
                setIsLinkOpen(false)
              }
            }}
            className="h-8 text-xs"
          />
          <Button type="button" size="sm" className="h-8 px-2.5" onClick={applyLink}>
            <Check className="mr-1 h-3.5 w-3.5" />
            Apply
          </Button>
          {editor?.isActive('link') ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground"
              aria-label="Remove link"
              onClick={() => {
                editor.chain().focus().extendMarkRange('link').unsetLink().run()
                setIsLinkOpen(false)
              }}
            >
              <Unlink className="h-3.5 w-3.5" />
            </Button>
          ) : null}
        </div>
      ) : null}

      {/* Editable Content Surface */}
      <div className="mercado-richtext">
        <EditorContent editor={editor} />
      </div>
    </div>
  )
}
