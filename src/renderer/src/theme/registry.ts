// Todo tema em src/renderer/src/themes/<id>/theme.ts(x) entra aqui sozinho.
import type { ThemeDefinition, Tokens } from './types'

const modules = import.meta.glob<{ default: ThemeDefinition }>('../themes/*/theme.{ts,tsx}', { eager: true })

export const THEMES: ThemeDefinition[] = Object.values(modules)
  .map((m) => m.default)
  .sort((a, b) => a.name.localeCompare(b.name))

export function findBuiltin(id: string): ThemeDefinition | undefined {
  return THEMES.find((t) => t.id === id)
}

/** Procura nos embutidos e nos temas da pasta; se não achar, cai no Simples. */
export function findTheme(id: string, external: ThemeDefinition[] = []): ThemeDefinition {
  return THEMES.find((t) => t.id === id) ?? external.find((t) => t.id === id) ?? THEMES.find((t) => t.id === 'simples') ?? THEMES[0]
}

/** Valores-base: o tema só precisa declarar o que muda. */
export const BASE_TOKENS: Tokens = {
  bg: '#f6f6f4',
  surface: '#ffffff',
  'surface-2': '#efefec',
  ink: '#1b1b1d',
  'ink-soft': '#6b6b70',
  line: 'rgba(0,0,0,0.10)',
  accent: '#2f6fed',
  'accent-ink': '#ffffff',
  good: '#2e9e5b',
  warn: '#d98b1c',
  bad: '#d64545',
  'tone-warm': '#fde6dc',
  'tone-cool': '#dde9fd',
  'tone-fresh': '#e1f4e5',
  'tone-pop': '#f9e1f0',
  'tone-calm': '#ece8fb',
  'cat-produtivo': '#2f6fed',
  'cat-neutro': '#9aa0aa',
  'cat-distracao': '#e8833a',
  'cat-jogo': '#8b5cf6',
  'cat-afk': 'transparent',
  radius: '14px',
  'radius-sm': '8px',
  'border-w': '1px',
  shadow: '0 1px 2px rgba(0,0,0,0.06)',
  'shadow-press': 'none',
  'font-display': "'Segoe UI Variable Display', 'Segoe UI', system-ui, sans-serif",
  'font-body': "'Segoe UI Variable Text', 'Segoe UI', system-ui, sans-serif",
  gap: '14px',
  pad: '18px'
}
