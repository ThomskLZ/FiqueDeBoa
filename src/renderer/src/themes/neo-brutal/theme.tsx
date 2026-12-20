// Tema Neo brutalismo — contorno preto grosso, sombra dura, cores chapadas, adesivos e line art.
// Mexe nos 3 níveis: tokens, CSS por cima dos primitivos e 3 primitivos próprios (fundo, toast e tela cheia).
import '@fontsource/archivo-black'
import '@fontsource/space-grotesk/400.css'
import '@fontsource/space-grotesk/500.css'
import '@fontsource/space-grotesk/700.css'
import './neo-brutal.css'
import { useEffect, useState } from 'react'
import { useTheme } from '../../theme/ThemeProvider'
import { useT } from '../../i18n'
import type { OverlayFrameProps, ThemeDefinition, ToastFrameProps } from '../../theme/types'
import { Burst, FlowerFace, Smiley, Sparkle, Squiggle } from './doodles'

function Background() {
  return (
    <div className="nb-bg" aria-hidden="true">
      <FlowerFace className="nb-float a" size={90} color="#FF8FC7" />
      <Sparkle className="nb-float b" size={46} color="#FFD23F" />
      <Smiley className="nb-float c" size={64} color="#B8F35B" />
      <Sparkle className="nb-float d" size={34} color="#6EC1FF" />
    </div>
  )
}

function ToastFrame({ icon = 'relogio', scene, title, body, actions }: ToastFrameProps) {
  const { ui } = useTheme()
  return (
    <div className="nb-toast">
      <span className="nb-toast-tag">FiqueDeBoa</span>
      <div className="nb-toast-icon">{scene ? <ui.Scene name={scene} size="sm" /> : <ui.Icon name={icon} size={24} />}</div>
      <div className="nb-toast-text">
        <div className="nb-toast-title">{title}</div>
        {body && <div className="nb-toast-body">{body}</div>}
      </div>
      {actions && actions.length > 0 && (
        <div className="nb-toast-actions">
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

function OverlayFrame({ scene, kicker, title, body, countdownSec, actions, onDismiss }: OverlayFrameProps) {
  const { ui } = useTheme()
  const t = useT()
  const [left, setLeft] = useState(countdownSec ?? null)
  useEffect(() => {
    if (countdownSec == null) return setLeft(null)
    setLeft(countdownSec)
    const t = setInterval(() => setLeft((v) => (v != null && v > 0 ? v - 1 : 0)), 1000)
    return () => clearInterval(t)
  }, [countdownSec])

  return (
    <div className="nb-poster">
      <div className="nb-poster-top">
        <span>{kicker ?? t('notice.long')}</span>
        <span>FiqueDeBoa</span>
        <span>{t('notice.optional')}</span>
      </div>
      <div className="nb-poster-main">
        {scene && (
          <div className="nb-scene-sticker">
            <ui.Scene name={scene} />
          </div>
        )}
        <div className="nb-poster-title">{title}</div>
        {body && <p className="nb-poster-body">{body}</p>}
        <Squiggle size={160} />
      </div>
      {left != null && (
        <div className="nb-poster-count">
          <Burst size={190} color="#FFD23F" />
          <span>
            {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
          </span>
        </div>
      )}
      <FlowerFace className="nb-poster-flower" size={150} color="#FF6B5B" />
      <Smiley className="nb-poster-smiley" size={80} color="#B8F35B" />
      <div className="nb-poster-actions">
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
  )
}

const theme: ThemeDefinition = {
  id: 'neo-brutal',
  name: 'Neo brutalismo',
  author: 'FiqueDeBoa',
  description: {
    'pt-BR': 'Contorno grosso, sombra dura, cores chapadas e adesivos.',
    en: 'Thick outlines, hard shadows, flat colors and stickers.'
  },
  mascot: 'bolota',
  swatch: ['#FFF4E6', '#FF6B5B', '#FFD23F', '#B8F35B', '#FF8FC7'],
  mode: 'light',
  iconStroke: 2.6,
  tokens: {
    bg: '#FFF4E6',
    surface: '#FFFFFF',
    'surface-2': '#F6E7D2',
    ink: '#111111',
    'ink-soft': '#4B4640',
    line: '#111111',
    accent: '#FF6B5B',
    'accent-ink': '#111111',
    good: '#4CC26B',
    warn: '#FFB020',
    bad: '#FF4D4D',
    'tone-warm': '#FFD23F',
    'tone-cool': '#6EC1FF',
    'tone-fresh': '#B8F35B',
    'tone-pop': '#FF8FC7',
    'tone-calm': '#C4B5FD',
    'cat-produtivo': '#B8F35B',
    'cat-neutro': '#C4B5FD',
    'cat-distracao': '#FF6B5B',
    'cat-jogo': '#B388FF',
    'cat-afk': 'transparent',
    radius: '18px',
    'radius-sm': '12px',
    'border-w': '3px',
    shadow: '5px 5px 0 #111111',
    'shadow-press': '0 0 0 #111111',
    'font-display': "'Archivo Black', 'Segoe UI', sans-serif",
    'font-body': "'Space Grotesk', 'Segoe UI', sans-serif",
    gap: '18px',
    pad: '20px'
  },
  primitives: { Background, ToastFrame, OverlayFrame },
  sounds: {
    click: { synth: [{ wave: 'square', freq: 320, freqEnd: 180, dur: 0.05, gain: 0.08 }] },
    toast: {
      synth: [
        { wave: 'sine', freq: 300, freqEnd: 900, dur: 0.09, gain: 0.35 },
        { wave: 'noise', freq: 2500, dur: 0.06, gain: 0.2, delay: 0.02 }
      ]
    },
    'break-start': {
      synth: [
        { wave: 'noise', freq: 900, dur: 0.12, gain: 0.5 },
        { wave: 'square', freq: 110, freqEnd: 70, dur: 0.18, gain: 0.25 },
        { wave: 'sine', freq: 520, freqEnd: 1040, dur: 0.15, gain: 0.25, delay: 0.18 }
      ]
    },
    'break-end': { synth: [{ wave: 'sine', freq: 400, freqEnd: 1200, dur: 0.14, gain: 0.3 }] },
    success: {
      synth: [
        { wave: 'square', freq: 523, dur: 0.08, gain: 0.12 },
        { wave: 'square', freq: 659, dur: 0.08, gain: 0.12, delay: 0.08 },
        { wave: 'square', freq: 1046, dur: 0.2, gain: 0.12, delay: 0.16 }
      ]
    },
    'buddy-hi': { synth: [{ wave: 'sine', freq: 250, freqEnd: 700, dur: 0.12, gain: 0.35 }] },
    dismiss: { synth: [{ wave: 'noise', freq: 1800, dur: 0.08, gain: 0.25 }] }
  },
  copy: {
    'pt-BR': {
      'tempo-continuo': ['{tempo} direto. Levanta.', '{tempo} seguidos?! Bora mexer esse corpo.', 'Você e a cadeira: {tempo}. Separa um pouco.'],
      'regra-20': ['Olha longe. 20 segundos.', 'Tira o olho da tela. Agora.', 'Janela. Horizonte. 20 s.'],
      'micro-pausa': ['Ombro pra baixo. Coluna reta.', 'Estica esses dedos.', 'Pescoço: gira devagar.'],
      'pausa-longa': ['Levanta.', 'Sai da cadeira.', 'Pausa de verdade.'],
      dormir: ['Vai dormir.', 'Já são {hora}. Cama.', 'Fecha tudo. Amanhã tem mais.'],
      'saudacao-manha': ['Bom dia.'],
      'saudacao-tarde': ['Boa tarde.'],
      'saudacao-noite': ['Boa noite.']
    },
    en: {
      'tempo-continuo': ['{tempo} straight. Get up.', '{tempo} in a row?! Move that body.', 'You and the chair: {tempo}. Break it up.'],
      'regra-20': ['Look far. 20 seconds.', 'Eyes off the screen. Now.', 'Window. Horizon. 20 s.'],
      'micro-pausa': ['Shoulders down. Back straight.', 'Stretch those fingers.', 'Neck: roll it slowly.'],
      'pausa-longa': ['Get up.', 'Leave the chair.', 'Real break.'],
      dormir: ['Go to bed.', "It's {hora}. Bed.", 'Close it all. More tomorrow.'],
      'saudacao-manha': ['Good morning.'],
      'saudacao-tarde': ['Good afternoon.'],
      'saudacao-noite': ['Good evening.']
    }
  }
}

export default theme
