import type { MascotDefinition, MascotRenderProps } from './types'
import { resolveState } from './types'

/** Desenha um mascote no estado pedido, com o fallback do contrato. */
export function MascotView({ def, state, look, scale = 1 }: MascotRenderProps & { def: MascotDefinition; scale?: number }) {
  const { Component } = def
  return (
    <div className="fdb-mascot" style={{ width: def.size.w * scale, height: def.size.h * scale }}>
      <div style={{ width: def.size.w, height: def.size.h, transform: `scale(${scale})`, transformOrigin: '0 0' }}>
        <Component state={resolveState(def, state)} look={look} />
      </div>
      {state === 'yawn' && (
        <div className="fdb-mascot-zzz" aria-hidden="true">
          <span>Z</span>
          <span>z</span>
          <span>Z</span>
        </div>
      )}
    </div>
  )
}
