// Mascote pixel art feito a partir do sprite 16×32 do personagem do autor (canvas 22×36 para caber braços erguidos).
// Formato "spritesheet em texto": cada quadro é uma grade de letras (frames.ts),
// desenhada como retângulos SVG nítidos. Entrada e saída usam o ciclo de andar original.
import { useEffect, useMemo, useState } from 'react'
import type { MascotDefinition, MascotRenderProps, MascotState } from '../../mascot/types'
import { FRAMES, PALETTE } from './frames'
import './pixel-avatar.css'

/** Que quadros cada estado usa, em que ordem e em que velocidade. */
const ANIM: Record<MascotState, { frames: string; seq: number[]; fps: number }> = {
  enter: { frames: 'walk', seq: [0, 1, 2, 3], fps: 6 },
  exit: { frames: 'walk', seq: [0, 1, 2, 3], fps: 6 },
  idle: { frames: 'idle', seq: [0, 0, 0, 0, 0, 0, 0, 0, 3], fps: 4 },
  talk: { frames: 'talk', seq: [0, 1], fps: 5 },
  point: { frames: 'point', seq: [0, 1], fps: 3 },
  drink: { frames: 'drink', seq: [0, 0, 1, 1, 1], fps: 2 },
  stretch: { frames: 'stretch', seq: [0, 1], fps: 1.5 },
  yawn: { frames: 'yawn', seq: [0, 0, 1], fps: 1.5 },
  celebrate: { frames: 'celebrate', seq: [0, 1], fps: 4 }
}

type Rect = { x: number; y: number; w: number; c: string }

/** Junta pixels vizinhos da mesma cor numa linha só (menos elementos no SVG). */
function toRects(grid: string[]): Rect[] {
  const out: Rect[] = []
  grid.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const ch = row[x]
      let w = 1
      while (row[x + w] === ch) w++
      if (ch !== '.') out.push({ x, y, w, c: PALETTE[ch] })
      x += w
    }
  })
  return out
}

const CACHE = new Map<string[], Rect[]>()
const rectsOf = (grid: string[]): Rect[] => {
  let r = CACHE.get(grid)
  if (!r) CACHE.set(grid, (r = toRects(grid)))
  return r
}

// Detalhes pixel por cima: "Z" do bocejo e brilhos da comemoração.
const ZZZ = ['ooo', '..o', '.o.', 'o..', 'ooo']
const SPARK = ['.o.', 'ooo', '.o.']
function Bits({ grid, x, y, color, className }: { grid: string[]; x: number; y: number; color: string; className: string }) {
  return (
    <g className={className}>
      {grid.flatMap((row, j) =>
        [...row].map((ch, i) => (ch === 'o' ? <rect key={`${i}-${j}`} x={x + i} y={y + j} width={1} height={1} fill={color} /> : null))
      )}
    </g>
  )
}

function PixelAvatar({ state }: MascotRenderProps) {
  const anim = ANIM[state] ?? ANIM.idle
  const [tick, setTick] = useState(0)
  useEffect(() => {
    setTick(0)
    const t = setInterval(() => setTick((v) => v + 1), 1000 / anim.fps)
    return () => clearInterval(t)
  }, [state, anim.fps])

  const frames = FRAMES[anim.frames] ?? FRAMES.idle
  const grid = frames[anim.seq[tick % anim.seq.length]] ?? frames[0]
  const rects = useMemo(() => rectsOf(grid), [grid])

  return (
    <svg viewBox="0 -2 22 38" className={`pa pa-${state}`} width="100%" height="100%" shapeRendering="crispEdges">
      <rect className="pa-shadow" x={6} y={35} width={10} height={1} />
      <g className="pa-body">
        {rects.map((r) => (
          <rect key={`${r.x}-${r.y}`} x={r.x} y={r.y} width={r.w} height={1} fill={r.c} />
        ))}
      </g>
      {state === 'yawn' && <Bits grid={ZZZ} x={18} y={2} color="#e9e9e9" className="pa-zzz" />}
      {state === 'celebrate' && (
        <>
          <Bits grid={SPARK} x={0} y={4} color="#ffe14d" className="pa-spark a" />
          <Bits grid={SPARK} x={19} y={10} color="#7cc6ff" className="pa-spark b" />
          <Bits grid={SPARK} x={17} y={-1} color="#ff7ab8" className="pa-spark c" />
        </>
      )}
    </svg>
  )
}

const pixelAvatar: MascotDefinition = {
  id: 'pixel-avatar',
  name: 'Avatar pixel',
  author: 'ThomskLZ',
  description: { 'pt-BR': 'O personagem do autor em pixel art 16×32.', en: "The author's character in 16×32 pixel art." },
  size: { w: 121, h: 209 },
  states: ['enter', 'idle', 'talk', 'point', 'drink', 'stretch', 'yawn', 'celebrate', 'exit'],
  timing: { enter: 900, exit: 800 },
  Component: PixelAvatar
}

export default pixelAvatar
