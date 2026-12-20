// Ícones pixel 9×9 desenhados à mão: "x" = pixel aceso (cor do texto), "." = vazio.
import type { ComponentType } from 'react'
import type { IconName } from '../../theme/types'

const G: Partial<Record<IconName | 'coracao', string>> = {
  hoje: '....x....|...xxx...|..xx.xx..|.xx...xx.|xxxxxxxxx|.x.....x.|.x.xxx.x.|.x.x.x.x.|.xxx.xxx.',
  rotina: '.........|xx.xxxxxx|xx.......|.........|xx.xxxxxx|xx.......|.........|xx.xxxxx.|xx.......',
  lab: '..xxxxx..|...x.x...|...x.x...|...x.x...|..x...x..|.x.....x.|x.xxxxx.x|x.xxxxx.x|.xxxxxxx.',
  config: '...x.x...|.x.xxx.x.|..xxxxx..|xxxx.xxxx|.xx...xx.|xxxx.xxxx|..xxxxx..|.x.xxx.x.|...x.x...',
  pausa: '.........|.xx...xx.|.xx...xx.|.xx...xx.|.xx...xx.|.xx...xx.|.xx...xx.|.xx...xx.|.........',
  olho: '.........|...xxx...|.xx...xx.|x..xxx..x|x.xx.xx.x|x..xxx..x|.xx...xx.|...xxx...|.........',
  agua: '....x....|...xxx...|...xxx...|..xxxxx..|.xxxxxxx.|.xx.xxxx.|.xx.xxxx.|..xxxxx..|...xxx...',
  relogio: '..xxxxx..|.x.....x.|x...x...x|x...x...x|x...xxx.x|x.......x|x.......x|.x.....x.|..xxxxx..',
  sessao: 'xxxxxxxxx|.x.....x.|..x...x..|...xxx...|....x....|...x.x...|..x.x.x..|.xxxxxxx.|xxxxxxxxx',
  app: 'xxxxxxxxx|x.x.x...x|xxxxxxxxx|x.......x|x.......x|x.......x|x.......x|x.......x|xxxxxxxxx',
  foco: '..xxxxx..|.x.....x.|x..xxx..x|x.x...x.x|x.x.x.x.x|x.x...x.x|x..xxx..x|.x.....x.|..xxxxx..',
  dormir: 'xxxxx....|...x.....|..x......|.x..xxx..|xxxx..x..|.....x...|....xxx..|.........|.........',
  som: '.........|...x...x.|..xx.x..x|xxxx..x.x|xxxx..x.x|xxxx..x.x|..xx.x..x|...x...x.|.........',
  mudo: '.........|...x.....|..xx.....|xxxx.x.x.|xxxx..x..|xxxx.x.x.|..xx.....|...x.....|.........',
  check: '.........|........x|.......xx|x.....xx.|xx...xx..|.xx.xx...|..xxx....|...x.....|.........',
  fechar: 'xx.....xx|.xx...xx.|..xx.xx..|...xxx...|....x....|...xxx...|..xx.xx..|.xx...xx.|xx.....xx',
  minimizar: '.........|.........|.........|.........|.........|.........|.........|xxxxxxxxx|xxxxxxxxx',
  play: '..x......|..xx.....|..xxx....|..xxxx...|..xxxxx..|..xxxx...|..xxx....|..xx.....|..x......',
  tema: '..xxxxx..|.x.....x.|x.x.x...x|x.......x|x.x....x.|x...xx.x.|.x..xx..x|..xx...x.|....xxx..',
  sol: '....x....|.x.....x.|...xxx...|..xxxxx..|x.xxxxx.x|..xxxxx..|...xxx...|.x.....x.|....x....',
  lua: '..xxxx...|.xxx.....|xxx......|xxx......|xxx......|xxx......|xxx....x.|.xxx.xxx.|..xxxxx..',
  alongar: 'x..xxx..x|.x.xxx.x.|..xxxxx..|...xxx...|...xxx...|...x.x...|..xx.xx..|..x...x..|.xx...xx.',
  estrela: '....x....|....x....|...xxx...|xxxxxxxxx|.xxxxxxx.|..xxxxx..|..xx.xx..|.xx...xx.|.x.....x.',
  agenda: '.x.....x.|xxxxxxxxx|xxxxxxxxx|x.......x|x.x.x.x.x|x.......x|x.x.x.x.x|x.......x|xxxxxxxxx',
  limite: '...xxx...|....x....|..xxxxx..|.x.....x.|x...x...x|x...x...x|x....x..x|.x.....x.|..xxxxx..',
  mais: '...xxx...|...xxx...|...xxx...|xxxxxxxxx|xxxxxxxxx|xxxxxxxxx|...xxx...|...xxx...|...xxx...',
  lixo: '...xxx...|xxxxxxxxx|.........|.xxxxxxx.|.x.x.x.x.|.x.x.x.x.|.x.x.x.x.|.x.x.x.x.|..xxxxx..',
  editar: '......xx.|.....x.xx|....x.xx.|...x.xx..|..x.xx...|.x.xx....|xxxx.....|xxx......|.........',
  link: '...xxxxx.|......xx.|.....x.x.|xxx.x..x.|x..x.....|x.......x|x.......x|x.......x|xxxxxxxxx',
  aviso: '....x....|...xxx...|..xxxxx..|..xxxxx..|..xxxxx..|.xxxxxxx.|xxxxxxxxx|.........|...xxx...',
  coracao: '.xx...xx.|xxxx.xxxx|xxxxxxxxx|xxxxxxxxx|.xxxxxxx.|..xxxxx..|...xxx...|....x....|.........'
}

export function PixelGlyph({ grid, size, className }: { grid: string; size: number; className?: string }) {
  const rows = grid.split('|')
  const w = rows[0].length
  return (
    <svg className={`px-icon ${className ?? ''}`} width={size} height={size} viewBox={`0 0 ${w} ${rows.length}`} shapeRendering="crispEdges" aria-hidden="true">
      {rows.flatMap((r, y) => [...r].map((c, x) => (c === 'x' ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="currentColor" /> : null)))}
    </svg>
  )
}

export const HEART = G.coracao!

export const PIXEL_ICONS = Object.fromEntries(
  Object.entries(G).map(([name, grid]) => {
    const C = ({ size }: { size: number }) => <PixelGlyph grid={grid!} size={Math.max(9, Math.round(size / 9) * 9)} />
    return [name, C]
  })
) as Partial<Record<IconName, ComponentType<{ size: number }>>>
