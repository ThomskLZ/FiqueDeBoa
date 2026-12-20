// O contrato de temas. Um tema pode mexer em 3 níveis:
//   1. tokens     → cores, fontes, raios, sombras (CSS variables)
//   2. primitives → troca componentes base (Panel, Button, Progress...) e todas as telas mudam juntas
//   3. slots      → troca páginas inteiras (Today, ThemeLab, Settings) por layouts próprios
// Além disso: ícones, sons e frases.
import type { ComponentType, CSSProperties, ReactNode } from 'react'
import type { Locale, TimelineSegment } from '../../../shared/types'

export type TokenName =
  | 'bg'
  | 'surface'
  | 'surface-2'
  | 'ink'
  | 'ink-soft'
  | 'line'
  | 'accent'
  | 'accent-ink'
  | 'good'
  | 'warn'
  | 'bad'
  | 'tone-warm'
  | 'tone-cool'
  | 'tone-fresh'
  | 'tone-pop'
  | 'tone-calm'
  | 'cat-produtivo'
  | 'cat-neutro'
  | 'cat-distracao'
  | 'cat-jogo'
  | 'cat-afk'
  | 'radius'
  | 'radius-sm'
  | 'border-w'
  | 'shadow'
  | 'shadow-press'
  | 'font-display'
  | 'font-body'
  | 'gap'
  | 'pad'

export type Tokens = Record<TokenName, string>

/** Tons genéricos: cada tema decide que cor cada um vira. */
export type Tone = 'default' | 'accent' | 'warm' | 'cool' | 'fresh' | 'pop' | 'calm' | 'dark'

export type IconName =
  | 'hoje'
  | 'lab'
  | 'config'
  | 'pausa'
  | 'olho'
  | 'agua'
  | 'relogio'
  | 'sessao'
  | 'app'
  | 'foco'
  | 'dormir'
  | 'som'
  | 'mudo'
  | 'check'
  | 'fechar'
  | 'minimizar'
  | 'play'
  | 'tema'
  | 'sol'
  | 'lua'
  | 'alongar'
  | 'estrela'
  | 'agenda'
  | 'rotina'
  | 'limite'
  | 'mais'
  | 'lixo'
  | 'editar'
  | 'link'
  | 'aviso'

export type SoundEvent = 'click' | 'toast' | 'break-start' | 'break-end' | 'success' | 'buddy-hi' | 'dismiss'

export interface SynthLayer {
  wave?: OscillatorType | 'noise'
  freq: number
  freqEnd?: number
  dur: number // segundos
  gain?: number
  delay?: number
  filter?: number // lowpass Hz (ruído)
}

export type SoundSpec = { url: string; volume?: number } | { synth: SynthLayer[] }

export interface Action {
  label: string
  primary?: boolean
  onClick?: () => void
}

// ---- Props dos primitivos ----
export interface PanelProps {
  title?: ReactNode
  icon?: IconName
  tone?: Tone
  aside?: ReactNode
  className?: string
  style?: CSSProperties
  children?: ReactNode
}
export interface ButtonProps {
  variant?: 'primary' | 'secondary' | 'ghost'
  icon?: IconName
  size?: 'sm' | 'md' | 'lg'
  onClick?: () => void
  title?: string
  children?: ReactNode
}
export interface BadgeProps {
  tone?: Tone
  tilt?: number // graus; temas podem ignorar
  onClick?: () => void
  children?: ReactNode
}
export interface ProgressProps {
  value: number // 0..1
  tone?: Tone
  color?: string
}
export interface RingProps {
  value: number // 0..1
  size?: number
  tone?: Tone
  children?: ReactNode
}
export interface IconProps {
  name: IconName
  size?: number
}
export interface StatProps {
  label: string
  value: ReactNode
  hint?: ReactNode
  icon?: IconName
  tone?: Tone
}
export interface BarRowProps {
  label: ReactNode
  value: ReactNode
  ratio: number
  color?: string
  leading?: ReactNode
  trailing?: ReactNode
}
export interface TimelineProps {
  segments: TimelineSegment[]
  from: number
  to: number
  now: number
}
export interface NavItemProps {
  icon: IconName
  label: string
  active?: boolean
  onClick?: () => void
}
export interface TitleBarProps {
  title: string
  onMinimize?: () => void
  onClose?: () => void
}
/** Cenas animadas dos avisos (uma por tipo). */
export type SceneName = 'eyes' | 'stretch' | 'water' | 'hourglass' | 'moon' | 'outside' | 'gameover' | 'checklist' | 'bell' | 'target'
export interface SceneProps {
  name: SceneName
  size?: 'sm' | 'md' | 'lg'
}

export interface ToastFrameProps {
  icon?: IconName
  /** Cena animada no lugar do ícone (o tema decide como mostrar). */
  scene?: SceneName
  title: string
  body?: string
  tone?: Tone
  actions?: Action[]
}
export interface OverlayFrameProps {
  icon?: IconName
  scene?: SceneName
  kicker?: string
  title: string
  body?: string
  countdownSec?: number
  actions?: Action[]
  /** Sempre presente: nada no FiqueDeBoa é obrigatório. */
  onDismiss: () => void
}
export interface SpeechBubbleProps {
  children?: ReactNode
  actions?: Action[]
}
export interface ToggleProps {
  checked: boolean
  onChange: (v: boolean) => void
  label?: ReactNode
}
export interface SliderProps {
  value: number
  min: number
  max: number
  step?: number
  onChange: (v: number) => void
  label?: ReactNode
  format?: (v: number) => string
}
export interface TextFieldProps {
  value: string
  onChange: (v: string) => void
  label?: ReactNode
  type?: 'text' | 'time' | 'password'
  placeholder?: string
}
export interface HintProps {
  /** Explicação curta que aparece ao passar o mouse (ou focar com o teclado). */
  children: ReactNode
}
export interface SelectProps {
  value: string
  options: { value: string; label: string }[]
  onChange: (v: string) => void
  label?: ReactNode
}

export interface Primitives {
  Panel: ComponentType<PanelProps>
  Button: ComponentType<ButtonProps>
  Badge: ComponentType<BadgeProps>
  Progress: ComponentType<ProgressProps>
  Ring: ComponentType<RingProps>
  Icon: ComponentType<IconProps>
  Stat: ComponentType<StatProps>
  BarRow: ComponentType<BarRowProps>
  Timeline: ComponentType<TimelineProps>
  NavItem: ComponentType<NavItemProps>
  TitleBar: ComponentType<TitleBarProps>
  Background: ComponentType<object>
  ToastFrame: ComponentType<ToastFrameProps>
  OverlayFrame: ComponentType<OverlayFrameProps>
  Scene: ComponentType<SceneProps>
  SpeechBubble: ComponentType<SpeechBubbleProps>
  Toggle: ComponentType<ToggleProps>
  Slider: ComponentType<SliderProps>
  Select: ComponentType<SelectProps>
  TextField: ComponentType<TextFieldProps>
  Hint: ComponentType<HintProps>
}

export type SlotName = 'Today' | 'Apps' | 'Routine' | 'Breaks' | 'ThemeLab' | 'Settings'

/** Slot "Layout": a janela inteira. O tema recebe as peças prontas e monta como quiser. */
export interface LayoutNavItem {
  id: string
  label: string
  icon: IconName
  active: boolean
  onClick: () => void
}
export interface LayoutProps {
  nav: LayoutNavItem[]
  settings: LayoutNavItem
  page: ReactNode
  banner: ReactNode
  ui: Primitives
  minimize: () => void
  close: () => void
}

export type CopyKey = 'tempo-continuo' | 'limite-dia' | 'jogo-aviso' | 'jogo-chato' | 'regra-20' | 'micro-pausa' | 'pausa-longa' | 'dormir' | 'saudacao-manha' | 'saudacao-tarde' | 'saudacao-noite'

export interface ThemeDefinition {
  id: string
  name: string
  author?: string
  description?: string | Partial<Record<Locale, string>>
  /** Cores para o cartão de prévia no seletor de temas. */
  swatch: string[]
  mode?: 'light' | 'dark'
  tokens?: Partial<Tokens>
  primitives?: Partial<Primitives>
  slots?: Partial<Record<SlotName, ComponentType>> & { Layout?: ComponentType<LayoutProps> }
  icons?: Partial<Record<IconName, ComponentType<{ size: number }>>>
  iconStroke?: number
  sounds?: Partial<Record<SoundEvent, SoundSpec>>
  /** Mascote sugerido (id de um pacote em mascots/). O usuário pode trocar. */
  mascot?: string
  /** Frases próprias do tema, por idioma. */
  copy?: Partial<Record<Locale, Partial<Record<CopyKey, string[]>>>>
  /** Tema de fora que herda de um embutido: o CSS do embutido continua valendo. */
  baseThemeId?: string
}
