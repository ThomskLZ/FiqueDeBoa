// Papel: claro, quente e editorial. Muito respiro, sombras em camadas bem suaves,
// título em serifa e um "sol" de cor quente. Referências: Things 3, Apple Saúde, revistas.
import '@fontsource/instrument-serif/400.css'
import '@fontsource/instrument-serif/400-italic.css'
import '@fontsource-variable/inter'
import './papel.css'
import { useEffect, useState } from 'react'
import { useTheme } from '../../theme/ThemeProvider'
import { useT } from '../../i18n'
import type { OverlayFrameProps, ThemeDefinition, ToastFrameProps } from '../../theme/types'

function Background() {
  return <div className="pp-bg" aria-hidden="true" />
}

function ToastFrame({ icon = 'relogio', scene, title, body, actions }: ToastFrameProps) {
  const { ui } = useTheme()
  return (
    <div className="pp-toast">
      <div className="pp-toast-sun">{scene ? <ui.Scene name={scene} size="sm" /> : <ui.Icon name={icon} size={20} />}</div>
      <div className="pp-toast-text">
        <div className="pp-toast-title">{title}</div>
        {body && <div className="pp-toast-body">{body}</div>}
        {actions && actions.length > 0 && (
          <div className="pp-toast-actions">
            {actions.map((a) => (
              <ui.Button key={a.label} size="sm" variant={a.primary ? 'primary' : 'secondary'} onClick={a.onClick}>
                {a.label}
              </ui.Button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function OverlayFrame({ scene, kicker, title, body, countdownSec, actions, onDismiss }: OverlayFrameProps) {
  const { ui } = useTheme()
  const t = useT()
  const [left, setLeft] = useState(countdownSec ?? null)
  useEffect(() => {
    if (countdownSec == null) return setLeft(null)
    setLeft(countdownSec)
    const id = setInterval(() => setLeft((v) => (v != null && v > 0 ? v - 1 : 0)), 1000)
    return () => clearInterval(id)
  }, [countdownSec])

  return (
    <div className="pp-overlay">
      <div className="pp-overlay-sun" />
      <div className="pp-overlay-card">
        {scene && <ui.Scene name={scene} />}
        <div className="fdb-kicker">{kicker ?? t('notice.long')}</div>
        <h1 className="pp-overlay-title">{title}</h1>
        {body && <p className="pp-overlay-body">{body}</p>}
        {left != null && (
          <div className="pp-overlay-count">
            {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
          </div>
        )}
        <div className="pp-overlay-actions">
          {actions?.map((a) => (
            <ui.Button key={a.label} size="lg" variant={a.primary ? 'primary' : 'secondary'} onClick={a.onClick}>
              {a.label}
            </ui.Button>
          ))}
          <ui.Button size="lg" variant="ghost" onClick={onDismiss}>
            {t('action.dismiss')}
          </ui.Button>
        </div>
        <p className="pp-overlay-note">{t('notice.optional')}</p>
      </div>
    </div>
  )
}

const theme: ThemeDefinition = {
  id: 'papel',
  name: 'Papel',
  author: 'FiqueDeBoa',
  description: {
    'pt-BR': 'Claro, quente e calmo. Muito respiro, título em serifa e um sol laranja.',
    en: 'Light, warm and calm. Lots of air, serif headlines and an orange sun.'
  },
  mascot: 'pixel-avatar',
  swatch: ['#f6f3ee', '#fffdfa', '#26231f', '#e8895a', '#3f7a5a'],
  mode: 'light',
  iconStroke: 1.8,
  tokens: {
    bg: '#f6f3ee',
    surface: '#fffdfa',
    'surface-2': '#f1ece4',
    ink: '#26231f',
    'ink-soft': '#857c70',
    line: '#ece5da',
    accent: '#26231f',
    'accent-ink': '#fffdfa',
    good: '#3f7a5a',
    warn: '#d98a2b',
    bad: '#c2643a',
    'tone-warm': '#fffdfa',
    'tone-cool': '#e4ecf5',
    'tone-fresh': '#e5f0e8',
    'tone-pop': '#f8e3d6',
    'tone-calm': '#ece8f3',
    'cat-produtivo': '#3f7a5a',
    'cat-neutro': '#c9bfae',
    'cat-distracao': '#c2643a',
    'cat-jogo': '#6b5ca5',
    'cat-afk': 'transparent',
    radius: '20px',
    'radius-sm': '12px',
    'border-w': '0px',
    shadow: '0 1px 1px rgba(60,40,20,.04), 0 2px 6px rgba(60,40,20,.04), 0 12px 32px -8px rgba(60,40,20,.08)',
    'shadow-press': '0 1px 1px rgba(60,40,20,.06)',
    'font-display': "'Instrument Serif', Georgia, serif",
    'font-body': "'Inter Variable', 'Segoe UI', sans-serif",
    gap: '16px',
    pad: '22px'
  },
  primitives: { Background, ToastFrame, OverlayFrame },
  sounds: {
    click: { synth: [{ wave: 'sine', freq: 900, freqEnd: 600, dur: 0.03, gain: 0.05 }] },
    toast: {
      synth: [
        { wave: 'sine', freq: 659, dur: 0.18, gain: 0.18 },
        { wave: 'sine', freq: 988, dur: 0.3, gain: 0.12, delay: 0.09 }
      ]
    },
    'break-start': {
      synth: [
        { wave: 'sine', freq: 523, dur: 0.4, gain: 0.16 },
        { wave: 'sine', freq: 659, dur: 0.4, gain: 0.12, delay: 0.12 },
        { wave: 'sine', freq: 784, dur: 0.6, gain: 0.1, delay: 0.24 }
      ]
    },
    'break-end': { synth: [{ wave: 'sine', freq: 784, freqEnd: 1046, dur: 0.3, gain: 0.14 }] },
    success: {
      synth: [
        { wave: 'sine', freq: 659, dur: 0.14, gain: 0.14 },
        { wave: 'sine', freq: 880, dur: 0.14, gain: 0.14, delay: 0.1 },
        { wave: 'sine', freq: 1318, dur: 0.3, gain: 0.1, delay: 0.2 }
      ]
    },
    'buddy-hi': { synth: [{ wave: 'sine', freq: 440, freqEnd: 660, dur: 0.16, gain: 0.16 }] },
    dismiss: { synth: [{ wave: 'sine', freq: 600, freqEnd: 400, dur: 0.12, gain: 0.08 }] }
  },
  copy: {
    'pt-BR': {
      'saudacao-manha': ['Bom dia. Com calma.', 'Bom dia. Um passo de cada vez.'],
      'saudacao-tarde': ['Boa tarde. Tá indo bem.', 'Boa tarde. Respira.'],
      'saudacao-noite': ['Boa noite. Já já desliga.', 'Boa noite. Sem pressa.']
    },
    en: {
      'saudacao-manha': ['Good morning. Easy does it.', 'Good morning. One step at a time.'],
      'saudacao-tarde': ['Good afternoon. Going well.', 'Good afternoon. Breathe.'],
      'saudacao-noite': ['Good evening. Wind down soon.', 'Good evening. No rush.']
    }
  }
}

export default theme
