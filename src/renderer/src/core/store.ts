import type { LoadedExternal } from './externalThemes'
import { create } from 'zustand'
import { DEFAULT_SETTINGS, type CalendarEvent, type CalendarStatus, type FdbApi, type FocusState, type LiveStatus, type Settings } from '../../../shared/types'
import { createMockApi } from './mock'

/** No Electron usa a API real; no navegador (só desenhando a UI) usa a falsa. */
export const api: FdbApi = typeof window !== 'undefined' && window.fdb ? window.fdb : createMockApi()
export const isElectron = typeof window !== 'undefined' && !!window.fdb

export type Page = 'Today' | 'Apps' | 'Routine' | 'Breaks' | 'ThemeLab' | 'Settings'

interface AppState {
  /** true depois que as configurações reais chegaram. */
  ready: boolean
  settings: Settings
  live: LiveStatus | null
  focus: FocusState
  calendar: { status: CalendarStatus; events: CalendarEvent[] }
  page: Page
  /** Theme Lab: usar dados de mentira em todas as telas. */
  mock: boolean
  /** Theme Lab: prévia de tema sem salvar. */
  previewThemeId: string | null
  /** Temas da pasta, já carregados. */
  extThemes: LoadedExternal[]
  /** A pasta de temas já foi lida (mesmo que vazia ou com erro). */
  extReady: boolean
  setPage(p: Page): void
  setMock(v: boolean): void
  setPreviewTheme(id: string | null): void
  updateSettings(patch: Partial<Settings>): Promise<void>
}

export const useStore = create<AppState>((set) => ({
  ready: false,
  settings: { ...DEFAULT_SETTINGS },
  live: null,
  focus: { phase: 'idle', startedAt: 0, endsAt: 0, cycle: 0 },
  calendar: { status: { connected: false }, events: [] },
  page: 'Today',
  mock: !isElectron,
  previewThemeId: null,
  extThemes: [],
  extReady: false,
  setPage: (page) => set({ page }),
  setMock: (mock) => set({ mock }),
  setPreviewTheme: (previewThemeId) => set({ previewThemeId }),
  updateSettings: async (patch) => {
    set((s) => ({ settings: { ...s.settings, ...patch } }))
    const next = await api.setSettings(patch)
    set({ settings: next })
  }
}))

export function initStore(): void {
  void api.getSettings().then((settings) => useStore.setState({ settings, ready: true }))
  api.onSettings((settings) => useStore.setState({ settings }))
  api.onLive((live) => useStore.setState({ live }))
  void api.getFocus().then((focus) => useStore.setState({ focus }))
  api.onFocus((focus) => useStore.setState({ focus }))
  void Promise.all([api.calendarStatus(), api.getEvents()]).then(([status, events]) => useStore.setState({ calendar: { status, events } }))
  api.onCalendar((calendar) => useStore.setState({ calendar }))
}
