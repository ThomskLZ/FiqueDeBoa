// Tema Frutiger Aero: céu com nuvens, colinas verdes, água, bolhas subindo e vidro brilhante.
// O céu muda com a hora do dia (amanhecer, dia, entardecer, noite). Tudo desenhado em CSS/SVG,
// sem imagens nem marcas de terceiros.
import './aero.css'
import { useEffect, useMemo, useState } from 'react'
import { useTheme } from '../../theme/ThemeProvider'
import { useT } from '../../i18n'
import type { OverlayFrameProps, ThemeDefinition, ToastFrameProps } from '../../theme/types'

type DayPart = 'dawn' | 'day' | 'dusk' | 'night'

// Fotos de fundo: solte arquivos em themes/aero/fundos/ com o nome da hora do dia
// (dia.jpg, amanhecer.jpg, entardecer.jpg, noite.jpg; png/webp também valem).
// Sem a foto da hora, usa a de "dia"; sem nenhuma, usa o céu desenhado em CSS.
const PHOTOS = import.meta.glob('./fundos/*.{jpg,jpeg,png,webp}', { eager: true, import: 'default' }) as Record<string, string>
const PHOTO_NAME: Record<DayPart, string> = { dawn: 'amanhecer', day: 'dia', dusk: 'entardecer', night: 'noite' }
function photoFor(part: DayPart): string | undefined {
  const find = (name: string) => Object.entries(PHOTOS).find(([path]) => path.split('/').pop()!.split('.')[0] === name)?.[1]
  return find(PHOTO_NAME[part]) ?? find('dia')
}
const partOf = (h: number): DayPart => (h >= 5 && h < 8 ? 'dawn' : h >= 8 && h < 17 ? 'day' : h >= 17 && h < 19 ? 'dusk' : 'night')

function useDayPart(): DayPart {
  const [part, setPart] = useState(() => partOf(new Date().getHours()))
  useEffect(() => {
    const id = setInterval(() => setPart(partOf(new Date().getHours())), 5 * 60_000)
    return () => clearInterval(id)
  }, [])
  return part
}

function Bubbles({ n = 14 }: { n?: number }) {
  const list = useMemo(
    () => Array.from({ length: n }, (_, i) => ({ x: (i * 41 + 7) % 100, s: 10 + ((i * 17) % 34), d: 9 + ((i * 7) % 12), delay: -((i * 13) % 20) })),
    [n]
  )
  return (
    <>
      {list.map((b, i) => (
        <span key={i} className="ae-bubble" style={{ left: `${b.x}%`, width: b.s, height: b.s, animationDuration: `${b.d}s`, animationDelay: `${b.delay}s` }} />
      ))}
    </>
  )
}

function Scene({ bubbles = 14 }: { bubbles?: number }) {
  const part = useDayPart()
  const photo = photoFor(part)
  return (
    <div className={`ae-bg part-${part} ${photo ? 'has-photo' : ''}`} aria-hidden="true" style={photo ? { backgroundImage: `url(${photo})` } : undefined}>
      <div className="ae-sun" />
      <div className="ae-stars" />
      <div className="ae-cloud c1" />
      <div className="ae-cloud c2" />
      <div className="ae-cloud c3" />
      <svg className="ae-hills" viewBox="0 0 1200 300" preserveAspectRatio="none">
        <defs>
          <linearGradient id="ae-h1" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--ae-hill-a)" />
            <stop offset="1" stopColor="var(--ae-hill-b)" />
          </linearGradient>
          <linearGradient id="ae-h2" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--ae-hill-c)" />
            <stop offset="1" stopColor="var(--ae-hill-d)" />
          </linearGradient>
          <linearGradient id="ae-water" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--ae-water-a)" />
            <stop offset="1" stopColor="var(--ae-water-b)" />
          </linearGradient>
        </defs>
        <path d="M0 170 C 220 90 420 120 620 150 S 1000 110 1200 140 L1200 300 L0 300Z" fill="url(#ae-h1)" opacity="0.85" />
        <path d="M0 230 C 260 160 520 200 760 215 S 1080 190 1200 205 L1200 300 L0 300Z" fill="url(#ae-h2)" />
        <path d="M0 268 C 300 252 600 262 900 256 S 1150 262 1200 258 L1200 300 L0 300Z" fill="url(#ae-water)" />
        <path d="M80 272 h160 M420 280 h220 M820 274 h180" stroke="rgba(255,255,255,0.65)" strokeWidth="2" strokeLinecap="round" className="ae-glint" />
      </svg>
      <div className="ae-bubbles">
        <Bubbles n={bubbles} />
      </div>
    </div>
  )
}

function Background() {
  return (
    <>
      <Scene />
      {/* Gradiente de gel usado pelo anel (stroke: url(#ae-gel)). */}
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          <linearGradient id="ae-gel" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#9be4ff" />
            <stop offset="0.5" stopColor="#1e9be0" />
            <stop offset="1" stopColor="#0a6fc2" />
          </linearGradient>
        </defs>
      </svg>
    </>
  )
}

function ToastFrame({ icon = 'relogio', scene, title, body, actions }: ToastFrameProps) {
  const { ui } = useTheme()
  return (
    <div className="ae-glass ae-toast">
      <div className="ae-orb">{scene ? <ui.Scene name={scene} size="sm" /> : <ui.Icon name={icon} size={24} />}</div>
      <div className="ae-toast-text">
        <div className="ae-toast-title">{title}</div>
        {body && <div className="ae-toast-body">{body}</div>}
        {actions && actions.length > 0 && (
          <div className="ae-toast-actions">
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

function OverlayFrame({ icon = 'pausa', scene, kicker, title, body, countdownSec, actions, onDismiss }: OverlayFrameProps) {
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
    <div className="ae-overlay">
      <Scene bubbles={24} />
      <div className="ae-overlay-main">
        {scene && (
          <div className="ae-scene-glass">
            <ui.Scene name={scene} />
          </div>
        )}
        <div className="ae-kicker">{kicker ?? t('notice.long')}</div>
        {left != null ? (
          <div className="ae-glass-digits">
            {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
          </div>
        ) : (
          !scene && (
            <div className="ae-orb big">
              <ui.Icon name={icon} size={64} />
            </div>
          )
        )}
        <div className="ae-glass ae-overlay-card">
          <div className="ae-overlay-title">{title}</div>
          {body && <p className="ae-overlay-body">{body}</p>}
          <div className="ae-overlay-actions">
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
        <div className="ae-optional">{t('notice.optional')}</div>
      </div>
    </div>
  )
}

const sine = (freq: number, dur: number, delay = 0, gain = 0.22, freqEnd?: number) => ({ wave: 'sine' as const, freq, freqEnd, dur, delay, gain })

const theme: ThemeDefinition = {
  id: 'aero',
  name: 'Frutiger Aero',
  author: 'FiqueDeBoa',
  description: {
    'pt-BR': 'Céu, água, bolhas e vidro brilhante. Muda com a hora do dia.',
    en: 'Sky, water, bubbles and glossy glass. Changes with the time of day.'
  },
  mascot: 'bolota',
  swatch: ['#58b6f2', '#e9f7ff', '#6fd14a', '#1e9be0', '#ffffff'],
  mode: 'light',
  iconStroke: 2,
  tokens: {
    bg: '#8fd0f7',
    surface: 'rgba(255, 255, 255, 0.62)',
    'surface-2': 'rgba(255, 255, 255, 0.4)',
    ink: '#0b3756',
    'ink-soft': '#3d6a88',
    line: 'rgba(255, 255, 255, 0.85)',
    accent: '#1e9be0',
    'accent-ink': '#ffffff',
    good: '#55c234',
    warn: '#ffae2b',
    bad: '#e8473f',
    'tone-warm': 'rgba(255, 236, 170, 0.7)',
    'tone-cool': 'rgba(190, 232, 255, 0.72)',
    'tone-fresh': 'rgba(210, 248, 190, 0.72)',
    'tone-pop': 'rgba(255, 214, 240, 0.72)',
    'tone-calm': 'rgba(222, 226, 255, 0.72)',
    'cat-produtivo': '#5fd13a',
    'cat-neutro': '#64c3f5',
    'cat-distracao': '#ff7a59',
    'cat-jogo': '#9b6cff',
    'cat-afk': 'transparent',
    radius: '22px',
    'radius-sm': '14px',
    'border-w': '1px',
    shadow: '0 12px 30px rgba(10, 70, 130, 0.22)',
    'shadow-press': '0 4px 10px rgba(10, 70, 130, 0.2)',
    'font-display': "'Segoe UI Variable Display', 'Segoe UI', sans-serif",
    'font-body': "'Segoe UI Variable Text', 'Segoe UI', sans-serif",
    gap: '18px',
    pad: '20px'
  },
  primitives: { Background, ToastFrame, OverlayFrame },
  sounds: {
    click: { synth: [sine(1400, 0.05, 0, 0.12, 1900)] },
    toast: { synth: [sine(520, 0.12, 0, 0.25, 1180), sine(1568, 0.4, 0.08, 0.08)] },
    'break-start': { synth: [sine(659, 0.6, 0, 0.18), sine(988, 0.6, 0.12, 0.14), sine(1319, 0.8, 0.24, 0.1)] },
    'break-end': { synth: [sine(400, 0.1, 0, 0.25, 1000), sine(1760, 0.5, 0.1, 0.07)] },
    success: { synth: [sine(784, 0.3, 0, 0.16), sine(1047, 0.3, 0.1, 0.14), sine(1568, 0.7, 0.2, 0.1)] },
    'buddy-hi': { synth: [sine(300, 0.1, 0, 0.3, 900), sine(500, 0.1, 0.12, 0.25, 1300)] },
    dismiss: { synth: [sine(900, 0.12, 0, 0.18, 300)] }
  },
  copy: {
    'pt-BR': {
      'tempo-continuo': [
        '{tempo} seguidos. Que tal um pouco de ar fresco?',
        'Já faz {tempo}. Respira fundo e se mexe um pouco.',
        '{tempo} na tela. O céu lá fora tá te esperando.'
      ],
      'regra-20': [
        'Olhe para longe, como quem olha o horizonte. 20 s.',
        'Descansa os olhos: algo bem distante, 20 segundos.',
        'Pisca devagar e olha pela janela.'
      ],
      'micro-pausa': ['Solta os ombros. Leve como uma bolha.', 'Alonga os braços para o céu.', 'Gira o pescoço com calma.'],
      'pausa-longa': ['Hora de respirar.', 'Vai tomar um ar.', 'Uma pausa de verdade.'],
      dormir: ['Hora de descansar.', 'Já são {hora}. A noite tá calma.', 'Desliga devagar. Amanhã o céu tá azul de novo.'],
      'saudacao-manha': ['Bom dia.'],
      'saudacao-tarde': ['Boa tarde.'],
      'saudacao-noite': ['Boa noite.']
    },
    en: {
      'tempo-continuo': [
        '{tempo} straight. How about some fresh air?',
        "It's been {tempo}. Breathe in and move a little.",
        '{tempo} on the screen. The sky outside is waiting.'
      ],
      'regra-20': ['Look far away, like at the horizon. 20 s.', 'Rest your eyes: something far away, 20 seconds.', 'Blink slowly and look out the window.'],
      'micro-pausa': ['Drop your shoulders. Light as a bubble.', 'Stretch your arms up to the sky.', 'Roll your neck gently.'],
      'pausa-longa': ['Time to breathe.', 'Go get some air.', 'A real break.'],
      dormir: ['Time to rest.', "It's {hora}. The night is calm.", 'Wind down slowly. Tomorrow the sky is blue again.'],
      'saudacao-manha': ['Good morning.'],
      'saudacao-tarde': ['Good afternoon.'],
      'saudacao-noite': ['Good evening.']
    }
  }
}

export default theme
