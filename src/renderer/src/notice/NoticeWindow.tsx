// O que roda dentro das janelas reais de aviso (#/toast, #/buddy e #/overlay).
// Usa os primitivos do tema ativo, então cada tema desenha os seus avisos.
import { useEffect, useRef, useState } from 'react'
import { ThemeProvider, useTheme } from '../theme/ThemeProvider'
import { api } from '../core/store'
import { useT } from '../i18n'
import { useCloseRequest, useContent, useNotice } from './hooks'
import { BuddyView } from './BuddyView'
import type { NoticeResult } from '../../../shared/types'
import './notice.css'

/** Toast sem resposta some sozinho depois disso (a não ser com o mouse em cima). */
const TOAST_TIMEOUT_MS = 30_000

function ToastView() {
  const { ui, play } = useTheme()
  const t = useT()
  const notice = useNotice()
  const content = useContent(notice)
  const [phase, setPhase] = useState<'ask' | 'counting' | 'done'>('ask')
  const [left, setLeft] = useState(0)
  const [leaving, setLeaving] = useState(false)
  const hover = useRef(false)

  const finish = (result: NoticeResult): void => {
    if (!notice || leaving) return
    setLeaving(true)
    if (result === 'dismiss' || result === 'snooze') play('dismiss')
    setTimeout(() => api.noticeResult(notice.id, result), 260)
  }
  useCloseRequest(() => setLeaving(true))

  useEffect(() => {
    if (content) play('toast')
  }, [content]) // eslint-disable-line react-hooks/exhaustive-deps

  // Sem resposta → some sozinho.
  useEffect(() => {
    if (!content || phase !== 'ask') return
    const t0 = setInterval(() => {
      if (!hover.current) finish('ignored')
    }, content.ttlSec ? content.ttlSec * 1000 : TOAST_TIMEOUT_MS)
    return () => clearInterval(t0)
  }, [content, phase]) // eslint-disable-line react-hooks/exhaustive-deps

  // "Pausa longa em 30 s": os segundos caem ao vivo.
  const [soon, setSoon] = useState<number | null>(null)
  useEffect(() => {
    if (!notice || !content?.liveTitle) return
    const end = Date.now() + notice.durationSec * 1000
    const t2 = setInterval(() => setSoon(Math.max(0, Math.ceil((end - Date.now()) / 1000))), 250)
    return () => clearInterval(t2)
  }, [notice, content])

  // Contagem da pausa curta.
  useEffect(() => {
    if (phase !== 'counting') return
    if (left <= 0) {
      play('break-end')
      setPhase('done')
      setTimeout(() => finish('done'), 1800)
      return
    }
    const t1 = setTimeout(() => setLeft((v) => v - 1), 1000)
    return () => clearTimeout(t1)
  }, [phase, left]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!notice || !content) return null

  let title = content.liveTitle && soon !== null ? content.liveTitle(soon) : content.title
  let body = content.body
  let actions = content.countdownSec
    ? [
        {
          label: t('action.go'),
          primary: true,
          onClick: () => {
            play('break-start')
            setLeft(content.countdownSec!)
            setPhase('counting')
          }
        },
        { label: t('action.snooze'), onClick: () => finish('snooze') }
      ]
    : content.okOnly
      ? [
          {
            label: t('action.ok'),
            primary: true,
            onClick: () => finish('done')
          },
          ...(content.extra
            ? [
                {
                  label: content.extra.label,
                  onClick: () => finish(content.extra!.result)
                }
              ]
            : [])
        ]
      : [
          {
            label: t('action.go'),
            primary: true,
            onClick: () => finish('done')
          },
          { label: t('action.later'), onClick: () => finish('dismiss') }
        ]

  if (phase === 'counting') {
    title = t('notice.counting')
    body = `${left}s · ${content.body ?? ''}`
    actions = [{ label: t('action.dismiss'), onClick: () => finish('dismiss') }]
  } else if (phase === 'done') {
    title = t('notice.done')
    body = undefined
    actions = []
  }

  return (
    <div className={`fdb-notice-toast ${leaving ? 'leaving' : ''}`} onMouseEnter={() => (hover.current = true)} onMouseLeave={() => (hover.current = false)}>
      <ui.ToastFrame icon={phase === 'done' ? 'check' : content.icon} scene={phase === 'done' ? undefined : content.scene} title={title} body={body} actions={actions} />
    </div>
  )
}

function OverlayView() {
  const { ui, play } = useTheme()
  const t = useT()
  const notice = useNotice()
  const content = useContent(notice)
  const [done, setDone] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const left = useRef(false)

  const finish = (result: NoticeResult): void => {
    if (!notice || left.current) return
    left.current = true
    if (result === 'dismiss' && notice.primary) play('dismiss')
    setLeaving(true)
    setTimeout(() => api.noticeResult(notice.id, result), 420)
  }
  useCloseRequest(() => setLeaving(true))

  useEffect(() => {
    if (!content || !notice) return
    if (notice.primary) play('break-start')
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') finish('dismiss')
    }
    window.addEventListener('keydown', onKey)
    let t2: ReturnType<typeof setTimeout> | undefined
    if (content.countdownSec) {
      t2 = setTimeout(() => {
        if (notice.primary) play('break-end')
        setDone(true)
        setTimeout(() => finish('done'), 2500)
      }, content.countdownSec * 1000)
    }
    return () => {
      window.removeEventListener('keydown', onKey)
      clearTimeout(t2)
    }
  }, [content]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!notice || !content) return null
  return (
    <div className={`fdb-notice-overlay ${leaving ? 'leaving' : ''}`}>
      <ui.OverlayFrame
        icon={done ? 'check' : content.icon}
        scene={done ? undefined : content.scene}
        kicker={content.kicker}
        title={done ? t('notice.done') : content.title}
        body={done ? undefined : content.body}
        countdownSec={done ? undefined : content.countdownSec}
        actions={
          !done && content.extra
            ? [
                {
                  label: content.extra.label,
                  onClick: () => finish(content.extra!.result)
                }
              ]
            : undefined
        }
        onDismiss={() => finish('dismiss')}
      />
    </div>
  )
}

export type NoticeRoute = 'toast' | 'buddy' | 'overlay'

export function NoticeApp({ route }: { route: NoticeRoute }) {
  return (
    <ThemeProvider>
      {route === 'toast' && <ToastView />}
      {route === 'buddy' && <BuddyView />}
      {route === 'overlay' && <OverlayView />}
    </ThemeProvider>
  )
}
