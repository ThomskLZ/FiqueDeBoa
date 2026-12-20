import { createContext, useCallback, useContext, useLayoutEffect, useMemo, type ComponentType, type ReactNode } from 'react'
import { BASE_TOKENS, findTheme } from './registry'
import { DEFAULT_PRIMITIVES } from '../primitives'
import { DEFAULT_COPY } from '../core/copy'
import { playSound } from '../core/sound'
import { DEFAULT_SOUNDS } from '../core/defaultSounds'
import { useStore } from '../core/store'
import { useLocale } from '../i18n'
import type { Locale } from '../../../shared/types'
import type { CopyKey, Primitives, SlotName, SoundEvent, ThemeDefinition } from './types'

interface ThemeContextValue {
  theme: ThemeDefinition
  ui: Primitives
  play(event: SoundEvent): void
  copy(key: CopyKey): string[]
  slot(name: SlotName): ComponentType | undefined
  iconStroke: number
  locale: Locale
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const themeId = useStore((s) => s.previewThemeId ?? s.settings.themeId)
  const soundOn = useStore((s) => s.settings.soundOn)
  const volume = useStore((s) => s.settings.volume)
  const theme = findTheme(themeId)
  const locale = useLocale()

  // Tokens viram CSS variables (--fdb-*) e o tema marca <html data-theme="id"> para o CSS dele.
  useLayoutEffect(() => {
    const root = document.documentElement
    const tokens = { ...BASE_TOKENS, ...theme.tokens }
    for (const [k, v] of Object.entries(tokens)) root.style.setProperty(`--fdb-${k}`, v)
    root.dataset.theme = theme.id
    root.dataset.mode = theme.mode ?? 'light'
    root.lang = locale
  }, [theme, locale])

  const play = useCallback(
    (event: SoundEvent) => {
      if (!soundOn) return
      playSound(theme.sounds?.[event] ?? DEFAULT_SOUNDS[event], volume)
    },
    [theme, soundOn, volume]
  )

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      ui: { ...DEFAULT_PRIMITIVES, ...theme.primitives },
      play,
      copy: (key) => theme.copy?.[locale]?.[key] ?? DEFAULT_COPY[locale][key],
      slot: (name) => theme.slots?.[name],
      iconStroke: theme.iconStroke ?? 2,
      locale
    }),
    [theme, play, locale]
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme fora do ThemeProvider')
  return ctx
}

/** Atalho: os primitivos do tema ativo. */
export function useUI(): Primitives {
  return useTheme().ui
}
