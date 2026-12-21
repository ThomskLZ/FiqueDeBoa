// Lembretes de horário: blocos da rotina, hora de dormir, eventos da agenda e limites por app.
// Tudo vira aviso na fila do diretor. Nada bloqueia nada.
import { getSettings } from './settings'
import { enqueue, levelFor } from './director'
import { getEvents } from './calendar'
import { usageSince } from './db'
import { usageDayStart } from './day'
import { atTime, clock, dateKey, fmtDur, startOfDay } from './format'
import type { Notice, NoticeLevel, RoutineBlock } from '../shared/types'

const CHECK_MS = 15_000
const DAY = 86_400_000
const fired = new Set<string>()
let firedDay = ''
let lastQuotaCheck = 0

type Build = () => Omit<Notice, 'id'>

/** Dispara uma vez, se agora estiver na janela [at, until). */
function once(key: string, at: number, until: number, now: number, priority: number, build: Build): void {
  if (now < at || now >= until || fired.has(key)) return
  fired.add(key)
  enqueue({ key, priority, expiresAt: until, build })
}

function notice(kind: Notice['kind'], level: NoticeLevel, vars: Record<string, string>, durationSec = 0): Build {
  return () => ({ kind, level: levelFor(level), durationSec, vars })
}

// ------------------------------------------------------------ rotina

function blockTimes(b: RoutineBlock, dayStart: number): { start: number; end: number } {
  const start = atTime(dayStart, b.start)
  let end = atTime(dayStart, b.end)
  if (end <= start) end += DAY // passa da meia-noite
  return { start, end }
}

function checkRoutines(now: number): void {
  const today = startOfDay(now)
  const blocks = getSettings().routines
  // Hoje e ontem (um bloco de ontem pode terminar depois da meia-noite).
  for (const dayStart of [today, today - DAY]) {
    const weekday = new Date(dayStart).getDay()
    const todays = blocks.filter((b) => b.days.includes(weekday)).map((b) => ({ b, ...blockTimes(b, dayStart) }))
    const dk = dateKey(dayStart)
    for (const { b, start, end } of todays) {
      const base = `routine:${b.id}:${dk}`
      if (b.before > 0) {
        once(`${base}:before`, start - b.before * 60_000, start, now, 40, notice('routine', 'toast', { fase: 'before', bloco: b.title, min: String(b.before), hora: clock(start) }))
      }
      if (b.atStart) {
        once(`${base}:start`, start, Math.min(end, start + 10 * 60_000), now, 70, notice('routine', 'toast', { fase: 'start', bloco: b.title, hora: clock(start), fim: clock(end) }))
      }
      if (b.atEnd) {
        const next = todays.filter((o) => o.b.id !== b.id && o.start >= end - 60_000).sort((x, y) => x.start - y.start)[0]
        once(
          `${base}:end`,
          end,
          end + 10 * 60_000,
          now,
          70,
          notice('routine', 'buddy', { fase: 'end', bloco: b.title, proximo: next?.b.title ?? '', hora: next ? clock(next.start) : '' })
        )
      }
    }
  }
}

// ------------------------------------------------------------ hora de dormir

function checkBedtime(now: number): void {
  const bed = getSettings().bedtime
  if (!bed.enabled) return
  const today = startOfDay(now)
  // A "noite" começa num dia; horários antes das 5h contam como madrugada dessa noite.
  for (const night of [today, today - DAY]) {
    if (!bed.days.includes(new Date(night).getDay())) continue
    let t = atTime(night, bed.time)
    if (new Date(t).getHours() < 5) t += DAY
    const base = `bed:${dateKey(night)}`
    const vars = { hora: clock(t) }
    if (bed.warnMin > 0) once(`${base}:warn`, t - bed.warnMin * 60_000, t, now, 45, notice('bedtime', 'toast', { ...vars, fase: 'soon', min: String(bed.warnMin) }))
    if (bed.warnMin > 10) once(`${base}:warn10`, t - 10 * 60_000, t, now, 46, notice('bedtime', 'buddy', { ...vars, fase: 'soon', min: '10' }))
    once(`${base}:now`, t, t + 30 * 60_000, now, 85, notice('bedtime', 'overlay', { ...vars, fase: 'now' }))
    if (bed.repeatMin > 0) {
      const step = bed.repeatMin * 60_000
      const n = Math.floor((now - t) / step)
      // Lembra de novo por até 3 horas depois da hora.
      if (n >= 1 && n * step <= 3 * 3_600_000) {
        once(`${base}:r${n}`, t + n * step, t + (n + 1) * step, now, 80, notice('bedtime', 'buddy', { ...vars, fase: 'late', agora: clock(now) }))
      }
    }
  }
}

// ------------------------------------------------------------ agenda

function checkCalendar(now: number): void {
  const lead = getSettings().calendar.leadMin * 60_000
  for (const e of getEvents()) {
    if (e.allDay || e.start <= now - 60_000) continue
    const key = `cal:${e.id}:${e.start}`
    once(key, e.start - lead, e.start + 60_000, now, 90, () => ({
      kind: 'calendar',
      level: levelFor('buddy'),
      durationSec: 0,
      vars: { evento: e.title, hora: clock(e.start), min: String(Math.max(0, Math.round((e.start - Date.now()) / 60_000))), link: e.link ?? '' }
    }))
  }
}

// ------------------------------------------------------------ limites por app

const QUOTA_REPEAT_MS = 30 * 60_000

function checkQuotas(now: number): void {
  if (now - lastQuotaCheck < 60_000) return
  lastQuotaCheck = now
  const rules = getSettings().quotas.filter((q) => q.enabled && q.limitMin > 0)
  if (!rules.length) return
  const today = usageDayStart(now)
  const usage = usageSince(today, now)
  for (const q of rules) {
    const used = (q.target === 'app' ? usage.byExe.get(q.key) : usage.byCat.get(q.key)) ?? 0
    const limit = q.limitMin * 60_000
    if (used < limit) continue
    // Avisa ao passar do limite e de novo a cada 30 min acima dele.
    const step = Math.floor((used - limit) / QUOTA_REPEAT_MS)
    const name = q.target === 'app' ? (usage.names.get(q.key) ?? q.key) : q.key
    once(`quota:${q.id}:${dateKey(today)}:${step}`, now, now + QUOTA_REPEAT_MS, now, 25, () => ({
      kind: 'quota',
      level: levelFor('toast'),
      durationSec: 0,
      vars: { app: name, alvo: q.target, tempo: fmtDur(used), limite: fmtDur(limit) }
    }))
  }
}

function check(): void {
  const now = Date.now()
  const dk = dateKey(now)
  if (dk !== firedDay) {
    // Guarda só as chaves de hoje e de ontem.
    const keep = [dk, dateKey(now - DAY)]
    for (const k of fired) if (!keep.some((d) => k.includes(d))) fired.delete(k)
    firedDay = dk
  }
  checkRoutines(now)
  checkBedtime(now)
  checkCalendar(now)
  checkQuotas(now)
}

export function startReminders(): void {
  check()
  setInterval(check, CHECK_MS)
}
