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
    current = { ...DEFAULT_SETTINGS, ...saved, breaks, buddy: { ...DEFAULT_SETTINGS.buddy, ...saved.buddy } }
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
