// Tipos compartilhados entre o processo principal, o preload e a interface.

export type Category = 'produtivo' | 'neutro' | 'distracao'

export type Locale = 'pt-BR' | 'en'
export type LanguageSetting = 'auto' | Locale

/** Tipos de aviso que o agendador dispara. */
export type NoticeKind = 'eyes' | 'micro' | 'long' | 'continuous'

export interface BreakRule {
  enabled: boolean
  /** A cada quantos minutos de uso ativo. */
  everyMin: number
  /** Duração sugerida da pausa (segundos). */
  durationSec: number
  /** Como avisar. 'auto' = o diretor escolhe, com insistência gradual. */
  style: NoticeStyle
}

export type BreakRules = Record<NoticeKind, BreakRule>

export const DEFAULT_BREAKS: BreakRules = {
  eyes: { enabled: true, everyMin: 20, durationSec: 20, style: 'auto' },
  micro: { enabled: true, everyMin: 45, durationSec: 30, style: 'auto' },
  long: { enabled: true, everyMin: 60, durationSec: 300, style: 'auto' },
  continuous: { enabled: true, everyMin: 90, durationSec: 0, style: 'auto' }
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
  /** Avisos silenciados até este timestamp (ms). 0 = não silenciado. */
  mutedUntil: number
  trackingPaused: boolean
  /** 'auto' = o mascote sugerido pelo tema. */
  mascotId: string
  buddy: BuddySettings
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
  themeId: 'neo-brutal',
  soundOn: true,
  volume: 0.6,
  afkThresholdSec: 180,
  dailyGoalMin: 8 * 60,
  startWithWindows: true,
  mutedUntil: 0,
  trackingPaused: false,
  mascotId: 'auto',
  buddy: { enabled: true, minGapMin: 30 }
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
  trackingPaused: boolean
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

export type NoticeResult = 'done' | 'snooze' | 'dismiss' | 'ignored'

export interface FdbApi {
  /** Idioma do sistema, para o modo "automático". */
  systemLocale: string
  /** Janelas de aviso pedem o aviso que devem mostrar. */
  getNotice(): Promise<Notice | null>
  noticeResult(id: string, result: NoticeResult): void
  testNotice(kind: NoticeKind, level?: NoticeLevel): void
  /** Janela do mascote: true = recebe clique; false = o clique passa para o que está embaixo. */
  setBuddyInteractive(on: boolean): void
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
