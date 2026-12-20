// Contrato do mascote: igual para todo pacote, independente do tema.
// Um pacote implementa os estados que quiser; os que faltam caem em "talk" ou "idle".
import type { ComponentType } from 'react'
import type { Locale } from '../../../shared/types'

export const MASCOT_STATES = ['enter', 'idle', 'talk', 'point', 'drink', 'stretch', 'yawn', 'celebrate', 'exit'] as const
export type MascotState = (typeof MASCOT_STATES)[number]

export interface MascotRenderProps {
  state: MascotState
  /** Para onde olhar: vetor de -1 a 1 (0,0 = para frente). Opcional. */
  look?: { x: number; y: number }
}

export interface MascotDefinition {
  id: string
  name: string
  author?: string
  description?: string | Partial<Record<Locale, string>>
  /** Tamanho em px na tela (o componente desenha dentro disso). */
  size: { w: number; h: number }
  /** Estados que o pacote implementa de verdade. */
  states: MascotState[]
  /** Quanto duram a entrada e a saída (ms), para a janela esperar a animação. */
  timing?: { enter?: number; exit?: number }
  Component: ComponentType<MascotRenderProps>
}

/** Estado que o pacote realmente vai tocar. */
export function resolveState(def: MascotDefinition, state: MascotState): MascotState {
  if (def.states.includes(state)) return state
  const gesture = ['point', 'drink', 'stretch', 'yawn', 'celebrate'].includes(state)
  if (gesture && def.states.includes('talk')) return 'talk'
  return 'idle'
}
