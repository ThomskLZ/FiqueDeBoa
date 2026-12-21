// Cenas animadas dos avisos: uma por tipo (vista, alongar, água, ampulheta, lua, limite, jogo...).
// Vetor + CSS, coloridas pelos tokens do tema (--fdb-*). Um tema pode trocar o primitivo `Scene`
// inteiro, ou só restilizar estas classes (.fdb-scene-*) no próprio CSS.
import type { ReactElement } from 'react'
import type { SceneName, SceneProps } from '../theme/types'
import './scenes.css'

function Eyes() {
  return (
    <>
      {/* longe: morrinho, árvore e a distância */}
      <g className="sc-far">
        <path d="M150 118 q18 -26 40 0 z" className="sc-fill-b" />
        <rect x="171" y="96" width="3" height="14" className="sc-fill-ink" />
        <circle cx="172.5" cy="93" r="8" className="sc-fill-good" />
      </g>
      <path d="M108 80 H150" className="sc-dash" />
      <text x="129" y="72" className="sc-label" textAnchor="middle">
        6 m
      </text>
      {/* olho */}
      <path d="M18 80 Q60 38 102 80 Q60 122 18 80 Z" className="sc-white" />
      <g className="sc-iris">
        <circle cx="60" cy="80" r="17" className="sc-fill-a" />
        <circle cx="60" cy="80" r="8" className="sc-fill-ink" />
        <circle cx="55" cy="75" r="3.5" fill="#fff" />
      </g>
      <path d="M18 80 Q60 38 102 80 Q60 122 18 80 Z" className="sc-stroke" fill="none" />
      <path d="M14 80 Q60 34 106 80 Q60 34 14 80 Z" className="sc-lid sc-fill-skin" />
    </>
  )
}

function Stretch() {
  return (
    <>
      <circle cx="100" cy="132" r="40" className="sc-fill-b sc-soft" />
      <g className="sc-figure">
        <circle cx="100" cy="52" r="13" className="sc-fill-ink" />
        <path d="M100 66 V112 M100 112 L86 146 M100 112 L114 146" className="sc-limb" />
        <path d="M100 74 L74 96" className="sc-limb sc-arm-l" />
        <path d="M100 74 L126 96" className="sc-limb sc-arm-r" />
      </g>
      <g className="sc-sparks">
        <path d="M58 30 l6 6 M142 30 l-6 6 M100 14 v8" className="sc-stroke-a" />
      </g>
    </>
  )
}

function Water() {
  return (
    <>
      <defs>
        <clipPath id="sc-glass">
          <path d="M66 36 H134 L124 146 H76 Z" />
        </clipPath>
      </defs>
      <path d="M100 0 q-7 12 0 16 q7 -4 0 -16 z" className="sc-drop sc-fill-water" />
      <g clipPath="url(#sc-glass)">
        <g className="sc-water">
          <path d="M40 0 q15 -8 30 0 t30 0 t30 0 t30 0 t30 0 V140 H40 Z" className="sc-fill-water sc-wave" transform="translate(0 100)" />
        </g>
        <circle cx="90" cy="140" r="3" className="sc-bubble b1" />
        <circle cx="110" cy="140" r="2" className="sc-bubble b2" />
        <circle cx="100" cy="140" r="2.5" className="sc-bubble b3" />
      </g>
      <path d="M66 36 H134 L124 146 H76 Z" className="sc-stroke" fill="none" />
      <path d="M74 46 L82 136" className="sc-shine" />
    </>
  )
}

function Hourglass() {
  return (
    <g className="sc-hourglass">
      <path d="M62 20 H138 M62 140 H138" className="sc-limb" />
      <path d="M70 24 C70 62 98 70 98 80 C98 90 70 98 70 136 H130 C130 98 102 90 102 80 C102 70 130 62 130 24 Z" className="sc-white sc-stroke" />
      <path d="M76 30 H124 C122 56 104 66 100 76 C96 66 78 56 76 30 Z" className="sc-sand-top sc-fill-warm" />
      <path d="M100 82 V132" className="sc-stream" />
      <path d="M74 132 H126 C122 116 106 108 100 106 C94 108 78 116 74 132 Z" className="sc-sand-bottom sc-fill-warm" />
    </g>
  )
}

function Moon() {
  return (
    <>
      <defs>
        <mask id="sc-crescent">
          <rect width="200" height="160" fill="#fff" />
          <circle cx="112" cy="62" r="40" fill="#000" />
        </mask>
      </defs>
      <circle cx="90" cy="80" r="46" className="sc-fill-warm sc-moon" mask="url(#sc-crescent)" />
      {[
        [30, 30, 0],
        [160, 40, 0.6],
        [150, 120, 1.2],
        [40, 130, 1.8],
        [175, 85, 2.4]
      ].map(([x, y, d]) => (
        <path
          key={`${x}`}
          d={`M${x} ${y - 6} L${x + 1.6} ${y - 1.6} L${x + 6} ${y} L${x + 1.6} ${y + 1.6} L${x} ${y + 6} L${x - 1.6} ${y + 1.6} L${x - 6} ${y} L${x - 1.6} ${y - 1.6} Z`}
          className="sc-star sc-fill-a"
          style={{ animationDelay: `${d}s` }}
        />
      ))}
      <text x="140" y="70" className="sc-z z1">
        z
      </text>
      <text x="150" y="70" className="sc-z z2">
        z
      </text>
      <text x="160" y="70" className="sc-z z3">
        Z
      </text>
    </>
  )
}

function Outside() {
  return (
    <>
      <circle cx="150" cy="70" r="24" className="sc-sun sc-fill-warm" />
      <path d="M0 140 Q50 112 100 132 T200 124 V160 H0 Z" className="sc-fill-good sc-hill" />
      <path d="M150 28 l-4 -4 M150 28 l4 -4" className="sc-bird sc-stroke-ink" />
      <g className="sc-monitor">
        <rect x="34" y="44" width="92" height="62" rx="6" className="sc-fill-ink" />
        <rect x="40" y="50" width="80" height="50" rx="3" className="sc-screen sc-fill-b" />
        <path d="M70 106 L66 122 H94 L90 106" className="sc-fill-ink" />
      </g>
    </>
  )
}

const PAD =
  'M70 61 C77 59 80 64 87 64 H113 C120 64 123 59 130 61 C148 59 157 68 162 84 C169 104 174 122 171 136 C168 149 154 150 147 139 C141 130 137 121 126 120 H74 C63 121 59 130 53 139 C46 150 32 149 29 136 C26 122 31 104 38 84 C43 68 52 59 70 61 Z'

function GameOver() {
  return (
    <>
      <defs>
        <clipPath id="sc-pad-clip">
          <path d={PAD} />
        </clipPath>
      </defs>
      <g className="sc-hearts">
        {[0, 1, 2].map((i) => (
          <path key={i} transform={`translate(${62 + i * 28} 14)`} d="M10 18 C4 13 0 10 0 5.5 C0 2 2.6 0 5.2 0 C7.4 0 9.2 1.2 10 3 C10.8 1.2 12.6 0 14.8 0 C17.4 0 20 2 20 5.5 C20 10 16 13 10 18 Z" className={`sc-heart h${i} sc-fill-bad`} />
        ))}
      </g>
      <g className="sc-pad">
        {/* gatilhos, atrás do corpo */}
        <path d="M46 68 C47 54 54 49 64 49 C74 49 79 54 79 66 Z" className="sc-pad-trigger" />
        <path d="M154 68 C153 54 146 49 136 49 C126 49 121 54 121 66 Z" className="sc-pad-trigger" />
        <path d={PAD} className="sc-pad-shell" />
        <g clipPath="url(#sc-pad-clip)">
          {/* punhos de outra cor e sombra embaixo */}
          <path d="M20 160 V96 C38 94 52 104 58 118 C61 126 58 140 60 160 Z" className="sc-fill-game" />
          <path d="M180 160 V96 C162 94 148 104 142 118 C139 126 142 140 140 160 Z" className="sc-fill-game" />
          <path d="M44 74 C50 65 60 64 74 66" className="sc-pad-shine" />
        </g>
        <path d={PAD} className="sc-pad-line" />
        <rect x="87" y="70" width="26" height="15" rx="4" className="sc-fill-game" />
        {/* direcional */}
        <path d="M56 76 h8 v6 h6 v8 h-6 v6 h-8 v-6 h-6 v-8 h6 Z" className="sc-pad-dark" />
        {/* botões */}
        <circle cx="140" cy="77" r="4.6" className="sc-btn sc-fill-good" />
        <circle cx="149" cy="86" r="4.6" className="sc-btn bB sc-fill-bad" />
        <circle cx="140" cy="95" r="4.6" className="sc-btn bA sc-fill-water" />
        <circle cx="131" cy="86" r="4.6" className="sc-btn sc-fill-warm" />
        {/* analógicos */}
        {[80, 120].map((x) => (
          <g key={x}>
            <circle cx={x} cy="106" r="11" className="sc-pad-dark" />
            <g className={`sc-stick s${x}`}>
              <circle cx={x} cy="105" r="7.5" className="sc-pad-cap" />
              <circle cx={x} cy="105" r="4" className="sc-pad-dip" />
            </g>
          </g>
        ))}
      </g>
      <text x="100" y="152" textAnchor="middle" className="sc-gameover">
        GAME OVER
      </text>
    </>
  )
}

function Checklist() {
  return (
    <>
      <rect x="50" y="18" width="100" height="128" rx="10" className="sc-white sc-stroke" />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x="64" y={40 + i * 32} width="16" height="16" rx="4" className="sc-stroke" fill="none" />
          <path d={`M67 ${48 + i * 32} l4 4 l7 -8`} className={`sc-check c${i}`} />
          <rect x="88" y={45 + i * 32} width={46 - i * 8} height="6" rx="3" className="sc-fill-soft" />
        </g>
      ))}
    </>
  )
}

function Bell() {
  return (
    <>
      <rect x="36" y="40" width="96" height="96" rx="10" className="sc-white sc-stroke" />
      <rect x="36" y="40" width="96" height="24" rx="10" className="sc-fill-a" />
      <rect x="36" y="56" width="96" height="8" className="sc-fill-a" />
      <text x="84" y="116" textAnchor="middle" className="sc-day">
        10
      </text>
      <g className="sc-bell">
        <path d="M152 44 c-14 0 -18 12 -18 26 l-6 12 h48 l-6 -12 c0 -14 -4 -26 -18 -26 z" className="sc-fill-warm sc-stroke" />
        <circle cx="152" cy="88" r="5" className="sc-fill-ink" />
      </g>
      <path d="M180 50 q8 12 0 24 M188 44 q12 18 0 36" className="sc-ring sc-stroke-a" fill="none" />
    </>
  )
}

function Target() {
  return (
    <>
      <circle cx="100" cy="82" r="58" className="sc-white sc-stroke sc-pulse p1" />
      <circle cx="100" cy="82" r="40" className="sc-fill-b sc-pulse p2" />
      <circle cx="100" cy="82" r="22" className="sc-white sc-pulse p3" />
      <circle cx="100" cy="82" r="9" className="sc-fill-bad" />
      <g className="sc-arrow">
        <path d="M100 82 L168 30" className="sc-limb" />
        <path d="M168 30 l12 -4 l-4 12 z M162 26 l8 -10 M172 36 l10 -8" className="sc-fill-ink sc-stroke-ink" />
      </g>
    </>
  )
}

const SCENES: Record<SceneName, () => ReactElement> = {
  eyes: Eyes,
  stretch: Stretch,
  water: Water,
  hourglass: Hourglass,
  moon: Moon,
  outside: Outside,
  gameover: GameOver,
  checklist: Checklist,
  bell: Bell,
  target: Target
}

export function Scene({ name, size = 'lg' }: SceneProps) {
  const Art = SCENES[name]
  if (!Art) return null
  return (
    <svg className={`fdb-scene fdb-scene-${name} size-${size}`} viewBox="0 0 200 160" aria-hidden="true">
      <Art />
    </svg>
  )
}
