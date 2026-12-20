// Dados de mentira: usados no Theme Lab ("simular dia") e quando a interface roda fora do Electron
// (ex.: abrir o servidor do Vite no navegador para desenhar).
import { DEFAULT_SETTINGS, type FdbApi, type LiveStatus, type Settings, type TodayData, type TimelineSegment, type AppUsage } from '../../../shared/types'

const MOCK_APPS: Omit<AppUsage, 'ms'>[] = [
  { exe: 'code.exe', name: 'VS Code', category: 'produtivo', icon: null },
  { exe: 'chrome.exe', name: 'Chrome', category: 'neutro', icon: null },
  { exe: 'discord.exe', name: 'Discord', category: 'distracao', icon: null },
  { exe: 'godot.exe', name: 'Godot', category: 'produtivo', icon: null },
  { exe: 'blender.exe', name: 'Blender', category: 'produtivo', icon: null },
  { exe: 'spotify.exe', name: 'Spotify', category: 'neutro', icon: null }
]

export function mockToday(now = Date.now()): TodayData {
  const day = new Date(now)
  day.setHours(0, 0, 0, 0)
  const dayStart = day.getTime()
  const H = 3_600_000
  const plan: [number, number, number | 'afk'][] = [
    [9, 10.4, 1],
    [10.4, 10.6, 'afk'],
    [10.6, 12.2, 0],
    [12.2, 13.3, 'afk'],
    [13.3, 14.1, 2],
    [14.1, 16.0, 3],
    [16.0, 16.2, 'afk'],
    [16.2, 17.5, 4],
    [17.5, 18.0, 5],
    [18.0, 19.2, 0]
  ]
  const timeline: TimelineSegment[] = []
  const ms = new Map<string, number>()
  for (const [a, b, idx] of plan) {
    const start = dayStart + a * H
    const end = Math.min(dayStart + b * H, now)
    if (end <= start) break
    if (idx === 'afk') timeline.push({ start, end, exe: null, category: 'afk' })
    else {
      const app = MOCK_APPS[idx]
      timeline.push({ start, end, exe: app.exe, category: app.category })
      ms.set(app.exe, (ms.get(app.exe) ?? 0) + (end - start))
    }
  }
  const apps = MOCK_APPS.filter((a) => ms.has(a.exe))
    .map((a) => ({ ...a, ms: ms.get(a.exe)! }))
    .sort((x, y) => y.ms - x.ms)
  const totalActiveMs = apps.reduce((s, a) => s + a.ms, 0)
  return { dayStart, totalActiveMs, goalMs: 8 * H, sessionMs: 78 * 60_000, apps, timeline }
}

export function mockLive(): LiveStatus {
  return {
    now: Date.now(),
    exe: 'code.exe',
    appName: 'VS Code',
    title: 'FiqueDeBoa — tracker.ts',
    afk: false,
    idleSec: 2,
    sessionMs: 78 * 60_000,
    busy: false,
    trackingPaused: false
  }
}

/** API falsa completa, para rodar a interface no navegador. */
export function createMockApi(): FdbApi {
  let settings: Settings = { ...DEFAULT_SETTINGS }
  const settingsCbs = new Set<(s: Settings) => void>()
  return {
    systemLocale: navigator.language,
    getNotice: async () => null,
    noticeResult: () => {},
    testNotice: () => {},
    setBuddyInteractive: () => {},
    getToday: async () => mockToday(),
    getSettings: async () => settings,
    setSettings: async (patch) => {
      settings = { ...settings, ...patch }
      settingsCbs.forEach((cb) => cb(settings))
      return settings
    },
    debugSpans: async () => [],
    setCategory: async () => {},
    onLive: (cb) => {
      const t = setInterval(() => cb(mockLive()), 1000)
      return () => clearInterval(t)
    },
    onSettings: (cb) => {
      settingsCbs.add(cb)
      return () => settingsCbs.delete(cb)
    },
    window: { minimize: () => {}, close: () => {} }
  }
}
