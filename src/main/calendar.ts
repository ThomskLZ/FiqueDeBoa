// Google Agenda, só leitura. Dois jeitos de conectar:
// - fácil: o "endereço secreto no formato iCal" da agenda (um link colado; sem conta de desenvolvedor);
// - avançado: OAuth de app desktop (navegador do sistema + retorno em 127.0.0.1 + PKCE).
// O link secreto e o token ficam criptografados pelo Windows (safeStorage).
import { app, safeStorage, shell } from 'electron'
import { createServer, type Server } from 'node:http'
import { createHash, randomBytes } from 'node:crypto'
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { EventEmitter } from 'node:events'
import ical, { type VEvent } from 'node-ical'
import { getSettings, updateSettings } from './settings'
import { logEvent } from './db'
import { startOfDay } from './format'
import type { CalendarEvent, CalendarStatus } from '../shared/types'

const SCOPE = 'https://www.googleapis.com/auth/calendar.readonly'
const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth'
const TOKEN_URL = 'https://oauth2.googleapis.com/token'
const API = 'https://www.googleapis.com/calendar/v3'
const SYNC_MS = 5 * 60_000
const CONNECT_TIMEOUT_MS = 5 * 60_000

const tokenFile = (): string => join(app.getPath('userData'), 'google-token.bin')
const icalFile = (): string => join(app.getPath('userData'), 'google-ical.bin')
const cacheFile = (): string => join(app.getPath('userData'), 'calendar-cache.json')

let status: CalendarStatus = { connected: false }
let events: CalendarEvent[] = []
let access: { token: string; exp: number } | null = null
let pendingServer: Server | null = null
export const calendarEvents = new EventEmitter()

function emit(): void {
  calendarEvents.emit('update', { status, events })
}

const b64url = (buf: Buffer): string => buf.toString('base64url')

// ------------------------------------------------------------ token guardado

function saveRefresh(token: string): void {
  const data = safeStorage.isEncryptionAvailable() ? safeStorage.encryptString(token) : Buffer.from(`plain:${token}`)
  writeFileSync(tokenFile(), data)
}

function saveSecret(file: string, value: string): void {
  writeFileSync(file, safeStorage.isEncryptionAvailable() ? safeStorage.encryptString(value) : Buffer.from(`plain:${value}`))
}

function loadSecret(file: string): string | null {
  try {
    const buf = readFileSync(file)
    if (buf.subarray(0, 6).toString() === 'plain:') return buf.subarray(6).toString()
    return safeStorage.decryptString(buf)
  } catch {
    return null
  }
}

function loadRefresh(): string | null {
  try {
    const buf = readFileSync(tokenFile())
    if (buf.subarray(0, 6).toString() === 'plain:') return buf.subarray(6).toString()
    return safeStorage.decryptString(buf)
  } catch {
    return null
  }
}

async function postForm(url: string, body: Record<string, string>): Promise<Record<string, unknown>> {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(body) })
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>
  if (!res.ok) throw new Error(String(json.error_description ?? json.error ?? `HTTP ${res.status}`))
  return json
}

async function accessToken(): Promise<string> {
  if (access && access.exp > Date.now() + 60_000) return access.token
  const refresh = loadRefresh()
  if (!refresh) throw new Error('not-connected')
  const { clientId, clientSecret } = getSettings().calendar
  const json = await postForm(TOKEN_URL, {
    client_id: clientId,
    ...(clientSecret ? { client_secret: clientSecret } : {}),
    refresh_token: refresh,
    grant_type: 'refresh_token'
  })
  access = { token: String(json.access_token), exp: Date.now() + Number(json.expires_in ?? 3600) * 1000 }
  return access.token
}

async function api<T>(path: string): Promise<T> {
  const res = await fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${await accessToken()}` } })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return (await res.json()) as T
}

// ------------------------------------------------------------ conectar

const DONE_PAGE = (ok: boolean): string => `<!doctype html><meta charset="utf-8"><title>FiqueDeBoa</title>
<body style="font-family:system-ui;display:grid;place-items:center;height:100vh;margin:0;background:#fff4e0">
<div style="text-align:center"><h1>${ok ? 'Pronto! / Done!' : 'Não deu certo / Something went wrong'}</h1>
<p>${ok ? 'Pode fechar esta aba e voltar para o FiqueDeBoa. / You can close this tab.' : 'Volte para o FiqueDeBoa e tente de novo. / Go back and try again.'}</p></div>`

export async function connect(): Promise<CalendarStatus> {
  const { clientId, clientSecret } = getSettings().calendar
  if (!clientId.trim()) {
    status = { connected: false, error: 'no-client' }
    emit()
    return status
  }
  pendingServer?.close()

  const verifier = b64url(randomBytes(48))
  const challenge = b64url(createHash('sha256').update(verifier).digest())
  const state = b64url(randomBytes(16))
  const server = createServer()
  pendingServer = server
  await new Promise<void>((res) => server.listen(0, '127.0.0.1', () => res()))
  const port = (server.address() as { port: number }).port
  const redirect = `http://127.0.0.1:${port}`

  const url = new URL(AUTH_URL)
  url.search = new URLSearchParams({
    client_id: clientId.trim(),
    redirect_uri: redirect,
    response_type: 'code',
    scope: SCOPE,
    code_challenge: challenge,
    code_challenge_method: 'S256',
    access_type: 'offline',
    prompt: 'consent',
    state
  }).toString()

  status = { connected: false, connecting: true }
  emit()

  try {
    const code = await new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('timeout')), CONNECT_TIMEOUT_MS)
      server.on('request', (req, res) => {
        const u = new URL(req.url ?? '/', redirect)
        if (u.searchParams.get('state') !== state) {
          res.writeHead(404).end()
          return
        }
        const c = u.searchParams.get('code')
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(DONE_PAGE(!!c))
        clearTimeout(timer)
        if (c) resolve(c)
        else reject(new Error(u.searchParams.get('error') ?? 'denied'))
      })
      void shell.openExternal(url.toString())
    })
    const json = await postForm(TOKEN_URL, {
      client_id: clientId.trim(),
      ...(clientSecret.trim() ? { client_secret: clientSecret.trim() } : {}),
      code,
      code_verifier: verifier,
      redirect_uri: redirect,
      grant_type: 'authorization_code'
    })
    if (!json.refresh_token) throw new Error('no-refresh-token')
    saveRefresh(String(json.refresh_token))
    access = { token: String(json.access_token), exp: Date.now() + Number(json.expires_in ?? 3600) * 1000 }
    const primary = await api<{ id: string }>('/calendars/primary')
    updateSettings({ calendar: { ...getSettings().calendar, enabled: true } })
    rmSync(icalFile(), { force: true })
    status = { connected: true, mode: 'google', email: primary.id }
    logEvent('calendar:connected')
    await sync()
  } catch (e) {
    status = { connected: false, error: e instanceof Error ? e.message : String(e) }
    logEvent('calendar:error', { error: status.error })
  } finally {
    server.close()
    if (pendingServer === server) pendingServer = null
  }
  emit()
  return status
}

export async function disconnect(): Promise<CalendarStatus> {
  const refresh = loadRefresh()
  if (refresh) void postForm('https://oauth2.googleapis.com/revoke', { token: refresh }).catch(() => {})
  rmSync(tokenFile(), { force: true })
  rmSync(icalFile(), { force: true })
  rmSync(cacheFile(), { force: true })
  access = null
  events = []
  status = { connected: false }
  updateSettings({ calendar: { ...getSettings().calendar, enabled: false } })
  emit()
  return status
}

// ------------------------------------------------------------ sincronizar

interface GEvent {
  id: string
  status?: string
  summary?: string
  location?: string
  hangoutLink?: string
  htmlLink?: string
  transparency?: string
  start?: { dateTime?: string; date?: string }
  end?: { dateTime?: string; date?: string }
  attendees?: { self?: boolean; responseStatus?: string }[]
}

function parse(e: GEvent): CalendarEvent | null {
  if (e.status === 'cancelled') return null
  if (e.attendees?.some((a) => a.self && a.responseStatus === 'declined')) return null
  const allDay = !e.start?.dateTime
  const start = new Date(e.start?.dateTime ?? `${e.start?.date}T00:00:00`).getTime()
  const end = new Date(e.end?.dateTime ?? `${e.end?.date}T00:00:00`).getTime()
  if (!Number.isFinite(start) || !Number.isFinite(end)) return null
  return {
    id: e.id,
    title: e.summary?.trim() || '(sem título)',
    start,
    end,
    allDay,
    busy: !allDay && e.transparency !== 'transparent',
    location: e.location,
    link: e.hangoutLink ?? e.htmlLink
  }
}

// ------------------------------------------------------------ jeito fácil: link iCal

const ICAL_RE = /^https:\/\/calendar\.google\.com\/calendar\/ical\/[^/\s]+\/[^/\s]+\/basic\.ics$/

const text = (v: unknown): string => (typeof v === 'string' ? v : v && typeof v === 'object' && 'val' in v ? String((v as { val: unknown }).val) : '')

/** A Rotina mostra a semana: busca de segunda desta semana até o fim da próxima. */
const RANGE_MS = 14 * 86_400_000
function weekStart(): number {
  const d = new Date(startOfDay())
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return d.getTime()
}

async function fetchIcal(url: string): Promise<CalendarEvent[]> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(res.status === 404 ? 'ical-404' : `HTTP ${res.status}`)
  const data = ical.sync.parseICS(await res.text())
  const from = new Date(weekStart())
  const to = new Date(from.getTime() + RANGE_MS)
  const out: CalendarEvent[] = []
  for (const item of Object.values(data)) {
    if (!item || item.type !== 'VEVENT') continue
    const ev = item as VEvent
    if (text(ev.status).toUpperCase() === 'CANCELLED') continue
    const instances = ev.rrule
      ? ical.expandRecurringEvent(ev, { from, to, expandOngoing: true })
      : [{ start: ev.start, end: ev.end ?? ev.start, summary: ev.summary, isFullDay: ev.datetype === 'date' }]
    for (const inst of instances) {
      const start = new Date(inst.start).getTime()
      const end = new Date(inst.end ?? inst.start).getTime()
      if (!Number.isFinite(start) || end < from.getTime() || start > to.getTime()) continue
      const allDay = !!inst.isFullDay
      out.push({
        id: `${ev.uid}-${start}`,
        title: text(inst.summary).trim() || '(sem título)',
        start,
        end,
        allDay,
        busy: !allDay && text(ev.transparency).toUpperCase() !== 'TRANSPARENT',
        location: text(ev.location) || undefined
      })
    }
  }
  return out.sort((a, b) => a.start - b.start)
}

export async function connectIcal(raw: string): Promise<CalendarStatus> {
  const url = raw.trim().replace(/^webcal:\/\//, 'https://')
  if (!ICAL_RE.test(url)) {
    status = { connected: false, error: url.includes('/public/') ? 'ical-public' : 'bad-ical' }
    emit()
    return status
  }
  try {
    events = await fetchIcal(url)
  } catch (e) {
    status = { connected: false, error: e instanceof Error ? e.message : String(e) }
    emit()
    return status
  }
  saveSecret(icalFile(), url)
  rmSync(tokenFile(), { force: true })
  writeFileSync(cacheFile(), JSON.stringify(events))
  status = { connected: true, mode: 'ical', lastSync: Date.now() }
  updateSettings({ calendar: { ...getSettings().calendar, enabled: true } })
  logEvent('calendar:ical-connected')
  emit()
  return status
}

export async function sync(): Promise<CalendarStatus> {
  const icalUrl = loadSecret(icalFile())
  if (icalUrl) {
    try {
      events = await fetchIcal(icalUrl)
      writeFileSync(cacheFile(), JSON.stringify(events))
      status = { ...status, connected: true, mode: 'ical', error: undefined, lastSync: Date.now() }
    } catch (e) {
      status = { ...status, error: e instanceof Error ? e.message : String(e) }
    }
    emit()
    return status
  }
  if (!loadRefresh()) return status
  try {
    const from = weekStart()
    const params = new URLSearchParams({
      timeMin: new Date(from).toISOString(),
      timeMax: new Date(from + RANGE_MS).toISOString(),
      singleEvents: 'true',
      orderBy: 'startTime',
      maxResults: '250'
    })
    const data = await api<{ items?: GEvent[] }>(`/calendars/primary/events?${params}`)
    events = (data.items ?? []).map(parse).filter((e): e is CalendarEvent => !!e)
    writeFileSync(cacheFile(), JSON.stringify(events))
    status = { ...status, connected: true, error: undefined, lastSync: Date.now() }
  } catch (e) {
    status = { ...status, error: e instanceof Error ? e.message : String(e) }
  }
  emit()
  return status
}

export function getEvents(): CalendarEvent[] {
  return events
}

export function getStatus(): CalendarStatus {
  return status
}

/** Há um evento ocupado acontecendo agora? (as pausas esperam) */
export function busyNow(now = Date.now()): boolean {
  return events.some((e) => e.busy && e.start <= now && e.end > now)
}

export function startCalendar(): void {
  if (existsSync(tokenFile()) || existsSync(icalFile())) {
    status = { connected: true, mode: existsSync(icalFile()) ? 'ical' : 'google' }
    try {
      events = JSON.parse(readFileSync(cacheFile(), 'utf8')) as CalendarEvent[]
    } catch {
      events = []
    }
    void sync()
  }
  setInterval(() => void sync(), SYNC_MS)
}
