// Configurações em JSON editável, fora do banco.
import { app } from 'electron'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { EventEmitter } from 'node:events'
import { DEFAULT_BREAKS, DEFAULT_SETTINGS, type Settings } from '../shared/types'

const file = () => join(app.getPath('userData'), 'settings.json')

let current: Settings = { ...DEFAULT_SETTINGS }
export const settingsEvents = new EventEmitter()

export function loadSettings(): Settings {
  try {
    const saved = JSON.parse(readFileSync(file(), 'utf8')) as Partial<Settings>
    // Mescla regra por regra, para que regras novas ganhem o valor padrão.
    const breaks = { ...DEFAULT_BREAKS }
    for (const k of Object.keys(breaks) as (keyof typeof breaks)[]) breaks[k] = { ...breaks[k], ...saved.breaks?.[k] }
    // v0.7: o aviso de tempo virou "horas do dia" (de hora em hora). O antigo padrão de 90 min vira 60.
    if (!saved.dayLimit && breaks.continuous.everyMin === 90) breaks.continuous.everyMin = 60
    const d = DEFAULT_SETTINGS
    current = {
      ...d,
      ...saved,
      breaks,
      buddy: { ...d.buddy, ...saved.buddy },
      bedtime: { ...d.bedtime, ...saved.bedtime },
      focus: { ...d.focus, ...saved.focus },
      dayLimit: { ...d.dayLimit, ...saved.dayLimit },
      game: { ...d.game, ...saved.game },
      calendar: { ...d.calendar, ...saved.calendar }
    }
  } catch {
    current = { ...DEFAULT_SETTINGS }
  }
  return current
}

export function getSettings(): Settings {
  return current
}

export function updateSettings(patch: Partial<Settings>): Settings {
  current = { ...current, ...patch }
  mkdirSync(app.getPath('userData'), { recursive: true })
  writeFileSync(file(), JSON.stringify(current, null, 2), 'utf8')
  settingsEvents.emit('change', current)
  return current
}
