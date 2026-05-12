import { useState } from 'react'
import { Check, Trash2, Paperclip, Timer } from 'lucide-react'
import { clsx } from 'clsx'
import { useTaskStore } from '../../store/taskStore'
import type { Task, TaskPriority } from '../../types'

interface TaskCardProps {
  task: Task
  isSelected: boolean
  animDelay?: number
}

const PRIORITY_LABELS: Record<TaskPriority, string> = {
  urgent: 'Urgente',
  high:   'Alta',
  medium: 'Media',
  low:    'Baja',
}

const PRIORITY_COLORS: Record<TaskPriority, string> = {
  urgent: 'var(--work)',
  high:   '#f97316',
  medium: 'var(--violet-lt)',
  low:    'var(--text-3)',
}

export function TaskCard({ task, isSelected, animDelay = 0 }: TaskCardProps) {
  const { selectTask, updateTask, deleteTask } = useTaskStore()
  const [isDeleting,        setIsDeleting]        = useState(false)
  const [showConfirm,       setShowConfirm]        = useState(false)
  const [checkAnimating,    setCheckAnimating]     = useState(false)

  const progress = task.pomodoroTarget > 0
    ? Math.min(task.pomodoroCount / task.pomodoroTarget, 1)
    : 0

  const handleComplete = async (e: React.MouseEvent) => {
    e.stopPropagation()
    setCheckAnimating(true)
    const done = task.status !== 'completed'
    await updateTask(task.id, {
      status:      done ? 'completed' : 'pending',
      completedAt: done ? new Date().toISOString() : null,
    })
    setTimeout(() => setCheckAnimating(false), 400)
  }

  const handleDeleteConfirm = async (e: React.MouseEvent) => {
    e.stopPropagation()
    setIsDeleting(true)
    try { await deleteTask(task.id) }
    finally { setIsDeleting(false); setShowConfirm(false) }
  }

  const isCompleted = task.status === 'completed'

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => selectTask(task.id)}
      onKeyDown={(e) => e.key === 'Enter' && selectTask(task.id)}
      className={clsx(
        'task-card group rounded-xl cursor-pointer outline-none',
        `priority-${task.priority}`,
        isSelected && 'is-selected',
        isCompleted && 'opacity-60'
      )}
      style={{
        background:   isSelected ? 'rgba(124 58 237 / 0.08)' : 'var(--bg-card)',
        border:       `1px solid ${isSelected ? 'rgba(167 139 250 / 0.35)' : 'var(--border-faint)'}`,
        padding:      '11px 12px 11px 16px',
        animationDelay: `${animDelay}ms`,
        animationFillMode: 'both',
      }}
      aria-selected={isSelected}
      aria-label={`Tarea: ${task.title}`}
    >
      <div className="flex items-start gap-2.5">
        {/* Checkbox */}
        <button
          onClick={handleComplete}
          className={clsx(
            'check-btn mt-0.5 shrink-0 h-4 w-4 rounded-full border-2 flex items-center justify-center transition-all duration-200',
            checkAnimating && 'is-done',
            isCompleted
              ? 'border-emerald-500 bg-emerald-500'
              : 'border-gray-600 hover:border-emerald-400 hover:bg-emerald-950/30'
          )}
          aria-label={isCompleted ? 'Marcar pendiente' : 'Completar tarea'}
        >
          {isCompleted && (
            <Check size={9} strokeWidth={3} style={{ color: '#fff' }} />
          )}
        </button>

        {/* Content */}
        <div className="min-w-0 flex-1">
          <p
            className={clsx('text-sm font-medium leading-snug truncate')}
            style={{
              fontFamily:     'var(--font-body)',
              color:          isCompleted ? 'var(--text-3)' : 'var(--text-1)',
              textDecoration: isCompleted ? 'line-through' : 'none',
            }}
          >
            {task.title}
          </p>

          {/* Priority + meta */}
          <div className="mt-1.5 flex items-center gap-2">
            <span
              className="text-[10px] font-semibold uppercase tracking-wider"
              style={{ color: PRIORITY_COLORS[task.priority] }}
            >
              {PRIORITY_LABELS[task.priority]}
            </span>

            {task.pomodoroTarget > 0 && (
              <span
                className="flex items-center gap-0.5 text-[10px]"
                style={{ color: 'var(--text-3)' }}
              >
                <Timer size={9} />
                {task.pomodoroCount}/{task.pomodoroTarget}
              </span>
            )}
            {task.attachments.length > 0 && (
              <span
                className="flex items-center gap-0.5 text-[10px]"
                style={{ color: 'var(--text-3)' }}
              >
                <Paperclip size={9} />
                {task.attachments.length}
              </span>
            )}
          </div>

          {/* Pomodoro progress bar */}
          {task.pomodoroTarget > 0 && (
            <div
              className="mt-2.5 h-0.5 w-full rounded-full overflow-hidden"
              style={{ background: 'var(--border-faint)' }}
              role="progressbar"
              aria-valuenow={task.pomodoroCount}
              aria-valuemax={task.pomodoroTarget}
            >
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width:      `${progress * 100}%`,
                  background: `linear-gradient(90deg, var(--violet) 0%, var(--violet-lt) 100%)`,
                }}
              />
            </div>
          )}
        </div>

        {/* Delete */}
        {showConfirm ? (
          <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={handleDeleteConfirm}
              disabled={isDeleting}
              className="rounded-md px-2 py-0.5 text-[10px] font-medium transition-colors disabled:opacity-50"
              style={{ background: '#dc2626', color: '#fff' }}
            >
              {isDeleting ? '…' : 'Sí'}
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); setShowConfirm(false) }}
              className="rounded-md px-2 py-0.5 text-[10px] font-medium transition-colors"
              style={{ background: 'var(--bg-raised)', color: 'var(--text-2)' }}
            >
              No
            </button>
          </div>
        ) : (
          <button
            onClick={(e) => { e.stopPropagation(); setShowConfirm(true) }}
            className="shrink-0 p-1 rounded-md opacity-0 group-hover:opacity-100 transition-all duration-200"
            style={{ color: 'var(--text-3)' }}
            onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--work)')}
            onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-3)')}
            aria-label={`Eliminar ${task.title}`}
          >
            <Trash2 size={12} />
          </button>
        )}
      </div>
    </article>
  )
}
