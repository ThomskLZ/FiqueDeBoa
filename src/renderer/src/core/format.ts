export function fmtDuration(ms: number): string {
  const m = Math.floor(ms / 60_000)
  const h = Math.floor(m / 60)
  if (h) return `${h}h ${String(m % 60).padStart(2, '0')}m`
  return `${m}m`
}

export function fmtClock(ts: number, locale = 'pt-BR'): string {
  return new Date(ts).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
}

export function fmtDate(ts: number, locale = 'pt-BR'): string {
  const s = new Date(ts).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export function greetingKey(ts: number): 'saudacao-manha' | 'saudacao-tarde' | 'saudacao-noite' {
  const h = new Date(ts).getHours()
  if (h >= 5 && h < 12) return 'saudacao-manha'
  if (h >= 12 && h < 18) return 'saudacao-tarde'
  return 'saudacao-noite'
}
