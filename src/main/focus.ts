// Modo foco (Pomodoro). Nada bloqueia: se um app de distração fica aberto durante o foco,
// o mascote só dá um toque. Durante o foco, as pausas (menos a 20-20-20) esperam a pausa do foco.
import { EventEmitter } from 'node:events'
import { onLive } from './tracker'
import { getSettings } from './settings'
import { cancel, enqueue, isQueued, levelFor } from './director'
import { categoryOf, logEvent } from './db'
import { clock } from './format'
import type { FocusState, LiveStatus } from '../shared/types'

const NUDGE_GAP_MS = 5 * 60_000

let state: FocusState = { phase: 'idle', startedAt: 0, endsAt: 0, cycle: 0 }
const events = new EventEmitter()
let distractSince: number | null = null
let lastNudge = 0
let resetShortBreaks: () => void = () => {}

export function getFocus(): FocusState {
  return state
}

export function isFocusing(): boolean {
  return state.phase === 'focus'
}

export function onFocus(cb: (s: FocusState) => void): void {
  events.on('change', cb)
}

/** O agendador avisa como zerar vista/postura (evita import circular). */
export function setBreakReset(fn: () => void): void {
  resetShortBreaks = fn
}

function set(next: FocusState): void {
  state = next
  events.emit('change', state)
  logEvent('focus', { phase: state.phase, cycle: state.cycle })
}

export function focusStart(now = Date.now()): void {
  const f = getSettings().focus
  cancel((k) => k.startsWith('focus:'))
  distractSince = null
  set({ phase: 'focus', startedAt: now, endsAt: now + f.focusMin * 60_000, cycle: state.phase === 'idle' ? 0 : state.cycle })
}

export function focusStop(): void {
  cancel((k) => k.startsWith('focus:'))
  set({ phase: 'idle', startedAt: 0, endsAt: 0, cycle: 0 })
}

function tick(live: LiveStatus): void {
  const now = live.now
  const f = getSettings().focus

  if (state.phase === 'focus') {
    if (now >= state.endsAt) {
      const cycle = state.cycle + 1
      set({ phase: 'break', startedAt: now, endsAt: now + f.breakMin * 60_000, cycle })
      resetShortBreaks()
      enqueue({
        key: `focus:break:${cycle}`,
        priority: 75,
        expiresAt: now + f.breakMin * 60_000,
        build: () => ({ kind: 'focus', level: 'toast', durationSec: 0, vars: { fase: 'break', min: String(f.breakMin), n: String(cycle) } })
      })
      return
    }
    // Cutucada: app marcado como distração aberto por um tempo.
    const distracting = !live.afk && live.exe && categoryOf(live.exe) === 'distracao'
    if (!distracting || !f.nudge) {
      distractSince = null
      return
    }
    distractSince ??= now
    if (now - distractSince >= f.nudgeAfterSec * 1000 && now - lastNudge >= NUDGE_GAP_MS) {
      lastNudge = now
      const app = live.appName ?? live.exe ?? ''
      const left = Math.max(1, Math.round((state.endsAt - now) / 60_000))
      enqueue({
        key: `focus:nudge:${now}`,
        priority: 55,
        expiresAt: now + 2 * 60_000,
        build: () => ({ kind: 'focus', level: levelFor('buddy'), durationSec: 0, vars: { fase: 'nudge', app, min: String(left) } })
      })
    }
    return
  }

  if (state.phase === 'break' && now >= state.endsAt) {
    const k = `focus:back:${state.cycle}`
    // O "voltar ao foco?" venceu sem resposta: encerra a sequência.
    if (state.endsAt === 0 && !isQueued(k)) {
      focusStop()
      return
    }
    // Uma vez só por pausa: depois de responder, o estado muda.
    if (state.endsAt > 0) {
      const endsAt = state.endsAt
      set({ ...state, endsAt: 0 })
      enqueue({
        key: k,
        priority: 75,
        expiresAt: endsAt + 15 * 60_000,
        build: () => ({ kind: 'focus', level: levelFor('buddy'), durationSec: 0, vars: { fase: 'back', hora: clock(Date.now()) } }),
        onResult: (r) => (r === 'done' ? focusStart() : focusStop())
      })
    }
  }
}

export function startFocus(): void {
  onLive(tick)
}
