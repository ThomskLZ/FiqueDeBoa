// Ilustrações do tema Neo brutalismo: line art grossa, cores chapadas, carinhas.
import type { CSSProperties } from 'react'

const INK = 'var(--fdb-ink)'
const SW = 5

interface DoodleProps {
  size?: number
  color?: string
  style?: CSSProperties
  className?: string
}

export function FlowerFace({ size = 120, color = '#FF6B5B', style, className }: DoodleProps) {
  const petals = [0, 60, 120, 180, 240, 300]
  return (
    <svg className={className} style={style} width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
      {petals.map((a) => (
        <circle
          key={a}
          cx={60 + Math.cos((a * Math.PI) / 180) * 30}
          cy={60 + Math.sin((a * Math.PI) / 180) * 30}
          r={22}
          fill={color}
          stroke={INK}
          strokeWidth={SW}
        />
      ))}
      <circle cx={60} cy={60} r={26} fill={color} />
      <ellipse cx={51} cy={58} rx={7} ry={10} fill="#fff" stroke={INK} strokeWidth={4} />
      <ellipse cx={69} cy={58} rx={7} ry={10} fill="#fff" stroke={INK} strokeWidth={4} />
      <circle cx={52} cy={61} r={4} fill={INK} />
      <circle cx={70} cy={61} r={4} fill={INK} />
    </svg>
  )
}

export function Burst({ size = 110, color = '#FFD23F', text, style, className }: DoodleProps & { text?: string }) {
  const pts: string[] = []
  const n = 14
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? 40 : 54
    const a = (i / (n * 2)) * Math.PI * 2
    pts.push(`${60 + Math.cos(a) * r},${60 + Math.sin(a) * r}`)
  }
  return (
    <svg className={className} style={style} width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
      <polygon points={pts.join(' ')} fill={color} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
      {text && (
        <text x="60" y="67" textAnchor="middle" fontFamily="Archivo Black" fontSize="20" fill={INK}>
          {text}
        </text>
      )}
    </svg>
  )
}

export function Smiley({ size = 70, color = '#B8F35B', style, className }: DoodleProps) {
  return (
    <svg className={className} style={style} width={size} height={size} viewBox="0 0 70 70" aria-hidden="true">
      <circle cx="35" cy="35" r="30" fill={color} stroke={INK} strokeWidth={SW} />
      <ellipse cx="25" cy="29" rx="4" ry="6" fill={INK} />
      <ellipse cx="45" cy="29" rx="4" ry="6" fill={INK} />
      <path d="M20 41 Q35 56 50 41" fill="none" stroke={INK} strokeWidth={SW} strokeLinecap="round" />
    </svg>
  )
}

export function Sparkle({ size = 44, color = '#FF8FC7', style, className }: DoodleProps) {
  return (
    <svg className={className} style={style} width={size} height={size} viewBox="0 0 44 44" aria-hidden="true">
      <path
        d="M22 3 C24 15 29 20 41 22 C29 24 24 29 22 41 C20 29 15 24 3 22 C15 20 20 15 22 3 Z"
        fill={color}
        stroke={INK}
        strokeWidth={4}
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function Squiggle({ size = 140, color = INK, style, className }: DoodleProps) {
  return (
    <svg className={className} style={style} width={size} height={size * 0.3} viewBox="0 0 140 42" aria-hidden="true">
      <path
        d="M4 22 Q18 4 32 22 T60 22 T88 22 T116 22 T136 18"
        fill="none"
        stroke={color}
        strokeWidth={SW}
        strokeLinecap="round"
      />
    </svg>
  )
}
