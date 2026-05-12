import { useState, useEffect, useRef } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'
import { getCurrentWindow, LogicalSize } from '@tauri-apps/api/window'
import { X, ExternalLink } from 'lucide-react'
import { usePomodoroStore, formatTime } from '../store/pomodoroStore'
import { useTaskStore } from '../store/taskStore'
import type { Task, TaskPriority, PomodoroPhase } from '../types'

const BUBBLE_SIZE = 80
const BUBBLE_W    = 240

const PRIORITY_DOT: Record<TaskPriority, string> = {
  urgent: 'var(--work)',
  high:   '#f97316',
  medium: 'var(--violet-lt)',
  low:    '#60a5fa',
}

const PHASE_COLOR: Record<PomodoroPhase, string> = {
  work:        'var(--work)',
  short_break: 'var(--brk)',
  long_break:  'var(--long)',
  idle:        'var(--violet-lt)',
}

export function BubbleWindow() {
  const { phase, timeLeft, isRunning, loadSettings } = usePomodoroStore()
  const { tasks, loadTasks } = useTaskStore()
  const [expanded, setExpanded] = useState(false)
  const [appearing, setAppearing] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    loadSettings()
    loadTasks()
  }, [])

  useEffect(() => {
    let unlisten: (() => void) | undefined
    listen('bubble-appear', () => {
      setAppearing(true)
      setTimeout(() => setAppearing(false), 600)
    }).then((fn) => { unlisten = fn })
    return () => { unlisten?.() }
  }, [])

  useEffect(() => {
    if (!expanded || !rootRef.current) return
    const h = Math.ceil(rootRef.current.getBoundingClientRect().height)
    getCurrentWindow().setSize(new LogicalSize(BUBBLE_W, h))
  }, [expanded, tasks])

  const pendingTasks = tasks.filter((t) => t.status !== 'completed')
  const isActive     = isRunning || (phase !== 'idle' && timeLeft > 0)
  const pillColor    = isActive ? PHASE_COLOR[phase] : 'var(--violet-lt)'

  const expand = () => { setExpanded(true) }

  const collapse = async () => {
    setExpanded(false)
    await getCurrentWindow().setSize(new LogicalSize(BUBBLE_SIZE, BUBBLE_SIZE))
  }

  const openMain = async (e: React.MouseEvent) => {
    e.stopPropagation()
    try { await invoke('open_main_window') } catch { /* already open */ }
  }

  const closeBubble = async (e: React.MouseEvent) => {
    e.stopPropagation()
    try { await invoke('toggle_bubble') } catch { /* ignore */ }
  }

  const handleDragStart = (e: React.MouseEvent) => {
    if (e.button === 0) getCurrentWindow().startDragging()
  }

  const pillClass = expanded
    ? 'bubble-pill-bar bubble-pill-expanded'
    : 'bubble-pill-bar bubble-pill-collapsed'

  return (
    <div
      ref={rootRef}
      className={[
        'bubble-root',
        expanded   ? 'is-expanded'  : '',
        appearing  ? 'is-appearing' : '',
      ].filter(Boolean).join(' ')}
      onMouseEnter={expand}
      onMouseLeave={collapse}
    >
      <div className={pillClass} onMouseDown={handleDragStart}>
        <span
          className="tm-avatar"
          style={{
            background: isActive
              ? pillColor
              : 'linear-gradient(145deg, #c4b5fd 0%, #7c3aed 45%, #3b0764 100%)',
          }}
          aria-hidden="true"
        >
          TM
        </span>

        {expanded && (
          <>
            <span className="bubble-meta">
              {isActive
                ? (
                  <span style={{ color: pillColor, fontFamily: 'var(--font-mono)' }}>
                    {formatTime(timeLeft)}
                  </span>
                )
                : `${pendingTasks.length} ${pendingTasks.length !== 1 ? 'tareas' : 'tarea'}`
              }
            </span>

            <button
              onClick={openMain}
              onMouseDown={(e) => e.stopPropagation()}
              className="bubble-action-btn"
              aria-label="Abrir TaskMe"
              title="Abrir ventana principal"
            >
              <ExternalLink size={11} />
            </button>

            <button
              onClick={closeBubble}
              onMouseDown={(e) => e.stopPropagation()}
              className="bubble-action-btn bubble-close-btn"
              aria-label="Ocultar burbuja"
              title="Ocultar burbuja"
            >
              <X size={11} />
            </button>
          </>
        )}
      </div>

      {expanded && (
        <div className="bubble-panel">
          {pendingTasks.length === 0 ? (
            <p className="bubble-empty">Sin tareas pendientes</p>
          ) : (
            pendingTasks.slice(0, 6).map((t) => (
              <BubbleTaskRow key={t.id} task={t} />
            ))
          )}
        </div>
      )}
    </div>
  )
}

function BubbleTaskRow({ task }: { task: Task }) {
  return (
    <div className="bubble-task-row">
      <span
        className="bubble-priority-dot"
        style={{ background: PRIORITY_DOT[task.priority] }}
        aria-hidden="true"
      />
      <span className="bubble-task-title">{task.title}</span>
      {task.pomodoroTarget > 0 && (
        <span className="bubble-pomo-frac">
          {task.pomodoroCount}/{task.pomodoroTarget}
        </span>
      )}
    </div>
  )
}
