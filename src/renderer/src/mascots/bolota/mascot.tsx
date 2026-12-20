// Bolota: mascote PROVISÓRIO, só para testar o contrato e a janela flutuante.
// O mascote de verdade vem depois, desenhado por você, como outro pacote nesta pasta.
import type { MascotDefinition, MascotRenderProps } from '../../mascot/types'
import './bolota.css'

const INK = 'var(--bo-ink)'

function Arm({ side }: { side: 'l' | 'r' }) {
  const d = side === 'l' ? 'M32 130 q-22 16 -16 44' : 'M168 130 q22 16 16 44'
  return (
    <g className={`bo-arm bo-arm-${side}`}>
      <path d={d} fill="none" stroke={INK} strokeWidth="16" strokeLinecap="round" />
      <path d={d} fill="none" stroke="var(--bo-fill)" strokeWidth="7" strokeLinecap="round" />
      {side === 'r' && (
        // Copo: só aparece no estado "drink" e anda junto com a mão.
        <g className="bo-cup">
          <rect x="173" y="164" width="22" height="26" rx="4" fill="#7cc6ff" stroke={INK} strokeWidth="4" />
          <path d="M195 170 q9 2 0 12" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
          <path d="M177 172 h14" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
        </g>
      )}
    </g>
  )
}

function Bolota({ state, look }: MascotRenderProps) {
  const lx = (look?.x ?? 0) * 5
  const ly = (look?.y ?? 0) * 4
  return (
    <svg viewBox="0 0 200 220" className={`bo bo-${state}`} width="100%" height="100%">
      <ellipse className="bo-shadow" cx="100" cy="212" rx="54" ry="7" />
      <g className="bo-all">
        <g className="bo-legs">
          <rect x="70" y="176" width="20" height="28" rx="10" fill="var(--bo-fill)" stroke={INK} strokeWidth="5" />
          <rect x="110" y="176" width="20" height="28" rx="10" fill="var(--bo-fill)" stroke={INK} strokeWidth="5" />
        </g>
        <g className="bo-body">
          <path className="bo-leaf" d="M100 52 q-6 -26 22 -34 q0 24 -22 34z" fill="var(--bo-leaf)" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
          <ellipse cx="100" cy="120" rx="74" ry="70" fill="var(--bo-fill)" stroke={INK} strokeWidth="6" />
          <path d="M52 92 q10 -26 40 -32" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity="0.55" />
          <g className="bo-face" transform={`translate(${lx * 0.6} ${ly * 0.6})`}>
            <ellipse cx="62" cy="132" rx="11" ry="7" fill="var(--bo-cheek)" />
            <ellipse cx="138" cy="132" rx="11" ry="7" fill="var(--bo-cheek)" />
            {[76, 124].map((cx) => (
              <g key={cx} className="bo-eye">
                <ellipse cx={cx} cy="106" rx="13" ry="16" fill="#fff" stroke={INK} strokeWidth="5" />
                <circle cx={cx + lx} cy={108 + ly} r="6.5" fill={INK} />
                <circle cx={cx + lx + 2.5} cy={105 + ly} r="2" fill="#fff" />
              </g>
            ))}
            <g className="bo-mouth">
              <path className="bo-smile" d="M88 136 q12 12 24 0" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
              <ellipse className="bo-open" cx="100" cy="141" rx="10" ry="8" fill="#c2304a" stroke={INK} strokeWidth="5" />
              <ellipse className="bo-yawn-mouth" cx="100" cy="144" rx="13" ry="17" fill="#c2304a" stroke={INK} strokeWidth="5" />
              <path className="bo-grin" d="M84 134 q16 26 32 0z" fill="#c2304a" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
            </g>
          </g>
          <Arm side="l" />
          <Arm side="r" />
        </g>
        <g className="bo-zzz" fill={INK}>
          <path d="M150 52 h14 l-14 16 h14" fill="none" stroke={INK} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
          <path d="M170 26 h10 l-10 12 h10" fill="none" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round" />
        </g>
        <g className="bo-sparkles">
          {[
            [26, 52, 1],
            [176, 44, 0.8],
            [184, 120, 0.6],
            [14, 128, 0.7]
          ].map(([x, y, s]) => (
            <path
              key={`${x}-${y}`}
              d="M0 -12 C2 -3 3 -2 12 0 C3 2 2 3 0 12 C-2 3 -3 2 -12 0 C-3 -2 -2 -3 0 -12z"
              transform={`translate(${x} ${y}) scale(${s})`}
              fill="var(--bo-spark)"
              stroke={INK}
              strokeWidth="3"
            />
          ))}
        </g>
      </g>
    </svg>
  )
}

const bolota: MascotDefinition = {
  id: 'bolota',
  name: 'Bolota',
  author: 'FiqueDeBoa (provisório)',
  description: { 'pt-BR': 'Mascote provisório para testar o sistema.', en: 'Placeholder mascot for testing the system.' },
  size: { w: 150, h: 165 },
  states: ['enter', 'idle', 'talk', 'point', 'drink', 'stretch', 'yawn', 'celebrate', 'exit'],
  timing: { enter: 700, exit: 550 },
  Component: Bolota
}

export default bolota
