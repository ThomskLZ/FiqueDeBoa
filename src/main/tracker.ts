// Rastreador: olha a janela em foco a cada 1 s e junta tudo em blocos ("heartbeats",
// mesma ideia do ActivityWatch). Ociosidade além do limite vira AFK e não conta.
import { app, powerMonitor } from 'electron'
import { basename } from 'node:path'
import { getForeground, isUserBusy } from './win32'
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
const PLAYER_EXE = /^(vlc|mpv|mpc-hc(64)?|mpc-be(64)?|potplayer(mini)?(64)?|wmplayer|video\.ui|microsoft\.media\.player|stremio|plex|netflix|kodi|obs64)\.exe$/i
const VIDEO_TITLE = /youtube|netflix|twitch|prime video|disney\+|max\b|hbo|globoplay|crunchyroll|star\+|apple tv|vimeo|kick\.com|spotify.*v[ií]deo/i

function isWatching(exePath: string, title: string): boolean {
  if (isUserBusy()) return true // tela cheia, jogo, apresentação
  const exe = basename(exePath)
  return PLAYER_EXE.test(exe) || VIDEO_TITLE.test(title)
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
  lastTick = now

  if (s.trackingPaused || locked) {
    closeCurrent()
    publish(now, null, null, null, true, 0)
    return
  }

  const idleSec = powerMonitor.getSystemIdleTime()
  const threshold = s.afkThresholdSec
  const fg = getForeground()

  // Vendo vídeo/filme ou jogando em tela cheia: sem mexer no mouse, mas não saiu do PC.
  // Até WATCH_MAX_SEC parado continua contando; depois disso (dormiu no filme) vira ausente.
  const watching = idleSec >= threshold && idleSec < WATCH_MAX_SEC && isWatching(fg?.exePath ?? '', fg?.title ?? '')

  if (idleSec >= threshold && !watching) {
    // AFK retroativo: a ociosidade começou idleSec atrás.
    const afkStart = now - idleSec * 1000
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

  publish(now, exe, title, appId, false, idleSec)
}

function publish(now: number, exe: string | null, title: string | null, appId: number | null, afk: boolean, idleSec: number): void {
  live = {
    now,
    exe,
    appName: appId ? db.appName(appId) : null,
    title,
    afk,
    idleSec,
    sessionMs: getSessionMs(now),
    busy: safeBusy(),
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
