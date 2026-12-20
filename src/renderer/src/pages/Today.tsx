import { useState } from 'react'
import { buildAgenda } from '../core/agenda'
import { useTheme } from '../theme/ThemeProvider'
import { useLive, useNow, useToday } from '../core/hooks'
import { api, useStore } from '../core/store'
import { mockEvents } from '../core/mock'
import { firstCopy } from '../core/copy'
import { fmtClock, fmtDate, fmtDuration, greetingKey } from '../core/format'
import { useT } from '../i18n'
import type { Category } from '../../../shared/types'
import type { Tone } from '../theme/types'

const CAT_TONE: Record<Category, Tone> = { produtivo: 'fresh', neutro: 'calm', distracao: 'accent' }
const NEXT_CAT: Record<Category, Category> = { produtivo: 'neutro', neutro: 'distracao', distracao: 'produtivo' }

function LiveChip() {
  const { ui } = useTheme()
  const t = useT()
  const live = useLive()
  if (!live) return null
  let text = t('live.now', { app: live.appName ?? '—' })
  let tone: Tone = 'fresh'
  if (live.trackingPaused) {
    text = t('live.paused')
    tone = 'default'
  } else if (live.afk) {
    text = t('live.away')
    tone = 'calm'
  } else if (live.busy) {
    text = `${text} · ${t('live.busy')}`
    tone = 'cool'
  }
  return (
    <ui.Badge tone={tone} tilt={-2}>
      <span className="fdb-live-dot" />
      {text}
    </ui.Badge>
  )
}

function FocusCard() {
  const { ui } = useTheme()
  const t = useT()
  const focus = useStore((s) => s.focus)
  const cfg = useStore((s) => s.settings.focus)
  const now = useNow(1000)
  const { Panel, Button, Ring } = ui

  if (focus.phase === 'idle') {
    return (
      <Panel title={t('today.focus')} icon="foco">
        <p className="fdb-muted" style={{ marginTop: 0 }}>
          {t('today.focusIdle', { min: cfg.focusMin, pausa: cfg.breakMin })}
        </p>
        <Button variant="primary" icon="foco" onClick={() => api.focusStart()}>
          {t('today.focusStart')}
        </Button>
      </Panel>
    )
  }
  const total = Math.max(focus.endsAt - focus.startedAt, 1)
  const left = Math.max(focus.endsAt - now, 0)
  const waiting = focus.phase === 'break' && focus.endsAt === 0
  const mm = Math.floor(left / 60_000)
  const ss = Math.floor((left % 60_000) / 1000)
  return (
    <Panel title={t('today.focus')} icon="foco" tone={focus.phase === 'focus' ? 'cool' : 'fresh'}>
      <div className="fdb-focus">
        <Ring value={waiting ? 1 : 1 - left / total} size={112} tone="accent">
          <b className="fdb-ring-pct">{waiting ? '✓' : `${mm}:${String(ss).padStart(2, '0')}`}</b>
        </Ring>
        <div className="fdb-focus-info">
          <b>{t(waiting ? 'today.focusWaiting' : focus.phase === 'focus' ? 'today.focusRunning' : 'today.focusBreak')}</b>
          <span className="fdb-muted fdb-small">{t('today.focusRounds', { n: focus.cycle })}</span>
          <Button size="sm" onClick={() => api.focusStop()}>
            {t('today.focusStop')}
          </Button>
        </div>
      </div>
    </Panel>
  )
}

function NextCard() {
  const { ui, locale } = useTheme()
  const t = useT()
  const settings = useStore((s) => s.settings)
  const events = useStore((s) => s.calendar.events)
  const mock = useStore((s) => s.mock)
  const now = useNow(30_000)
  const [mockEv] = useState(() => (mock ? mockEvents() : []))
  const items = buildAgenda(settings, mock ? mockEv : events, now).slice(0, 6)
  const ICON = { routine: 'rotina', calendar: 'agenda', bedtime: 'dormir' } as const
  return (
    <ui.Panel title={t('today.next')} icon="agenda">
      {items.length === 0 && <p className="fdb-muted">{t('today.nextEmpty')}</p>}
      {items.map((i) => {
        const current = !i.allDay && i.start <= now && i.end > now
        return (
          <div key={i.id} className={`fdb-agenda-row ${current ? 'now' : ''}`}>
            <span className="fdb-agenda-time">
              {i.allDay ? '—' : i.source === 'bedtime' ? fmtClock(i.start, locale) : `${fmtClock(i.start, locale)}–${fmtClock(i.end, locale)}`}
            </span>
            <i style={{ background: i.color ?? (i.source === 'calendar' ? 'var(--fdb-tone-cool)' : 'var(--fdb-surface-2)') }} />
            <b>{i.source === 'bedtime' ? t('today.bedtime') : i.title}</b>
            {current ? (
              <ui.Badge tone="accent">{t('today.now')}</ui.Badge>
            ) : (
              <ui.Icon name={ICON[i.source]} size={16} />
            )}
          </div>
        )
      })}
    </ui.Panel>
  )
}

export function TodayPage() {
  const { ui, copy, locale } = useTheme()
  const t = useT()
  const today = useToday()
  const now = useNow(30_000)
  const mock = useStore((s) => s.mock)
  const [catOverride, setCatOverride] = useState<Record<string, Category>>({})

  if (!today) return null
  const { Panel, Stat, Ring, Timeline, BarRow, Badge, Icon } = ui

  const pct = today.goalMs ? today.totalActiveMs / today.goalMs : 0
  const firstActive = today.timeline.find((s) => s.category !== 'afk')?.start
  const maxApp = today.apps[0]?.ms || 1
  const from = firstActive && firstActive < today.dayStart + 6 * 3_600_000 ? today.dayStart : today.dayStart + 6 * 3_600_000
  const to = today.dayStart + 24 * 3_600_000
  const longSession = today.sessionMs > 90 * 60_000
  const n = today.apps.length

  const cycle = (exe: string, cat: Category): void => {
    const next = NEXT_CAT[cat]
    setCatOverride((o) => ({ ...o, [exe]: next }))
    if (!mock) void api.setCategory(exe, next)
  }

  return (
    <div className="fdb-page">
      <header className="fdb-hero">
        <div>
          <div className="fdb-hero-date">{fmtDate(now, locale)}</div>
          <h1 className="fdb-hero-title">{firstCopy(copy(greetingKey(now)))}</h1>
        </div>
        <LiveChip />
      </header>

      <div className="fdb-grid fdb-today-top">
        <Panel tone="warm" className="fdb-today-total">
          <div className="fdb-today-total-inner">
            <Ring value={pct} size={136} tone="accent">
              <b className="fdb-ring-pct">{Math.round(pct * 100)}%</b>
              <span className="fdb-ring-sub">{t('today.ofGoal')}</span>
            </Ring>
            <Stat
              label={t('today.screenTime')}
              icon="relogio"
              value={fmtDuration(today.totalActiveMs)}
              hint={t('today.goal', { tempo: fmtDuration(today.goalMs) })}
            />
          </div>
        </Panel>
        <Panel tone={longSession ? 'pop' : 'fresh'}>
          <Stat
            label={t('today.session')}
            icon="sessao"
            value={fmtDuration(today.sessionMs)}
            hint={longSession ? t('today.sessionLong') : t('today.sessionHint')}
          />
        </Panel>
        <Panel tone="cool">
          <Stat
            label={t('today.dayStarted')}
            icon="sol"
            value={firstActive ? fmtClock(firstActive, locale) : '—'}
            hint={t(n === 1 ? 'today.appsOne' : 'today.appsMany', { n })}
          />
        </Panel>
      </div>

      <div className="fdb-grid fdb-two">
        <FocusCard />
        <NextCard />
      </div>

      <Panel title={t('today.timeline')} icon="relogio">
        <Timeline segments={today.timeline} from={from} to={to} now={Date.now()} />
        <div className="fdb-legend">
          {(['produtivo', 'neutro', 'distracao'] as Category[]).map((c) => (
            <span key={c}>
              <i style={{ background: `var(--fdb-cat-${c})` }} />
              {t(`cat.${c}`)}
            </span>
          ))}
          <span>
            <i style={{ background: 'var(--fdb-surface-2)' }} />
            {t('cat.afk')}
          </span>
        </div>
      </Panel>

      <Panel title={t('today.apps')} icon="app" aside={<span className="fdb-muted fdb-small">{t('today.appsHint')}</span>}>
        {n === 0 && <p className="fdb-muted">{t('today.appsEmpty')}</p>}
        {today.apps.slice(0, 15).map((a) => {
          const cat = catOverride[a.exe] ?? a.category
          return (
            <BarRow
              key={a.exe}
              leading={a.icon ? <img src={a.icon} alt="" /> : <Icon name="app" size={20} />}
              label={a.name}
              value={fmtDuration(a.ms)}
              ratio={a.ms / maxApp}
              color={`var(--fdb-cat-${cat})`}
              trailing={
                <Badge tone={CAT_TONE[cat]} onClick={() => cycle(a.exe, cat)}>
                  {t(`cat.${cat}`)}
                </Badge>
              }
            />
          )
        })}
      </Panel>
    </div>
  )
}
