// Limites do dia, que só avisam (nunca travam):
// - Tempo de PC do dia passou do limite → tela cheia "chega, vai viver", repetindo de tempos em tempos.
// - Modo game: passou do limite de jogo → aviso discreto no canto (aparece por cima do jogo);
//   meia hora depois, se continua jogando, tela cheia a cada X min.
// Em qualquer um, "me deixa hoje" desliga esse aviso até o dia virar.
import { onLive } from './tracker'
import { getSettings } from './settings'
import { cancel, enqueue, isQueued, levelFor } from './director'
import { usageSince } from './db'
import { fmtDur } from './format'
import { usageDayStart } from './day'
import type { LiveStatus, NoticeResult } from '../shared/types'

const DAY_KEY = 'limit:day'
const GAME_WARN_KEY = 'limit:game-warn'
const GAME_NAG_KEY = 'limit:game-nag'

let day = 0
let nextDayLimitAt = 0
let leftAloneDay = false
let gameMs = 0
let gameWarnedAt = 0
let nextNagAt = 0
let leftAloneGame = false
let lastTick = 0

function newDay(now: number): void {
  day = usageDayStart(now)
  nextDayLimitAt = 0
  leftAloneDay = false
  gameWarnedAt = 0
  nextNagAt = 0
  leftAloneGame = false
  // Ao abrir o app no meio do dia, retoma o tempo de jogo que já foi salvo.
  gameMs = usageSince(day, now).byCat.get('jogo') ?? 0
}

function tick(live: LiveStatus): void {
  const now = live.now
  const dt = lastTick ? Math.min(Math.max(now - lastTick, 0), 5000) : 0
  lastTick = now
  if (usageDayStart(now) !== day) newDay(now)
  if (live.trackingPaused || live.afk) return
  const s = getSettings()

  // ---------------------------------------------------------- modo game
  const gaming = s.game.enabled && live.gaming
  if (gaming) gameMs += dt
  if (gaming && !leftAloneGame && gameMs >= s.game.limitHours * 3_600_000) {
    if (!gameWarnedAt) {
      gameWarnedAt = now
      nextNagAt = now + s.game.graceMin * 60_000
      enqueue({
        key: GAME_WARN_KEY,
        priority: 80,
        throughBusy: true,
        build: () => ({ kind: 'game', level: 'toast', durationSec: 0, vars: { fase: 'warn', tempo: fmtDur(gameMs) } }),
        onResult: onGameResult
      })
    } else if (now >= nextNagAt && !isQueued(GAME_NAG_KEY)) {
      nextNagAt = now + s.game.nagEveryMin * 60_000
      enqueue({
        key: GAME_NAG_KEY,
        priority: 90,
        throughBusy: true,
        build: () => ({ kind: 'game', level: 'overlay', durationSec: 0, vars: { fase: 'nag', tempo: fmtDur(gameMs) } }),
        onResult: onGameResult
      })
    }
  }
  if (!gaming) cancel((k) => k === GAME_WARN_KEY || k === GAME_NAG_KEY)

  // ---------------------------------------------------------- limite do dia
  // Jogando, quem manda é o modo game; o limite do dia espera você sair do jogo.
  if (!s.dayLimit.enabled || leftAloneDay || gaming) return
  if (live.todayMs < s.dayLimit.hours * 3_600_000) return
  if (now < nextDayLimitAt || isQueued(DAY_KEY)) return
  nextDayLimitAt = now + s.dayLimit.repeatMin * 60_000
  enqueue({
    key: DAY_KEY,
    priority: 70,
    build: () => ({ kind: 'daylimit', level: levelFor('overlay'), durationSec: 0, vars: { tempo: fmtDur(live.todayMs), limite: `${s.dayLimit.hours}h` } }),
    onResult: (r: NoticeResult) => {
      if (r === 'leave-me') leftAloneDay = true
      else if (r === 'snooze') nextDayLimitAt = Date.now() + 10 * 60_000
    }
  })
}

function onGameResult(r: NoticeResult): void {
  if (r === 'leave-me') {
    leftAloneGame = true
    cancel((k) => k === GAME_WARN_KEY || k === GAME_NAG_KEY)
  }
}

/** Para a tela Hoje e a bandeja. */
export function gameTodayMs(): number {
  return gameMs
}

export function startLimits(): void {
  onLive(tick)
}
