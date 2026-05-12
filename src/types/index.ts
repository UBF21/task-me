export type TaskStatus = 'pending' | 'in_progress' | 'completed'
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent'
export type PomodoroPhase = 'work' | 'short_break' | 'long_break' | 'idle'
export type AIProvider = 'none' | 'claude' | 'openai' | 'gemini'

export interface Attachment {
  id: string
  taskId: string
  fileId: string
  originalName: string
  mimeType: string
  size: number
  createdAt: string
}

export interface Task {
  id: string
  title: string
  description: string | null
  status: TaskStatus
  priority: TaskPriority
  tags: string | null
  pomodoroCount: number
  pomodoroTarget: number
  createdAt: string
  completedAt: string | null
  position: number
  attachments: Attachment[]
}

export interface PomodoroSettings {
  workMinutes: number
  shortBreakMinutes: number
  longBreakMinutes: number
  cyclesBeforeLong: number
}

export interface AISettings {
  provider: AIProvider
  apiKey: string
  model: string
}

export interface AppSettings {
  pomodoro: PomodoroSettings
  ai: AISettings
  theme: 'dark' | 'light'
}

export interface PomodoroSession {
  id: string
  taskId: string | null
  phase: PomodoroPhase
  startedAt: string
  completedAt: string | null
  durationMinutes: number
}
