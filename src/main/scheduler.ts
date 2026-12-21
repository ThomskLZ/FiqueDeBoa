// Agendador de pausas. Conta só tempo de uso ATIVO; ausência zera a contagem das pausas.
// "Tempo de PC" (continuous) é diferente: é o total do dia, avisa de hora em hora e só zera quando o dia vira.
// No modo game nenhuma pausa aparece (o limite do jogo fica em limits.ts).
// Quando uma pausa vence, ela entra na fila do diretor, que escolhe a hora e o jeito de avisar.
import { onLive } from './tracker'
import { getSettings } from './settings'
import { showNotice } from './notices'
import { BASE_LEVEL, cancel, decideLevel, enqueue, headsUp, isQueued, recordResult, showNow, type QueueItem } from './director'
import { isFocusing } from './focus'
import { clock, fmtDur } from './format'
import type { BreakKind, LiveStatus, Notice, NoticeLevel, NoticeResult } from '../shared/types'

const TIMED: BreakKind[] = ['eyes', 'micro', 'long']
const PRIORITY: Record<BreakKind, number> = { long: 60, continuous: 50, micro: 30, eyes: 20 }
const SNOOZE_MS = 5 * 60_000

const accum: Record<BreakKind, number> = { eyes: 0, micro: 0, long: 0, continuous: 0 }
let lastTick = 0
let afkStart: number | null = null
let lastTodayMs = 0
let nextContinuousMs = 0
let wasGaming = false
/** Segundos antes da pausa longa em que um toque discreto avisa que ela vem. */
const SOON_SEC = [30, 10]
/** Quantos desses avisos já saíram para a próxima pausa longa. */
let soonStage = 0

const key = (kind: BreakKind): string => `break:${kind}`

function makeNotice(kind: BreakKind, level: NoticeLevel, sessionMs: number, test = false): Omit<Notice, 'id'> {
  const rule = getSettings().breaks[kind]
  return {
    kind,
    level,
    durationSec: rule.durationSec || (kind === 'long' ? 300 : 20),
    vars: { tempo: fmtDur(Math.max(kind === 'continuous' ? lastTodayMs : sessionMs, 60_000)), hora: clock(Date.now()) },
    test
  }
}

function applyResult(kind: BreakKind, result: NoticeResult): void {
  const every = getSettings().breaks[kind].everyMin * 60_000
  if (result === 'snooze') {
    if (kind === 'continuous') nextContinuousMs = lastTodayMs + SNOOZE_MS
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
    noCooldown: kind === 'long' && soonStage > 0,
    build: () => makeNotice(kind, decideLevel(kind), lastTodayMs),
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

  // Tempo de PC do dia: avisa a cada `every` (1 h, 2 h, 3 h…). Dia novo (total caiu) recomeça as marcas.
  const every = rules.continuous.everyMin * 60_000
  const nextMark = (): number => (Math.floor(live.todayMs / every) + 1) * every
  if (live.todayMs < lastTodayMs || nextContinuousMs === 0) nextContinuousMs = nextMark()
  lastTodayMs = live.todayMs
  // Passou do limite do dia: quem avisa agora é a tela do limite (limits.ts).
  const s = getSettings()
  const overLimit = s.dayLimit.enabled && live.todayMs >= s.dayLimit.hours * 3_600_000

  // Modo game: nada de pausa no meio do jogo. Ao sair do jogo, vista e postura recomeçam do zero.
  const gaming = s.game.enabled && live.gaming
  if (gaming) {
    for (const k of ['eyes', 'micro', 'long', 'continuous'] as BreakKind[]) cancel(key(k))
    if (live.todayMs >= nextContinuousMs) nextContinuousMs = nextMark()
    wasGaming = true
    return
  }
  if (wasGaming) {
    wasGaming = false
    accum.eyes = 0
    accum.micro = 0
  }

  // Enquanto o aviso de um tipo espera ou está na tela, esse tipo não acumula.
  for (const k of TIMED) if (rules[k].enabled && !isQueued(key(k))) accum[k] += dt

  warnBeforeLong(live)
  // Pausa longa chegando em menos de 1 min: as curtas esperam (a longa feita já zera as duas).
  const longSoon = rules.long.enabled && !isFocusing() && accum.long >= rules.long.everyMin * 60_000 - 60_000

  // No modo foco, só a regra 20-20-20 avisa; o resto espera a pausa do foco.
  const focusing = isFocusing()
  for (const k of ['long', 'continuous', 'micro', 'eyes'] as BreakKind[]) {
    if (!rules[k].enabled || isQueued(key(k)) || (focusing && k !== 'eyes')) continue
    if (longSoon && (k === 'eyes' || k === 'micro')) continue
    const due = k === 'continuous' ? live.todayMs >= nextContinuousMs : accum[k] >= rules[k].everyMin * 60_000
    if (!due) continue
    if (k === 'continuous') {
      nextContinuousMs = nextMark()
      if (overLimit) continue
    }
    enqueue(item(k))
  }
}

/** "Pausa longa em 30 s" e de novo em 10 s, só quando ela vem em tela cheia. */
function warnBeforeLong(live: LiveStatus): void {
  const s = getSettings()
  const rule = s.breaks.long
  const leftSec = Math.ceil((rule.everyMin * 60_000 - accum.long) / 1000)
  if (leftSec > SOON_SEC[0]) soonStage = 0
  if (!s.warnBeforeLong || !rule.enabled || isFocusing() || isQueued(key('long')) || leftSec <= 0) return
  const stage = SOON_SEC.filter((sec) => leftSec <= sec).length
  if (stage <= soonStage || decideLevel('long') !== 'overlay') return
  const shown = headsUp(live, soonNotice(leftSec), (r) => {
    if (r === 'snooze') applyResult('long', 'snooze')
  })
  if (shown) soonStage = stage
}

function soonNotice(leftSec: number): Omit<Notice, 'id'> {
  return { kind: 'long', level: 'toast', durationSec: leftSec, vars: { fase: 'soon', seg: String(leftSec) } }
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
  showNow({ ...item('long'), build: () => makeNotice('long', 'overlay', lastTodayMs) })
}

/** Theme Lab: abre a janela real sem mexer nas contagens. */
export function testBreak(kind: BreakKind, sessionMs: number, level?: NoticeLevel): void {
  showNotice({ ...makeNotice(kind, level ?? BASE_LEVEL[kind], sessionMs, true), id: `test-${Date.now()}` }, () => {})
}
