// Junta rotina, agenda do Google e hora de dormir numa lista só (para "Agora e a seguir").
import type { CalendarEvent, RoutineBlock, Settings } from '../../../shared/types'

export interface AgendaItem {
  id: string
  title: string
  start: number
  end: number
  source: 'routine' | 'calendar' | 'bedtime'
  color?: string
  allDay?: boolean
}

const DAY = 86_400_000

export function atTime(dayStart: number, hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  const d = new Date(dayStart)
  d.setHours(h || 0, m || 0, 0, 0)
  return d.getTime()
}

export function blockRange(b: RoutineBlock, dayStart: number): { start: number; end: number } {
  const start = atTime(dayStart, b.start)
  let end = atTime(dayStart, b.end)
  if (end <= start) end += DAY
  return { start, end }
}

export function buildAgenda(s: Settings, events: CalendarEvent[], now = Date.now()): AgendaItem[] {
  const day = new Date(now)
  day.setHours(0, 0, 0, 0)
  const dayStart = day.getTime()
  const weekday = day.getDay()
  const items: AgendaItem[] = []

  for (const b of s.routines) {
    if (!b.days.includes(weekday)) continue
    items.push({ id: `r-${b.id}`, title: b.title, source: 'routine', color: b.color, ...blockRange(b, dayStart) })
  }
  for (const e of events) {
    if (e.end <= dayStart || e.start >= dayStart + DAY) continue
    items.push({ id: `c-${e.id}`, title: e.title, start: e.start, end: e.end, source: 'calendar', allDay: e.allDay })
  }
  if (s.bedtime.enabled && s.bedtime.days.includes(weekday)) {
    let t = atTime(dayStart, s.bedtime.time)
    if (new Date(t).getHours() < 5) t += DAY
    items.push({ id: 'bed', title: '', start: t, end: t, source: 'bedtime' })
  }
  return items.filter((i) => i.allDay || i.end > now || i.start > now).sort((a, b) => Number(!a.allDay) - Number(!b.allDay) || a.start - b.start)
}
