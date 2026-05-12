import { useState } from 'react'
import { Modal } from '../ui/Modal'
import { Button } from '../ui/Button'
import { useTaskStore } from '../../store/taskStore'
import type { TaskPriority } from '../../types'

interface NewTaskModalProps {
  isOpen:   boolean
  onClose(): void
}

interface FormState {
  title:          string
  priority:       TaskPriority
  tags:           string
  pomodoroTarget: number
}

const INIT: FormState = { title: '', priority: 'medium', tags: '', pomodoroTarget: 4 }

const PRIORITIES: Array<{ value: TaskPriority; label: string; color: string }> = [
  { value: 'urgent', label: 'Urgente', color: 'var(--work)' },
  { value: 'high',   label: 'Alta',    color: '#f97316' },
  { value: 'medium', label: 'Media',   color: 'var(--violet-lt)' },
  { value: 'low',    label: 'Baja',    color: 'var(--text-2)' },
]

export function NewTaskModal({ isOpen, onClose }: NewTaskModalProps) {
  const { createTask } = useTaskStore()
  const [form,       setForm]       = useState<FormState>(INIT)
  const [submitting, setSubmitting] = useState(false)
  const [error,      setError]      = useState<string | null>(null)

  const handleClose = () => { setForm(INIT); setError(null); onClose() }

  const handleSubmit = async (e: { preventDefault(): void }) => {
    e.preventDefault()
    if (!form.title.trim()) { setError('El título es obligatorio'); return }

    setSubmitting(true)
    setError(null)
    try {
      await createTask({
        title:          form.title.trim(),
        priority:       form.priority,
        tags:           form.tags.trim() || null,
        pomodoroTarget: form.pomodoroTarget,
        status:         'pending',
      })
      handleClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error creando tarea')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Nueva tarea">
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Title */}
        <div>
          <label
            htmlFor="nt-title"
            className="block text-[10px] font-semibold uppercase tracking-widest mb-2"
            style={{ color: 'var(--text-3)' }}
          >
            Título
          </label>
          <input
            id="nt-title"
            autoFocus
            type="text"
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            placeholder="¿Qué necesitas hacer?"
            className="field"
            style={{ fontSize: '0.9375rem' }}
          />
        </div>

        {/* Priority */}
        <div>
          <span
            className="block text-[10px] font-semibold uppercase tracking-widest mb-2"
            style={{ color: 'var(--text-3)' }}
          >
            Prioridad
          </span>
          <div className="grid grid-cols-4 gap-2">
            {PRIORITIES.map((p) => (
              <button
                key={p.value}
                type="button"
                onClick={() => setForm((f) => ({ ...f, priority: p.value }))}
                className="rounded-xl py-2 text-xs font-medium transition-all duration-150 active:scale-95"
                style={{
                  background:   form.priority === p.value ? `${p.color}1a` : 'var(--bg-raised)',
                  color:        form.priority === p.value ? p.color : 'var(--text-2)',
                  border:       `1px solid ${form.priority === p.value ? `${p.color}40` : 'var(--border-faint)'}`,
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tags + Pomodoros */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="nt-tags"
              className="block text-[10px] font-semibold uppercase tracking-widest mb-2"
              style={{ color: 'var(--text-3)' }}
            >
              Tags
            </label>
            <input
              id="nt-tags"
              type="text"
              value={form.tags}
              onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))}
              placeholder="diseño, bug..."
              className="field"
            />
          </div>
          <div>
            <label
              htmlFor="nt-pomo"
              className="block text-[10px] font-semibold uppercase tracking-widest mb-2"
              style={{ color: 'var(--text-3)' }}
            >
              Pomodoros
            </label>
            <input
              id="nt-pomo"
              type="number"
              min={1} max={20}
              value={form.pomodoroTarget}
              onChange={(e) => setForm((f) => ({ ...f, pomodoroTarget: Number(e.target.value) }))}
              className="field"
              style={{ fontFamily: 'var(--font-mono)' }}
            />
          </div>
        </div>

        {error && (
          <p role="alert" className="text-xs" style={{ color: 'var(--work)' }}>
            {error}
          </p>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" size="sm" onClick={handleClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" size="sm" isLoading={submitting}>
            Crear tarea
          </Button>
        </div>
      </form>
    </Modal>
  )
}
