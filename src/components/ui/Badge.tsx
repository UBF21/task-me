import type { ReactNode } from 'react'
import type { TaskPriority, TaskStatus } from '../../types'

type BadgeVariant = 'default' | TaskPriority | TaskStatus

interface BadgeProps {
  variant?: BadgeVariant
  children: ReactNode
  className?: string
}

type BadgeStyle = { bg: string; color: string; dot?: string }

const STYLES: Record<BadgeVariant, BadgeStyle> = {
  default:     { bg: 'rgba(255 255 255 / 0.06)', color: 'var(--text-2)' },
  low:         { bg: 'rgba(96 165 250 / 0.10)',  color: '#93c5fd',       dot: '#60a5fa' },
  medium:      { bg: 'rgba(124 58 237 / 0.12)',  color: 'var(--violet-lt)', dot: 'var(--violet-lt)' },
  high:        { bg: 'rgba(249 115 22 / 0.12)',  color: '#fb923c',       dot: '#f97316' },
  urgent:      { bg: 'rgba(248 113 113 / 0.12)', color: '#fca5a5',       dot: 'var(--work)' },
  pending:     { bg: 'rgba(255 255 255 / 0.05)', color: 'var(--text-2)' },
  in_progress: { bg: 'rgba(124 58 237 / 0.12)',  color: 'var(--violet-lt)' },
  completed:   { bg: 'rgba(52 211 153 / 0.10)',  color: '#6ee7b7' },
}

export function Badge({ variant = 'default', children, className }: BadgeProps) {
  const s = STYLES[variant]
  return (
    <span
      className={className}
      style={{
        display:       'inline-flex',
        alignItems:    'center',
        gap:           '4px',
        background:    s.bg,
        color:         s.color,
        borderRadius:  '99px',
        padding:       '2px 8px',
        fontSize:      '10px',
        fontWeight:    500,
        fontFamily:    'var(--font-body)',
        whiteSpace:    'nowrap',
      }}
    >
      {s.dot && (
        <span
          aria-hidden="true"
          style={{
            display:      'inline-block',
            width:        6, height: 6,
            borderRadius: '50%',
            background:   s.dot,
            flexShrink:   0,
          }}
        />
      )}
      {children}
    </span>
  )
}

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low:    'Baja',
  medium: 'Media',
  high:   'Alta',
  urgent: 'Urgente',
}

export const STATUS_LABELS: Record<TaskStatus, string> = {
  pending:     'Pendiente',
  in_progress: 'En progreso',
  completed:   'Completada',
}
