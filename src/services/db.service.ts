import Database from '@tauri-apps/plugin-sql'
import type { Task, Attachment, AppSettings, PomodoroSettings, AISettings, AIProvider, TaskStatus, TaskPriority } from '../types'

let dbInstance: Database | null = null

async function getDb(): Promise<Database> {
  if (dbInstance) return dbInstance
  dbInstance = await Database.load('sqlite:taskme.db')
  return dbInstance
}

interface RawTask {
  id: string
  title: string
  description: string | null
  status: string
  priority: string
  tags: string | null
  pomodoro_count: number
  pomodoro_target: number
  created_at: string
  completed_at: string | null
  position: number
}

interface RawAttachment {
  id: string
  task_id: string
  file_id: string
  original_name: string
  mime_type: string
  size: number
  created_at: string
}

interface RawSetting {
  key: string
  value: string
}

function mapTask(raw: RawTask, attachments: Attachment[] = []): Task {
  return {
    id: raw.id,
    title: raw.title,
    description: raw.description,
    status: raw.status as TaskStatus,
    priority: raw.priority as TaskPriority,
    tags: raw.tags,
    pomodoroCount: raw.pomodoro_count,
    pomodoroTarget: raw.pomodoro_target,
    createdAt: raw.created_at,
    completedAt: raw.completed_at,
    position: raw.position,
    attachments,
  }
}

function mapAttachment(raw: RawAttachment): Attachment {
  return {
    id: raw.id,
    taskId: raw.task_id,
    fileId: raw.file_id,
    originalName: raw.original_name,
    mimeType: raw.mime_type,
    size: raw.size,
    createdAt: raw.created_at,
  }
}

const DEFAULT_SETTINGS: AppSettings = {
  pomodoro: {
    workMinutes: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    cyclesBeforeLong: 4,
  },
  ai: {
    provider: 'none',
    apiKey: '',
    model: '',
  },
  theme: 'dark',
}

export const dbService = {
  async getAllTasks(): Promise<Task[]> {
    const db = await getDb()
    const rawTasks = await db.select<RawTask[]>(
      'SELECT * FROM tasks ORDER BY position ASC, created_at DESC'
    )
    const rawAttachments = await db.select<RawAttachment[]>(
      'SELECT * FROM attachments'
    )
    const attachmentsByTask = rawAttachments.reduce<Record<string, Attachment[]>>(
      (acc, raw) => {
        const mapped = mapAttachment(raw)
        return {
          ...acc,
          [mapped.taskId]: [...(acc[mapped.taskId] ?? []), mapped],
        }
      },
      {}
    )
    return rawTasks.map((raw) => mapTask(raw, attachmentsByTask[raw.id] ?? []))
  },

  async getTask(id: string): Promise<Task | null> {
    const db = await getDb()
    const rows = await db.select<RawTask[]>('SELECT * FROM tasks WHERE id = $1', [id])
    if (rows.length === 0) return null
    const attachments = await dbService.getAttachments(id)
    return mapTask(rows[0], attachments)
  },

  async createTask(data: Partial<Task>): Promise<void> {
    const db = await getDb()
    const id = crypto.randomUUID()
    const now = new Date().toISOString()

    const countRows = await db.select<Array<{ max_pos: number | null }>>(
      'SELECT MAX(position) as max_pos FROM tasks'
    )
    const maxPosition = countRows[0]?.max_pos ?? -1
    const position = maxPosition + 1

    await db.execute(
      `INSERT INTO tasks (id, title, description, status, priority, tags, pomodoro_count, pomodoro_target, created_at, position)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        id,
        data.title ?? 'Nueva tarea',
        data.description ?? null,
        data.status ?? 'pending',
        data.priority ?? 'medium',
        data.tags ?? null,
        data.pomodoroCount ?? 0,
        data.pomodoroTarget ?? 4,
        now,
        position,
      ]
    )
  },

  async updateTask(id: string, data: Partial<Task>): Promise<void> {
    const db = await getDb()
    const fields: string[] = []
    const values: unknown[] = []
    let idx = 1

    const fieldMap: Record<string, string> = {
      title: 'title',
      description: 'description',
      status: 'status',
      priority: 'priority',
      tags: 'tags',
      pomodoroCount: 'pomodoro_count',
      pomodoroTarget: 'pomodoro_target',
      completedAt: 'completed_at',
      position: 'position',
    }

    for (const [key, column] of Object.entries(fieldMap)) {
      if (key in data) {
        fields.push(`${column} = $${idx}`)
        values.push(data[key as keyof Task])
        idx++
      }
    }

    if (fields.length === 0) return

    values.push(id)
    await db.execute(
      `UPDATE tasks SET ${fields.join(', ')} WHERE id = $${idx}`,
      values
    )
  },

  async deleteTask(id: string): Promise<void> {
    const db = await getDb()
    await db.execute('DELETE FROM attachments WHERE task_id = $1', [id])
    await db.execute('DELETE FROM tasks WHERE id = $1', [id])
  },

  async getAttachments(taskId: string): Promise<Attachment[]> {
    const db = await getDb()
    const rows = await db.select<RawAttachment[]>(
      'SELECT * FROM attachments WHERE task_id = $1 ORDER BY created_at ASC',
      [taskId]
    )
    return rows.map(mapAttachment)
  },

  async addAttachment(data: Omit<Attachment, 'id' | 'createdAt'>): Promise<Attachment> {
    const db = await getDb()
    const id = crypto.randomUUID()
    const now = new Date().toISOString()

    await db.execute(
      `INSERT INTO attachments (id, task_id, file_id, original_name, mime_type, size, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [id, data.taskId, data.fileId, data.originalName, data.mimeType, data.size, now]
    )

    return { ...data, id, createdAt: now }
  },

  async deleteAttachment(id: string): Promise<void> {
    const db = await getDb()
    await db.execute('DELETE FROM attachments WHERE id = $1', [id])
  },

  async getSettings(): Promise<AppSettings> {
    const db = await getDb()
    const rows = await db.select<RawSetting[]>('SELECT key, value FROM settings')

    if (rows.length === 0) return DEFAULT_SETTINGS

    const map = rows.reduce<Record<string, string>>((acc, row) => {
      return { ...acc, [row.key]: row.value }
    }, {})

    const parseSafe = <T>(val: string | undefined, fallback: T): T => {
      if (!val) return fallback
      try {
        return JSON.parse(val) as T
      } catch {
        return fallback
      }
    }

    const pomodoro = parseSafe<PomodoroSettings>(map['pomodoro'], DEFAULT_SETTINGS.pomodoro)
    const ai = parseSafe<AISettings>(map['ai'], DEFAULT_SETTINGS.ai)
    const theme = (map['theme'] === 'light' ? 'light' : 'dark') as 'dark' | 'light'

    return { pomodoro, ai, theme }
  },

  async updateSetting(key: string, value: string): Promise<void> {
    const db = await getDb()
    await db.execute(
      `INSERT INTO settings (key, value) VALUES ($1, $2)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      [key, value]
    )
  },

  async savePomodoroSession(data: {
    taskId: string | null
    phase: string
    durationMinutes: number
  }): Promise<void> {
    const db = await getDb()
    const id = crypto.randomUUID()
    const now = new Date().toISOString()
    await db.execute(
      `INSERT INTO pomodoro_sessions (id, task_id, phase, started_at, completed_at, duration_minutes)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [id, data.taskId, data.phase, now, now, data.durationMinutes]
    )
  },

  async getTodaySessions(): Promise<Array<{ taskId: string | null; phase: string; completedAt: string; durationMinutes: number }>> {
    const db = await getDb()
    const today = new Date().toISOString().slice(0, 10)
    const rows = await db.select<Array<{
      task_id: string | null
      phase: string
      completed_at: string
      duration_minutes: number
    }>>(
      `SELECT task_id, phase, completed_at, duration_minutes
       FROM pomodoro_sessions
       WHERE DATE(completed_at) = $1
       ORDER BY completed_at DESC`,
      [today]
    )
    return rows.map((r) => ({
      taskId: r.task_id,
      phase: r.phase,
      completedAt: r.completed_at,
      durationMinutes: r.duration_minutes,
    }))
  },
}

export type { AppSettings, PomodoroSettings, AISettings, AIProvider }
