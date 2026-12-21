import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, type ComponentType, type ReactNode } from 'react'
import { BASE_TOKENS, findBuiltin, findTheme } from './registry'
import { loadExternal } from '../core/externalThemes'
import { api, isElectron } from '../core/store'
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
  const ext = useStore((s) => s.extThemes)
  const extDefs = useMemo(() => ext.map((e) => e.def), [ext])
  const theme = findTheme(themeId, extDefs)
  const active = ext.find((e) => e.def.id === theme.id)
  const locale = useLocale()

  // Temas da pasta: carrega ao abrir e de novo quando algum arquivo muda.
  useEffect(() => {
    if (!isElectron) return
    let alive = true
    const load = (): void => {
      void api
        .listThemes()
        .then((list) => loadExternal(list, findBuiltin, useTheme))
        .then((loaded) => alive && useStore.setState({ extThemes: loaded, extReady: true }))
        .catch(() => alive && useStore.setState({ extReady: true }))
    }
    load()
    const off = api.onThemesChanged(load)
    return () => {
      alive = false
      off()
    }
  }, [])

  // CSS do tema da pasta: só enquanto ele está ativo.
  useLayoutEffect(() => {
    if (!active) return
    const nodes: HTMLElement[] = []
    if (active.cssUrl) {
      const link = document.createElement('link')
      link.rel = 'stylesheet'
      link.href = active.cssUrl
      nodes.push(link)
    }
    if (active.jsCss) {
      const style = document.createElement('style')
      style.textContent = active.jsCss
      nodes.push(style)
    }
    for (const n of nodes) {
      n.dataset.fdbExtTheme = active.folder
      document.head.appendChild(n)
    }
    return () => nodes.forEach((n) => n.remove())
  }, [active])

  // Tokens viram CSS variables (--fdb-*) e o tema marca <html data-theme="id"> para o CSS dele.
  useLayoutEffect(() => {
    const root = document.documentElement
    const tokens = { ...BASE_TOKENS, ...theme.tokens }
    for (const [k, v] of Object.entries(tokens)) root.style.setProperty(`--fdb-${k}`, v)
    root.dataset.theme = theme.baseThemeId ?? theme.id
    if (active) root.dataset.themeExt = active.folder
    else delete root.dataset.themeExt
    root.dataset.mode = theme.mode ?? 'light'
    root.lang = locale
  }, [theme, locale, active])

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
