import { ClipboardList } from 'lucide-react'
import { clsx } from 'clsx'
import { TaskCard } from './TaskCard'
import { useTaskStore, useFilteredTasks } from '../../store/taskStore'
import type { TaskStatus, TaskPriority } from '../../types'

const STATUS_FILTERS: Array<{ value: TaskStatus | 'all'; label: string }> = [
  { value: 'all',         label: 'Todas' },
  { value: 'pending',     label: 'Pendientes' },
  { value: 'in_progress', label: 'En curso' },
  { value: 'completed',   label: 'Listas' },
]

const PRIORITY_FILTERS: Array<{ value: TaskPriority | 'all'; label: string; dot?: string }> = [
  { value: 'all',    label: 'Prioridad' },
  { value: 'urgent', label: 'Urgente', dot: 'var(--work)' },
  { value: 'high',   label: 'Alta',    dot: '#f97316' },
  { value: 'medium', label: 'Media',   dot: 'var(--violet-lt)' },
  { value: 'low',    label: 'Baja',    dot: 'var(--text-3)' },
]

export function TaskList() {
  const { selectedTaskId, filter, isLoading, setFilter } = useTaskStore()
  const filteredTasks = useFilteredTasks()

  return (
    <div className="flex h-full flex-col">
      {/* Filters */}
      <div
        className="shrink-0 p-3 space-y-2.5"
        style={{ borderBottom: '1px solid var(--border-faint)' }}
      >
        {/* Status row */}
        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setFilter({ status: opt.value })}
              className={clsx('filter-pill', filter.status === opt.value && 'active')}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Priority row */}
        <div className="flex flex-wrap gap-1.5">
          {PRIORITY_FILTERS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setFilter({ priority: opt.value })}
              className={clsx('filter-pill', filter.priority === opt.value && 'active')}
            >
              {opt.dot && (
                <span
                  className="session-dot"
                  style={{ background: opt.dot, width: 6, height: 6 }}
                  aria-hidden="true"
                />
              )}
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto p-2.5">
        {isLoading && (
          <div className="flex items-center justify-center py-10">
            <span
              className="h-5 w-5 rounded-full border-2 border-t-transparent animate-spin"
              style={{ borderColor: 'var(--violet-lt)', borderTopColor: 'transparent' }}
              aria-label="Cargando"
            />
          </div>
        )}

        {!isLoading && filteredTasks.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 text-center animate-fade-up">
            <ClipboardList size={32} className="mb-3" style={{ color: 'var(--text-3)' }} aria-hidden="true" />
            <p className="text-xs font-medium" style={{ color: 'var(--text-2)' }}>Sin tareas</p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-3)' }}>Cambia el filtro o crea una nueva</p>
          </div>
        )}

        {!isLoading && filteredTasks.length > 0 && (
          <ul className="space-y-1.5 stagger" role="list" aria-label="Lista de tareas">
            {filteredTasks.map((task) => (
              <li key={task.id}>
                <TaskCard
                  task={task}
                  isSelected={selectedTaskId === task.id}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Footer count */}
      <div
        className="shrink-0 px-3 py-2 flex items-center justify-between"
        style={{ borderTop: '1px solid var(--border-faint)' }}
      >
        <p className="text-[11px]" style={{ color: 'var(--text-3)' }}>
          {filteredTasks.length} tarea{filteredTasks.length !== 1 ? 's' : ''}
        </p>
        {filteredTasks.filter((t) => t.status === 'completed').length > 0 && (
          <p className="text-[11px]" style={{ color: 'var(--brk)' }}>
            ✓ {filteredTasks.filter((t) => t.status === 'completed').length} completada{filteredTasks.filter((t) => t.status === 'completed').length !== 1 ? 's' : ''}
          </p>
        )}
      </div>
    </div>
  )
}
