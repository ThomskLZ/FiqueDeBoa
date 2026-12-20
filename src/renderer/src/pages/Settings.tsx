import { useEffect, useState } from 'react'
import { useTheme } from '../theme/ThemeProvider'
import { THEMES } from '../theme/registry'
import { api, isElectron, useStore } from '../core/store'
import { fmtClock } from '../core/format'
import { LANGUAGE_NAMES, useT, type MessageKey } from '../i18n'
import { LOCALES } from '../../../shared/locale'
import { MASCOTS } from '../mascot/registry'
import type { BreakKind, BreakRule, Category, DebugSpan, KnownApp, LanguageSetting, NoticeStyle, QuotaRule } from '../../../shared/types'

const STYLES: NoticeStyle[] = ['auto', 'toast', 'buddy', 'overlay']

const BREAK_ROWS: { kind: BreakKind; name: MessageKey; every: [number, number, number]; duration?: [number, number, number, 's' | 'min'] }[] = [
  { kind: 'eyes', name: 'notice.eyes', every: [5, 60, 5], duration: [10, 60, 5, 's'] },
  { kind: 'micro', name: 'notice.micro', every: [10, 120, 5], duration: [15, 120, 5, 's'] },
  { kind: 'long', name: 'notice.long', every: [20, 180, 5], duration: [1, 20, 1, 'min'] },
  { kind: 'continuous', name: 'notice.continuous', every: [30, 240, 15] }
]

const CATS: Category[] = ['distracao', 'neutro', 'produtivo']

function CalendarPanel() {
  const { ui, locale } = useTheme()
  const t = useT()
  const s = useStore((st) => st.settings)
  const update = useStore((st) => st.updateSettings)
  const { status } = useStore((st) => st.calendar)
  const [working, setWorking] = useState(false)
  const cal = s.calendar
  const run = async (fn: () => Promise<unknown>): Promise<void> => {
    setWorking(true)
    try {
      await fn()
    } finally {
      setWorking(false)
    }
  }
  return (
    <ui.Panel title={t('settings.calendar')} icon="agenda">
      <p className="fdb-muted fdb-small" style={{ marginTop: 0 }}>
        {t('settings.calHint')}
      </p>
      {status.connected ? (
        <>
          <p>
            <b>{t('settings.calConnected', { email: status.email ?? 'Google' })}</b>
            {status.lastSync && <span className="fdb-muted fdb-small"> · {t('settings.calLastSync', { hora: fmtClock(status.lastSync, locale) })}</span>}
          </p>
          <div className="fdb-row">
            <ui.Button size="sm" icon="relogio" onClick={() => void run(() => api.calendarSync())}>
              {t('settings.calSync')}
            </ui.Button>
            <ui.Button size="sm" variant="ghost" onClick={() => void run(() => api.calendarDisconnect())}>
              {t('settings.calDisconnect')}
            </ui.Button>
          </div>
        </>
      ) : (
        <>
          <ui.TextField label={t('settings.calClientId')} value={cal.clientId} placeholder="....apps.googleusercontent.com" onChange={(clientId) => void update({ calendar: { ...cal, clientId } })} />
          <ui.TextField type="password" label={t('settings.calSecret')} value={cal.clientSecret} onChange={(clientSecret) => void update({ calendar: { ...cal, clientSecret } })} />
          <ui.Button variant="primary" icon="agenda" onClick={() => !working && void run(() => api.calendarConnect())}>
            {t('settings.calConnect')}
          </ui.Button>
        </>
      )}
      {status.connecting && <p className="fdb-small">{t('settings.calConnecting')}</p>}
      {status.error && <p className="fdb-error fdb-small">{status.error === 'no-client' ? t('settings.calNoClient') : t('settings.calError', { erro: status.error })}</p>}
      <ui.Slider
        label={t('settings.calLead')}
        value={cal.leadMin}
        min={0}
        max={30}
        step={5}
        format={(n) => t('routine.minFmt', { n })}
        onChange={(leadMin) => void update({ calendar: { ...cal, leadMin } })}
      />
      <ui.Toggle checked={cal.busyHolds} onChange={(busyHolds) => void update({ calendar: { ...cal, busyHolds } })} label={t('settings.calBusy')} />
    </ui.Panel>
  )
}

function QuotasPanel() {
  const { ui } = useTheme()
  const t = useT()
  const quotas = useStore((st) => st.settings.quotas)
  const update = useStore((st) => st.updateSettings)
  const [apps, setApps] = useState<KnownApp[]>([])
  const [target, setTarget] = useState('cat:distracao')
  const [limitMin, setLimitMin] = useState(60)
  useEffect(() => void api.knownApps().then(setApps), [])

  const label = (q: Pick<QuotaRule, 'target' | 'key'>): string =>
    q.target === 'category' ? t('settings.quotaCat', { c: t(`cat.${q.key as Category}`) }) : (apps.find((a) => a.exe === q.key)?.name ?? q.key)
  const setQuota = (id: string, patch: Partial<QuotaRule>): void => void update({ quotas: quotas.map((q) => (q.id === id ? { ...q, ...patch } : q)) })
  const add = (): void => {
    const [kind, key] = [target.slice(0, 3), target.slice(4)]
    const rule: QuotaRule = { id: Math.random().toString(36).slice(2, 10), target: kind === 'cat' ? 'category' : 'app', key, limitMin, enabled: true }
    void update({ quotas: [...quotas, rule] })
  }
  const options = [
    ...CATS.map((c) => ({ value: `cat:${c}`, label: t('settings.quotaCat', { c: t(`cat.${c}`) }) })),
    ...apps.map((a) => ({ value: `app:${a.exe}`, label: a.name }))
  ]

  return (
    <ui.Panel title={t('settings.quotas')} icon="limite">
      <p className="fdb-muted fdb-small" style={{ marginTop: 0 }}>
        {t('settings.quotasHint')}
      </p>
      {quotas.length === 0 && <p className="fdb-muted">{t('settings.quotaEmpty')}</p>}
      {quotas.map((q) => (
        <div key={q.id} className="fdb-quota-row">
          <b>{label(q)}</b>
          <ui.Slider
            label={t('settings.quotaLimit')}
            value={q.limitMin}
            min={15}
            max={480}
            step={15}
            format={(v) => fmtMin(v)}
            onChange={(v) => setQuota(q.id, { limitMin: v })}
          />
          <ui.Toggle checked={q.enabled} onChange={(enabled) => setQuota(q.id, { enabled })} />
          <ui.Button size="sm" variant="ghost" icon="lixo" title={t('routine.delete')} onClick={() => void update({ quotas: quotas.filter((x) => x.id !== q.id) })} />
        </div>
      ))}
      <div className="fdb-quota-add">
        <ui.Select label={t('settings.quotaTarget')} value={target} options={options} onChange={setTarget} />
        <ui.Slider label={t('settings.quotaLimit')} value={limitMin} min={15} max={480} step={15} format={(v) => fmtMin(v)} onChange={setLimitMin} />
        <ui.Button size="sm" variant="primary" icon="mais" onClick={add}>
          {t('settings.quotaAdd')}
        </ui.Button>
      </div>
    </ui.Panel>
  )
}

const fmtMin = (m: number): string => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}` : `${m}m`)

export function SettingsPage() {
  const { ui, play, locale } = useTheme()
  const t = useT()
  const { Panel, Toggle, Slider, Select, Button } = ui
  const s = useStore((st) => st.settings)
  const update = useStore((st) => st.updateSettings)
  const [spans, setSpans] = useState<DebugSpan[]>([])

  const loadSpans = (): void => void api.debugSpans(15).then(setSpans)
  useEffect(loadSpans, [])

  const setRule = (kind: BreakKind, patch: Partial<BreakRule>): void =>
    void update({ breaks: { ...s.breaks, [kind]: { ...s.breaks[kind], ...patch } } })

  return (
    <div className="fdb-page">
      <header className="fdb-hero">
        <div>
          <div className="fdb-hero-date">{t('settings.kicker')}</div>
          <h1 className="fdb-hero-title">{t('settings.title')}</h1>
        </div>
      </header>

      <Panel title={t('settings.breaks')} icon="pausa">
        <p className="fdb-muted fdb-small" style={{ marginTop: 0 }}>
          {t('settings.breaksHint')}
        </p>
        <div className="fdb-break-grid">
          {BREAK_ROWS.map((row) => {
            const rule = s.breaks[row.kind]
            return (
              <div key={row.kind} className={`fdb-break-row ${rule.enabled ? '' : 'off'}`}>
                <Toggle checked={rule.enabled} onChange={(enabled) => setRule(row.kind, { enabled })} label={<b>{t(row.name)}</b>} />
                <Select
                  label={t('settings.style')}
                  value={rule.style}
                  options={STYLES.map((v) => ({ value: v, label: t(`style.${v}`) }))}
                  onChange={(style) => setRule(row.kind, { style: style as NoticeStyle })}
                />
                <Slider
                  label={t('settings.every')}
                  value={rule.everyMin}
                  min={row.every[0]}
                  max={row.every[1]}
                  step={row.every[2]}
                  format={(v) => t('settings.everyFmt', { n: v })}
                  onChange={(everyMin) => setRule(row.kind, { everyMin })}
                />
                {row.duration && (
                  <Slider
                    label={t('settings.duration')}
                    value={row.duration[3] === 'min' ? rule.durationSec / 60 : rule.durationSec}
                    min={row.duration[0]}
                    max={row.duration[1]}
                    step={row.duration[2]}
                    format={(v) => `${v} ${row.duration![3]}`}
                    onChange={(v) => setRule(row.kind, { durationSec: row.duration![3] === 'min' ? v * 60 : v })}
                  />
                )}
              </div>
            )
          })}
        </div>
      </Panel>

      <QuotasPanel />

      <div className="fdb-grid fdb-two">
        <CalendarPanel />
        <Panel title={t('settings.mascot')} icon="estrela">
          <Toggle checked={s.buddy.enabled} onChange={(enabled) => void update({ buddy: { ...s.buddy, enabled } })} label={t('settings.mascotOn')} />
          <Select
            label={t('settings.mascotPick')}
            value={s.mascotId}
            options={[{ value: 'auto', label: t('settings.mascotAuto') }, ...MASCOTS.map((m) => ({ value: m.id, label: m.name }))]}
            onChange={(mascotId) => void update({ mascotId })}
          />
          <Slider
            label={t('settings.mascotGap')}
            value={s.buddy.minGapMin}
            min={10}
            max={120}
            step={5}
            format={(v) => t('settings.everyFmt', { n: v })}
            onChange={(minGapMin) => void update({ buddy: { ...s.buddy, minGapMin } })}
          />
          <p className="fdb-muted fdb-small">{t('settings.mascotHint')}</p>
        </Panel>

        <Panel title={t('settings.appearance')} icon="tema">
          <Select
            label={t('settings.theme')}
            value={s.themeId}
            options={THEMES.map((th) => ({ value: th.id, label: th.name }))}
            onChange={(themeId) => void update({ themeId })}
          />
          <Select
            label={t('settings.language')}
            value={s.language}
            options={[
              { value: 'auto', label: t('settings.langAuto') },
              ...LOCALES.map((l) => ({ value: l, label: LANGUAGE_NAMES[l] }))
            ]}
            onChange={(language) => void update({ language: language as LanguageSetting })}
          />
        </Panel>

        <Panel title={t('settings.sound')} icon="som">
          <Toggle checked={s.soundOn} onChange={(soundOn) => void update({ soundOn })} label={t('settings.soundOn')} />
          <Slider
            label={t('settings.volume')}
            value={Math.round(s.volume * 100)}
            min={0}
            max={100}
            step={5}
            format={(v) => `${v}%`}
            onChange={(v) => void update({ volume: v / 100 })}
          />
          <Button size="sm" icon="play" onClick={() => play('toast')}>
            {t('settings.test')}
          </Button>
        </Panel>

        <Panel title={t('settings.tracking')} icon="relogio">
          <Slider
            label={t('settings.afkAfter')}
            value={Math.round(s.afkThresholdSec / 60)}
            min={1}
            max={15}
            format={(v) => t('settings.afkFmt', { n: v })}
            onChange={(v) => void update({ afkThresholdSec: v * 60 })}
          />
          <Toggle checked={s.trackingPaused} onChange={(trackingPaused) => void update({ trackingPaused })} label={t('settings.pauseTracking')} />
        </Panel>

        <Panel title={t('settings.goal')} icon="foco">
          <Slider
            label={t('settings.goalLabel')}
            value={s.dailyGoalMin / 60}
            min={2}
            max={14}
            step={0.5}
            format={(v) => `${v}h`}
            onChange={(v) => void update({ dailyGoalMin: Math.round(v * 60) })}
          />
          <p className="fdb-muted fdb-small">{t('settings.goalHint')}</p>
        </Panel>

        <Panel title={t('settings.system')} icon="config">
          <Toggle checked={s.startWithWindows} onChange={(startWithWindows) => void update({ startWithWindows })} label={t('settings.startWin')} />
          <p className="fdb-muted fdb-small">{t('settings.startWinHint')}</p>
        </Panel>

        <Panel title={t('settings.about')} icon="estrela">
          <p className="fdb-small">{t('settings.aboutText', { v: '0.2' })}</p>
        </Panel>
      </div>

      <Panel
        title={t('settings.diag')}
        icon="lab"
        aside={
          <Button size="sm" onClick={loadSpans}>
            {t('settings.refresh')}
          </Button>
        }
      >
        {!isElectron && <p className="fdb-muted">{t('settings.noData')}</p>}
        <table className="fdb-table">
          <thead>
            <tr>
              <th>#</th>
              <th>{t('settings.colApp')}</th>
              <th>{t('settings.colTitle')}</th>
              <th>{t('settings.colStart')}</th>
              <th>{t('settings.colDuration')}</th>
            </tr>
          </thead>
          <tbody>
            {spans.map((sp) => (
              <tr key={sp.id}>
                <td>{sp.id}</td>
                <td>{sp.afk ? t('cat.afk') : sp.exe}</td>
                <td className="fdb-table-title">{sp.title}</td>
                <td>{fmtClock(sp.start, locale)}</td>
                <td>{Math.round((sp.end - sp.start) / 1000)}s</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </div>
  )
}
