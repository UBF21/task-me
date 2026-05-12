import { useRef, useState, useCallback } from 'react'
import { Paperclip, Trash2, ImageIcon, Upload } from 'lucide-react'
import { invoke } from '@tauri-apps/api/core'
import { clsx } from 'clsx'
import { useTaskStore } from '../../store/taskStore'
import { Button } from '../ui/Button'
import type { Attachment } from '../../types'

interface AttachmentSectionProps {
  taskId: string
  attachments: Attachment[]
}

const MAX_ATTACHMENTS = 10
const ACCEPTED_MIME = 'image/*'

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

interface AttachmentPreviewProps {
  attachment: Attachment
  onDelete(id: string): void
  isDeleting: boolean
}

function AttachmentPreview({ attachment, onDelete, isDeleting }: AttachmentPreviewProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [previewError, setPreviewError] = useState(false)

  const loadPreview = async () => {
    if (previewUrl || previewError) return
    try {
      const path = await invoke<string>('get_attachment_path', { fileId: attachment.fileId })
      setPreviewUrl(`asset://localhost/${path}`)
    } catch {
      setPreviewError(true)
    }
  }

  return (
    <div
      className="group flex items-center gap-2 rounded-lg border border-gray-700 bg-gray-800 p-2"
      onMouseEnter={loadPreview}
    >
      <div className="shrink-0 h-10 w-10 rounded overflow-hidden bg-gray-700 flex items-center justify-center">
        {previewUrl && !previewError ? (
          <img
            src={previewUrl}
            alt={attachment.originalName}
            className="h-full w-full object-cover"
            onError={() => setPreviewError(true)}
          />
        ) : (
          <ImageIcon size={18} className="text-gray-500" aria-hidden="true" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium text-gray-200">{attachment.originalName}</p>
        <p className="text-xs text-gray-500">{formatBytes(attachment.size)}</p>
      </div>

      <button
        onClick={() => onDelete(attachment.id)}
        disabled={isDeleting}
        className="shrink-0 rounded p-1 text-gray-600 hover:bg-gray-700 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all disabled:opacity-50"
        aria-label={`Eliminar ${attachment.originalName}`}
      >
        <Trash2 size={13} />
      </button>
    </div>
  )
}

export function AttachmentSection({ taskId, attachments }: AttachmentSectionProps) {
  const { addAttachment, deleteAttachment } = useTaskStore()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const canAddMore = attachments.length < MAX_ATTACHMENTS

  const processFile = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Solo se permiten imágenes')
      return
    }
    if (attachments.length >= MAX_ATTACHMENTS) {
      setError(`Máximo ${MAX_ATTACHMENTS} adjuntos por tarea`)
      return
    }

    setIsUploading(true)
    setError(null)
    try {
      await addAttachment(taskId, file)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error subiendo imagen')
    } finally {
      setIsUploading(false)
    }
  }, [taskId, attachments.length, addAttachment])

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) await processFile(file)
    e.target.value = ''
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) await processFile(file)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = () => setIsDragging(false)

  const handleDelete = async (attachmentId: string) => {
    setDeletingId(attachmentId)
    try {
      await deleteAttachment(taskId, attachmentId)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error eliminando adjunto')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <section aria-label="Adjuntos">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="flex items-center gap-1.5 text-sm font-medium text-gray-300">
          <Paperclip size={14} aria-hidden="true" />
          Adjuntos
          <span className="text-xs text-gray-500">({attachments.length}/{MAX_ATTACHMENTS})</span>
        </h3>

        {canAddMore && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
          >
            <Upload size={12} aria-hidden="true" />
            Agregar
          </Button>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPTED_MIME}
        onChange={handleFileChange}
        className="sr-only"
        aria-label="Seleccionar imagen"
      />

      {attachments.length === 0 && canAddMore && (
        <div
          role="button"
          tabIndex={0}
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={(e) => e.key === 'Enter' && fileInputRef.current?.click()}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          className={clsx(
            'flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-6 text-center cursor-pointer transition-colors',
            isDragging
              ? 'border-violet-500 bg-violet-950/20'
              : 'border-gray-700 hover:border-gray-600'
          )}
          aria-label="Área para soltar imágenes"
        >
          <ImageIcon size={24} className="mb-2 text-gray-600" aria-hidden="true" />
          <p className="text-xs text-gray-500">
            Arrastra una imagen o <span className="text-violet-400">haz clic</span>
          </p>
        </div>
      )}

      {attachments.length > 0 && (
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          className={clsx(
            'space-y-1.5 rounded-lg transition-colors',
            isDragging && 'ring-2 ring-violet-500 ring-offset-1 ring-offset-gray-900'
          )}
        >
          {attachments.map((attachment) => (
            <AttachmentPreview
              key={attachment.id}
              attachment={attachment}
              onDelete={handleDelete}
              isDeleting={deletingId === attachment.id}
            />
          ))}
        </div>
      )}

      {isUploading && (
        <div className="mt-2 flex items-center gap-2 text-xs text-gray-400">
          <span className="h-3 w-3 animate-spin rounded-full border border-violet-500 border-t-transparent" aria-hidden="true" />
          Subiendo imagen...
        </div>
      )}

      {error && (
        <p role="alert" className="mt-2 text-xs text-red-400">{error}</p>
      )}
    </section>
  )
}
