import { useState, useEffect, useCallback } from 'react'
import MDEditor from '@uiw/react-md-editor'
import { Save, Sparkles } from 'lucide-react'
import { useTaskStore } from '../../store/taskStore'
import { useSettingsStore } from '../../store/settingsStore'
import { AIService, analyzeTaskCompletion } from '../../services/ai.service'
import { Button } from '../ui/Button'
import { Badge, PRIORITY_LABELS, STATUS_LABELS } from '../ui/Badge'
import { AttachmentSection } from './AttachmentSection'
import type { Task, TaskStatus, TaskPriority } from '../../types'
import ReactMarkdown from 'react-markdown'

interface TaskDetailProps {
  task: Task
}

interface FormState {
  title: string
  description: string
  status: TaskStatus
  priority: TaskPriority
  tags: string
  pomodoroTarget: number
}

function buildFormState(task: Task): FormState {
  return {
    title: task.title,
    description: task.description ?? '',
    status: task.status,
    priority: task.priority,
    tags: task.tags ?? '',
    pomodoroTarget: task.pomodoroTarget,
  }
}

export function TaskDetail({ task }: TaskDetailProps) {
  const { updateTask } = useTaskStore()
  const { settings } = useSettingsStore()
  const [form, setForm] = useState<FormState>(() => buildFormState(task))
  const [isSaving, setIsSaving] = useState(false)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [aiResult, setAiResult] = useState<string | null>(null)
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setForm(buildFormState(task))
    setAiResult(null)
    setError(null)
  }, [task.id])

  const setField = useCallback(<K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }, [])

  const handleSave = async () => {
    if (!form.title.trim()) {
      setError('El título no puede estar vacío')
      return
    }

    setIsSaving(true)
    setError(null)

    try {
      await updateTask(task.id, {
        title: form.title.trim(),
        description: form.description || null,
        status: form.status,
        priority: form.priority,
        tags: form.tags.trim() || null,
        pomodoroTarget: form.pomodoroTarget,
        completedAt: form.status === 'completed' && !task.completedAt
          ? new Date().toISOString()
          : form.status !== 'completed'
            ? null
            : task.completedAt,
      })
      setSaveSuccess(true)
      setTimeout(() => setSaveSuccess(false), 2000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error guardando tarea')
    } finally {
      setIsSaving(false)
    }
  }

  const handleAskAI = async () => {
    if (settings.ai.provider === 'none') {
      setError('Configura un proveedor AI en Ajustes primero')
      return
    }

    setIsAnalyzing(true)
    setError(null)
    setAiResult(null)

    try {
      const service = new AIService({
        provider: settings.ai.provider,
        apiKey: settings.ai.apiKey,
        model: settings.ai.model,
      })
      const result = await analyzeTaskCompletion(service, task, form.description)
      setAiResult(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error consultando AI')
    } finally {
      setIsAnalyzing(false)
    }
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        <div>
          <label htmlFor="detail-title" className="sr-only">Título de la tarea</label>
          <input
            id="detail-title"
            type="text"
            value={form.title}
            onChange={(e) => setField('title', e.target.value)}
            className="w-full rounded-lg border border-transparent bg-transparent px-0 py-1 text-xl font-semibold text-white placeholder-gray-600 focus:border-violet-500 focus:bg-gray-800 focus:px-3 focus:outline-none transition-all"
            placeholder="Título de la tarea"
          />
        </div>

        <div className="flex flex-wrap gap-3">
          <div>
            <label htmlFor="detail-status" className="block text-xs font-medium text-gray-500 mb-1">Estado</label>
            <select
              id="detail-status"
              value={form.status}
              onChange={(e) => setField('status', e.target.value as TaskStatus)}
              className="rounded-lg border border-gray-700 bg-gray-800 px-2.5 py-1.5 text-sm text-white focus:border-violet-500 focus:outline-none"
            >
              {(['pending', 'in_progress', 'completed'] as TaskStatus[]).map((s) => (
                <option key={s} value={s}>{STATUS_LABELS[s]}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="detail-priority" className="block text-xs font-medium text-gray-500 mb-1">Prioridad</label>
            <select
              id="detail-priority"
              value={form.priority}
              onChange={(e) => setField('priority', e.target.value as TaskPriority)}
              className="rounded-lg border border-gray-700 bg-gray-800 px-2.5 py-1.5 text-sm text-white focus:border-violet-500 focus:outline-none"
            >
              {(['low', 'medium', 'high', 'urgent'] as TaskPriority[]).map((p) => (
                <option key={p} value={p}>{PRIORITY_LABELS[p]}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="detail-pomodoros" className="block text-xs font-medium text-gray-500 mb-1">Pomodoros objetivo</label>
            <input
              id="detail-pomodoros"
              type="number"
              min={1}
              max={20}
              value={form.pomodoroTarget}
              onChange={(e) => setField('pomodoroTarget', Number(e.target.value))}
              className="w-20 rounded-lg border border-gray-700 bg-gray-800 px-2.5 py-1.5 text-sm text-white focus:border-violet-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="detail-tags" className="block text-xs font-medium text-gray-500 mb-1">Tags (separados por coma)</label>
          <div className="flex flex-wrap gap-1.5 mb-2">
            {form.tags.split(',').filter(Boolean).map((tag) => (
              <Badge key={tag.trim()} variant="default">{tag.trim()}</Badge>
            ))}
          </div>
          <input
            id="detail-tags"
            type="text"
            value={form.tags}
            onChange={(e) => setField('tags', e.target.value)}
            placeholder="frontend, bug, diseño"
            className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-1.5 text-sm text-white placeholder-gray-600 focus:border-violet-500 focus:outline-none"
          />
        </div>

        <div data-color-mode="dark">
          <label className="block text-xs font-medium text-gray-500 mb-1">Descripción</label>
          <MDEditor
            value={form.description}
            onChange={(val) => setField('description', val ?? '')}
            height={220}
            preview="edit"
            className="!border-gray-700 !bg-gray-800 !rounded-lg overflow-hidden"
          />
        </div>

        <AttachmentSection taskId={task.id} attachments={task.attachments} />

        {aiResult && (
          <section aria-label="Análisis AI" className="rounded-lg border border-violet-800/50 bg-violet-950/20 p-4">
            <h3 className="mb-2 flex items-center gap-1.5 text-sm font-medium text-violet-300">
              <Sparkles size={14} aria-hidden="true" />
              Análisis AI
            </h3>
            <div className="prose prose-sm prose-invert max-w-none text-gray-300">
              <ReactMarkdown>{aiResult}</ReactMarkdown>
            </div>
          </section>
        )}

        {error && (
          <p role="alert" className="text-sm text-red-400">{error}</p>
        )}
      </div>

      <div className="shrink-0 border-t border-gray-800 px-5 py-3 flex items-center justify-between gap-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleAskAI}
          disabled={isAnalyzing}
          isLoading={isAnalyzing}
        >
          {!isAnalyzing && <Sparkles size={14} aria-hidden="true" />}
          Ask AI
        </Button>

        <Button
          variant="primary"
          size="sm"
          onClick={handleSave}
          disabled={isSaving}
          isLoading={isSaving}
        >
          {!isSaving && <Save size={14} aria-hidden="true" />}
          {saveSuccess ? 'Guardado!' : 'Guardar'}
        </Button>
      </div>
    </div>
  )
}
