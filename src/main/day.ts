// O "dia de uso" vira de madrugada (padrão 5h), não à meia-noite: quem fica até 1h41
// ainda está no dia anterior, e a manhã seguinte começa do zero.
// Rotina, agenda e hora de dormir continuam no dia do calendário (format.ts).
import { getSettings } from './settings'

export function usageDayStart(ts = Date.now()): number {
  const h = getSettings().dayTurnHour
  const d = new Date(ts)
  if (d.getHours() < h) d.setDate(d.getDate() - 1)
  d.setHours(h, 0, 0, 0)
  return d.getTime()
}
