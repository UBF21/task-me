import { create } from 'zustand'
import { invoke } from '@tauri-apps/api/core'
import { dbService } from '../services/db.service'
import type { Task, TaskStatus, TaskPriority, Attachment } from '../types'

interface TaskFilter {
  status: TaskStatus | 'all'
  priority: TaskPriority | 'all'
}

interface TaskStore {
  tasks: Task[]
  selectedTaskId: string | null
  filter: TaskFilter
  isLoading: boolean
  error: string | null
  loadTasks(): Promise<void>
  createTask(data: Partial<Task>): Promise<void>
  updateTask(id: string, data: Partial<Task>): Promise<void>
  deleteTask(id: string): Promise<void>
  selectTask(id: string | null): void
  addAttachment(taskId: string, file: File): Promise<void>
  deleteAttachment(taskId: string, attachmentId: string): Promise<void>
  setFilter(filter: Partial<TaskFilter>): void
  clearError(): void
}

export const useTaskStore = create<TaskStore>((set, get) => ({
  tasks: [],
  selectedTaskId: null,
  filter: { status: 'all', priority: 'all' },
  isLoading: false,
  error: null,

  async loadTasks() {
    set({ isLoading: true, error: null })
    try {
      const tasks = await dbService.getAllTasks()
      set({ tasks, isLoading: false })
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error cargando tareas'
      set({ isLoading: false, error: message })
    }
  },

  async createTask(data) {
    set({ error: null })
    try {
      await dbService.createTask(data)
      await get().loadTasks()
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error creando tarea'
      set({ error: message })
      throw err
    }
  },

  async updateTask(id, data) {
    set({ error: null })
    try {
      await dbService.updateTask(id, data)
      set((state) => ({
        tasks: state.tasks.map((task) =>
          task.id === id ? { ...task, ...data } : task
        ),
      }))
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error actualizando tarea'
      set({ error: message })
      throw err
    }
  },

  async deleteTask(id) {
    set({ error: null })
    try {
      await dbService.deleteTask(id)
      set((state) => ({
        tasks: state.tasks.filter((t) => t.id !== id),
        selectedTaskId: state.selectedTaskId === id ? null : state.selectedTaskId,
      }))
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error eliminando tarea'
      set({ error: message })
      throw err
    }
  },

  selectTask(id) {
    set({ selectedTaskId: id })
  },

  async addAttachment(taskId, file) {
    set({ error: null })
    try {
      const MAX_ATTACHMENTS = 10
      const task = get().tasks.find((t) => t.id === taskId)
      if (task && task.attachments.length >= MAX_ATTACHMENTS) {
        throw new Error(`Máximo ${MAX_ATTACHMENTS} adjuntos por tarea`)
      }

      const arrayBuffer = await file.arrayBuffer()
      const bytes = Array.from(new Uint8Array(arrayBuffer))

      const fileId = await invoke<string>('save_attachment', {
        taskId,
        fileName: file.name,
        bytes,
      })

      const attachment: Omit<Attachment, 'id' | 'createdAt'> = {
        taskId,
        fileId,
        originalName: file.name,
        mimeType: file.type,
        size: file.size,
      }

      const saved = await dbService.addAttachment(attachment)

      set((state) => ({
        tasks: state.tasks.map((t) =>
          t.id === taskId
            ? { ...t, attachments: [...t.attachments, saved] }
            : t
        ),
      }))
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error subiendo adjunto'
      set({ error: message })
      throw err
    }
  },

  async deleteAttachment(taskId, attachmentId) {
    set({ error: null })
    try {
      const task = get().tasks.find((t) => t.id === taskId)
      const attachment = task?.attachments.find((a) => a.id === attachmentId)

      if (attachment) {
        await invoke('delete_attachment', { fileId: attachment.fileId })
      }

      await dbService.deleteAttachment(attachmentId)

      set((state) => ({
        tasks: state.tasks.map((t) =>
          t.id === taskId
            ? { ...t, attachments: t.attachments.filter((a) => a.id !== attachmentId) }
            : t
        ),
      }))
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error eliminando adjunto'
      set({ error: message })
      throw err
    }
  },

  setFilter(filter) {
    set((state) => ({ filter: { ...state.filter, ...filter } }))
  },

  clearError() {
    set({ error: null })
  },
}))

export function useFilteredTasks(): Task[] {
  const { tasks, filter } = useTaskStore()
  return tasks.filter((task) => {
    const statusMatch = filter.status === 'all' || task.status === filter.status
    const priorityMatch = filter.priority === 'all' || task.priority === filter.priority
    return statusMatch && priorityMatch
  })
}
