// O que roda dentro das janelas reais de aviso (#/toast e #/overlay).
// Usa os primitivos do tema ativo, então cada tema desenha os seus avisos.
import { useEffect, useRef, useState } from 'react'
import { ThemeProvider, useTheme } from '../theme/ThemeProvider'
import { api, useStore } from '../core/store'
import { noticeContent, type NoticeContent } from '../core/notices'
import { useT } from '../i18n'
import type { Notice, NoticeResult } from '../../../shared/types'
import './notice.css'

/** Toast sem resposta some sozinho depois disso (a não ser com o mouse em cima). */
const TOAST_TIMEOUT_MS = 15_000

function useNotice(): Notice | null {
  const [notice, setNotice] = useState<Notice | null>(null)
  // Espera as configurações (tema, idioma, som) antes de mostrar qualquer coisa.
  const ready = useStore((s) => s.ready)
  useEffect(() => {
    if (ready) void api.getNotice().then(setNotice)
  }, [ready])
  return notice
}

function useContent(notice: Notice | null): NoticeContent | null {
  const { copy } = useTheme()
  const t = useT()
  const [content, setContent] = useState<NoticeContent | null>(null)
  // Sorteia a frase uma vez só (não a cada render).
  useEffect(() => {
    if (notice) setContent(noticeContent(notice.kind, notice.durationSec, notice.vars, t, copy))
  }, [notice]) // eslint-disable-line react-hooks/exhaustive-deps
  return content
}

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

  useEffect(() => {
    if (content) play('toast')
  }, [content]) // eslint-disable-line react-hooks/exhaustive-deps

  // Sem resposta → some sozinho.
  useEffect(() => {
    if (!content || phase !== 'ask') return
    const t0 = setInterval(() => {
      if (!hover.current) finish('ignored')
    }, TOAST_TIMEOUT_MS)
    return () => clearInterval(t0)
  }, [content, phase]) // eslint-disable-line react-hooks/exhaustive-deps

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
            setPhase('counting')
          }
        },
        { label: t('action.snooze'), onClick: () => finish('snooze') }
      ]
    : [
        { label: t('action.go'), primary: true, onClick: () => finish('done') },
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
    <div
      className={`fdb-notice-toast ${leaving ? 'leaving' : ''}`}
      onMouseEnter={() => (hover.current = true)}
      onMouseLeave={() => (hover.current = false)}
    >
      <ui.ToastFrame icon={phase === 'done' ? 'check' : content.icon} title={title} body={body} actions={actions} />
    </div>
  )
}

function OverlayView() {
  const { ui, play } = useTheme()
  const t = useT()
  const notice = useNotice()
  const content = useContent(notice)
  const [done, setDone] = useState(false)

  const finish = (result: NoticeResult): void => {
    if (!notice) return
    if (result === 'dismiss' && notice.primary) play('dismiss')
    api.noticeResult(notice.id, result)
  }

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
    <div className="fdb-notice-overlay">
      <ui.OverlayFrame
        icon={done ? 'check' : content.icon}
        kicker={content.kicker}
        title={done ? t('notice.done') : content.title}
        body={done ? undefined : content.body}
        countdownSec={done ? undefined : content.countdownSec}
        onDismiss={() => finish('dismiss')}
      />
    </div>
  )
}

export function NoticeApp({ route }: { route: 'toast' | 'overlay' }) {
  return <ThemeProvider>{route === 'toast' ? <ToastView /> : <OverlayView />}</ThemeProvider>
}
