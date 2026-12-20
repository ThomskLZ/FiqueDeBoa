// Agendador de pausas. Conta só tempo de uso ATIVO; ausência zera a contagem.
// Em jogo / tela cheia / apresentação (presence) e com avisos silenciados, o aviso espera.
import { onLive } from './tracker'
import { getSettings } from './settings'
import { isShowing, showNotice } from './notices'
import { logEvent } from './db'
import { BASE_LEVEL, decideLevel, noticeShown, recordResult } from './director'
import type { LiveStatus, Notice, NoticeKind, NoticeLevel, NoticeResult } from '../shared/types'

const TIMED: NoticeKind[] = ['eyes', 'micro', 'long']
/** Prioridade quando dois vencem juntos. */
const PRIORITY: NoticeKind[] = ['long', 'continuous', 'micro', 'eyes']
/** Intervalo mínimo entre dois avisos. */
const COOLDOWN_MS = 90_000
const SNOOZE_MS = 5 * 60_000

const accum: Record<NoticeKind, number> = { eyes: 0, micro: 0, long: 0, continuous: 0 }
let lastTick = 0
let afkStart: number | null = null
let lastSessionMs = 0
let nextContinuousMs = 0
let lastShownAt = 0

function fmt(ms: number): string {
  const m = Math.floor(ms / 60_000)
  const h = Math.floor(m / 60)
  return h ? `${h}h ${String(m % 60).padStart(2, '0')}m` : `${m}m`
}

function clock(now: number): string {
  const d = new Date(now)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

function makeNotice(kind: NoticeKind, level: NoticeLevel, sessionMs: number, test = false): Notice {
  const rule = getSettings().breaks[kind]
  return {
    id: `${kind}-${Date.now()}`,
    kind,
    level,
    durationSec: rule.durationSec || (kind === 'long' ? 300 : 20),
    vars: { tempo: fmt(Math.max(sessionMs, 60_000)), hora: clock(Date.now()) },
    test
  }
}

function applyResult(kind: NoticeKind, result: NoticeResult): void {
  const every = getSettings().breaks[kind].everyMin * 60_000
  if (result === 'snooze') {
    if (kind === 'continuous') nextContinuousMs = lastSessionMs + SNOOZE_MS
    else accum[kind] = Math.max(0, every - SNOOZE_MS)
    return
  }
  if (kind !== 'continuous') accum[kind] = 0
  // Uma pausa longa feita também conta como descanso de vista e postura.
  if (kind === 'long' && result === 'done') {
    accum.eyes = 0
    accum.micro = 0
  }
}

function fire(kind: NoticeKind, sessionMs: number): void {
  const notice = makeNotice(kind, decideLevel(kind), sessionMs)
  lastShownAt = Date.now()
  noticeShown(notice.level)
  if (kind === 'continuous') nextContinuousMs += getSettings().breaks.continuous.everyMin * 60_000
  showNotice(notice, (result) => {
    logEvent(`notice:${kind}`, { result, level: notice.level })
    recordResult(kind, result)
    applyResult(kind, result)
  })
}

function tick(live: LiveStatus): void {
  const now = live.now
  const dt = lastTick ? Math.min(now - lastTick, 5000) : 0
  lastTick = now
  const s = getSettings()
  const rules = s.breaks

  if (live.trackingPaused) return

  if (live.afk) {
    // Ausência é descanso: zera vista e postura; a pausa longa só se a ausência for longa o bastante.
    if (afkStart === null) afkStart = now - live.idleSec * 1000
    accum.eyes = 0
    accum.micro = 0
    if (now - afkStart >= rules.long.durationSec * 1000) accum.long = 0
    return
  }
  afkStart = null

  // Sessão contínua (vem do rastreador). Se zerou, recomeça a meta do aviso.
  const every = rules.continuous.everyMin * 60_000
  if (live.sessionMs < lastSessionMs || nextContinuousMs === 0) nextContinuousMs = every
  lastSessionMs = live.sessionMs

  if (isShowing()) return
  for (const k of TIMED) if (rules[k].enabled) accum[k] += dt

  const due = PRIORITY.filter((k) => {
    if (!rules[k].enabled) return false
    if (k === 'continuous') return live.sessionMs >= nextContinuousMs
    return accum[k] >= rules[k].everyMin * 60_000
  })
  if (!due.length) return
  if (s.mutedUntil > now || live.busy || now - lastShownAt < COOLDOWN_MS) return
  fire(due[0], live.sessionMs)
}

export function startScheduler(): void {
  onLive(tick)
}

/** Bandeja: "fazer uma pausa agora". */
export function breakNow(sessionMs: number): void {
  fire('long', sessionMs)
}

/** Theme Lab: abre a janela real sem mexer nas contagens. */
export function testNotice(kind: NoticeKind, sessionMs: number, level?: NoticeLevel): void {
  showNotice(makeNotice(kind, level ?? BASE_LEVEL[kind], sessionMs, true), () => {})
}
