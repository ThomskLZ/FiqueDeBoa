import { useEffect, useState } from 'react'
import { useTheme } from '../theme/ThemeProvider'
import { THEMES } from '../theme/registry'
import { api, isElectron, useStore } from '../core/store'
import { fmtClock } from '../core/format'
import { LANGUAGE_NAMES, useT, type MessageKey } from '../i18n'
import { LOCALES } from '../../../shared/locale'
import { MASCOTS } from '../mascot/registry'
import type { BreakRule, DebugSpan, LanguageSetting, NoticeKind, NoticeStyle } from '../../../shared/types'

const STYLES: NoticeStyle[] = ['auto', 'toast', 'buddy', 'overlay']

const BREAK_ROWS: { kind: NoticeKind; name: MessageKey; every: [number, number, number]; duration?: [number, number, number, 's' | 'min'] }[] = [
  { kind: 'eyes', name: 'notice.eyes', every: [5, 60, 5], duration: [10, 60, 5, 's'] },
  { kind: 'micro', name: 'notice.micro', every: [10, 120, 5], duration: [15, 120, 5, 's'] },
  { kind: 'long', name: 'notice.long', every: [20, 180, 5], duration: [1, 20, 1, 'min'] },
  { kind: 'continuous', name: 'notice.continuous', every: [30, 240, 15] }
]

export function SettingsPage() {
  const { ui, play, locale } = useTheme()
  const t = useT()
  const { Panel, Toggle, Slider, Select, Button } = ui
  const s = useStore((st) => st.settings)
  const update = useStore((st) => st.updateSettings)
  const [spans, setSpans] = useState<DebugSpan[]>([])

  const loadSpans = (): void => void api.debugSpans(15).then(setSpans)
  useEffect(loadSpans, [])

  const setRule = (kind: NoticeKind, patch: Partial<BreakRule>): void =>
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

      <div className="fdb-grid fdb-two">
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
