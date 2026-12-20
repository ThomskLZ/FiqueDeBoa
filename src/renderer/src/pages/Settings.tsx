import { useEffect, useState } from 'react'
import { useTheme } from '../theme/ThemeProvider'
import { THEMES } from '../theme/registry'
import { api, isElectron, useStore } from '../core/store'
import { fmtClock } from '../core/format'
import { LANGUAGE_NAMES, useT } from '../i18n'
import { LOCALES } from '../../../shared/locale'
import type { DebugSpan, LanguageSetting, UpdateState } from '../../../shared/types'
import { CalendarSection } from './CalendarSetup'
import { PageHead, Row, Section } from './kit'

export function SettingsPage() {
  const { ui, play, locale } = useTheme()
  const t = useT()
  const s = useStore((st) => st.settings)
  const update = useStore((st) => st.updateSettings)
  const [spans, setSpans] = useState<DebugSpan[]>([])
  const [upd, setUpd] = useState<UpdateState | null>(null)
  const [diag, setDiag] = useState(false)

  const loadSpans = (): void => void api.debugSpans(15).then(setSpans)
  useEffect(() => {
    void api.getUpdate().then(setUpd)
    return api.onUpdate(setUpd)
  }, [])
  useEffect(() => {
    if (diag) loadSpans()
  }, [diag])

  const updLabel = (u: UpdateState | null): string => {
    if (!u) return ''
    switch (u.status) {
      case 'checking':
        return t('upd.checking')
      case 'downloading':
        return t('upd.downloading', { v: u.version ?? '', p: u.progress ?? 0 })
      case 'ready':
        return t('upd.ready', { v: u.version ?? '' })
      case 'latest':
        return t('upd.latest')
      case 'dev':
        return t('upd.dev')
      case 'error':
        return t('upd.error')
      default:
        return t('upd.idle')
    }
  }

  return (
    <div className="fdb-page">
      <PageHead kicker={t('settings.kicker')} title={t('settings.title')} />

      <Section title={t('settings.appearance')} icon="tema">
        <Row label={t('settings.theme')} description={t('set.themeDesc')}>
          <ui.Select value={s.themeId} options={THEMES.map((th) => ({ value: th.id, label: th.name }))} onChange={(themeId) => void update({ themeId })} />
        </Row>
        <Row label={t('settings.language')}>
          <ui.Select
            value={s.language}
            options={[{ value: 'auto', label: t('settings.langAuto') }, ...LOCALES.map((l) => ({ value: l, label: LANGUAGE_NAMES[l] }))]}
            onChange={(language) => void update({ language: language as LanguageSetting })}
          />
        </Row>
      </Section>

      <Section title={t('settings.sound')} icon="som">
        <Row label={t('settings.soundOn')} description={t('set.soundDesc')}>
          <ui.Toggle checked={s.soundOn} onChange={(soundOn) => void update({ soundOn })} />
        </Row>
        {s.soundOn && (
          <Row label={t('settings.volume')}>
            <ui.Slider value={Math.round(s.volume * 100)} min={0} max={100} step={5} format={(v) => `${v}%`} onChange={(v) => void update({ volume: v / 100 })} />
            <ui.Button size="sm" variant="ghost" icon="play" title={t('settings.test')} onClick={() => play('toast')} />
          </Row>
        )}
      </Section>

      <CalendarSection />

      <Section title={t('settings.tracking')} icon="relogio" description={t('set.trackDesc')}>
        <Row label={t('set.afk')} hint={t('set.afkHint')}>
          <ui.Slider value={Math.round(s.afkThresholdSec / 60)} min={1} max={15} format={(v) => t('settings.afkFmt', { n: v })} onChange={(v) => void update({ afkThresholdSec: v * 60 })} />
        </Row>
        <Row label={t('settings.goalLabel')} hint={t('settings.goalHint')}>
          <ui.Slider value={s.dailyGoalMin / 60} min={2} max={14} step={0.5} format={(v) => `${v}h`} onChange={(v) => void update({ dailyGoalMin: Math.round(v * 60) })} />
        </Row>
        <Row label={t('settings.pauseTracking')} description={t('set.pauseDesc')}>
          <ui.Toggle checked={s.trackingPaused} onChange={(trackingPaused) => void update({ trackingPaused })} />
        </Row>
      </Section>

      <Section title={t('settings.system')} icon="config">
        <Row label={t('settings.startWin')} description={t('settings.startWinHint')}>
          <ui.Toggle checked={s.startWithWindows} onChange={(startWithWindows) => void update({ startWithWindows })} />
        </Row>
        <Row label={t('upd.title', { v: upd?.current ?? '' })} description={updLabel(upd)} hint={t('upd.hint')}>
          {upd?.status === 'ready' ? (
            <ui.Button size="sm" variant="primary" onClick={api.installUpdate}>
              {t('upd.install')}
            </ui.Button>
          ) : (
            <ui.Button size="sm" icon="relogio" onClick={() => void api.checkUpdate().then(setUpd)}>
              {t('upd.check')}
            </ui.Button>
          )}
        </Row>
        <Row label={t('settings.about')} description={t('settings.aboutText', { v: upd?.current ?? '' })}>
          <ui.Button size="sm" variant="ghost" icon="link" onClick={() => api.openExternal('https://github.com/ThomskLZ/FiqueDeBoa')}>
            GitHub
          </ui.Button>
        </Row>
      </Section>

      <details className="fdb-details" open={diag} onToggle={(e) => setDiag((e.target as HTMLDetailsElement).open)}>
        <summary>{t('set.diagToggle')}</summary>
        <ui.Panel
          title={t('settings.diag')}
          icon="lab"
          aside={
            <ui.Button size="sm" onClick={loadSpans}>
              {t('settings.refresh')}
            </ui.Button>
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
        </ui.Panel>
      </details>
    </div>
  )
}
