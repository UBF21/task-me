import { useEffect, useState } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { Plus, EyeOff, ListTodo, Timer, SlidersHorizontal } from 'lucide-react'
import { useTaskStore } from '../store/taskStore'
import { useSettingsStore } from '../store/settingsStore'
import { usePomodoroStore } from '../store/pomodoroStore'
import { TaskList } from '../components/TaskList/TaskList'
import { NewTaskModal } from '../components/TaskList/NewTaskModal'
import { TaskDetail } from '../components/TaskDetail/TaskDetail'
import { PomodoroPanel } from '../components/Pomodoro/PomodoroPanel'
import { SettingsPanel } from '../components/Settings/SettingsPanel'

type ActiveTab = 'tasks' | 'pomodoro' | 'settings'

const TABS: Array<{ id: ActiveTab; label: string; icon: typeof ListTodo }> = [
  { id: 'tasks',    label: 'Tareas',   icon: ListTodo },
  { id: 'pomodoro', label: 'Pomodoro', icon: Timer },
  { id: 'settings', label: 'Ajustes',  icon: SlidersHorizontal },
]

export function MainWindow() {
  const { tasks, selectedTaskId, loadTasks, error: taskError, clearError } = useTaskStore()
  const { loadSettings } = useSettingsStore()
  const { loadSettings: loadPomo } = usePomodoroStore()

  const [activeTab, setActiveTab] = useState<ActiveTab>('tasks')
  const [tabKey, setTabKey] = useState(0)
  const [isNewTask, setIsNewTask] = useState(false)


  useEffect(() => {
    loadTasks()
    loadSettings()
    loadPomo()
  }, [])

  useEffect(() => {
    const handler = async () => {
      if (document.visibilityState === 'hidden') {
        const minimized = await getCurrentWindow().isMinimized()
        if (minimized) {
          invoke('show_bubble').catch(() => {})
        }
      }
    }
    document.addEventListener('visibilitychange', handler)
    return () => document.removeEventListener('visibilitychange', handler)
  }, [])

  useEffect(() => {
    if (taskError) {
      const t = setTimeout(() => clearError(), 5000)
      return () => clearTimeout(t)
    }
  }, [taskError, clearError])

  const selectedTask = tasks.find((t) => t.id === selectedTaskId) ?? null

  const handleTabChange = (id: ActiveTab) => {
    setActiveTab(id)
    setTabKey((k) => k + 1)
  }

  const toggleBubble = async () => {
    try { await invoke('toggle_bubble') } catch { /* ignore */ }
  }

  const pendingCount  = tasks.filter((t) => t.status === 'pending').length
  const progressCount = tasks.filter((t) => t.status === 'in_progress').length

  return (
    <div className="app-root">
      {/* Error toast */}
      {taskError && (
        <div
          role="alert"
          className="shrink-0 animate-fade-up px-5 py-2.5 text-sm"
          style={{
            background: 'rgba(239 68 68 / 0.12)',
            borderBottom: '1px solid rgba(239 68 68 / 0.2)',
            color: '#fca5a5',
          }}
        >
          {taskError}
        </div>
      )}

      {/* Header */}
      <header
        className="shrink-0 flex items-center justify-between py-3"
        style={{
          paddingLeft: 80,
          paddingRight: 20,
          borderBottom: '1px solid var(--border-faint)',
          background: 'var(--bg-raised)',
          boxShadow: '0 4px 24px rgba(0 0 0 / 0.35)',
        }}
      >
        {/* Brand */}
        <div className="flex items-center gap-4">
          <span
            className="text-sm font-bold tracking-tight select-none"
            style={{
              fontFamily: 'var(--font-display)',
              background: 'linear-gradient(135deg, #e0e0ff 0%, var(--violet-lt) 60%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            TASKME
          </span>

          {/* Stats pills */}
          <div className="flex items-center gap-1.5">
          {pendingCount > 0 && (
            <span
              className="text-xs px-2 py-0.5 rounded-full font-medium"
              style={{
                background: 'rgba(124 58 237 / 0.15)',
                color: 'var(--violet-lt)',
                border: '1px solid rgba(124 58 237 / 0.25)',
              }}
            >
              {pendingCount} pendiente{pendingCount !== 1 ? 's' : ''}
            </span>
          )}
          {progressCount > 0 && (
            <span
              className="text-xs px-2 py-0.5 rounded-full font-medium"
              style={{
                background: 'rgba(248 113 113 / 0.12)',
                color: 'var(--work)',
                border: '1px solid rgba(248 113 113 / 0.2)',
              }}
            >
              {progressCount} en progreso
            </span>
          )}
          </div>
        </div>

        {/* Tab nav */}
        <nav
          className="flex items-center"
          aria-label="Navegación principal"
          style={{ gap: 0 }}
        >
          {TABS.map((tab) => {
            const Icon = tab.icon
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => handleTabChange(tab.id)}
                className="flex items-center gap-1.5 text-xs font-medium transition-all duration-200"
                style={{
                  color: active ? 'var(--text-1)' : 'var(--text-3)',
                  padding: '8px 14px',
                  borderBottom: active
                    ? '2px solid var(--violet-lt)'
                    : '2px solid transparent',
                  borderRadius: 0,
                  background: 'transparent',
                }}
                onMouseEnter={(e) => { if (!active) (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-2)' }}
                onMouseLeave={(e) => { if (!active) (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-3)' }}
                aria-current={active ? 'page' : undefined}
              >
                <Icon size={13} aria-hidden="true" />
                {tab.label}
              </button>
            )
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setIsNewTask(true)}
            className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg transition-all duration-150 active:scale-95"
            style={{
              background: 'var(--violet)',
              color: '#fff',
              boxShadow: '0 2px 8px var(--violet-glow)',
            }}
            aria-label="Nueva tarea"
          >
            <Plus size={14} aria-hidden="true" />
            Nueva
          </button>
          <button
            onClick={toggleBubble}
            className="p-1.5 rounded-lg text-xs transition-colors duration-150"
            style={{ color: 'var(--text-3)' }}
            onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--text-1)')}
            onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-3)')}
            aria-label="Toggle burbuja"
            title="Mostrar/ocultar burbuja"
          >
            <EyeOff size={15} aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Content */}
      <div className="flex flex-1 overflow-hidden">
        {activeTab === 'tasks' && (
          <>
            <aside
              key={`tasks-sidebar-${tabKey}`}
              className="shrink-0 flex flex-col overflow-hidden"
              style={{
                width: 260,
                borderRight: '1px solid var(--border-faint)',
                background: 'var(--bg-raised)',
              }}
              aria-label="Lista de tareas"
            >
              <TaskList />
            </aside>

            <main
              key={`tasks-main-${selectedTaskId}`}
              className="flex-1 overflow-hidden tab-panel"
              style={{ background: 'var(--bg-base)' }}
            >
              {selectedTask ? (
                <TaskDetail task={selectedTask} />
              ) : (
                <EmptyState onNewTask={() => setIsNewTask(true)} />
              )}
            </main>
          </>
        )}

        {activeTab === 'pomodoro' && (
          <main
            key={`pomo-${tabKey}`}
            className="flex-1 overflow-hidden tab-panel"
            style={{ background: 'var(--bg-base)' }}
            aria-label="Panel Pomodoro"
          >
            <PomodoroPanel />
          </main>
        )}

        {activeTab === 'settings' && (
          <main
            key={`settings-${tabKey}`}
            className="flex-1 overflow-hidden tab-panel"
            style={{ background: 'var(--bg-base)' }}
            aria-label="Panel de ajustes"
          >
            <SettingsPanel />
          </main>
        )}
      </div>

      <NewTaskModal isOpen={isNewTask} onClose={() => setIsNewTask(false)} />
    </div>
  )
}

function EmptyState({ onNewTask }: { onNewTask(): void }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 text-center p-8 animate-fade-up">
      <div
        className="h-14 w-14 rounded-2xl flex items-center justify-center"
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border-default)',
        }}
      >
        <ListTodo size={24} style={{ color: 'var(--text-3)' }} aria-hidden="true" />
      </div>
      <div>
        <p className="text-sm font-medium" style={{ color: 'var(--text-2)' }}>
          Selecciona una tarea
        </p>
        <p className="text-xs mt-1" style={{ color: 'var(--text-3)' }}>
          o crea una nueva para empezar
        </p>
      </div>
      <button
        onClick={onNewTask}
        className="flex items-center gap-1.5 text-xs font-medium px-4 py-2 rounded-xl transition-all duration-150 active:scale-95"
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border-default)',
          color: 'var(--violet-lt)',
        }}
        onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'rgba(124 58 237 / 0.4)')}
        onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--border-default)')}
      >
        <Plus size={13} aria-hidden="true" />
        Crear tarea
      </button>
    </div>
  )
}
