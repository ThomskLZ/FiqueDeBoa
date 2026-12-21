// Rastreador: olha a janela em foco a cada 1 s e junta tudo em blocos ("heartbeats",
// mesma ideia do ActivityWatch). Ociosidade além do limite vira AFK e não conta.
import { app, powerMonitor } from 'electron'
import { basename } from 'node:path'
import { getForeground, isD3DFullscreen, isUserBusy } from './win32'
import { audibleApps, gamepadIdleSec } from './media'
import { usageDayStart } from './day'
import * as db from './db'
import { getSettings } from './settings'
import type { LiveStatus } from '../shared/types'

const TICK_MS = 1000
/** Se dois heartbeats iguais chegam com até este intervalo, viram um bloco só. */
const PULSE_MS = 5000
const FLUSH_MS = 5000

interface OpenSpan {
  id: number
  key: string
  afk: boolean
  start: number
  end: number
  appId: number | null
}


/** Parado assistindo conta até 3 h; depois disso provavelmente dormiu no filme. */
const WATCH_MAX_SEC = 3 * 3600
/** De quanto em quanto tempo olhar o som (só quando ninguém mexe há um tempinho). */
const AUDIO_EVERY_MS = 2000

let lastFgAudio = 0
let lastAudioCheck = 0
let todayMs = 0
let todayStart = 0

/** É jogo? Jogo nunca ganha a exceção do vídeo: parado no jogo é ausente. */
function isGame(exe: string): boolean {
  if (db.categoryOf(exe) === 'jogo') return true
  try {
    return isD3DFullscreen()
  } catch {
    return false
  }
}

/**
 * Ninguém mexe no mouse/teclado/controle, mas o app em foco está tocando som (vídeo, aula, filme).
 * Pausou o vídeo e ficou {limite de ausente} em silêncio: vira ausente, contando desde o silêncio.
 */
function watchingNow(now: number, idleSec: number, exe: string | null, thresholdSec: number): boolean {
  if (!exe || idleSec < 20 || idleSec >= WATCH_MAX_SEC || isGame(exe)) return false
  if (now - lastAudioCheck >= AUDIO_EVERY_MS) {
    lastAudioCheck = now
    const playing = audibleApps()
    if (playing?.has(exe.toLowerCase())) lastFgAudio = now
  }
  return now - lastFgAudio < thresholdSec * 1000
}

let current: OpenSpan | null = null
let lastFlush = 0
let lastTick = 0
let sessionStart: number | null = null
let locked = false
let lockedAt = 0
let timer: NodeJS.Timeout | null = null
let iconTimer: NodeJS.Timeout | null = null
let live: LiveStatus | null = null
const listeners = new Set<(s: LiveStatus) => void>()

export function onLive(cb: (s: LiveStatus) => void): () => void {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

export function getLive(): LiveStatus | null {
  return live
}

export function getTodayMs(): number {
  return todayMs
}

export function getSessionMs(now = Date.now()): number {
  return sessionStart ? now - sessionStart : 0
}

function flush(force = false): void {
  if (!current) return
  const now = Date.now()
  if (force || now - lastFlush >= FLUSH_MS) {
    db.updateSpanEnd(current.id, current.end)
    lastFlush = now
  }
}

function closeCurrent(): void {
  if (!current) return
  flush(true)
  if (process.env.FDB_DEBUG) {
    console.log(`[tracker] fecha bloco #${current.id} ${current.key} ${Math.round((current.end - current.start) / 1000)}s`)
  }
  current = null
}

function open(key: string, appId: number | null, title: string | null, afk: boolean, start: number, end: number): void {
  closeCurrent()
  const id = db.insertSpan(appId, title, afk, start, end)
  current = { id, key, afk, start, end, appId }
  lastFlush = Date.now()
}

function tick(): void {
  const now = Date.now()
  const s = getSettings()

  // PC dormiu sem avisar (ou o processo travou): não estica o bloco por cima do buraco.
  if (lastTick && now - lastTick > 30_000) {
    closeCurrent()
    sessionStart = null
  }
  const prevTick = lastTick || now
  lastTick = now

  // Total do dia: só zera quando o dia vira (de madrugada). Ao abrir o app, retoma do que já está salvo.
  const day = usageDayStart(now)
  if (day !== todayStart) {
    todayStart = day
    todayMs = db.dayStats(day, now).totalActiveMs
  }

  if (s.trackingPaused || locked) {
    closeCurrent()
    publish(now, null, null, null, true, 0)
    return
  }

  // Controle (gamepad) também conta como mexer no PC.
  const idleSec = Math.min(powerMonitor.getSystemIdleTime(), gamepadIdleSec(now))
  const threshold = s.afkThresholdSec
  const fg = getForeground()
  const fgExe = fg?.exePath ? basename(fg.exePath) : null
  const watching = watchingNow(now, idleSec, fgExe, threshold)

  if (idleSec >= threshold && !watching) {
    // AFK retroativo: começou quando parou de mexer ou quando o vídeo parou (o que veio depois).
    const afkStart = Math.max(now - idleSec * 1000, Math.min(lastFgAudio, now))
    if (!current?.afk) {
      if (current) {
        current.end = Math.max(current.start, Math.min(current.end, afkStart))
      }
      open('afk', null, null, true, current ? current.end : afkStart, now)
    } else {
      current.end = now
      flush()
    }
    sessionStart = null
    publish(now, null, null, null, true, idleSec)
    return
  }

  const exePath = fg?.exePath ?? null
  const exe = exePath ? basename(exePath) : 'desconhecido'
  const title = fg?.title ?? ''
  const appId = db.ensureApp(exe, exePath)
  const key = `${appId}|${title}`

  if (current && current.key === key && now - current.end <= PULSE_MS) {
    current.end = now
    flush()
  } else {
    const contiguous = current && now - current.end <= PULSE_MS
    open(key, appId, title, false, contiguous ? current!.end : now, now)
  }
  if (sessionStart === null) sessionStart = current!.start
  todayMs += Math.min(Math.max(now - prevTick, 0), 2 * TICK_MS)

  publish(now, exe, title, appId, false, idleSec, watching && idleSec >= threshold)
}

function publish(now: number, exe: string | null, title: string | null, appId: number | null, afk: boolean, idleSec: number, watching = false): void {
  live = {
    now,
    exe,
    appName: appId ? db.appName(appId) : null,
    title,
    afk,
    idleSec,
    sessionMs: getSessionMs(now),
    busy: safeBusy(),
    todayMs,
    gaming: !afk && !!exe && isGame(exe),
    watching,
    trackingPaused: getSettings().trackingPaused
  }
  for (const cb of listeners) cb(live)
}

function safeBusy(): boolean {
  try {
    return isUserBusy()
  } catch {
    return false
  }
}

async function fillIcons(): Promise<void> {
  for (const a of db.appsWithoutIcon()) {
    try {
      const img = await app.getFileIcon(a.path, { size: 'normal' })
      db.setAppIcon(a.id, img.isEmpty() ? '' : img.toDataURL())
    } catch {
      db.setAppIcon(a.id, '')
    }
  }
}

export function startTracker(): void {
  powerMonitor.on('lock-screen', () => {
    locked = true
    lockedAt = Date.now()
    closeCurrent()
  })
  powerMonitor.on('unlock-screen', () => {
    locked = false
    if (Date.now() - lockedAt >= getSettings().afkThresholdSec * 1000) sessionStart = null
  })
  powerMonitor.on('suspend', () => {
    closeCurrent()
    sessionStart = null
  })
  powerMonitor.on('resume', () => {
    lastTick = Date.now()
  })

  tick()
  timer = setInterval(tick, TICK_MS)
  iconTimer = setInterval(() => void fillIcons(), 30_000)
  setTimeout(() => void fillIcons(), 3000)
}

export function stopTracker(): void {
  if (timer) clearInterval(timer)
  if (iconTimer) clearInterval(iconTimer)
  closeCurrent()
}
