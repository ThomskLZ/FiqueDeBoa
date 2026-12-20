// Tema Pixel art: janelas de jogo com canto serrilhado, ícones 9×9, barras em blocos,
// anel feito de pixels, céu noturno com estrelas piscando e sons chiptune.
// As formas vêm do UI kit de referência; as cores combinam com o mascote (moletom vermelho).
import '@fontsource/pixelify-sans/400.css'
import '@fontsource/pixelify-sans/600.css'
import '@fontsource/silkscreen/400.css'
import '@fontsource/silkscreen/700.css'
import './pixel.css'
import { useEffect, useMemo, useState } from 'react'
import { useTheme } from '../../theme/ThemeProvider'
import { useT } from '../../i18n'
import type { OverlayFrameProps, ProgressProps, RingProps, ThemeDefinition, ToastFrameProps } from '../../theme/types'
import { HEART, PIXEL_ICONS, PixelGlyph } from './icons'

const STAR = '.x.|xxx|.x.'
const CLOUD = '...xxxx.....|.xxxxxxxx...|xxxxxxxxxxx.|.xxxxxxxxxxx'

function Background() {
  // Estrelas em posições fixas (sem sortear a cada render).
  const stars = useMemo(() => Array.from({ length: 26 }, (_, i) => ({ x: (i * 37) % 100, y: (i * 53) % 70, d: (i % 5) * 0.4, s: i % 3 === 0 ? 12 : 6 })), [])
  return (
    <div className="px-bg" aria-hidden="true">
      {stars.map((s, i) => (
        <span key={i} className="px-star" style={{ left: `${s.x}%`, top: `${s.y}%`, animationDelay: `${s.d}s` }}>
          <PixelGlyph grid={STAR} size={s.s} />
        </span>
      ))}
      <span className="px-cloud a">
        <PixelGlyph grid={CLOUD} size={96} />
      </span>
      <span className="px-cloud b">
        <PixelGlyph grid={CLOUD} size={64} />
      </span>
      <div className="px-ground" />
    </div>
  )
}

/** Barra de "XP" em blocos. */
function Progress({ value, color }: ProgressProps) {
  const n = 20
  const lit = Math.round(Math.max(0, Math.min(1, value)) * n)
  return (
    <div className="px-progress" role="progressbar" aria-valuenow={Math.round(value * 100)}>
      {Array.from({ length: n }, (_, i) => (
        <i key={i} className={i < lit ? 'on' : ''} style={i < lit && color ? { background: color } : undefined} />
      ))}
    </div>
  )
}

/** Anel feito de quadradinhos, acendendo no sentido do relógio. */
function Ring({ value, size = 120, children }: RingProps) {
  const N = 17
  const cells = useMemo(() => {
    const out: { x: number; y: number; a: number }[] = []
    const c = (N - 1) / 2
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const d = Math.hypot(x - c, y - c)
        if (d > c - 2.2 && d <= c + 0.3) {
          const a = (Math.atan2(x - c, -(y - c)) + 2 * Math.PI) % (2 * Math.PI)
          out.push({ x, y, a: a / (2 * Math.PI) })
        }
      }
    return out
  }, [])
  const v = Math.max(0, Math.min(1, value))
  return (
    <div className="px-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${N} ${N}`} shapeRendering="crispEdges">
        {cells.map((c) => (
          <rect key={`${c.x}-${c.y}`} x={c.x} y={c.y} width={1} height={1} className={c.a < v ? 'on' : 'off'} />
        ))}
      </svg>
      <div className="px-ring-center">{children}</div>
    </div>
  )
}

function ToastFrame({ icon = 'relogio', scene, title, body, actions }: ToastFrameProps) {
  const { ui } = useTheme()
  return (
    <div className="px-window px-toast">
      <div className="px-window-bar">
        <span>FiqueDeBoa</span>
        <span className="px-window-dots">▪ ▪</span>
      </div>
      <div className="px-toast-main">
        <div className="px-toast-icon">{scene ? <ui.Scene name={scene} size="sm" /> : <ui.Icon name={icon} size={27} />}</div>
        <div className="px-toast-text">
          <div className="px-toast-title">{title}</div>
          {body && <div className="px-toast-body">{body}</div>}
        </div>
      </div>
      {actions && actions.length > 0 && (
        <div className="px-toast-actions">
          {actions.map((a) => (
            <ui.Button key={a.label} size="sm" variant={a.primary ? 'primary' : 'secondary'} onClick={a.onClick}>
              {a.label}
            </ui.Button>
          ))}
        </div>
      )}
    </div>
  )
}

/** Tela cheia: caixa de diálogo de RPG, com texto que "digita" e corações de vida. */
function OverlayFrame({ icon = 'pausa', scene, kicker, title, body, countdownSec, actions, onDismiss }: OverlayFrameProps) {
  const { ui } = useTheme()
  const t = useT()
  const [left, setLeft] = useState(countdownSec ?? null)
  const [typed, setTyped] = useState(0)
  useEffect(() => {
    if (countdownSec == null) return setLeft(null)
    setLeft(countdownSec)
    const id = setInterval(() => setLeft((v) => (v != null && v > 0 ? v - 1 : 0)), 1000)
    return () => clearInterval(id)
  }, [countdownSec])
  useEffect(() => {
    setTyped(0)
    const id = setInterval(() => setTyped((n) => (body && n < body.length ? n + 1 : n)), 28)
    return () => clearInterval(id)
  }, [body])

  return (
    <div className="px-overlay">
      <Background />
      <div className="px-overlay-box px-window">
        <div className="px-window-bar">
          <span>{kicker ?? t('notice.long')}</span>
          <span>{t('notice.optional')}</span>
        </div>
        <div className="px-overlay-main">
          <div className="px-overlay-icon">{scene ? <ui.Scene name={scene} size="md" /> : <ui.Icon name={icon} size={72} />}</div>
          <div className="px-overlay-title">{title}</div>
          {body && (
            <p className="px-overlay-body">
              {body.slice(0, typed)}
              <span className="px-caret">▮</span>
            </p>
          )}
          {left != null && (
            <div className="px-overlay-count">
              {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
            </div>
          )}
          <div className="px-hearts">
            {[0, 1, 2].map((i) => (
              <PixelGlyph key={i} grid={HEART} size={36} />
            ))}
          </div>
        </div>
        <div className="px-overlay-actions">
          {actions?.map((a) => (
            <ui.Button key={a.label} size="lg" variant={a.primary ? 'primary' : 'secondary'} onClick={a.onClick}>
              {a.label}
            </ui.Button>
          ))}
          <ui.Button size="lg" variant="secondary" onClick={onDismiss}>
            {t('action.dismiss')}
          </ui.Button>
        </div>
      </div>
    </div>
  )
}

const sq = (freq: number, dur: number, delay = 0, gain = 0.07, freqEnd?: number) => ({ wave: 'square' as const, freq, freqEnd, dur, delay, gain })

const theme: ThemeDefinition = {
  id: 'pixel',
  name: 'Pixel art',
  author: 'FiqueDeBoa',
  description: {
    'pt-BR': 'Janelas de jogo, ícones pixel, barra de XP e sons chiptune.',
    en: 'Game windows, pixel icons, XP bars and chiptune sounds.'
  },
  mascot: 'pixel-avatar',
  swatch: ['#1d1f3f', '#f3efe4', '#e8343a', '#3ec7a8', '#6ec1ff'],
  mode: 'dark',
  icons: PIXEL_ICONS,
  tokens: {
    bg: '#1d1f3f',
    surface: '#f3efe4',
    'surface-2': '#dcd5c3',
    ink: '#14121f',
    'ink-soft': '#4c4860',
    line: '#14121f',
    accent: '#e8343a',
    'accent-ink': '#ffffff',
    good: '#3ec7a8',
    warn: '#ff9f43',
    bad: '#e8343a',
    'tone-warm': '#ff9f43',
    'tone-cool': '#6ec1ff',
    'tone-fresh': '#3ec7a8',
    'tone-pop': '#ff7ab8',
    'tone-calm': '#a99bff',
    'cat-produtivo': '#3ec7a8',
    'cat-neutro': '#a99bff',
    'cat-distracao': '#e8343a',
    'cat-jogo': '#8a4fd8',
    'cat-afk': 'transparent',
    radius: '0px',
    'radius-sm': '0px',
    'border-w': '0px',
    shadow: 'none',
    'shadow-press': 'none',
    'font-display': "'Silkscreen', monospace",
    'font-body': "'Pixelify Sans', 'Segoe UI', sans-serif",
    gap: '22px',
    pad: '20px'
  },
  primitives: { Background, Progress, Ring, ToastFrame, OverlayFrame },
  sounds: {
    click: { synth: [sq(880, 0.03, 0, 0.05)] },
    toast: { synth: [sq(660, 0.06), sq(990, 0.09, 0.06)] },
    'break-start': { synth: [sq(392, 0.08), sq(523, 0.08, 0.08), sq(659, 0.08, 0.16), sq(784, 0.18, 0.24)] },
    'break-end': { synth: [sq(784, 0.08), sq(1046, 0.2, 0.08)] },
    success: { synth: [sq(523, 0.07), sq(659, 0.07, 0.07), sq(784, 0.07, 0.14), sq(1046, 0.25, 0.21)] },
    'buddy-hi': { synth: [sq(440, 0.05), sq(660, 0.05, 0.06), sq(880, 0.08, 0.12)] },
    dismiss: { synth: [sq(440, 0.12, 0, 0.06, 180)] }
  },
  copy: {
    'pt-BR': {
      'tempo-continuo': [
        '{tempo} de grind seguido. Hora de salvar o jogo e levantar.',
        'Missão secundária: sair da cadeira. ({tempo} sem pausa)',
        'Sua barra de energia tá piscando. {tempo} direto.'
      ],
      'regra-20': ['Missão rápida: olhe algo a 6 metros por 20 s.', 'Tira o olho da tela. Recarregando visão...', 'Olhe pro horizonte. +1 de visão.'],
      'micro-pausa': ['Alonga os braços. +5 de vigor.', 'Ombros pra baixo, coluna reta. Postura +1.', 'Gira o pescoço devagar. Buff de alívio.'],
      'pausa-longa': ['PAUSA. Salve o progresso.', 'Hora de sair da dungeon.', 'Checkpoint! Levanta.'],
      dormir: ['Hora de dormir. O save tá feito.', 'Já são {hora}. Descansar recupera todo o HP.', 'Fim da fase de hoje. Boa noite.'],
      'saudacao-manha': ['Bom dia, jogador.'],
      'saudacao-tarde': ['Boa tarde, jogador.'],
      'saudacao-noite': ['Boa noite, jogador.']
    },
    en: {
      'tempo-continuo': [
        '{tempo} of nonstop grind. Save the game and stand up.',
        'Side quest: leave the chair. ({tempo} without a break)',
        'Your energy bar is blinking. {tempo} straight.'
      ],
      'regra-20': ['Quick quest: look at something 20 ft away for 20 s.', 'Eyes off the screen. Recharging vision...', 'Look at the horizon. +1 vision.'],
      'micro-pausa': ['Stretch your arms. +5 stamina.', 'Shoulders down, back straight. Posture +1.', 'Roll your neck slowly. Relief buff.'],
      'pausa-longa': ['PAUSE. Save your progress.', 'Time to leave the dungeon.', 'Checkpoint! Stand up.'],
      dormir: ['Bedtime. The game is saved.', "It's {hora}. Sleep restores all HP.", "Today's level is done. Good night."],
      'saudacao-manha': ['Good morning, player.'],
      'saudacao-tarde': ['Good afternoon, player.'],
      'saudacao-noite': ['Good evening, player.']
    }
  }
}

export default theme
