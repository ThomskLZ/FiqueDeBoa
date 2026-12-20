// Textos do processo principal (bandeja). A interface tem os seus em src/renderer/src/i18n.
import { app } from 'electron'
import { resolveLocale } from '../shared/locale'
import type { Locale } from '../shared/types'
import { getSettings } from './settings'

const STRINGS = {
  'pt-BR': {
    open: 'Abrir FiqueDeBoa',
    breakNow: 'Fazer uma pausa agora',
    focusStart: 'Começar foco ({min} min)',
    focusStop: 'Parar o modo foco',
    mute: 'Silenciar avisos por 1 h',
    unmute: 'Voltar a avisar',
    pauseTracking: 'Pausar rastreamento',
    startWithWindows: 'Iniciar com o Windows',
    quit: 'Sair',
    installUpdate: 'Reiniciar e atualizar (v{v})',
    updateAvailable: 'Versão nova disponível (v{v})…',
    tooltip: 'FiqueDeBoa · hoje {total} · sessão {session}'
  },
  en: {
    open: 'Open FiqueDeBoa',
    breakNow: 'Take a break now',
    focusStart: 'Start focus ({min} min)',
    focusStop: 'Stop focus mode',
    mute: 'Mute notices for 1 h',
    unmute: 'Resume notices',
    pauseTracking: 'Pause tracking',
    startWithWindows: 'Start with Windows',
    quit: 'Quit',
    installUpdate: 'Restart and update (v{v})',
    updateAvailable: 'New version available (v{v})…',
    tooltip: 'FiqueDeBoa · today {total} · session {session}'
  }
} satisfies Record<Locale, Record<string, string>>

export type MainKey = keyof (typeof STRINGS)['pt-BR']

export function currentLocale(): Locale {
  return resolveLocale(getSettings().language, app.getLocale())
}

export function tr(key: MainKey, vars: Record<string, string> = {}): string {
  return STRINGS[currentLocale()][key].replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? '')
}
