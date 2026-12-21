// Dados de mentira: usados no Theme Lab ("simular dia") e quando a interface roda fora do Electron
// (ex.: abrir o servidor do Vite no navegador para desenhar).
import {
  DEFAULT_SETTINGS,
  type AppUsage,
  type CalendarEvent,
  type FdbApi,
  type FocusState,
  type LiveStatus,
  type RoutineBlock,
  type Notice,
  type Settings,
  type TimelineSegment,
  type TodayData
} from '../../../shared/types'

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
    trackingPaused: false,
    nextBreak: { kind: 'eyes', inMs: 12 * 60_000 },
    todayMs: 5 * 3_600_000 + 40 * 60_000,
    gaming: false,
    watching: false
  }
}

/** API falsa completa, para rodar a interface no navegador. */
const WEEKDAYS = [1, 2, 3, 4, 5]
const MOCK_ROUTINES: RoutineBlock[] = [
  { id: 'r1', title: 'Estudar', days: WEEKDAYS, start: '09:00', end: '11:00', before: 10, atStart: true, atEnd: true, color: '#7bd957' },
  { id: 'r2', title: 'Almoço', days: [0, 1, 2, 3, 4, 5, 6], start: '12:00', end: '13:00', before: 0, atStart: true, atEnd: false, color: '#ffd43b' },
  { id: 'r3', title: 'Desenhar', days: [1, 3, 5, 6], start: '14:00', end: '16:30', before: 5, atStart: true, atEnd: true, color: '#ff8fb1' },
  { id: 'r4', title: 'Caminhada', days: WEEKDAYS, start: '18:00', end: '18:45', before: 15, atStart: true, atEnd: true, color: '#7cc6ff' }
]

export function mockEvents(now = Date.now()): CalendarEvent[] {
  const d = new Date(now)
  d.setHours(0, 0, 0, 0)
  const at = (h: number): number => d.getTime() + h * 3_600_000
  return [
    { id: 'e1', title: 'Reunião de design', start: at(15), end: at(16), allDay: false, busy: true },
    { id: 'e2', title: 'Call com o cliente', start: at(19.5), end: at(20), allDay: false, busy: true },
    { id: 'e3', title: 'Aniversário da Ana', start: at(24), end: at(48), allDay: true, busy: false },
    { id: 'e4', title: 'Dentista', start: at(48 + 10), end: at(48 + 11), allDay: false, busy: true },
    { id: 'e5', title: 'Aula de inglês', start: at(24 + 18), end: at(24 + 19.5), allDay: false, busy: true }
  ]
}

/** Os prints do README (scripts/prints.cjs) escolhem tema, aviso e idioma por aqui. */
interface Demo {
  settings?: Partial<Settings>
  notice?: Notice
}
const demo = (): Demo => (window as unknown as { __fdbDemo?: Demo }).__fdbDemo ?? {}

export function createMockApi(): FdbApi {
  let settings: Settings = { ...DEFAULT_SETTINGS, routines: MOCK_ROUTINES, bedtime: { ...DEFAULT_SETTINGS.bedtime, enabled: true }, ...demo().settings }
  const settingsCbs = new Set<(s: Settings) => void>()
  let focus: FocusState = { phase: 'idle', startedAt: 0, endsAt: 0, cycle: 0 }
  const focusCbs = new Set<(f: FocusState) => void>()
  const setFocus = (f: FocusState): void => {
    focus = f
    focusCbs.forEach((cb) => cb(f))
  }
  return {
    listThemes: async () => [],
    importTheme: async () => ({ ok: false as const, reason: 'canceled' as const }),
    openThemesFolder: () => {},
    trustTheme: async () => {},
    onThemesChanged: () => () => {},
    openInspector: () => {},
    knownApps: async () => MOCK_APPS.map((a) => ({ exe: a.exe, name: a.name, icon: a.icon, category: a.category })),
    getFocus: async () => focus,
    breakNow: () => {},
    focusStart: () => {
      const now = Date.now()
      setFocus({ phase: 'focus', startedAt: now, endsAt: now + settings.focus.focusMin * 60_000, cycle: 0 })
    },
    focusStop: () => setFocus({ phase: 'idle', startedAt: 0, endsAt: 0, cycle: 0 }),
    onFocus: (cb) => {
      focusCbs.add(cb)
      return () => focusCbs.delete(cb)
    },
    getEvents: async () => mockEvents(),
    calendarStatus: async () => ({ connected: false }),
    calendarConnect: async () => ({ connected: false, error: 'no-client' }),
    calendarDisconnect: async () => ({ connected: false }),
    calendarSync: async () => ({ connected: false }),
    calendarConnectIcal: async (url) =>
      /^https:\/\/calendar\.google\.com\/calendar\/ical\/.+\.ics$/.test(url.trim()) ? { connected: true, mode: 'ical', lastSync: Date.now() } : { connected: false, error: 'bad-ical' },
    onCalendar: () => () => {},
    systemLocale: navigator.language,
    getNotice: async () => demo().notice ?? null,
    noticeResult: () => {},
    onNoticeClose: () => () => {},
    getUpdate: async () => ({ status: 'available', current: '0.5.0', version: '0.6.0', checkedAt: Date.now() }),
    checkUpdate: async () => ({ status: 'latest', current: '0.1.0', checkedAt: Date.now() }),
    installUpdate: () => {},
    downloadUpdate: () => {},
    installUpdateOnQuit: () => {},
    onUpdate: () => () => {},
    openExternal: (url) => void window.open(url, '_blank'),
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
