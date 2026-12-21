// Diretor: decide COMO e QUANDO avisar.
// - Nível: canto da tela, mascote ou tela cheia. Insistência gradual em vez de travar:
//   um aviso no canto que passa sem resposta faz o próximo do mesmo tipo vir com o mascote.
//   "Agora não" é respeitado e zera a insistência.
// - Fila: um aviso por vez, por prioridade. Espera enquanto você está ausente, em jogo/tela
//   cheia ou com os avisos silenciados. Lembretes de horário vencem e são descartados.
import { getLive, onLive } from './tracker'
import { getSettings } from './settings'
import { isShowing, showNotice } from './notices'
import { logEvent } from './db'
import { busyNow } from './calendar'
import type { BreakKind, LiveStatus, Notice, NoticeLevel, NoticeResult } from '../shared/types'

/** Nível padrão de cada pausa no modo automático. */
export const BASE_LEVEL: Record<BreakKind, NoticeLevel> = {
  eyes: 'toast',
  micro: 'toast',
  continuous: 'buddy',
  long: 'overlay'
}

const ignoredInRow: Record<BreakKind, number> = { eyes: 0, micro: 0, long: 0, continuous: 0 }
let lastBuddyAt = 0

export function decideLevel(kind: BreakKind, now = Date.now()): NoticeLevel {
  const s = getSettings()
  const style = s.breaks[kind].style
  if (style !== 'auto') return levelFor(style)

  let level = BASE_LEVEL[kind]
  if (level === 'toast' && ignoredInRow[kind] > 0) level = 'buddy'
  if (level === 'buddy' && now - lastBuddyAt < s.buddy.minGapMin * 60_000) level = 'toast'
  return levelFor(level)
}

/** Respeita o liga/desliga do mascote. */
export function levelFor(preferred: NoticeLevel): NoticeLevel {
  return preferred === 'buddy' && !getSettings().buddy.enabled ? 'toast' : preferred
}

export function recordResult(kind: BreakKind, result: NoticeResult): void {
  ignoredInRow[kind] = result === 'ignored' ? ignoredInRow[kind] + 1 : 0
}

// ---------------------------------------------------------------- fila

/** Intervalo mínimo entre dois avisos seguidos. */
const COOLDOWN_MS = 45_000

export interface QueueItem {
  /** Identifica o aviso: o mesmo key nunca entra duas vezes na fila. */
  key: string
  priority: number
  /** Monta o aviso na hora de mostrar (assim o texto e o nível não ficam velhos). */
  build: () => Omit<Notice, 'id'>
  /** Depois disso o aviso não faz mais sentido e sai da fila sem aparecer. */
  expiresAt?: number
  /** Pausas esperam durante um evento ocupado da agenda. */
  isBreak?: boolean
  /** Aparece mesmo com jogo/vídeo em tela cheia (aviso do modo game). */
  throughBusy?: boolean
  /** Não espera o intervalo entre avisos (a pausa longa já foi anunciada). */
  noCooldown?: boolean
  onResult?: (r: NoticeResult) => void
}

const queue: QueueItem[] = []
let currentKey: string | null = null
let lastShownAt = 0

export function enqueue(item: QueueItem): boolean {
  if (isQueued(item.key)) return false
  queue.push(item)
  pump()
  return true
}

export function isQueued(key: string): boolean {
  return currentKey === key || queue.some((q) => q.key === key)
}

export function cancel(pred: string | ((key: string) => boolean)): void {
  const match = typeof pred === 'string' ? (k: string) => k === pred : pred
  for (let i = queue.length - 1; i >= 0; i--) if (match(queue[i].key)) queue.splice(i, 1)
}

function present(live: LiveStatus | null, item?: QueueItem): boolean {
  if (!live) return true
  if (live.busy && !item?.throughBusy) return false
  // Com o rastreamento pausado não dá para saber se você está aí: considera presente.
  return !live.afk || live.trackingPaused
}

function show(item: QueueItem, now: number): void {
  const notice: Notice = { ...item.build(), id: `${item.key}-${now}` }
  currentKey = item.key
  lastShownAt = now
  if (notice.level === 'buddy') lastBuddyAt = now
  showNotice(notice, (result) => {
    if (currentKey === item.key) currentKey = null
    logEvent(`notice:${notice.kind}`, { key: item.key, result, level: notice.level })
    item.onResult?.(result)
  })
}

export function pump(live: LiveStatus | null = getLive(), now = Date.now()): void {
  for (let i = queue.length - 1; i >= 0; i--) {
    const q = queue[i]
    if (q.expiresAt && now > q.expiresAt) {
      queue.splice(i, 1)
      logEvent('notice:expired', { key: q.key })
    }
  }
  if (!queue.length || isShowing()) return
  const s = getSettings()
  if (s.mutedUntil > now) return
  const cooling = now - lastShownAt < COOLDOWN_MS

  const holdBreaks = s.calendar.busyHolds && busyNow(now)
  const next = queue
    .filter((q) => (!cooling || q.noCooldown) && present(live, q) && !(q.isBreak && holdBreaks))
    .sort((a, b) => b.priority - a.priority)[0]
  if (!next) return
  queue.splice(queue.indexOf(next), 1)
  show(next, now)
}

/** Aviso rápido antes da pausa: só aparece se der para mostrar agora, e não mexe na fila. */
export function headsUp(live: LiveStatus, notice: Omit<Notice, 'id'>, onResult: (r: NoticeResult) => void): boolean {
  const s = getSettings()
  if (isShowing() || s.mutedUntil > live.now || !present(live) || (s.calendar.busyHolds && busyNow(live.now))) return false
  showNotice({ ...notice, id: `soon-${live.now}` }, onResult)
  return true
}

/** Mostra já, furando a fila (ex.: "fazer uma pausa agora" na bandeja). */
export function showNow(item: QueueItem): void {
  cancel(item.key)
  show(item, Date.now())
}

export function startDirector(): void {
  onLive((live) => pump(live, live.now))
}
