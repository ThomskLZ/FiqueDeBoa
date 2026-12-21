import { useState, type ReactNode } from 'react'
import { buildAgenda } from '../core/agenda'
import { useTheme } from '../theme/ThemeProvider'
import { useLive, useNow, useToday } from '../core/hooks'
import { api, useStore } from '../core/store'
import { mockEvents } from '../core/mock'
import { firstCopy } from '../core/copy'
import { fmtClock, fmtDate, fmtDuration, greetingKey } from '../core/format'
import { useT, type MessageKey } from '../i18n'
import type { BreakKind, Category } from '../../../shared/types'
import type { Tone } from '../theme/types'

const CAT_TONE: Record<Category, Tone> = {
  produtivo: 'fresh',
  neutro: 'calm',
  distracao: 'accent',
  jogo: 'pop'
}
const NEXT_CAT: Record<Category, Category> = {
  produtivo: 'neutro',
  neutro: 'distracao',
  distracao: 'jogo',
  jogo: 'produtivo'
}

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
  } else if (live.gaming) {
    text = `${text} · ${t('live.gaming')}`
    tone = 'pop'
  } else if (live.watching) {
    text = `${text} · ${t('live.watching')}`
    tone = 'cool'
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
  const ICON = {
    routine: 'rotina',
    calendar: 'agenda',
    bedtime: 'dormir'
  } as const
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
            <i
              style={{
                background: i.color ?? (i.source === 'calendar' ? 'var(--fdb-tone-cool)' : 'var(--fdb-surface-2)')
              }}
            />
            <b>{i.source === 'bedtime' ? t('today.bedtime') : i.title}</b>
            {current ? <ui.Badge tone="accent">{t('today.now')}</ui.Badge> : <ui.Icon name={ICON[i.source]} size={16} />}
          </div>
        )
      })}
    </ui.Panel>
  )
}

/** "1h 18m" com as letras menores: o número é o protagonista. */
function BigDuration({ ms }: { ms: number }) {
  const m = Math.floor(ms / 60_000)
  const h = Math.floor(m / 60)
  return (
    <span className="fdb-big">
      {h > 0 && (
        <>
          {h}
          <small>h</small>
        </>
      )}
      {h > 0 ? String(m % 60).padStart(2, '0') : m}
      <small>m</small>
    </span>
  )
}

const BREAK_NAME: Record<BreakKind, MessageKey> = {
  eyes: 'notice.eyes',
  micro: 'notice.micro',
  long: 'notice.long',
  continuous: 'notice.continuous'
}

function NowCard({ sessionMs }: { sessionMs: number }) {
  const { ui } = useTheme()
  const t = useT()
  const live = useLive()
  const settings = useStore((s) => s.settings)
  const update = useStore((s) => s.updateSettings)
  const muted = settings.mutedUntil > Date.now()
  const nb = live?.nextBreak
  const every = nb ? settings.breaks[nb.kind].everyMin * 60_000 : 1
  const mins = nb ? Math.ceil(nb.inMs / 60_000) : 0
  let line: ReactNode = t('today.noBreaks')
  if (muted) line = t('today.mutedLine')
  else if (nb && nb.inMs <= 0)
    line = (
      <>
        {t('today.breakDue')} <b>{t(BREAK_NAME[nb.kind])}</b>
      </>
    )
  else if (nb)
    line = (
      <>
        {t('today.nextBreakIs')} <b>{t('today.nextBreakIn', { nome: t(BREAK_NAME[nb.kind]), min: mins })}</b>
      </>
    )

  return (
    <ui.Panel className="fdb-now" tone="warm">
      <div className="fdb-now-body">
        <div className="fdb-now-text">
          <div className="fdb-kicker">{t('today.session')}</div>
          <BigDuration ms={sessionMs} />
          <p className="fdb-now-line">{line}</p>
          <div className="fdb-row fdb-now-actions">
            <ui.Button variant="primary" icon="pausa" onClick={() => api.breakNow()}>
              {t('today.breakNow')}
            </ui.Button>
            <ui.Button icon={muted ? 'som' : 'mudo'} onClick={() => void update({ mutedUntil: muted ? 0 : Date.now() + 3_600_000 })}>
              {muted ? t('breaks.unmute') : t('breaks.mute1h')}
            </ui.Button>
          </div>
        </div>
        {nb && !muted && (
          <div className="fdb-now-ring">
            <ui.Ring value={1 - nb.inMs / every} size={112} tone="accent">
              <b className="fdb-ring-pct">{nb.inMs <= 0 ? '!' : `${mins}′`}</b>
              <span className="fdb-ring-sub">{t('today.untilBreak')}</span>
            </ui.Ring>
          </div>
        )}
      </div>
    </ui.Panel>
  )
}

export function TodayPage() {
  const { ui, copy, locale } = useTheme()
  const t = useT()
  const today = useToday()
  const setPage = useStore((st) => st.setPage)
  const now = useNow(30_000)
  const mock = useStore((s) => s.mock)
  const [catOverride, setCatOverride] = useState<Record<string, Category>>({})
  const [allApps, setAllApps] = useState(false)

  if (!today) return null
  const { Panel, Timeline, BarRow, Icon } = ui

  const pct = today.goalMs ? today.totalActiveMs / today.goalMs : 0
  const firstActive = today.timeline.find((s) => s.category !== 'afk')?.start
  const maxApp = today.apps[0]?.ms || 1
  // Régua das 6h à meia-noite; estica se você começou antes ou se a noite passou da meia-noite.
  const six = Math.max(today.dayStart, new Date(today.dayStart).setHours(6, 0, 0, 0))
  const midnight = new Date(today.dayStart).setHours(24, 0, 0, 0)
  const from = firstActive && firstActive < six ? today.dayStart : six
  const to = Date.now() > midnight ? today.dayStart + 24 * 3_600_000 : midnight
  const n = today.apps.length
  const shown = allApps ? today.apps.slice(0, 30) : today.apps.slice(0, 6)

  const cycle = (exe: string, cat: Category): void => {
    const next = NEXT_CAT[cat]
    setCatOverride((o) => ({ ...o, [exe]: next }))
    if (!mock) void api.setCategory(exe, next)
  }

  return (
    <div className="fdb-page fdb-today">
      <header className="fdb-hero">
        <div>
          <div className="fdb-hero-date">{fmtDate(now, locale)}</div>
          <h1 className="fdb-hero-title">{firstCopy(copy(greetingKey(now)))}</h1>
        </div>
        <LiveChip />
      </header>

      <div className="fdb-today-grid">
        <div className="fdb-today-col">
          <NowCard sessionMs={today.sessionMs} />

          <div className="fdb-stats">
            <Panel className="fdb-statcard">
              <div className="fdb-kicker">{t('today.screenTime')}</div>
              <div className="fdb-stat-num">
                {fmtDuration(today.totalActiveMs)}
                <small>{t('today.ofGoalShort', { meta: fmtDuration(today.goalMs) })}</small>
              </div>
              <ui.Progress value={pct} />
            </Panel>
            <Panel className="fdb-statcard">
              <div className="fdb-kicker">{t('today.dayStarted')}</div>
              <div className="fdb-stat-num">{firstActive ? fmtClock(firstActive, locale) : '—'}</div>
            </Panel>
            <Panel className="fdb-statcard">
              <div className="fdb-kicker">{t('today.appsUsed')}</div>
              <div className="fdb-stat-num">{n}</div>
            </Panel>
          </div>

          <Panel title={t('today.timeline')} icon="relogio">
            <Timeline segments={today.timeline} from={from} to={to} now={Date.now()} />
            <div className="fdb-legend">
              {(['produtivo', 'neutro', 'distracao', 'jogo'] as Category[]).map((c) => (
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

          <FocusCard />
        </div>

        <div className="fdb-today-col">
          <Panel
            title={t('today.apps')}
            icon="app"
            aside={
              <span className="fdb-muted fdb-small">
                {fmtDuration(today.totalActiveMs)}
                <ui.Hint>{t('today.appsHint2')}</ui.Hint>
              </span>
            }
          >
            {n === 0 && <p className="fdb-empty">{t('today.appsEmpty')}</p>}
            {shown.map((a) => {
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
                    <button
                      className="fdb-catdot"
                      style={{ background: `var(--fdb-cat-${cat})` }}
                      title={`${t(`cat.${cat}`)} · ${t('today.catClick')}`}
                      onClick={() => cycle(a.exe, cat)}
                    />
                  }
                />
              )
            })}
            {n > 6 && (
              <button className="fdb-more" onClick={() => setAllApps(!allApps)}>
                {allApps ? t('today.lessApps') : t('today.moreApps', { n: n - 6 })}
              </button>
            )}
            <button className="fdb-more" onClick={() => setPage('Apps')}>
              {t('today.manageApps')}
            </button>
          </Panel>
          <NextCard />
        </div>
      </div>
    </div>
  )
}
