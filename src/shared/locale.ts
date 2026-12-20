import type { LanguageSetting, Locale } from './types'

export const LOCALES: Locale[] = ['pt-BR', 'en']

/** "auto" segue o idioma do Windows; qualquer português vira pt-BR, o resto vira inglês. */
export function resolveLocale(setting: LanguageSetting, systemLocale: string): Locale {
  if (setting !== 'auto') return setting
  return systemLocale.toLowerCase().startsWith('pt') ? 'pt-BR' : 'en'
}
