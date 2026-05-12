import { create } from 'zustand'
import { dbService } from '../services/db.service'
import { testAIConnection } from '../services/ai.service'
import type { AppSettings, AISettings, PomodoroSettings } from '../types'

interface SettingsStore {
  settings: AppSettings
  isLoading: boolean
  isTesting: boolean
  error: string | null
  testResult: 'success' | 'failure' | null
  loadSettings(): Promise<void>
  saveAISettings(ai: AISettings): Promise<void>
  savePomodoroSettings(pomodoro: PomodoroSettings): Promise<void>
  saveTheme(theme: 'dark' | 'light'): Promise<void>
  testAIConnection(): Promise<void>
  clearError(): void
  clearTestResult(): void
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

export const useSettingsStore = create<SettingsStore>((set, get) => ({
  settings: DEFAULT_SETTINGS,
  isLoading: false,
  isTesting: false,
  error: null,
  testResult: null,

  async loadSettings() {
    set({ isLoading: true, error: null })
    try {
      const settings = await dbService.getSettings()
      set({ settings, isLoading: false })
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error cargando configuración'
      set({ settings: DEFAULT_SETTINGS, isLoading: false, error: message })
    }
  },

  async saveAISettings(ai) {
    set({ error: null })
    try {
      await dbService.updateSetting('ai', JSON.stringify(ai))
      set((state) => ({ settings: { ...state.settings, ai } }))
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error guardando configuración AI'
      set({ error: message })
      throw err
    }
  },

  async savePomodoroSettings(pomodoro) {
    set({ error: null })
    try {
      await dbService.updateSetting('pomodoro', JSON.stringify(pomodoro))
      set((state) => ({ settings: { ...state.settings, pomodoro } }))
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error guardando configuración Pomodoro'
      set({ error: message })
      throw err
    }
  },

  async saveTheme(theme) {
    set({ error: null })
    try {
      await dbService.updateSetting('theme', theme)
      set((state) => ({ settings: { ...state.settings, theme } }))
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error guardando tema'
      set({ error: message })
      throw err
    }
  },

  async testAIConnection() {
    const { settings } = get()
    set({ isTesting: true, testResult: null, error: null })
    try {
      const success = await testAIConnection({
        provider: settings.ai.provider,
        apiKey: settings.ai.apiKey,
        model: settings.ai.model,
      })
      set({ testResult: success ? 'success' : 'failure', isTesting: false })
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error probando conexión'
      set({ testResult: 'failure', isTesting: false, error: message })
    }
  },

  clearError() {
    set({ error: null })
  },

  clearTestResult() {
    set({ testResult: null })
  },
}))
