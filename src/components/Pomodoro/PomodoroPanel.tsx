import { useEffect } from 'react'
import { Play, Pause, RotateCcw, SkipForward } from 'lucide-react'
import { clsx } from 'clsx'
import { usePomodoroStore, formatTime } from '../../store/pomodoroStore'
import { useTaskStore } from '../../store/taskStore'
import type { PomodoroPhase } from '../../types'

const PHASE_LABELS: Record<PomodoroPhase, string> = {
  work:        'Enfoque',
  short_break: 'Descanso corto',
  long_break:  'Descanso largo',
  idle:        'Listo para empezar',
}

const PHASE_COLOR: Record<PomodoroPhase, string> = {
  work:        'var(--work)',
  short_break: 'var(--brk)',
  long_break:  'var(--long)',
  idle:        'var(--violet-lt)',
}

const PHASE_GLOW: Record<PomodoroPhase, string> = {
  work:        'var(--work-glow)',
  short_break: 'var(--brk-glow)',
  long_break:  'var(--long-glow)',
  idle:        'var(--violet-glow)',
}

const RING_CLASS: Record<PomodoroPhase, string> = {
  work:        'ring-glow-work',
  short_break: 'ring-glow-break',
  long_break:  'ring-glow-long',
  idle:        '',
}

// SVG ring constants
const R = 88
const STROKE = 10
const SIZE = (R + STROKE) * 2
const CIRC = 2 * Math.PI * R

function ProgressRing({
  progress,
  phase,
  isRunning,
}: {
  progress: number
  phase: PomodoroPhase
  isRunning: boolean
}) {
  const offset = CIRC * (1 - progress)
  const color  = PHASE_COLOR[phase]

  return (
    <svg
      width={SIZE}
      height={SIZE}
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      className={clsx('absolute inset-0', isRunning && RING_CLASS[phase])}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`grad-${phase}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%"   stopColor={color} stopOpacity={0.7} />
          <stop offset="100%" stopColor={color} stopOpacity={1}   />
        </linearGradient>
      </defs>

      {/* Track */}
      <circle
        className="pomodoro-ring-track"
        cx={SIZE / 2}
        cy={SIZE / 2}
        r={R}
        fill="none"
        stroke={color}
        strokeWidth={STROKE}
      />

      {/* Progress arc */}
      <circle
        className="pomodoro-ring-progress"
        cx={SIZE / 2}
        cy={SIZE / 2}
        r={R}
        fill="none"
        stroke={`url(#grad-${phase})`}
        strokeWidth={STROKE}
        strokeDasharray={`${CIRC} ${CIRC}`}
        strokeDashoffset={offset}
        transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
      />
    </svg>
  )
}

export function PomodoroPanel() {
  const {
    phase, timeLeft, isRunning, currentTaskId, cycleCount,
    settings, todaySessions,
    start, pause, reset, skip,
    loadTodaySessions, saveSettings,
  } = usePomodoroStore()

  const { tasks } = useTaskStore()
  const pendingTasks = tasks.filter((t) => t.status !== 'completed')

  useEffect(() => { loadTodaySessions() }, [loadTodaySessions])

  const totalSeconds =
    phase === 'work'        ? settings.workMinutes * 60 :
    phase === 'short_break' ? settings.shortBreakMinutes * 60 :
    phase === 'long_break'  ? settings.longBreakMinutes * 60 :
    settings.workMinutes * 60

  const progress     = phase === 'idle' ? 0 : (totalSeconds - timeLeft) / totalSeconds
  const displayTime  = phase === 'idle' ? formatTime(settings.workMinutes * 60) : formatTime(timeLeft)
  const phaseColor   = PHASE_COLOR[phase]
  const phaseGlow    = PHASE_GLOW[phase]

  const handleStart = () => {
    const taskId = currentTaskId ?? pendingTasks[0]?.id
    start(taskId ?? undefined)
  }

  const workToday    = todaySessions.filter((s) => s.phase === 'work').length
  const minutesToday = todaySessions.reduce((a, s) => a + s.durationMinutes, 0)

  // Generate session dots (last 16 max)
  const recentSessions = todaySessions.slice(-16)

  return (
    <div
      className="flex h-full flex-col items-center justify-start overflow-y-auto"
      style={{ padding: '32px 24px' }}
    >
      <div className="w-full max-w-sm space-y-7">

        {/* Phase label */}
        <div className="text-center animate-fade-up">
          <p
            className="text-sm font-semibold tracking-wide uppercase"
            style={{ color: phaseColor, fontFamily: 'var(--font-display)', letterSpacing: '0.12em' }}
          >
            {PHASE_LABELS[phase]}
          </p>
          {phase === 'work' && cycleCount > 0 && (
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-3)' }}>
              Ciclo {cycleCount + 1} de {settings.cyclesBeforeLong}
            </p>
          )}
        </div>

        {/* Ring timer */}
        <div
          className="flex justify-center animate-scale-in"
          style={{ animationDelay: '60ms' }}
        >
          <div
            className="relative flex items-center justify-center"
            style={{ width: SIZE, height: SIZE }}
            role="timer"
            aria-live="off"
            aria-label={`Tiempo restante: ${displayTime}`}
          >
            {/* Background circle */}
            <div
              className="absolute inset-2 rounded-full"
              style={{
                background: `radial-gradient(circle at 50% 50%, ${phaseGlow} 0%, var(--bg-raised) 60%)`,
                transition: 'background 0.6s ease',
              }}
            />

            <ProgressRing progress={progress} phase={phase} isRunning={isRunning} />

            {/* Time display */}
            <div className="relative text-center z-10">
              <span
                className="block text-5xl font-bold tabular-nums"
                style={{
                  fontFamily:  'var(--font-mono)',
                  color:       phaseColor,
                  transition:  'color 0.6s ease',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {displayTime}
              </span>
              {phase !== 'idle' && (
                <span
                  className="block text-[11px] mt-1 font-medium"
                  style={{ color: 'var(--text-3)' }}
                >
                  {Math.round(progress * 100)}%
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-3 animate-fade-up" style={{ animationDelay: '120ms' }}>
          <CircleBtn onClick={reset} label="Reiniciar" disabled={isRunning}>
            <RotateCcw size={15} />
          </CircleBtn>

          {/* Play/Pause */}
          <button
            onClick={isRunning ? pause : handleStart}
            className="flex items-center gap-2 rounded-2xl px-7 py-3 text-sm font-semibold transition-all duration-200 active:scale-95"
            style={{
              background:  phaseColor,
              color:       '#fff',
              boxShadow:   `0 4px 20px ${phaseGlow}`,
              fontFamily:  'var(--font-body)',
              transition:  'background 0.4s ease, box-shadow 0.4s ease',
            }}
            aria-label={isRunning ? 'Pausar' : 'Iniciar'}
          >
            {isRunning ? <><Pause size={17} /> Pausar</> : <><Play size={17} /> Iniciar</>}
          </button>

          <CircleBtn onClick={skip} label="Saltar fase">
            <SkipForward size={15} />
          </CircleBtn>
        </div>

        {/* Task selector */}
        <div className="animate-fade-up" style={{ animationDelay: '160ms' }}>
          <label
            htmlFor="pomo-task"
            className="block text-[11px] font-semibold uppercase tracking-widest mb-2"
            style={{ color: 'var(--text-3)' }}
          >
            Tarea activa
          </label>
          <select
            id="pomo-task"
            value={currentTaskId ?? ''}
            onChange={(e) => usePomodoroStore.setState({ currentTaskId: e.target.value || null })}
            disabled={isRunning}
            className="field"
          >
            <option value="">Sin tarea seleccionada</option>
            {pendingTasks.map((t) => (
              <option key={t.id} value={t.id}>{t.title}</option>
            ))}
          </select>
        </div>

        {/* Today stats */}
        <div
          className="rounded-2xl p-4 space-y-3 animate-fade-up"
          style={{
            background: 'var(--bg-card)',
            border:     '1px solid var(--border-faint)',
            animationDelay: '200ms',
          }}
        >
          <div className="flex items-center justify-between">
            <span
              className="text-[11px] font-semibold uppercase tracking-widest"
              style={{ color: 'var(--text-3)' }}
            >
              Hoy
            </span>
            <div className="flex items-center gap-3 text-xs" style={{ color: 'var(--text-2)' }}>
              <span>🍅 {workToday} pomodoros</span>
              <span style={{ color: 'var(--text-3)' }}>{minutesToday} min</span>
            </div>
          </div>

          {/* Session dots */}
          {recentSessions.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {recentSessions.map((s, i) => (
                <span
                  key={i}
                  className="session-dot"
                  title={`${PHASE_LABELS[s.phase as PomodoroPhase]} · ${new Date(s.completedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
                  style={{
                    background: s.phase === 'work' ? 'var(--work)' : 'var(--brk)',
                    opacity:    1,
                  }}
                />
              ))}
            </div>
          ) : (
            <p className="text-xs" style={{ color: 'var(--text-3)' }}>
              Sin sesiones — ¡comienza tu primer pomodoro!
            </p>
          )}
        </div>

        {/* Config */}
        <details
          className="animate-fade-up"
          style={{ animationDelay: '240ms' }}
        >
          <summary
            className="text-[11px] font-semibold uppercase tracking-widest cursor-pointer select-none list-none flex items-center gap-1.5 mb-3"
            style={{ color: 'var(--text-3)' }}
          >
            <span>Configuración</span>
            <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor" className="details-arrow" aria-hidden="true">
              <path d="M5 7L1 3h8L5 7z"/>
            </svg>
          </summary>

          <div
            className="rounded-2xl p-4 grid grid-cols-2 gap-3"
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border-faint)' }}
          >
            <ConfigField
              id="cfg-work" label="Trabajo (min)"
              value={settings.workMinutes} min={1} max={60}
              disabled={isRunning}
              onChange={(v) => saveSettings({ ...settings, workMinutes: v })}
            />
            <ConfigField
              id="cfg-short" label="Descanso corto"
              value={settings.shortBreakMinutes} min={1} max={30}
              disabled={isRunning}
              onChange={(v) => saveSettings({ ...settings, shortBreakMinutes: v })}
            />
            <ConfigField
              id="cfg-long" label="Descanso largo"
              value={settings.longBreakMinutes} min={1} max={60}
              disabled={isRunning}
              onChange={(v) => saveSettings({ ...settings, longBreakMinutes: v })}
            />
            <ConfigField
              id="cfg-cycles" label="Ciclos"
              value={settings.cyclesBeforeLong} min={1} max={10}
              disabled={isRunning}
              onChange={(v) => saveSettings({ ...settings, cyclesBeforeLong: v })}
            />
          </div>
        </details>
      </div>
    </div>
  )
}

function CircleBtn({
  onClick, label, disabled, children,
}: {
  onClick(): void
  label: string
  disabled?: boolean
  children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="h-11 w-11 rounded-xl flex items-center justify-center transition-all duration-150 active:scale-90 disabled:opacity-40"
      style={{
        background: 'var(--bg-card)',
        border:     '1px solid var(--border-default)',
        color:      'var(--text-2)',
      }}
      onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--text-1)')}
      onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-2)')}
    >
      {children}
    </button>
  )
}

function ConfigField({
  id, label, value, min, max, disabled, onChange,
}: {
  id: string
  label: string
  value: number
  min: number
  max: number
  disabled: boolean
  onChange(v: number): void
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="block text-[10px] font-medium mb-1.5 uppercase tracking-wide"
        style={{ color: 'var(--text-3)' }}
      >
        {label}
      </label>
      <input
        id={id}
        type="number"
        min={min}
        max={max}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        className="field"
        style={{ padding: '6px 10px', fontFamily: 'var(--font-mono)', fontSize: '0.875rem' }}
      />
    </div>
  )
}
