// Formatação simples usada nos textos dos avisos (o processo principal não tem o i18n da interface).

export function fmtDur(ms: number): string {
  const m = Math.max(0, Math.round(ms / 60_000))
  const h = Math.floor(m / 60)
  return h ? `${h}h ${String(m % 60).padStart(2, '0')}m` : `${m}m`
}

export function clock(ts: number): string {
  const d = new Date(ts)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export function startOfDay(ts = Date.now()): number {
  const d = new Date(ts)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

/** "HH:MM" no dia de `dayStart`. */
export function atTime(dayStart: number, hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  const d = new Date(dayStart)
  d.setHours(h || 0, m || 0, 0, 0)
  return d.getTime()
}

export function dateKey(ts: number): string {
  const d = new Date(ts)
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
}
