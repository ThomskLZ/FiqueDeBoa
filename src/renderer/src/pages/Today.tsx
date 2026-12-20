import { useState } from 'react'
import { useTheme } from '../theme/ThemeProvider'
import { useLive, useNow, useToday } from '../core/hooks'
import { api, useStore } from '../core/store'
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
