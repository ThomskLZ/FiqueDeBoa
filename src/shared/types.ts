// Tipos compartilhados entre o processo principal, o preload e a interface.

export type Category = 'produtivo' | 'neutro' | 'distracao' | 'jogo'
export const CATEGORIES: Category[] = ['produtivo', 'neutro', 'distracao', 'jogo']

export type Locale = 'pt-BR' | 'en'
export type LanguageSetting = 'auto' | Locale

/** Pausas do agendador (contam tempo de uso ativo). */
export type BreakKind = 'eyes' | 'micro' | 'long' | 'continuous'
/** Todo tipo de aviso: pausas + lembretes de horário, foco e limites. */
export type NoticeKind = BreakKind | 'routine' | 'bedtime' | 'calendar' | 'focus' | 'quota' | 'daylimit' | 'game'
export const BREAK_KINDS: BreakKind[] = ['eyes', 'micro', 'long', 'continuous']

export interface BreakRule {
  enabled: boolean
  /** A cada quantos minutos de uso ativo. */
  everyMin: number
  /** Duração sugerida da pausa (segundos). */
  durationSec: number
  /** Como avisar. 'auto' = o diretor escolhe, com insistência gradual. */
  style: NoticeStyle
}

export type BreakRules = Record<BreakKind, BreakRule>

export const DEFAULT_BREAKS: BreakRules = {
  eyes: { enabled: true, everyMin: 20, durationSec: 20, style: 'auto' },
  micro: { enabled: true, everyMin: 45, durationSec: 30, style: 'auto' },
  long: { enabled: true, everyMin: 60, durationSec: 300, style: 'auto' },
  continuous: { enabled: true, everyMin: 60, durationSec: 0, style: 'auto' }
}

export interface Settings {
  language: LanguageSetting
  breaks: BreakRules
  themeId: string
  soundOn: boolean
  volume: number // 0..1
  afkThresholdSec: number
  dailyGoalMin: number
  startWithWindows: boolean
  /** Procurar versões novas no GitHub (nunca baixa sem perguntar). */
  checkUpdates: boolean
  /** Avisos silenciados até este timestamp (ms). 0 = não silenciado. */
  mutedUntil: number
  trackingPaused: boolean
  /** 'auto' = o mascote sugerido pelo tema. */
  mascotId: string
  buddy: BuddySettings
  routines: RoutineBlock[]
  bedtime: BedtimeSettings
  focus: FocusSettings
  dayLimit: DayLimitSettings
  /** Hora em que o dia de uso vira (0–8). O que passa da meia-noite ainda conta no dia anterior. */
  dayTurnHour: number
  /** Toque discreto 30 s e 10 s antes da pausa longa. */
  warnBeforeLong: boolean
  game: GameSettings
  quotas: QuotaRule[]
  calendar: CalendarSettings
}

/** Bloco da rotina. Dias: 0 = domingo ... 6 = sábado. Horários "HH:MM". */
export interface RoutineBlock {
  id: string
  title: string
  days: number[]
  start: string
  end: string
  color?: string
  /** Avisar X minutos antes (0 = não avisa). */
  before: number
  atStart: boolean
  atEnd: boolean
}

export interface BedtimeSettings {
  enabled: boolean
  time: string
  days: number[]
  /** Primeiro aviso X minutos antes. */
  warnMin: number
  /** Depois da hora, lembra de novo a cada X minutos (0 = não repete). */
  repeatMin: number
}

export interface FocusSettings {
  focusMin: number
  breakMin: number
  /** O mascote dá um toque quando um app de distração fica aberto no foco. */
  nudge: boolean
  nudgeAfterSec: number
}

/** Aviso (nunca bloqueio) quando um app ou categoria passa de X minutos no dia. */
export interface QuotaRule {
  id: string
  target: 'app' | 'category'
  /** exe do app ou nome da categoria. */
  key: string
  limitMin: number
  enabled: boolean
}

/** Limite de tempo de PC no dia (soma de tudo). Ao passar, tela cheia de tempos em tempos. Nunca trava. */
export interface DayLimitSettings {
  enabled: boolean
  hours: number
  /** Depois do limite, repete a cada X min (a não ser que você peça "me deixa hoje"). */
  repeatMin: number
}

/** Modo game: sem pausas curtas no meio do jogo; limite próprio só para jogo. */
export interface GameSettings {
  enabled: boolean
  /** Horas de jogo por dia antes do aviso discreto no canto. */
  limitHours: number
  /** Minutos depois do aviso discreto até começar a tela cheia. */
  graceMin: number
  /** Depois disso, tela cheia a cada X min. */
  nagEveryMin: number
}

export interface CalendarSettings {
  enabled: boolean
  /** Credenciais do app OAuth (tipo "Desktop") criadas no Google Cloud. */
  clientId: string
  clientSecret: string
  /** Avisar X minutos antes do evento. */
  leadMin: number
  /** Durante um evento ocupado, as pausas esperam. */
  busyHolds: boolean
}

export type FocusPhase = 'idle' | 'focus' | 'break'
export interface FocusState {
  phase: FocusPhase
  startedAt: number
  endsAt: number
  /** Quantos blocos de foco já foram completados nesta sequência. */
  cycle: number
}

export interface CalendarEvent {
  id: string
  title: string
  start: number
  end: number
  allDay: boolean
  /** Marca o horário como ocupado. */
  busy: boolean
  location?: string
  link?: string
}

export interface CalendarStatus {
  connected: boolean
  /** ical = link secreto colado (jeito fácil); google = login OAuth (avançado). */
  mode?: 'ical' | 'google'
  connecting?: boolean
  email?: string
  error?: string
  lastSync?: number
}

export interface KnownApp {
  exe: string
  name: string
  icon: string | null
  category: Category
}

export interface BuddySettings {
  /** O mascote pode aparecer na tela. */
  enabled: boolean
  /** No automático, no máximo uma aparição a cada X minutos. */
  minGapMin: number
}

export const DEFAULT_SETTINGS: Settings = {
  language: 'auto',
  breaks: DEFAULT_BREAKS,
  themeId: 'papel',
  soundOn: true,
  volume: 0.6,
  afkThresholdSec: 180,
  dailyGoalMin: 8 * 60,
  startWithWindows: true,
  checkUpdates: true,
  mutedUntil: 0,
  trackingPaused: false,
  mascotId: 'auto',
  buddy: { enabled: true, minGapMin: 30 },
  routines: [],
  bedtime: { enabled: false, time: '23:30', days: [0, 1, 2, 3, 4, 5, 6], warnMin: 30, repeatMin: 20 },
  focus: { focusMin: 25, breakMin: 5, nudge: true, nudgeAfterSec: 30 },
  dayLimit: { enabled: true, hours: 6, repeatMin: 30 },
  dayTurnHour: 5,
  warnBeforeLong: true,
  game: { enabled: true, limitHours: 2, graceMin: 30, nagEveryMin: 10 },
  quotas: [],
  calendar: { enabled: false, clientId: '', clientSecret: '', leadMin: 10, busyHolds: true }
}

export interface LiveStatus {
  now: number
  exe: string | null
  appName: string | null
  title: string | null
  afk: boolean
  idleSec: number
  /** Tempo ativo contínuo desde a última pausa real (AFK). */
  sessionMs: number
  /** Jogo, tela cheia ou apresentação: segurar avisos. */
  busy: boolean
  /** Tempo de PC de hoje (soma de tudo, pausas não contam). Só zera quando o dia vira. */
  todayMs: number
  /** Jogando agora (app da categoria Jogo ou jogo em tela cheia). */
  gaming: boolean
  /** Ninguém mexe, mas tem vídeo tocando no app em foco: continua contando. */
  watching: boolean
  trackingPaused: boolean
  /** Próxima pausa (a que vence primeiro) e quanto falta. */
  nextBreak?: { kind: BreakKind; inMs: number } | null
}

export interface AppUsage {
  exe: string
  name: string
  category: Category
  ms: number
  icon: string | null
}

export interface TimelineSegment {
  start: number
  end: number
  exe: string | null
  category: Category | 'afk'
}

export interface TodayData {
  dayStart: number
  totalActiveMs: number
  goalMs: number
  sessionMs: number
  apps: AppUsage[]
  timeline: TimelineSegment[]
}

export interface DebugSpan {
  id: number
  exe: string | null
  title: string | null
  afk: boolean
  start: number
  end: number
}

/** Nível do aviso: canto da tela ou tela cheia (o mascote entra no passo 5). */
/** toast = cartão no canto; buddy = mascote flutuante; overlay = tela cheia. */
export type NoticeLevel = 'toast' | 'buddy' | 'overlay'
export type NoticeStyle = 'auto' | NoticeLevel

export interface Notice {
  id: string
  kind: NoticeKind
  level: NoticeLevel
  durationSec: number
  /** Variáveis para as frases: {tempo}, {hora}... */
  vars: Record<string, string>
  /** Disparado pelo Theme Lab (não conta nas estatísticas). */
  test?: boolean
  /** Na tela cheia com vários monitores, só a janela principal toca som. */
  primary?: boolean
}

/** 'leave-me' = "me deixa em paz hoje": esse tipo de aviso some até o dia virar. */
export type NoticeResult = 'done' | 'snooze' | 'dismiss' | 'ignored' | 'leave-me'

export interface UpdateState {
  status: 'idle' | 'dev' | 'checking' | 'latest' | 'available' | 'downloading' | 'ready' | 'error'
  current: string
  version?: string
  progress?: number
  checkedAt?: number
  error?: string
  /** A pessoa escolheu instalar ao fechar o app. */
  installOnQuit?: boolean
}

/** Tema de fora (pasta em %APPDATA%\FiqueDeBoa\themes). O manifesto é o theme.json como veio. */
export interface ExternalTheme {
  folder: string
  manifest: Record<string, unknown> | null
  hasCss: boolean
  hasJs: boolean
  /** O theme.js exato já foi aceito pela pessoa. */
  trusted: boolean
  /** Muda quando algum arquivo muda (para recarregar). */
  stamp: number
  error?: string
}
export type ThemeImportResult = { ok: true; folder: string } | { ok: false; reason: 'canceled' | 'no-manifest' | 'invalid'; detail?: string }

export interface FdbApi {
  /** Idioma do sistema, para o modo "automático". */
  systemLocale: string
  /** Janelas de aviso pedem o aviso que devem mostrar. */
  getNotice(): Promise<Notice | null>
  noticeResult(id: string, result: NoticeResult): void
  listThemes(): Promise<ExternalTheme[]>
  importTheme(): Promise<ThemeImportResult>
  openThemesFolder(): void
  trustTheme(folder: string): Promise<void>
  onThemesChanged(cb: () => void): () => void
  openInspector(): void
  /** O app pediu para o aviso sair (com animação). */
  onNoticeClose(cb: () => void): () => void
  getUpdate(): Promise<UpdateState>
  checkUpdate(): Promise<UpdateState>
  installUpdate(): void
  downloadUpdate(): void
  installUpdateOnQuit(): void
  onUpdate(cb: (u: UpdateState) => void): () => void
  openExternal(url: string): void
  testNotice(kind: NoticeKind, level?: NoticeLevel): void
  /** Janela do mascote: true = recebe clique; false = o clique passa para o que está embaixo. */
  setBuddyInteractive(on: boolean): void
  knownApps(): Promise<KnownApp[]>
  getFocus(): Promise<FocusState>
  /** Abre a pausa longa agora (como no menu da bandeja). */
  breakNow(): void
  focusStart(): void
  focusStop(): void
  onFocus(cb: (s: FocusState) => void): () => void
  getEvents(): Promise<CalendarEvent[]>
  calendarStatus(): Promise<CalendarStatus>
  calendarConnect(): Promise<CalendarStatus>
  calendarDisconnect(): Promise<CalendarStatus>
  calendarSync(): Promise<CalendarStatus>
  /** Conecta pelo "endereço secreto no formato iCal" da agenda. */
  calendarConnectIcal(url: string): Promise<CalendarStatus>
  onCalendar(cb: (s: { status: CalendarStatus; events: CalendarEvent[] }) => void): () => void
  getToday(): Promise<TodayData>
  getSettings(): Promise<Settings>
  setSettings(patch: Partial<Settings>): Promise<Settings>
  debugSpans(limit: number): Promise<DebugSpan[]>
  setCategory(exe: string, category: Category): Promise<void>
  onLive(cb: (s: LiveStatus) => void): () => void
  onSettings(cb: (s: Settings) => void): () => void
  window: {
    minimize(): void
    close(): void
  }
}
