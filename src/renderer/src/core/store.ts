import { create } from 'zustand'
import { DEFAULT_SETTINGS, type FdbApi, type LiveStatus, type Settings } from '../../../shared/types'
import { createMockApi } from './mock'

/** No Electron usa a API real; no navegador (só desenhando a UI) usa a falsa. */
export const api: FdbApi = typeof window !== 'undefined' && window.fdb ? window.fdb : createMockApi()
export const isElectron = typeof window !== 'undefined' && !!window.fdb

export type Page = 'Today' | 'ThemeLab' | 'Settings'

interface AppState {
  /** true depois que as configurações reais chegaram. */
  ready: boolean
  settings: Settings
  live: LiveStatus | null
  page: Page
  /** Theme Lab: usar dados de mentira em todas as telas. */
  mock: boolean
  /** Theme Lab: prévia de tema sem salvar. */
  previewThemeId: string | null
  setPage(p: Page): void
  setMock(v: boolean): void
  setPreviewTheme(id: string | null): void
  updateSettings(patch: Partial<Settings>): Promise<void>
}

export const useStore = create<AppState>((set) => ({
  ready: false,
  settings: { ...DEFAULT_SETTINGS },
  live: null,
  page: 'Today',
  mock: !isElectron,
  previewThemeId: null,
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
}
