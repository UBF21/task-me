import { create } from 'zustand'
import { dbService } from '../services/db.service'
import type { PomodoroPhase, PomodoroSettings } from '../types'

interface PomodoroStore {
  phase: PomodoroPhase
  timeLeft: number
  isRunning: boolean
  currentTaskId: string | null
  cycleCount: number
  settings: PomodoroSettings
  intervalId: ReturnType<typeof setInterval> | null
  todaySessions: Array<{ taskId: string | null; phase: string; completedAt: string; durationMinutes: number }>
  start(taskId?: string): void
  pause(): void
  reset(): void
  skip(): void
  tick(): void
  loadSettings(): Promise<void>
  saveSettings(settings: PomodoroSettings): Promise<void>
  loadTodaySessions(): Promise<void>
}

const DEFAULT_SETTINGS: PomodoroSettings = {
  workMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  cyclesBeforeLong: 4,
}

function getPhaseSeconds(phase: PomodoroPhase, settings: PomodoroSettings): number {
  switch (phase) {
    case 'work':
      return settings.workMinutes * 60
    case 'short_break':
      return settings.shortBreakMinutes * 60
    case 'long_break':
      return settings.longBreakMinutes * 60
    case 'idle':
      return 0
  }
}

function nextPhase(current: PomodoroPhase, cycleCount: number, settings: PomodoroSettings): PomodoroPhase {
  if (current === 'work') {
    const nextCycle = cycleCount + 1
    return nextCycle % settings.cyclesBeforeLong === 0 ? 'long_break' : 'short_break'
  }
  return 'work'
}

export const usePomodoroStore = create<PomodoroStore>((set, get) => ({
  phase: 'idle',
  timeLeft: 0,
  isRunning: false,
  currentTaskId: null,
  cycleCount: 0,
  settings: DEFAULT_SETTINGS,
  intervalId: null,
  todaySessions: [],

  start(taskId) {
    const state = get()
    if (state.isRunning) return

    const phase = state.phase === 'idle' ? 'work' : state.phase
    const timeLeft = state.phase === 'idle'
      ? getPhaseSeconds(phase, state.settings)
      : state.timeLeft

    const intervalId = setInterval(() => {
      get().tick()
    }, 1000)

    set({
      isRunning: true,
      phase,
      timeLeft,
      intervalId,
      currentTaskId: taskId ?? state.currentTaskId,
    })
  },

  pause() {
    const state = get()
    if (state.intervalId) clearInterval(state.intervalId)
    set({ isRunning: false, intervalId: null })
  },

  reset() {
    const state = get()
    if (state.intervalId) clearInterval(state.intervalId)
    set({
      isRunning: false,
      intervalId: null,
      phase: 'idle',
      timeLeft: 0,
      cycleCount: 0,
    })
  },

  skip() {
    const state = get()
    if (state.intervalId) clearInterval(state.intervalId)

    const newCycleCount = state.phase === 'work' ? state.cycleCount + 1 : state.cycleCount
    const next = nextPhase(state.phase, state.cycleCount, state.settings)

    set({
      isRunning: false,
      intervalId: null,
      phase: next,
      timeLeft: getPhaseSeconds(next, state.settings),
      cycleCount: newCycleCount,
    })
  },

  async tick() {
    const state = get()
    if (!state.isRunning) return

    if (state.timeLeft <= 1) {
      if (state.intervalId) clearInterval(state.intervalId)

      const durationMinutes = state.phase === 'work'
        ? state.settings.workMinutes
        : state.phase === 'short_break'
          ? state.settings.shortBreakMinutes
          : state.settings.longBreakMinutes

      try {
        await dbService.savePomodoroSession({
          taskId: state.currentTaskId,
          phase: state.phase,
          durationMinutes,
        })
        await get().loadTodaySessions()
      } catch {
        // session save is non-critical
      }

      const newCycleCount = state.phase === 'work' ? state.cycleCount + 1 : state.cycleCount
      const next = nextPhase(state.phase, state.cycleCount, state.settings)

      set({
        intervalId: null,
        isRunning: false,
        phase: next,
        timeLeft: getPhaseSeconds(next, state.settings),
        cycleCount: newCycleCount,
      })
      return
    }

    set({ timeLeft: state.timeLeft - 1 })
  },

  async loadSettings() {
    try {
      const appSettings = await dbService.getSettings()
      set({ settings: appSettings.pomodoro })
    } catch {
      set({ settings: DEFAULT_SETTINGS })
    }
  },

  async saveSettings(settings) {
    try {
      await dbService.updateSetting('pomodoro', JSON.stringify(settings))
      set({ settings })
    } catch (err) {
      throw new Error(err instanceof Error ? err.message : 'Error guardando configuración de pomodoro')
    }
  },

  async loadTodaySessions() {
    try {
      const sessions = await dbService.getTodaySessions()
      set({ todaySessions: sessions })
    } catch {
      set({ todaySessions: [] })
    }
  },
}))

export function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}
