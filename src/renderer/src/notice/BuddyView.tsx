// Janela do mascote: ele entra pela borda de baixo, faz o gesto, fala pelo balão e vai embora.
// A janela cobre a área de trabalho, mas só o mascote e o balão recebem clique.
import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { useTheme } from '../theme/ThemeProvider'
import { api } from '../core/store'
import { useT } from '../i18n'
import { useMascot } from '../mascot/registry'
import { MascotView } from '../mascot/MascotView'
import { useLook } from '../mascot/useLook'
import type { MascotDefinition, MascotState } from '../mascot/types'
import type { NoticeResult } from '../../../shared/types'
import { useCloseRequest, useContent, useNotice } from './hooks'

/** Sem resposta (e sem o mouse em cima), ele vai embora sozinho. */
const IGNORE_MS = 20_000
const POS_KEY = 'fdb-buddy-pos'
/** Espaço livre acima do mascote para caber o balão. */
const TOP_ROOM = 230

type Phase = 'enter' | 'ask' | 'counting' | 'done' | 'leaving'
interface Pos { x: number; y: number }

function clampPos(p: Pos, def: MascotDefinition): Pos {
  return {
    x: Math.min(Math.max(p.x, 0), window.innerWidth - def.size.w),
    y: Math.min(Math.max(p.y, TOP_ROOM), window.innerHeight - def.size.h)
  }
}

function initialPos(def: MascotDefinition): Pos {
  try {
    const saved = JSON.parse(localStorage.getItem(POS_KEY) ?? 'null') as { fx: number; fy: number } | null
    if (saved) return clampPos({ x: saved.fx * window.innerWidth, y: saved.fy * window.innerHeight }, def)
  } catch {
    /* posição salva inválida: usa a padrão */
  }
  return clampPos({ x: window.innerWidth - def.size.w - 70, y: window.innerHeight - def.size.h }, def)
}

export function BuddyView() {
  const { ui, play } = useTheme()
  const t = useT()
  const def = useMascot()
  const notice = useNotice()
  const content = useContent(notice)
  const [phase, setPhase] = useState<Phase>('enter')
  const [state, setState] = useState<MascotState>('enter')
  const [left, setLeft] = useState(0)
  const [pos, setPos] = useState<Pos>(() => initialPos(def))
  const hover = useRef(0)
  const drag = useRef<{ dx: number; dy: number } | null>(null)
  const mascotRef = useRef<HTMLDivElement>(null)
  const leaving = useRef(false)
  // Olha para o mouse (a janela recebe o movimento mesmo deixando o clique passar).
  const look = useLook(mascotRef)

  const setInteractive = (on: boolean): void => api.setBuddyInteractive(on)

  const leave = (result: NoticeResult): void => {
    if (!notice || leaving.current) return
    leaving.current = true
    if (result === 'dismiss' || result === 'snooze') play('dismiss')
    setPhase('leaving')
    setState('exit')
    setInteractive(false)
    setTimeout(() => api.noticeResult(notice.id, result), def.timing?.exit ?? 550)
  }

  useCloseRequest(() => {
    if (leaving.current) return
    leaving.current = true
    setPhase('leaving')
    setState('exit')
  })

  // Entrada → gesto do aviso.
  useEffect(() => {
    if (!content) return
    play('buddy-hi')
    const t0 = setTimeout(() => {
      setState(content.gesture)
      setPhase('ask')
    }, def.timing?.enter ?? 700)
    return () => clearTimeout(t0)
  }, [content]) // eslint-disable-line react-hooks/exhaustive-deps

  // Sem resposta → vai embora.
  useEffect(() => {
    if (phase !== 'ask') return
    const t1 = setInterval(() => {
      if (hover.current <= 0 && !drag.current) leave('ignored')
    }, IGNORE_MS)
    return () => clearInterval(t1)
  }, [phase]) // eslint-disable-line react-hooks/exhaustive-deps

  // Contagem da pausa.
  useEffect(() => {
    if (phase !== 'counting') return
    if (left <= 0) {
      play('break-end')
      setState('celebrate')
      setPhase('done')
      return
    }
    const t2 = setTimeout(() => setLeft((v) => v - 1), 1000)
    return () => clearTimeout(t2)
  }, [phase, left]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (phase !== 'done') return
    const t3 = setTimeout(() => leave('done'), 2200)
    return () => clearTimeout(t3)
  }, [phase]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!notice || !content) return null

  const hit = {
    onMouseEnter: () => {
      hover.current += 1
      setInteractive(true)
    },
    onMouseLeave: () => {
      hover.current = Math.max(0, hover.current - 1)
      if (hover.current === 0 && !drag.current) setInteractive(false)
    }
  }

  const onPointerDown = (e: RPointerEvent<HTMLDivElement>): void => {
    drag.current = { dx: e.clientX - pos.x, dy: e.clientY - pos.y }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e: RPointerEvent<HTMLDivElement>): void => {
    if (!drag.current) return
    setPos(clampPos({ x: e.clientX - drag.current.dx, y: e.clientY - drag.current.dy }, def))
  }
  const onPointerUp = (): void => {
    if (!drag.current) return
    drag.current = null
    localStorage.setItem(POS_KEY, JSON.stringify({ fx: pos.x / window.innerWidth, fy: pos.y / window.innerHeight }))
    if (hover.current === 0) setInteractive(false)
  }

  let title = content.title
  let body = content.body
  let actions = content.countdownSec
    ? [
        {
          label: t('action.go'),
          primary: true,
          onClick: () => {
            play('break-start')
            setLeft(content.countdownSec!)
            setState(content.countGesture ?? 'idle')
            setPhase('counting')
          }
        },
        { label: t('action.snooze'), onClick: () => leave('snooze') }
      ]
    : content.okOnly
      ? [{ label: t('action.ok'), primary: true, onClick: () => leave('done') }]
      : [
        {
          label: t('action.go'),
          primary: true,
          onClick: () => {
            play('success')
            setState('celebrate')
            setPhase('done')
          }
        },
        { label: t('action.later'), onClick: () => leave('dismiss') }
      ]
  if (phase === 'counting') {
    title = t('notice.counting')
    body = `${left}s`
    actions = [{ label: t('action.dismiss'), onClick: () => leave('dismiss') }]
  } else if (phase === 'done') {
    title = t('notice.done')
    body = undefined
    actions = []
  }

  // Na regra 20-20-20, durante a contagem ele também olha para longe.
  const eyesAway = phase === 'counting' && notice.kind === 'eyes'
  const side = pos.x + def.size.w / 2 > window.innerWidth / 2 ? 'left' : 'right'
  const showBubble = phase !== 'enter'

  return (
    <div className="fdb-buddy-layer">
      <div className="fdb-buddy" style={{ left: pos.x, top: pos.y, width: def.size.w, height: def.size.h }}>
        {showBubble && (
          <div className={`fdb-buddy-bubble side-${side} ${phase === 'leaving' ? 'leaving' : ''}`} {...hit}>
            <ui.SpeechBubble actions={actions}>
              <b className="fdb-buddy-title">{title}</b>
              {body && <span className="fdb-buddy-body">{body}</span>}
            </ui.SpeechBubble>
            {phase !== 'done' && (
              <button type="button" className="fdb-buddy-close" title={t('action.close')} onClick={() => leave('dismiss')}>
                <ui.Icon name="fechar" size={14} />
              </button>
            )}
          </div>
        )}
        <div
          ref={mascotRef}
          className="fdb-buddy-mascot"
          title={t('buddy.drag')}
          {...hit}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
        >
          <MascotView def={def} state={state} look={eyesAway ? { x: -1, y: -1 } : look} />
        </div>
      </div>
    </div>
  )
}
