// Rotina: blocos por dia da semana, hora de dormir e modo foco.
// Tudo aqui só gera avisos. Nada fecha app nem trava o PC.
import { useState } from 'react'
import { useTheme } from '../theme/ThemeProvider'
import { useStore } from '../core/store'
import { useNow } from '../core/hooks'
import { useT } from '../i18n'
import type { RoutineBlock } from '../../../shared/types'

/** Segunda primeiro: 1..6, 0. */
const WEEK = [1, 2, 3, 4, 5, 6, 0]
const COLORS = ['#7bd957', '#ffd43b', '#ff8fb1', '#7cc6ff', '#c9a7ff', '#ff8a5c']
const BEFORE = [0, 5, 10, 15, 30]
/** A grade da semana mostra das 6h à meia-noite. */
const GRID_FROM = 6 * 60
const GRID_TO = 24 * 60

const toMin = (hhmm: string): number => {
  const [h, m] = hhmm.split(':').map(Number)
  return (h || 0) * 60 + (m || 0)
}

function newBlock(): RoutineBlock {
  return {
    id: Math.random().toString(36).slice(2, 10),
    title: '',
    days: [1, 2, 3, 4, 5],
    start: '09:00',
    end: '10:00',
    color: COLORS[0],
    before: 10,
    atStart: true,
    atEnd: true
  }
}

function DayPicker({ value, onChange }: { value: number[]; onChange: (v: number[]) => void }) {
  const { ui } = useTheme()
  const t = useT()
  return (
    <div className="fdb-days">
      {WEEK.map((d) => {
        const on = value.includes(d)
        return (
          <ui.Button
            key={d}
            size="sm"
            variant={on ? 'primary' : 'ghost'}
            onClick={() => onChange(on ? value.filter((x) => x !== d) : [...value, d].sort())}
          >
            {t(`day.${d}` as 'day.0')}
          </ui.Button>
        )
      })}
    </div>
  )
}

function BlockEditor({ initial, onSave, onCancel, onDelete }: { initial: RoutineBlock; onSave: (b: RoutineBlock) => void; onCancel: () => void; onDelete?: () => void }) {
  const { ui } = useTheme()
  const t = useT()
  const [b, setB] = useState(initial)
  const set = (patch: Partial<RoutineBlock>): void => setB((x) => ({ ...x, ...patch }))
  const valid = b.title.trim() && b.days.length && b.start !== b.end
  return (
    <div className="fdb-block-editor">
      <ui.TextField label={t('routine.name')} value={b.title} placeholder={t('routine.namePh')} onChange={(title) => set({ title })} />
      <div className="fdb-row">
        <ui.TextField type="time" label={t('routine.start')} value={b.start} onChange={(start) => set({ start })} />
        <ui.TextField type="time" label={t('routine.end')} value={b.end} onChange={(end) => set({ end })} />
      </div>
      <div className="fdb-editor-line">
        <span>{t('routine.days')}</span>
        <DayPicker value={b.days} onChange={(days) => set({ days })} />
      </div>
      <div className="fdb-editor-line">
        <span />
        <div className="fdb-colors">
          {COLORS.map((c) => (
            <button key={c} type="button" className={c === b.color ? 'on' : ''} style={{ background: c }} onClick={() => set({ color: c })} aria-label={c} />
          ))}
        </div>
      </div>
      <ui.Select
        label={t('routine.before')}
        value={String(b.before)}
        options={BEFORE.map((n) => ({ value: String(n), label: n ? t('routine.minFmt', { n }) : t('routine.off') }))}
        onChange={(v) => set({ before: Number(v) })}
      />
      <ui.Toggle checked={b.atStart} onChange={(atStart) => set({ atStart })} label={t('routine.atStart')} />
      <ui.Toggle checked={b.atEnd} onChange={(atEnd) => set({ atEnd })} label={t('routine.atEnd')} />
      <div className="fdb-row fdb-editor-actions">
        <ui.Button variant="primary" icon="check" onClick={() => valid && onSave({ ...b, title: b.title.trim() })}>
          {t('routine.save')}
        </ui.Button>
        <ui.Button variant="ghost" onClick={onCancel}>
          {t('routine.cancel')}
        </ui.Button>
        {onDelete && (
          <ui.Button variant="ghost" icon="lixo" onClick={onDelete}>
            {t('routine.delete')}
          </ui.Button>
        )}
      </div>
    </div>
  )
}

function WeekGrid({ blocks, onPick }: { blocks: RoutineBlock[]; onPick: (b: RoutineBlock) => void }) {
  const t = useT()
  const now = useNow(60_000)
  const today = new Date(now).getDay()
  const d = new Date(now)
  const nowMin = d.getHours() * 60 + d.getMinutes()
  const pct = (m: number): number => ((Math.min(Math.max(m, GRID_FROM), GRID_TO) - GRID_FROM) / (GRID_TO - GRID_FROM)) * 100
  return (
    <div className="fdb-week">
      <div className="fdb-week-hours">
        {[6, 9, 12, 15, 18, 21, 24].map((h) => (
          <span key={h} style={{ top: `${pct(h * 60)}%` }}>
            {String(h % 24).padStart(2, '0')}h
          </span>
        ))}
      </div>
      {WEEK.map((day) => (
        <div key={day} className={`fdb-week-col ${day === today ? 'today' : ''}`}>
          <b>{t(`day.${day}` as 'day.0')}</b>
          <div className="fdb-week-track">
            {blocks
              .filter((b) => b.days.includes(day))
              .map((b) => {
                const s = toMin(b.start)
                let e = toMin(b.end)
                if (e <= s) e = GRID_TO
                return (
                  <button
                    key={b.id}
                    type="button"
                    className="fdb-week-block"
                    title={`${b.title} · ${b.start}–${b.end}`}
                    style={{ top: `${pct(s)}%`, height: `${Math.max(pct(e) - pct(s), 3)}%`, background: b.color }}
                    onClick={() => onPick(b)}
                  >
                    {b.title}
                  </button>
                )
              })}
            {day === today && nowMin >= GRID_FROM && <i className="fdb-week-now" style={{ top: `${pct(nowMin)}%` }} />}
          </div>
        </div>
      ))}
    </div>
  )
}

export function RoutinePage() {
  const { ui } = useTheme()
  const t = useT()
  const s = useStore((st) => st.settings)
  const update = useStore((st) => st.updateSettings)
  const [editing, setEditing] = useState<RoutineBlock | null>(null)
  const isNew = editing ? !s.routines.some((b) => b.id === editing.id) : false
  const { Panel, Button, Toggle, Slider, Select, TextField } = ui

  const save = (b: RoutineBlock): void => {
    const exists = s.routines.some((x) => x.id === b.id)
    void update({ routines: exists ? s.routines.map((x) => (x.id === b.id ? b : x)) : [...s.routines, b] })
    setEditing(null)
  }
  const remove = (id: string): void => {
    void update({ routines: s.routines.filter((x) => x.id !== id) })
    setEditing(null)
  }
  const sorted = [...s.routines].sort((a, b) => toMin(a.start) - toMin(b.start))

  return (
    <div className="fdb-page">
      <header className="fdb-hero">
        <div>
          <div className="fdb-hero-date">{t('routine.kicker')}</div>
          <h1 className="fdb-hero-title">{t('routine.title')}</h1>
        </div>
      </header>

      <Panel title={t('routine.week')} icon="agenda">
        <WeekGrid blocks={s.routines} onPick={setEditing} />
      </Panel>

      <Panel
        title={t('routine.blocks')}
        icon="rotina"
        aside={
          !editing && (
            <Button size="sm" variant="primary" icon="mais" onClick={() => setEditing(newBlock())}>
              {t('routine.add')}
            </Button>
          )
        }
      >
        <p className="fdb-muted fdb-small" style={{ marginTop: 0 }}>
          {t('routine.blocksHint')}
        </p>
        {editing && <BlockEditor key={editing.id} initial={editing} onSave={save} onCancel={() => setEditing(null)} onDelete={isNew ? undefined : () => remove(editing.id)} />}
        {!editing && sorted.length === 0 && <p className="fdb-muted">{t('routine.empty')}</p>}
        {!editing &&
          sorted.map((b) => (
            <div key={b.id} className="fdb-block-row">
              <i style={{ background: b.color }} />
              <b>{b.title}</b>
              <span className="fdb-muted">
                {b.start}–{b.end}
              </span>
              <span className="fdb-muted fdb-small">{WEEK.filter((d) => b.days.includes(d)).map((d) => t(`day.${d}` as 'day.0')).join(' · ')}</span>
              <Button size="sm" variant="ghost" icon="editar" title={t('routine.edit')} onClick={() => setEditing(b)} />
            </div>
          ))}
      </Panel>

      <div className="fdb-grid fdb-two">
        <Panel title={t('today.bedtime')} icon="dormir">
          <Toggle checked={s.bedtime.enabled} onChange={(enabled) => void update({ bedtime: { ...s.bedtime, enabled } })} label={t('routine.bedOn')} />
          <TextField type="time" label={t('routine.bedTime')} value={s.bedtime.time} onChange={(time) => void update({ bedtime: { ...s.bedtime, time } })} />
          <div className="fdb-editor-line">
            <span>{t('routine.days')}</span>
            <DayPicker value={s.bedtime.days} onChange={(days) => void update({ bedtime: { ...s.bedtime, days } })} />
          </div>
          <Select
            label={t('routine.bedWarn')}
            value={String(s.bedtime.warnMin)}
            options={[0, 10, 15, 30, 60].map((n) => ({ value: String(n), label: n ? t('routine.bedWarnFmt', { n }) : t('routine.off') }))}
            onChange={(v) => void update({ bedtime: { ...s.bedtime, warnMin: Number(v) } })}
          />
          <Select
            label={t('routine.bedRepeat')}
            value={String(s.bedtime.repeatMin)}
            options={[0, 10, 20, 30, 60].map((n) => ({ value: String(n), label: n ? t('routine.minFmt', { n }) : t('routine.off') }))}
            onChange={(v) => void update({ bedtime: { ...s.bedtime, repeatMin: Number(v) } })}
          />
          <p className="fdb-muted fdb-small">{t('routine.bedHint')}</p>
        </Panel>

        <Panel title={t('today.focus')} icon="foco">
          <Slider
            label={t('routine.focusMin')}
            value={s.focus.focusMin}
            min={10}
            max={90}
            step={5}
            format={(n) => t('routine.minFmt', { n })}
            onChange={(focusMin) => void update({ focus: { ...s.focus, focusMin } })}
          />
          <Slider
            label={t('routine.breakMin')}
            value={s.focus.breakMin}
            min={3}
            max={30}
            format={(n) => t('routine.minFmt', { n })}
            onChange={(breakMin) => void update({ focus: { ...s.focus, breakMin } })}
          />
          <Toggle checked={s.focus.nudge} onChange={(nudge) => void update({ focus: { ...s.focus, nudge } })} label={t('routine.nudge')} />
          <p className="fdb-muted fdb-small">{t('routine.nudgeHint')}</p>
        </Panel>
      </div>
    </div>
  )
}
