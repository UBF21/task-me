import { useState } from 'react'
import { Eye, EyeOff, CheckCircle, XCircle } from 'lucide-react'
import { useSettingsStore } from '../../store/settingsStore'
import { exportService } from '../../services/export.service'
import { Button } from '../ui/Button'
import type { AIProvider, AISettings, PomodoroSettings } from '../../types'

const AI_PROVIDERS: Array<{ value: AIProvider; label: string }> = [
  { value: 'none', label: 'Sin AI' },
  { value: 'claude', label: 'Claude (Anthropic)' },
  { value: 'openai', label: 'OpenAI' },
  { value: 'gemini', label: 'Google Gemini' },
]

const DEFAULT_MODELS: Record<AIProvider, string> = {
  none: '',
  claude: 'claude-opus-4-5',
  openai: 'gpt-4o',
  gemini: 'gemini-1.5-flash',
}

export function SettingsPanel() {
  const {
    settings,
    isTesting,
    testResult,
    saveAISettings,
    savePomodoroSettings,
    saveTheme,
    testAIConnection,
    clearTestResult,
  } = useSettingsStore()

  const [showApiKey, setShowApiKey] = useState(false)
  const [aiForm, setAiForm] = useState<AISettings>(settings.ai)
  const [pomodoroForm, setPomodoroForm] = useState<PomodoroSettings>(settings.pomodoro)
  const [isSavingAI, setIsSavingAI] = useState(false)
  const [isSavingPomodoro, setIsSavingPomodoro] = useState(false)
  const [isExporting, setIsExporting] = useState<'json' | 'zip' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  const showSuccess = (msg: string) => {
    setSuccessMsg(msg)
    setTimeout(() => setSuccessMsg(null), 3000)
  }

  const handleProviderChange = (provider: AIProvider) => {
    setAiForm((prev) => ({
      ...prev,
      provider,
      model: DEFAULT_MODELS[provider],
    }))
    clearTestResult()
  }

  const handleSaveAI = async () => {
    setIsSavingAI(true)
    setError(null)
    try {
      await saveAISettings(aiForm)
      showSuccess('Configuración AI guardada')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error guardando AI settings')
    } finally {
      setIsSavingAI(false)
    }
  }

  const handleTestConnection = async () => {
    await saveAISettings(aiForm)
    await testAIConnection()
  }

  const handleSavePomodoro = async () => {
    setIsSavingPomodoro(true)
    setError(null)
    try {
      await savePomodoroSettings(pomodoroForm)
      showSuccess('Configuración Pomodoro guardada')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error guardando Pomodoro settings')
    } finally {
      setIsSavingPomodoro(false)
    }
  }

  const handleExport = async (type: 'json' | 'zip') => {
    setIsExporting(type)
    setError(null)
    try {
      if (type === 'json') {
        await exportService.exportJson()
      } else {
        await exportService.exportZip()
      }
      showSuccess(`Exportación ${type.toUpperCase()} completada`)
    } catch (err) {
      setError(err instanceof Error ? err.message : `Error exportando ${type}`)
    } finally {
      setIsExporting(null)
    }
  }

  return (
    <div className="h-full overflow-y-auto p-5">
      <div className="mx-auto max-w-lg space-y-6">
        {successMsg && (
          <div role="status" className="flex items-center gap-2 rounded-lg bg-green-900/30 border border-green-700/50 px-4 py-2.5 text-sm text-green-300">
            <CheckCircle size={15} aria-hidden="true" />
            {successMsg}
          </div>
        )}

        {error && (
          <div role="alert" className="flex items-center gap-2 rounded-lg bg-red-900/30 border border-red-700/50 px-4 py-2.5 text-sm text-red-300">
            <XCircle size={15} aria-hidden="true" />
            {error}
          </div>
        )}

        <section aria-labelledby="ai-section-title" className="rounded-xl border border-gray-800 bg-gray-900 p-5 space-y-4">
          <h2 id="ai-section-title" className="text-sm font-semibold text-white">Proveedor AI</h2>

          <div>
            <label htmlFor="ai-provider" className="block text-xs font-medium text-gray-400 mb-1.5">Proveedor</label>
            <select
              id="ai-provider"
              value={aiForm.provider}
              onChange={(e) => handleProviderChange(e.target.value as AIProvider)}
              className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white focus:border-violet-500 focus:outline-none"
            >
              {AI_PROVIDERS.map((p) => (
                <option key={p.value} value={p.value}>{p.label}</option>
              ))}
            </select>
          </div>

          {aiForm.provider !== 'none' && (
            <>
              <div>
                <label htmlFor="ai-apikey" className="block text-xs font-medium text-gray-400 mb-1.5">API Key</label>
                <div className="relative">
                  <input
                    id="ai-apikey"
                    type={showApiKey ? 'text' : 'password'}
                    value={aiForm.apiKey}
                    onChange={(e) => setAiForm((prev) => ({ ...prev, apiKey: e.target.value }))}
                    placeholder="sk-..."
                    className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 pr-10 text-sm text-white placeholder-gray-600 focus:border-violet-500 focus:outline-none"
                    autoComplete="off"
                  />
                  <button
                    type="button"
                    onClick={() => setShowApiKey((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
                    aria-label={showApiKey ? 'Ocultar API key' : 'Mostrar API key'}
                  >
                    {showApiKey ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="ai-model" className="block text-xs font-medium text-gray-400 mb-1.5">Modelo</label>
                <input
                  id="ai-model"
                  type="text"
                  value={aiForm.model}
                  onChange={(e) => setAiForm((prev) => ({ ...prev, model: e.target.value }))}
                  placeholder={DEFAULT_MODELS[aiForm.provider]}
                  className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white placeholder-gray-600 focus:border-violet-500 focus:outline-none"
                />
              </div>

              {testResult && (
                <div
                  role="status"
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${
                    testResult === 'success'
                      ? 'bg-green-900/30 text-green-300'
                      : 'bg-red-900/30 text-red-300'
                  }`}
                >
                  {testResult === 'success'
                    ? <><CheckCircle size={14} aria-hidden="true" /> Conexión exitosa</>
                    : <><XCircle size={14} aria-hidden="true" /> Error de conexión</>
                  }
                </div>
              )}

              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleTestConnection}
                  isLoading={isTesting}
                  disabled={!aiForm.apiKey}
                >
                  Probar conexión
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleSaveAI}
                  isLoading={isSavingAI}
                >
                  Guardar
                </Button>
              </div>
            </>
          )}

          {aiForm.provider === 'none' && (
            <p className="text-xs text-gray-500">
              Selecciona un proveedor para habilitar funciones de AI en tus tareas.
            </p>
          )}
        </section>

        <section aria-labelledby="pomodoro-section-title" className="rounded-xl border border-gray-800 bg-gray-900 p-5 space-y-4">
          <h2 id="pomodoro-section-title" className="text-sm font-semibold text-white">Pomodoro</h2>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="cfg-work-s" className="block text-xs font-medium text-gray-400 mb-1.5">
                Trabajo (minutos)
              </label>
              <input
                id="cfg-work-s"
                type="number"
                min={1}
                max={60}
                value={pomodoroForm.workMinutes}
                onChange={(e) => setPomodoroForm((p) => ({ ...p, workMinutes: Number(e.target.value) }))}
                className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white focus:border-violet-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="cfg-short-s" className="block text-xs font-medium text-gray-400 mb-1.5">
                Descanso corto (min)
              </label>
              <input
                id="cfg-short-s"
                type="number"
                min={1}
                max={30}
                value={pomodoroForm.shortBreakMinutes}
                onChange={(e) => setPomodoroForm((p) => ({ ...p, shortBreakMinutes: Number(e.target.value) }))}
                className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white focus:border-violet-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="cfg-long-s" className="block text-xs font-medium text-gray-400 mb-1.5">
                Descanso largo (min)
              </label>
              <input
                id="cfg-long-s"
                type="number"
                min={1}
                max={60}
                value={pomodoroForm.longBreakMinutes}
                onChange={(e) => setPomodoroForm((p) => ({ ...p, longBreakMinutes: Number(e.target.value) }))}
                className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white focus:border-violet-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="cfg-cycles-s" className="block text-xs font-medium text-gray-400 mb-1.5">
                Ciclos antes del largo
              </label>
              <input
                id="cfg-cycles-s"
                type="number"
                min={1}
                max={10}
                value={pomodoroForm.cyclesBeforeLong}
                onChange={(e) => setPomodoroForm((p) => ({ ...p, cyclesBeforeLong: Number(e.target.value) }))}
                className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white focus:border-violet-500 focus:outline-none"
              />
            </div>
          </div>

          <Button
            variant="primary"
            size="sm"
            onClick={handleSavePomodoro}
            isLoading={isSavingPomodoro}
          >
            Guardar configuración
          </Button>
        </section>

        <section aria-labelledby="export-section-title" className="rounded-xl border border-gray-800 bg-gray-900 p-5 space-y-4">
          <h2 id="export-section-title" className="text-sm font-semibold text-white">Exportar datos</h2>
          <p className="text-xs text-gray-500">
            Descarga todas tus tareas y adjuntos para respaldo o migración.
          </p>
          <div className="flex gap-3">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => handleExport('json')}
              isLoading={isExporting === 'json'}
              disabled={isExporting !== null}
            >
              Exportar JSON
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => handleExport('zip')}
              isLoading={isExporting === 'zip'}
              disabled={isExporting !== null}
            >
              Exportar ZIP
            </Button>
          </div>
        </section>

        <section aria-labelledby="theme-section-title" className="rounded-xl border border-gray-800 bg-gray-900 p-5">
          <h2 id="theme-section-title" className="mb-3 text-sm font-semibold text-white">Tema</h2>
          <div className="flex gap-2">
            {(['dark', 'light'] as const).map((t) => (
              <button
                key={t}
                onClick={() => saveTheme(t)}
                className={`flex-1 rounded-lg border py-2 text-sm capitalize transition-colors ${
                  settings.theme === t
                    ? 'border-violet-500 bg-violet-950/40 text-violet-300'
                    : 'border-gray-700 bg-gray-800 text-gray-400 hover:border-gray-600'
                }`}
                aria-pressed={settings.theme === t}
              >
                {t === 'dark' ? 'Oscuro' : 'Claro'}
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
