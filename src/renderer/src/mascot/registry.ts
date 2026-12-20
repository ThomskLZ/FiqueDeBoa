// Todo mascote em src/renderer/src/mascots/<id>/mascot.ts(x) entra aqui sozinho.
// (Pacotes externos, "traga o seu", vão usar o mesmo contrato.)
import { useStore } from '../core/store'
import { useTheme } from '../theme/ThemeProvider'
import type { MascotDefinition } from './types'

const modules = import.meta.glob<{ default: MascotDefinition }>('../mascots/*/mascot.{ts,tsx}', { eager: true })

export const MASCOTS: MascotDefinition[] = Object.values(modules)
  .map((m) => m.default)
  .sort((a, b) => a.name.localeCompare(b.name))

export const DEFAULT_MASCOT = 'bolota'

export function findMascot(id: string): MascotDefinition {
  return MASCOTS.find((m) => m.id === id) ?? MASCOTS.find((m) => m.id === DEFAULT_MASCOT) ?? MASCOTS[0]
}

/** Mascote ativo: o escolhido nas configurações ou o sugerido pelo tema. */
export function useMascot(): MascotDefinition {
  const chosen = useStore((s) => s.settings.mascotId)
  const { theme } = useTheme()
  return findMascot(chosen === 'auto' ? (theme.mascot ?? DEFAULT_MASCOT) : chosen)
}
