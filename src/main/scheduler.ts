// Agendador de pausas. Conta só tempo de uso ATIVO; ausência zera a contagem.
// Quando uma pausa vence, ela entra na fila do diretor, que escolhe a hora e o jeito de avisar.
import { onLive } from './tracker'
import { getSettings } from './settings'
import { showNotice } from './notices'
import { BASE_LEVEL, cancel, decideLevel, enqueue, isQueued, recordResult, showNow, type QueueItem } from './director'
import { isFocusing } from './focus'
import { clock, fmtDur } from './format'
import type { BreakKind, LiveStatus, Notice, NoticeLevel, NoticeResult } from '../shared/types'

const TIMED: BreakKind[] = ['eyes', 'micro', 'long']
const PRIORITY: Record<BreakKind, number> = { long: 60, continuous: 50, micro: 30, eyes: 20 }
const SNOOZE_MS = 5 * 60_000

const accum: Record<BreakKind, number> = { eyes: 0, micro: 0, long: 0, continuous: 0 }
let lastTick = 0
let afkStart: number | null = null
let lastSessionMs = 0
let nextContinuousMs = 0

const key = (kind: BreakKind): string => `break:${kind}`

function makeNotice(kind: BreakKind, level: NoticeLevel, sessionMs: number, test = false): Omit<Notice, 'id'> {
  const rule = getSettings().breaks[kind]
  return {
    kind,
    level,
    durationSec: rule.durationSec || (kind === 'long' ? 300 : 20),
    vars: { tempo: fmtDur(Math.max(sessionMs, 60_000)), hora: clock(Date.now()) },
    test
  }
}

function applyResult(kind: BreakKind, result: NoticeResult): void {
  const every = getSettings().breaks[kind].everyMin * 60_000
  if (result === 'snooze') {
    if (kind === 'continuous') nextContinuousMs = lastSessionMs + SNOOZE_MS
    else accum[kind] = Math.max(0, every - SNOOZE_MS)
    return
  }
  if (kind !== 'continuous') accum[kind] = 0
  // Uma pausa longa feita também conta como descanso de vista e postura.
  if (kind === 'long' && result === 'done') resetShortBreaks()
}

/** Zera vista e postura (pausa longa feita, pausa do modo foco). */
export function resetShortBreaks(): void {
  accum.eyes = 0
  accum.micro = 0
  cancel(key('eyes'))
  cancel(key('micro'))
}

function item(kind: BreakKind): QueueItem {
  return {
    key: key(kind),
    priority: PRIORITY[kind],
    isBreak: true,
    build: () => makeNotice(kind, decideLevel(kind), lastSessionMs),
    onResult: (r) => {
      recordResult(kind, r)
      applyResult(kind, r)
    }
  }
}

function tick(live: LiveStatus): void {
  const now = live.now
  const dt = lastTick ? Math.min(now - lastTick, 5000) : 0
  lastTick = now
  const rules = getSettings().breaks

  if (live.trackingPaused) return

  if (live.afk) {
    // Ausência é descanso: zera vista e postura; a pausa longa só se a ausência for longa o bastante.
    if (afkStart === null) afkStart = now - live.idleSec * 1000
    resetShortBreaks()
    if (now - afkStart >= rules.long.durationSec * 1000) {
      accum.long = 0
      cancel(key('long'))
    }
    return
  }
  afkStart = null

  // Sessão contínua (vem do rastreador). Se zerou, recomeça a meta do aviso.
  const every = rules.continuous.everyMin * 60_000
  if (live.sessionMs < lastSessionMs || nextContinuousMs === 0) nextContinuousMs = every
  lastSessionMs = live.sessionMs

  // Enquanto o aviso de um tipo espera ou está na tela, esse tipo não acumula.
  for (const k of TIMED) if (rules[k].enabled && !isQueued(key(k))) accum[k] += dt

  // No modo foco, só a regra 20-20-20 avisa; o resto espera a pausa do foco.
  const focusing = isFocusing()
  for (const k of ['long', 'continuous', 'micro', 'eyes'] as BreakKind[]) {
    if (!rules[k].enabled || isQueued(key(k)) || (focusing && k !== 'eyes')) continue
    const due = k === 'continuous' ? live.sessionMs >= nextContinuousMs : accum[k] >= rules[k].everyMin * 60_000
    if (!due) continue
    if (k === 'continuous') nextContinuousMs += every
    enqueue(item(k))
  }
}

/** A pausa que vence primeiro e quanto falta (para a tela Hoje). */
export function nextBreak(): { kind: BreakKind; inMs: number } | null {
  const rules = getSettings().breaks
  let best: { kind: BreakKind; inMs: number } | null = null
  for (const k of TIMED) {
    if (!rules[k].enabled) continue
    const inMs = isQueued(key(k)) ? 0 : Math.max(0, rules[k].everyMin * 60_000 - accum[k])
    if (!best || inMs < best.inMs) best = { kind: k, inMs }
  }
  return best
}

export function startScheduler(): void {
  onLive(tick)
}

/** Bandeja: "fazer uma pausa agora". */
export function breakNow(): void {
  showNow({ ...item('long'), build: () => makeNotice('long', 'overlay', lastSessionMs) })
}

/** Theme Lab: abre a janela real sem mexer nas contagens. */
export function testBreak(kind: BreakKind, sessionMs: number, level?: NoticeLevel): void {
  showNotice({ ...makeNotice(kind, level ?? BASE_LEVEL[kind], sessionMs, true), id: `test-${Date.now()}` }, () => {})
}
