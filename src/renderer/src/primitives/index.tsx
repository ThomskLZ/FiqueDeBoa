// Primitivos padrão. Usam só tokens (--fdb-*) e classes fdb-*, então um tema pode:
//   - mudar tokens            → tudo muda de cor/forma
//   - estilizar [data-theme=x] .fdb-*  → muda o desenho sem trocar o componente
//   - substituir o componente → controle total
import { Scene } from './scenes'
import { useEffect, useState, type ComponentType } from 'react'
import {
  AppWindow,
  ExternalLink,
  Bell,
  CalendarDays,
  Hourglass,
  ListTodo,
  Pencil,
  Plus,
  Trash2,
  BedDouble,
  Check,
  Clock,
  Droplet,
  Eye,
  FlaskConical,
  House,
  Minus,
  Moon,
  Palette,
  PersonStanding,
  Play,
  Settings as SettingsIcon,
  Star,
  Sun,
  Target,
  Timer,
  Coffee,
  Volume2,
  VolumeX,
  X
} from 'lucide-react'
import { useTheme } from '../theme/ThemeProvider'
import { fmtClock } from '../core/format'
import { useT } from '../i18n'
import type {
  BadgeProps,
  BarRowProps,
  ButtonProps,
  IconName,
  IconProps,
  NavItemProps,
  OverlayFrameProps,
  PanelProps,
  Primitives,
  ProgressProps,
  RingProps,
  SelectProps,
  SliderProps,
  SpeechBubbleProps,
  StatProps,
  TimelineProps,
  TitleBarProps,
  ToastFrameProps,
  ToggleProps,
  TextFieldProps,
  HintProps
} from '../theme/types'
import './base.css'

type LucideLike = ComponentType<{ size?: number; strokeWidth?: number }>

const LUCIDE: Record<IconName, LucideLike> = {
  hoje: House,
  lab: FlaskConical,
  config: SettingsIcon,
  pausa: Coffee,
  olho: Eye,
  agua: Droplet,
  relogio: Clock,
  sessao: Timer,
  app: AppWindow,
  foco: Target,
  dormir: BedDouble,
  som: Volume2,
  mudo: VolumeX,
  check: Check,
  fechar: X,
  minimizar: Minus,
  play: Play,
  tema: Palette,
  sol: Sun,
  lua: Moon,
  alongar: PersonStanding,
  estrela: Star,
  agenda: CalendarDays,
  rotina: ListTodo,
  limite: Hourglass,
  mais: Plus,
  lixo: Trash2,
  editar: Pencil,
  link: ExternalLink,
  aviso: Bell
}

export function Icon({ name, size = 18 }: IconProps) {
  const { theme, iconStroke } = useTheme()
  const Custom = theme.icons?.[name]
  if (Custom) return <Custom size={size} />
  const L = LUCIDE[name]
  return (
    <span className="fdb-icon" aria-hidden="true">
      <L size={size} strokeWidth={iconStroke} />
    </span>
  )
}

export function Panel({ title, icon, tone = 'default', aside, className, style, children }: PanelProps) {
  const U = useTheme().ui
  return (
    <section className={`fdb-panel tone-${tone} ${className ?? ''}`} style={style}>
      {(title || aside) && (
        <header className="fdb-panel-head">
          {title && (
            <h2 className="fdb-panel-title">
              {icon && <U.Icon name={icon} size={16} />}
              {title}
            </h2>
          )}
          {aside && <div className="fdb-panel-aside">{aside}</div>}
        </header>
      )}
      <div className="fdb-panel-body">{children}</div>
    </section>
  )
}

export function Button({ variant = 'secondary', icon, size = 'md', onClick, title, children }: ButtonProps) {
  const { play, ui: U } = useTheme()
  return (
    <button
      type="button"
      title={title}
      className={`fdb-btn ${variant} size-${size} ${children ? '' : 'icon-only'}`}
      onClick={() => {
        play('click')
        onClick?.()
      }}
    >
      {icon && <U.Icon name={icon} size={size === 'lg' ? 20 : 16} />}
      {children && <span>{children}</span>}
    </button>
  )
}

export function Badge({ tone = 'default', tilt, onClick, children }: BadgeProps) {
  const Tag = onClick ? 'button' : 'span'
  return (
    <Tag type={onClick ? 'button' : undefined} className={`fdb-badge tone-${tone}`} style={{ ['--tilt' as string]: `${tilt ?? 0}deg` }} onClick={onClick}>
      {children}
    </Tag>
  )
}

export function Progress({ value, tone = 'accent', color }: ProgressProps) {
  const v = Math.max(0, Math.min(1, value))
  return (
    <div className={`fdb-progress tone-${tone}`} role="progressbar" aria-valuenow={Math.round(v * 100)}>
      <div className="fdb-progress-fill" style={{ width: `${v * 100}%`, background: color }} />
    </div>
  )
}

export function Ring({ value, size = 120, tone = 'accent', children }: RingProps) {
  const v = Math.max(0, Math.min(1, value))
  const stroke = Math.max(8, size * 0.1)
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <div className={`fdb-ring tone-${tone}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle className="fdb-ring-track" cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} fill="none" />
        <circle
          className="fdb-ring-fill"
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="fdb-ring-center">{children}</div>
    </div>
  )
}

export function Stat({ label, value, hint, icon, tone = 'default' }: StatProps) {
  const U = useTheme().ui
  return (
    <div className={`fdb-stat tone-${tone}`}>
      <div className="fdb-stat-label">
        {icon && <U.Icon name={icon} size={14} />}
        {label}
      </div>
      <div className="fdb-stat-value">{value}</div>
      {hint && <div className="fdb-stat-hint">{hint}</div>}
    </div>
  )
}

export function BarRow({ label, value, ratio, color, leading, trailing }: BarRowProps) {
  const U = useTheme().ui
  return (
    <div className="fdb-barrow">
      {leading && <div className="fdb-barrow-lead">{leading}</div>}
      <div className="fdb-barrow-main">
        <div className="fdb-barrow-top">
          <span className="fdb-barrow-label">{label}</span>
          <span className="fdb-barrow-value">{value}</span>
        </div>
        <U.Progress value={ratio} color={color} />
      </div>
      {trailing && <div className="fdb-barrow-trail">{trailing}</div>}
    </div>
  )
}

export function Timeline({ segments, from, to, now }: TimelineProps) {
  const t = useT()
  const { locale } = useTheme()
  const span = to - from
  const hours: number[] = []
  for (let t = from; t <= to; t += 3_600_000 * 3) hours.push(t)
  return (
    <div className="fdb-timeline">
      <div className="fdb-timeline-track">
        {segments.map((s, i) => (
          <div
            key={i}
            className={`fdb-timeline-seg cat-${s.category}`}
            title={`${s.exe ?? t('cat.afk')} · ${fmtClock(s.start, locale)}–${fmtClock(s.end, locale)}`}
            style={{ left: `${((s.start - from) / span) * 100}%`, width: `${Math.max(0.15, ((s.end - s.start) / span) * 100)}%` }}
          />
        ))}
        {now >= from && now <= to && <div className="fdb-timeline-now" style={{ left: `${((now - from) / span) * 100}%` }} />}
      </div>
      <div className="fdb-timeline-hours">
        {hours.map((h) => (
          <span key={h} style={{ left: `${((h - from) / span) * 100}%` }}>
            {new Date(h).getHours()}h
          </span>
        ))}
      </div>
    </div>
  )
}

export function NavItem({ icon, label, active, onClick }: NavItemProps) {
  const U = useTheme().ui
  const { play } = useTheme()
  return (
    <button
      type="button"
      className={`fdb-nav-item ${active ? 'active' : ''}`}
      onClick={() => {
        play('click')
        onClick?.()
      }}
    >
      <U.Icon name={icon} size={20} />
      <span>{label}</span>
    </button>
  )
}

export function TitleBar({ title, onMinimize, onClose }: TitleBarProps) {
  const U = useTheme().ui
  const t = useT()
  return (
    <div className="fdb-titlebar">
      <div className="fdb-titlebar-title">{title}</div>
      <div className="fdb-titlebar-buttons">
        <button type="button" aria-label={t('win.minimize')} onClick={onMinimize}>
          <U.Icon name="minimizar" size={16} />
        </button>
        <button type="button" aria-label={t('win.close')} className="close" onClick={onClose}>
          <U.Icon name="fechar" size={16} />
        </button>
      </div>
    </div>
  )
}

export function Background() {
  return <div className="fdb-background" />
}

export function ToastFrame({ icon = 'relogio', scene, title, body, tone = 'accent', actions }: ToastFrameProps) {
  const U = useTheme().ui
  return (
    <div className={`fdb-toast tone-${tone}`}>
      <div className={`fdb-toast-icon ${scene ? 'has-scene' : ''}`}>{scene ? <U.Scene name={scene} size="sm" /> : <U.Icon name={icon} size={22} />}</div>
      <div className="fdb-toast-text">
        <div className="fdb-toast-title">{title}</div>
        {body && <div className="fdb-toast-body">{body}</div>}
      </div>
      {actions && actions.length > 0 && (
        <div className="fdb-toast-actions">
          {actions.map((a) => (
            <U.Button key={a.label} size="sm" variant={a.primary ? 'primary' : 'ghost'} onClick={a.onClick}>
              {a.label}
            </U.Button>
          ))}
        </div>
      )}
    </div>
  )
}

function useCountdown(sec?: number): number | null {
  const [left, setLeft] = useState(sec ?? null)
  useEffect(() => {
    if (sec == null) return setLeft(null)
    setLeft(sec)
    const t = setInterval(() => setLeft((v) => (v != null && v > 0 ? v - 1 : 0)), 1000)
    return () => clearInterval(t)
  }, [sec])
  return left
}

export function OverlayFrame({ icon = 'pausa', scene, kicker, title, body, countdownSec, actions, onDismiss }: OverlayFrameProps) {
  const U = useTheme().ui
  const t = useT()
  const left = useCountdown(countdownSec)
  return (
    <div className="fdb-overlay">
      <div className="fdb-overlay-card">
        {scene ? (
          <U.Scene name={scene} />
        ) : (
          <div className="fdb-overlay-icon">
            <U.Icon name={icon} size={40} />
          </div>
        )}
        {kicker && <div className="fdb-overlay-kicker">{kicker}</div>}
        <div className="fdb-overlay-title">{title}</div>
        {body && <div className="fdb-overlay-body">{body}</div>}
        {left != null && (
          <div className="fdb-overlay-count">
            {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
          </div>
        )}
        <div className="fdb-overlay-actions">
          {actions?.map((a) => (
            <U.Button key={a.label} variant={a.primary ? 'primary' : 'secondary'} size="lg" onClick={a.onClick}>
              {a.label}
            </U.Button>
          ))}
          <U.Button variant="ghost" size="lg" onClick={onDismiss}>
            {t('action.dismiss')}
          </U.Button>
        </div>
      </div>
    </div>
  )
}

export function SpeechBubble({ children, actions }: SpeechBubbleProps) {
  const U = useTheme().ui
  return (
    <div className="fdb-bubble">
      <div className="fdb-bubble-text">{children}</div>
      {actions && (
        <div className="fdb-bubble-actions">
          {actions.map((a) => (
            <U.Button key={a.label} size="sm" variant={a.primary ? 'primary' : 'ghost'} onClick={a.onClick}>
              {a.label}
            </U.Button>
          ))}
        </div>
      )}
    </div>
  )
}

export function Toggle({ checked, onChange, label }: ToggleProps) {
  const { play } = useTheme()
  return (
    <label className="fdb-toggle">
      <span className="fdb-toggle-label">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        className={`fdb-toggle-switch ${checked ? 'on' : ''}`}
        onClick={() => {
          play('click')
          onChange(!checked)
        }}
      >
        <span className="fdb-toggle-knob" />
      </button>
    </label>
  )
}

export function Slider({ value, min, max, step = 1, onChange, label, format }: SliderProps) {
  return (
    <label className="fdb-slider">
      <span className="fdb-slider-top">
        <span>{label}</span>
        <b>{format ? format(value) : value}</b>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  )
}

/** "?" que explica um termo ao passar o mouse. */
export function Hint({ children }: HintProps) {
  return (
    <span className="fdb-hint" tabIndex={0} role="button" aria-label="?">
      ?
      <span className="fdb-hint-pop" role="tooltip">
        {children}
      </span>
    </span>
  )
}

export function Select({ value, options, onChange, label }: SelectProps) {
  return (
    <label className="fdb-select">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  )
}

export function TextField({ value, onChange, label, type = 'text', placeholder }: TextFieldProps) {
  return (
    <label className={`fdb-field type-${type}`}>
      {label && <span>{label}</span>}
      <input type={type} value={value} placeholder={placeholder} spellCheck={false} onChange={(e) => onChange(e.target.value)} />
    </label>
  )
}

export const DEFAULT_PRIMITIVES: Primitives = {
  Scene,
  TextField,
  Hint,
  Panel,
  Button,
  Badge,
  Progress,
  Ring,
  Icon,
  Stat,
  BarRow,
  Timeline,
  NavItem,
  TitleBar,
  Background,
  ToastFrame,
  OverlayFrame,
  SpeechBubble,
  Toggle,
  Slider,
  Select
}
