// Idiomas da interface. Para adicionar um: crie <codigo>.ts com as mesmas chaves de pt-BR.ts
// e registre aqui e em src/shared/locale.ts.
import { useCallback } from 'react'
import ptBR, { type MessageKey } from './pt-BR'
import en from './en'
import type { Locale } from '../../../shared/types'
import { resolveLocale } from '../../../shared/locale'
import { api, useStore } from '../core/store'

const DICTS: Record<Locale, Record<MessageKey, string>> = { 'pt-BR': ptBR, en }

export const LANGUAGE_NAMES: Record<Locale, string> = { 'pt-BR': 'Português (Brasil)', en: 'English' }

export type { MessageKey }

export function translate(locale: Locale, key: MessageKey, vars?: Record<string, string | number>): string {
  const s = DICTS[locale][key] ?? ptBR[key] ?? key
  return vars ? s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? `{${k}}`)) : s
}

export function useLocale(): Locale {
  const setting = useStore((s) => s.settings.language)
  return resolveLocale(setting, api.systemLocale)
}

export function useT(): (key: MessageKey, vars?: Record<string, string | number>) => string {
  const locale = useLocale()
  return useCallback((key, vars) => translate(locale, key, vars), [locale])
}

/** Texto que pode vir em vários idiomas (ex.: descrição de tema). */
export function localized(v: string | Partial<Record<Locale, string>> | undefined, locale: Locale): string {
  if (!v) return ''
  if (typeof v === 'string') return v
  return v[locale] ?? v['pt-BR'] ?? v.en ?? ''
}
