// Transforma os temas da pasta (theme.json + theme.css + theme.js) em ThemeDefinition.
// O theme.js só é carregado se a pessoa confiou naquele arquivo exato.
import React from 'react'
import type { ExternalTheme } from '../../../shared/types'
import type { Primitives, SoundSpec, ThemeDefinition } from '../theme/types'
import { DEFAULT_PRIMITIVES } from '../primitives'
import { useToday, useLive, useNow } from './hooks'
import { api, useStore } from './store'
import { useT } from '../i18n'

export const EXT_PREFIX = 'ext:'
const base = (folder: string): string => `fdb-theme://${folder}/`

export interface LoadedExternal {
  def: ThemeDefinition
  /** Arquivo de CSS para ligar quando o tema estiver ativo. */
  cssUrl: string | null
  /** CSS que veio do theme.js. */
  jsCss: string | null
  /** Tem theme.js que ainda não foi aceito. */
  needsTrust: boolean
  folder: string
  error?: string
}

/** O que o theme.js recebe. */
export function fdbForThemes(builtinUi: Primitives, useTheme: () => unknown) {
  return {
    React,
    h: React.createElement,
    ui: builtinUi,
    hooks: { useToday, useLive, useNow, useTheme, useT, useStore },
    api: { breakNow: () => api.breakNow(), setPage: (p: string) => useStore.getState().setPage(p as never) },
    version: 1
  }
}

function soundsFrom(raw: unknown, folder: string): ThemeDefinition['sounds'] {
  if (!raw || typeof raw !== 'object') return undefined
  const out: Record<string, SoundSpec> = {}
  for (const [k, v] of Object.entries(raw as Record<string, SoundSpec>)) {
    if (v && 'url' in v && typeof v.url === 'string') out[k] = { ...v, url: /^[a-z]+:/i.test(v.url) ? v.url : base(folder) + v.url }
    else if (v && 'synth' in v) out[k] = v
  }
  return out
}

export async function loadExternal(list: ExternalTheme[], findBuiltin: (id: string) => ThemeDefinition | undefined, useTheme: () => unknown): Promise<LoadedExternal[]> {
  const out: LoadedExternal[] = []
  for (const x of list) {
    const m = (x.manifest ?? {}) as Record<string, unknown>
    const parent = typeof m.extends === 'string' ? findBuiltin(m.extends) : undefined
    const def: ThemeDefinition = {
      ...(parent ?? {}),
      id: EXT_PREFIX + x.folder,
      name: typeof m.name === 'string' ? m.name : x.folder,
      author: typeof m.author === 'string' ? m.author : undefined,
      description: (m.description as ThemeDefinition['description']) ?? parent?.description,
      swatch: Array.isArray(m.swatch) ? (m.swatch as string[]) : (parent?.swatch ?? ['#ddd', '#fff', '#333']),
      mode: m.mode === 'dark' ? 'dark' : m.mode === 'light' ? 'light' : (parent?.mode ?? 'light'),
      tokens: { ...parent?.tokens, ...(m.tokens as object) },
      sounds: { ...parent?.sounds, ...soundsFrom(m.sounds, x.folder) },
      copy: { ...parent?.copy, ...(m.copy as object) },
      mascot: typeof m.mascot === 'string' ? m.mascot : parent?.mascot
    }
    // O CSS do tema pai continua valendo: marcamos o html com o id do pai também.
    def.baseThemeId = parent?.id
    let jsCss: string | null = null
    let error = x.error
    if (x.hasJs && x.trusted) {
      try {
        const mod = await import(/* @vite-ignore */ `${base(x.folder)}theme.js?v=${x.stamp}`)
        const ext = typeof mod.default === 'function' ? mod.default(fdbForThemes({ ...DEFAULT_PRIMITIVES, ...parent?.primitives }, useTheme)) : mod.default
        if (ext && typeof ext === 'object') {
          def.primitives = { ...def.primitives, ...ext.primitives }
          def.slots = { ...def.slots, ...ext.slots }
          def.icons = { ...def.icons, ...ext.icons }
          if (typeof ext.css === 'string') jsCss = ext.css
        }
      } catch (e) {
        error = `theme.js: ${(e as Error).message}`
      }
    }
    out.push({
      def,
      cssUrl: x.hasCss ? `${base(x.folder)}theme.css?v=${x.stamp}` : null,
      jsCss,
      needsTrust: x.hasJs && !x.trusted,
      folder: x.folder,
      error
    })
  }
  return out
}
