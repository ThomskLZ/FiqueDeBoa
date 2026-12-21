// Página "Avisos": o que te avisa, de quanto em quanto tempo e de que jeito.
// Pausas, limites por app e o comportamento do mascote ficam juntos aqui (antes estavam soltos em Config).
import { useEffect, useState } from 'react'
import { useTheme } from '../theme/ThemeProvider'
import { api, useStore } from '../core/store'
import { useT, type MessageKey } from '../i18n'
import { MASCOTS } from '../mascot/registry'
import type { IconName } from '../theme/types'
import type { BreakKind, BreakRule, Category, KnownApp, NoticeStyle, QuotaRule } from '../../../shared/types'
import { PageHead, Row, Section } from './kit'

const STYLES: NoticeStyle[] = ['auto', 'toast', 'buddy', 'overlay']
const CATS: Category[] = ['distracao', 'neutro', 'produtivo']

const BREAKS: {
  kind: BreakKind
  icon: IconName
  name: MessageKey
  desc: MessageKey
  hint: MessageKey
  every: [number, number, number]
  duration?: [number, number, number, 's' | 'min']
}[] = [
  {
    kind: 'eyes',
    icon: 'olho',
    name: 'notice.eyes',
    desc: 'breaks.eyesDesc',
    hint: 'breaks.eyesHint',
    every: [5, 60, 5],
    duration: [10, 60, 5, 's']
  },
  {
    kind: 'micro',
    icon: 'alongar',
    name: 'notice.micro',
    desc: 'breaks.microDesc',
    hint: 'breaks.microHint',
    every: [10, 120, 5],
    duration: [15, 120, 5, 's']
  },
  {
    kind: 'long',
    icon: 'pausa',
    name: 'notice.long',
    desc: 'breaks.longDesc',
    hint: 'breaks.longHint',
    every: [20, 180, 5],
    duration: [1, 20, 1, 'min']
  }
]

export const fmtMin = (m: number): string => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}` : `${m} min`)

function BreakCard({ row }: { row: (typeof BREAKS)[number] }) {
  const { ui } = useTheme()
  const t = useT()
  const s = useStore((st) => st.settings)
  const update = useStore((st) => st.updateSettings)
  const rule = s.breaks[row.kind]
  const [open, setOpen] = useState(false)
  const set = (patch: Partial<BreakRule>): void => void update({ breaks: { ...s.breaks, [row.kind]: { ...rule, ...patch } } })
  const unit = row.duration?.[3]
  const summary = row.duration
    ? t('breaks.summary', {
        every: fmtMin(rule.everyMin),
        dur: unit === 'min' ? fmtMin(rule.durationSec / 60) : `${rule.durationSec} s`
      })
    : t('breaks.summaryCont', { every: fmtMin(rule.everyMin) })

  return (
    <div className={`fdb-break ${rule.enabled ? '' : 'off'}`}>
      <div className="fdb-break-icon">
        <ui.Icon name={row.icon} size={22} />
      </div>
      <div>
        <div className="fdb-break-name">
          {t(row.name)}
          <ui.Hint>{t(row.hint)}</ui.Hint>
        </div>
        <div className="fdb-break-desc">{rule.enabled ? summary : t(row.desc)}</div>
      </div>
      <div className="fdb-row">
        {rule.enabled && (
          <ui.Button size="sm" variant="ghost" icon="editar" onClick={() => setOpen(!open)}>
            {open ? t('breaks.done') : t('breaks.adjust')}
          </ui.Button>
        )}
        <ui.Toggle checked={rule.enabled} onChange={(enabled) => set({ enabled })} />
      </div>
      {rule.enabled && open && (
        <div className="fdb-break-body fdb-rows">
          <Row label={t('breaks.every')}>
            <ui.Slider
              value={rule.everyMin}
              min={row.every[0]}
              max={row.every[1]}
              step={row.every[2]}
              format={fmtMin}
              onChange={(everyMin) => set({ everyMin })}
            />
          </Row>
          {row.duration && (
            <Row label={t('breaks.lasts')}>
              <ui.Slider
                value={unit === 'min' ? rule.durationSec / 60 : rule.durationSec}
                min={row.duration[0]}
                max={row.duration[1]}
                step={row.duration[2]}
                format={(v) => (unit === 'min' ? fmtMin(v) : `${v} s`)}
                onChange={(v) => set({ durationSec: unit === 'min' ? v * 60 : v })}
              />
            </Row>
          )}
          {row.kind === 'long' && (
            <Row label={t('breaks.warnLong')} description={t('breaks.warnLongDesc')}>
              <ui.Toggle checked={s.warnBeforeLong} onChange={(warnBeforeLong) => void update({ warnBeforeLong })} />
            </Row>
          )}
          <Row label={t('breaks.how')} hint={t('breaks.howHint')}>
            <ui.Select
              value={rule.style}
              options={STYLES.map((v) => ({
                value: v,
                label: t(`style.${v}`)
              }))}
              onChange={(style) => set({ style: style as NoticeStyle })}
            />
          </Row>
        </div>
      )}
    </div>
  )
}

function Quotas() {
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
  const setQuota = (id: string, patch: Partial<QuotaRule>): void =>
    void update({
      quotas: quotas.map((q) => (q.id === id ? { ...q, ...patch } : q))
    })
  const add = (): void => {
    const [kind, key] = [target.slice(0, 3), target.slice(4)]
    const rule: QuotaRule = {
      id: Math.random().toString(36).slice(2, 10),
      target: kind === 'cat' ? 'category' : 'app',
      key,
      limitMin,
      enabled: true
    }
    void update({ quotas: [...quotas, rule] })
  }
  const options = [
    ...CATS.map((c) => ({
      value: `cat:${c}`,
      label: t('settings.quotaCat', { c: t(`cat.${c}`) })
    })),
    ...apps.map((a) => ({ value: `app:${a.exe}`, label: a.name }))
  ]

  return (
    <Section title={t('settings.quotas')} icon="limite" description={t('settings.quotasHint')}>
      {quotas.length === 0 && <p className="fdb-empty">{t('settings.quotaEmpty')}</p>}
      {quotas.map((q) => (
        <Row key={q.id} label={label(q)} description={t('breaks.quotaRow', { t: fmtMin(q.limitMin) })}>
          <ui.Slider value={q.limitMin} min={15} max={480} step={15} format={fmtMin} onChange={(v) => setQuota(q.id, { limitMin: v })} />
          <ui.Toggle checked={q.enabled} onChange={(enabled) => setQuota(q.id, { enabled })} />
          <ui.Button
            size="sm"
            variant="ghost"
            icon="lixo"
            title={t('routine.delete')}
            onClick={() => void update({ quotas: quotas.filter((x) => x.id !== q.id) })}
          />
        </Row>
      ))}
      <Row label={t('breaks.quotaNew')} wide>
        <div className="fdb-quota-add">
          <ui.Select label={t('settings.quotaTarget')} value={target} options={options} onChange={setTarget} />
          <ui.Slider label={t('settings.quotaLimit')} value={limitMin} min={15} max={480} step={15} format={fmtMin} onChange={setLimitMin} />
          <ui.Button size="sm" variant="primary" icon="mais" onClick={add}>
            {t('settings.quotaAdd')}
          </ui.Button>
        </div>
      </Row>
    </Section>
  )
}

const hoursFmt = (h: number): string => (Number.isInteger(h) ? `${h}h` : `${Math.floor(h)}h30`)

/** Tempo de PC no dia: aviso de hora em hora + limite máximo. */
function DayTime() {
  const { ui } = useTheme()
  const t = useT()
  const s = useStore((st) => st.settings)
  const update = useStore((st) => st.updateSettings)
  const cont = s.breaks.continuous
  const setCont = (p: Partial<BreakRule>): void => void update({ breaks: { ...s.breaks, continuous: { ...cont, ...p } } })
  const lim = s.dayLimit
  const setLim = (p: Partial<typeof lim>): void => void update({ dayLimit: { ...lim, ...p } })
  return (
    <Section title={t('day.title')} icon="sessao" description={t('day.intro')}>
      <Row label={t('day.hourly')} description={cont.enabled ? t('day.hourlyOn', { n: fmtMin(cont.everyMin) }) : t('breaks.off')} hint={t('day.hourlyHint')}>
        <ui.Toggle checked={cont.enabled} onChange={(enabled) => setCont({ enabled })} />
      </Row>
      {cont.enabled && (
        <Row label={t('day.every')} wide>
          <ui.Slider value={cont.everyMin} min={30} max={180} step={15} format={fmtMin} onChange={(everyMin) => setCont({ everyMin })} />
        </Row>
      )}
      <Row label={t('day.turn')} hint={t('day.turnHint')} wide>
        <ui.Slider value={s.dayTurnHour} min={0} max={8} step={1} format={(h) => `${h}h`} onChange={(dayTurnHour) => void update({ dayTurnHour })} />
      </Row>
      <Row label={t('day.limit')} description={lim.enabled ? t('day.limitOn', { h: hoursFmt(lim.hours) }) : t('breaks.off')} hint={t('day.limitHint')}>
        <ui.Toggle checked={lim.enabled} onChange={(enabled) => setLim({ enabled })} />
      </Row>
      {lim.enabled && (
        <>
          <Row label={t('day.limitHours')} wide>
            <ui.Slider value={lim.hours} min={2} max={14} step={0.5} format={hoursFmt} onChange={(hours) => setLim({ hours })} />
          </Row>
          <Row label={t('day.repeat')} wide>
            <ui.Slider value={lim.repeatMin} min={10} max={120} step={5} format={fmtMin} onChange={(repeatMin) => setLim({ repeatMin })} />
          </Row>
        </>
      )}
    </Section>
  )
}

/** Modo game: limite separado, sem pausas no meio do jogo. */
function GameMode() {
  const { ui } = useTheme()
  const t = useT()
  const s = useStore((st) => st.settings)
  const update = useStore((st) => st.updateSettings)
  const setPage = useStore((st) => st.setPage)
  const g = s.game
  const set = (p: Partial<typeof g>): void => void update({ game: { ...g, ...p } })
  return (
    <Section title={t('game.title')} icon="estrela" description={t('game.intro')}>
      <Row label={t('game.on')} description={t('game.onDesc')} hint={t('game.hint')}>
        <ui.Toggle checked={g.enabled} onChange={(enabled) => set({ enabled })} />
      </Row>
      {g.enabled && (
        <>
          <Row label={t('game.limit')} wide>
            <ui.Slider value={g.limitHours} min={0.5} max={8} step={0.5} format={hoursFmt} onChange={(limitHours) => set({ limitHours })} />
          </Row>
          <Row label={t('game.grace')} description={t('game.graceDesc')} wide>
            <ui.Slider value={g.graceMin} min={5} max={90} step={5} format={fmtMin} onChange={(graceMin) => set({ graceMin })} />
          </Row>
          <Row label={t('game.nag')} wide>
            <ui.Slider value={g.nagEveryMin} min={5} max={60} step={5} format={fmtMin} onChange={(nagEveryMin) => set({ nagEveryMin })} />
          </Row>
          <Row label={t('game.which')} description={t('game.whichDesc')}>
            <ui.Button size="sm" icon="app" onClick={() => setPage('Apps')}>
              {t('game.pick')}
            </ui.Button>
          </Row>
        </>
      )}
    </Section>
  )
}

export function BreaksPage() {
  const { ui } = useTheme()
  const t = useT()
  const s = useStore((st) => st.settings)
  const update = useStore((st) => st.updateSettings)
  const muted = s.mutedUntil > Date.now()

  return (
    <div className="fdb-page">
      <PageHead
        kicker={t('breaks.kicker')}
        title={t('breaks.title')}
        aside={
          <ui.Button icon={muted ? 'som' : 'mudo'} onClick={() => void update({ mutedUntil: muted ? 0 : Date.now() + 3_600_000 })}>
            {muted ? t('breaks.unmute') : t('breaks.mute1h')}
          </ui.Button>
        }
      />

      <Section title={t('settings.breaks')} icon="pausa" description={t('breaks.intro')}>
        {BREAKS.map((row) => (
          <BreakCard key={row.kind} row={row} />
        ))}
      </Section>

      <DayTime />

      <GameMode />

      <Quotas />

      <Section title={t('settings.mascot')} icon="estrela" description={t('breaks.mascotIntro')}>
        <Row label={t('settings.mascotOn')} description={t('breaks.mascotOnDesc')}>
          <ui.Toggle checked={s.buddy.enabled} onChange={(enabled) => void update({ buddy: { ...s.buddy, enabled } })} />
        </Row>
        <Row label={t('settings.mascotPick')}>
          <ui.Select
            value={s.mascotId}
            options={[{ value: 'auto', label: t('settings.mascotAuto') }, ...MASCOTS.map((m) => ({ value: m.id, label: m.name }))]}
            onChange={(mascotId) => void update({ mascotId })}
          />
        </Row>
        <Row label={t('breaks.mascotGap')} hint={t('settings.mascotHint')}>
          <ui.Slider
            value={s.buddy.minGapMin}
            min={10}
            max={120}
            step={5}
            format={fmtMin}
            onChange={(minGapMin) => void update({ buddy: { ...s.buddy, minGapMin } })}
          />
        </Row>
      </Section>
    </div>
  )
}
