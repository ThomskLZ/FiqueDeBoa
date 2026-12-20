// Theme Lab: dispara cada aviso, som e primitivo na hora, com dados de mentira se quiser.
// É onde se desenha um tema sem esperar 20 minutos por uma pausa de verdade.
import { ThemeFolderActions, ThemeGuide, TrustBox } from '../components/ThemeFolder'
import { useEffect, useRef, useState } from 'react'
import { useTheme } from '../theme/ThemeProvider'
import { THEMES } from '../theme/registry'
import { api, isElectron, useStore } from '../core/store'
import { noticeContent, type NoticeContent, type PreviewKind } from '../core/notices'
import { fmtClock, fmtDuration } from '../core/format'
import { localized, useT, type MessageKey } from '../i18n'
import type { IconName, SoundEvent, Tone } from '../theme/types'
import type { NoticeKind, NoticeLevel } from '../../../shared/types'
import { MASCOTS, useMascot } from '../mascot/registry'
import { MascotView } from '../mascot/MascotView'
import { useLook } from '../mascot/useLook'
import { MASCOT_STATES, type MascotState } from '../mascot/types'

const SOUND_EVENTS: SoundEvent[] = ['click', 'toast', 'break-start', 'break-end', 'success', 'buddy-hi', 'dismiss']
const TONES: Tone[] = ['default', 'accent', 'warm', 'cool', 'fresh', 'pop', 'calm', 'dark']
const ICONS: IconName[] = [
  'hoje', 'lab', 'config', 'pausa', 'olho', 'agua', 'relogio', 'sessao', 'app', 'foco', 'dormir',
  'som', 'mudo', 'check', 'fechar', 'minimizar', 'play', 'tema', 'sol', 'lua', 'alongar', 'estrela'
]
const PREVIEWS: { kind: PreviewKind; icon: IconName; label: MessageKey; vars?: Record<string, string> }[] = [
  { kind: 'continuous', icon: 'sessao', label: 'lab.toast' },
  { kind: 'eyes', icon: 'olho', label: 'lab.eyes' },
  { kind: 'long', icon: 'alongar', label: 'lab.full' },
  { kind: 'sleep', icon: 'dormir', label: 'lab.sleep' },
  { kind: 'daylimit', icon: 'limite', label: 'notice.dayLimitName', vars: { limite: '6h' } },
  { kind: 'game', icon: 'estrela', label: 'notice.gameName', vars: { fase: 'nag' } }
]
const REAL: { kind: NoticeKind; icon: IconName; level?: NoticeLevel }[] = [
  { kind: 'continuous', icon: 'sessao', level: 'toast' },
  { kind: 'eyes', icon: 'olho' },
  { kind: 'micro', icon: 'alongar' },
  { kind: 'long', icon: 'pausa' },
  { kind: 'continuous', icon: 'estrela', level: 'buddy' }
]
const REMINDERS: { kind: NoticeKind; icon: IconName; label: MessageKey }[] = [
  { kind: 'routine', icon: 'rotina', label: 'notice.routine' },
  { kind: 'calendar', icon: 'agenda', label: 'notice.calendarName' },
  { kind: 'focus', icon: 'foco', label: 'notice.focus' },
  { kind: 'quota', icon: 'limite', label: 'notice.quotaName' },
  { kind: 'bedtime', icon: 'dormir', label: 'notice.sleep' },
  { kind: 'daylimit', icon: 'limite', label: 'notice.dayLimitName' },
  { kind: 'game', icon: 'estrela', label: 'notice.gameName' }
]

/** Palco do mascote: escolhe o pacote e dispara cada estado. */
function MascotStage() {
  const { ui } = useTheme()
  const t = useT()
  const active = useMascot()
  const mascotId = useStore((s) => s.settings.mascotId)
  const updateSettings = useStore((s) => s.updateSettings)
  const [state, setState] = useState<MascotState>('idle')
  const [run, setRun] = useState(0)
  const ref = useRef<HTMLDivElement>(null)
  const look = useLook(ref, 320)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const fire = (st: MascotState): void => {
    clearTimeout(timer.current)
    setState(st)
    setRun((r) => r + 1)
    if (st === 'enter') timer.current = setTimeout(() => setState('idle'), active.timing?.enter ?? 700)
    if (st === 'exit') timer.current = setTimeout(() => fire('enter'), (active.timing?.exit ?? 550) + 500)
  }

  return (
    <ui.Panel title={t('lab.mascot')} icon="estrela">
      <div className="fdb-lab-mascot">
        <div className="fdb-lab-mascot-stage" ref={ref}>
          <MascotView key={run} def={active} state={state} look={look} scale={1.25} />
        </div>
        <div className="fdb-lab-mascot-side">
          <ui.Select
            label={t('settings.mascotPick')}
            value={mascotId}
            options={[{ value: 'auto', label: t('settings.mascotAuto') }, ...MASCOTS.map((m) => ({ value: m.id, label: m.name }))]}
            onChange={(id) => void updateSettings({ mascotId: id })}
          />
          <div className="fdb-row">
            {MASCOT_STATES.map((st) => (
              <ui.Button key={st} size="sm" variant={st === state ? 'primary' : undefined} onClick={() => fire(st)}>
                {t(`mascot.${st}`)}
              </ui.Button>
            ))}
          </div>
          <p className="fdb-muted fdb-small">{t('lab.mascotHint')}</p>
        </div>
      </div>
    </ui.Panel>
  )
}

type Preview = { kind: 'none' } | { kind: 'notice'; content: NoticeContent } | { kind: 'bubble'; text: string }

export function ThemeLabPage() {
  const { ui, play, copy, theme, locale } = useTheme()
  const mascot = useMascot()
  const t = useT()
  const { Panel, Button, Badge, Progress, Ring, Stat, Toggle, Icon, ToastFrame, OverlayFrame, SpeechBubble } = ui
  const mock = useStore((s) => s.mock)
  const setMock = useStore((s) => s.setMock)
  const themeId = useStore((s) => s.settings.themeId)
  const ext = useStore((s) => s.extThemes)
  const activeExt = ext.find((e) => e.def.id === themeId)
  const updateSettings = useStore((s) => s.updateSettings)
  const [preview, setPreview] = useState<Preview>({ kind: 'none' })
  const [demoToggle, setDemoToggle] = useState(true)
  const hideTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => () => clearTimeout(hideTimer.current), [])

  const vars = { tempo: fmtDuration(2 * 3_600_000 + 10 * 60_000), hora: fmtClock(Date.now(), locale) }
  const close = (): void => {
    play('dismiss')
    setPreview({ kind: 'none' })
  }

  const fire = (kind: PreviewKind, extra?: Record<string, string>): void => {
    const content = noticeContent(kind, kind === 'long' ? 300 : 20, { ...vars, ...extra }, t, copy)
    play(content.level === 'overlay' ? 'break-start' : 'toast')
    setPreview({ kind: 'notice', content })
    clearTimeout(hideTimer.current)
    if (content.level === 'toast') hideTimer.current = setTimeout(() => setPreview({ kind: 'none' }), 7000)
  }

  const names: Partial<Record<NoticeKind, string>> = {
    continuous: t('notice.continuous'),
    eyes: t('notice.eyes'),
    micro: t('notice.micro'),
    long: t('notice.long')
  }

  return (
    <div className="fdb-page">
      <header className="fdb-hero">
        <div>
          <div className="fdb-hero-date">{t('lab.kicker')}</div>
          <h1 className="fdb-hero-title">Theme Lab</h1>
        </div>
        <Badge tone="pop" tilt={3}>
          {theme.name}
        </Badge>
      </header>

      <Panel title={t('lab.themes')} icon="tema" aside={<ThemeFolderActions />}>
        <div className="fdb-theme-grid">
          {[...THEMES, ...ext.map((e) => e.def)].map((th) => {
            const x = ext.find((e) => e.def.id === th.id)
            return (
            <button
              key={th.id}
              type="button"
              className={`fdb-theme-card ${th.id === themeId ? 'active' : ''}`}
              onClick={() => {
                play('click')
                void updateSettings({ themeId: th.id })
              }}
            >
              <div className="fdb-theme-swatch">
                {th.swatch.map((c) => (
                  <i key={c} style={{ background: c }} />
                ))}
              </div>
              <b>{th.name}</b>
              <span>{localized(th.description, locale)}</span>
              {x && (
                <span className="fdb-theme-tags">
                  <i>{t('ext.fromFolder')}</i>
                  {x.def.author && <i>{x.def.author}</i>}
                  {x.error && <i className="bad" title={x.error}>{t('ext.error')}</i>}
                </span>
              )}
            </button>
            )
          })}
        </div>
        {activeExt?.needsTrust && <TrustBox folder={activeExt.folder} name={activeExt.def.name} />}
        {activeExt?.error && <p className="fdb-ext-error">{activeExt.error}</p>}
        <ThemeGuide />
      </Panel>

      <Panel
        title={t('lab.notices')}
        icon="pausa"
        aside={
          <div className="fdb-row">
            {PREVIEWS.map((p) => (
              <Button key={p.kind} size="sm" icon={p.icon} onClick={() => fire(p.kind, p.vars)}>
                {t(p.label)}
              </Button>
            ))}
            <Button
              size="sm"
              icon="estrela"
              onClick={() => {
                play('buddy-hi')
                setPreview({ kind: 'bubble', text: noticeContent('continuous', 0, vars, t, copy).title })
              }}
            >
              {t('lab.buddy')}
            </Button>
          </div>
        }
      >
        <div className="fdb-lab-screen">
          <div className="fdb-lab-desktop">
            <div className="fdb-lab-window">
              <i />
              <i />
              <i />
            </div>
            <span className="fdb-lab-hint">{t('lab.screenHint')}</span>
          </div>
          {preview.kind === 'notice' && preview.content.level === 'toast' && (
            <div className="fdb-lab-toast" key={preview.content.title}>
              <ToastFrame
                icon={preview.content.icon}
                scene={preview.content.scene}
                title={preview.content.title}
                body={preview.content.body}
                actions={[
                  { label: t('action.go'), primary: true, onClick: close },
                  { label: t('action.snooze'), onClick: close }
                ]}
              />
            </div>
          )}
          {preview.kind === 'notice' && preview.content.level === 'overlay' && (
            <OverlayFrame
              icon={preview.content.icon}
              scene={preview.content.scene}
              kicker={preview.content.kicker}
              title={preview.content.title}
              body={preview.content.body}
              countdownSec={preview.content.countdownSec}
              actions={preview.content.extra ? [{ label: preview.content.extra.label, onClick: close }] : undefined}
              onDismiss={close}
            />
          )}
          {preview.kind === 'bubble' && (
            <div className="fdb-lab-buddy">
              <SpeechBubble
                actions={[
                  { label: t('action.go'), primary: true, onClick: close },
                  { label: t('action.later'), onClick: close }
                ]}
              >
                {preview.text}
              </SpeechBubble>
              <MascotView def={mascot} state="point" scale={0.62} />
            </div>
          )}
        </div>
        {isElectron && (
          <div className="fdb-lab-real">
            <span className="fdb-lab-label">{t('lab.real')}</span>
            <div className="fdb-row">
              {REAL.map((r) => (
                <Button key={`${r.kind}-${r.level}`} size="sm" icon={r.icon} onClick={() => api.testNotice(r.kind, r.level)}>
                  {r.level === 'buddy' ? t('style.buddy') : names[r.kind]}
                </Button>
              ))}
            </div>
            <div className="fdb-row">
              <span className="fdb-lab-label">{t('lab.reminders')}</span>
              {REMINDERS.map((r) => (
                <Button key={r.kind} size="sm" icon={r.icon} onClick={() => api.testNotice(r.kind)}>
                  {t(r.label)}
                </Button>
              ))}
            </div>
            <span className="fdb-muted fdb-small">{t('lab.realHint')}</span>
          </div>
        )}
      </Panel>

      <MascotStage />

      <div className="fdb-grid fdb-two">
        <Panel title={t('lab.sounds')} icon="som">
          <div className="fdb-row">
            {SOUND_EVENTS.map((s) => (
              <Button key={s} size="sm" icon="play" onClick={() => play(s)}>
                {t(`sound.${s}`)}
              </Button>
            ))}
          </div>
          <p className="fdb-muted fdb-small">{t('lab.soundsHint')}</p>
        </Panel>
        <Panel title={t('lab.data')} icon="relogio">
          <Toggle checked={mock} onChange={setMock} label={t('lab.mock')} />
        </Panel>
      </div>

      <Panel title={t('lab.primitives')} icon="lab">
        <div className="fdb-lab-section">
          <span className="fdb-lab-label">{t('lab.buttons')}</span>
          <div className="fdb-row">
            <Button variant="primary" icon="check">{t('lab.primary')}</Button>
            <Button icon="pausa">{t('lab.secondary')}</Button>
            <Button variant="ghost">{t('lab.ghost')}</Button>
            <Button icon="config" title={t('lab.iconOnly')} />
          </div>
        </div>
        <div className="fdb-lab-section">
          <span className="fdb-lab-label">{t('lab.badges')}</span>
          <div className="fdb-row">
            {TONES.map((tone, i) => (
              <Badge key={tone} tone={tone} tilt={((i % 3) - 1) * 2}>
                {tone}
              </Badge>
            ))}
          </div>
        </div>
        <div className="fdb-lab-section">
          <span className="fdb-lab-label">{t('lab.panels')}</span>
          <div className="fdb-tone-grid">
            {TONES.map((tone) => (
              <Panel key={tone} tone={tone} title={tone}>
                <span className="fdb-small">{t('lab.sample')}</span>
              </Panel>
            ))}
          </div>
        </div>
        <div className="fdb-lab-section fdb-lab-mix">
          <Ring value={0.68} size={110}>
            <b className="fdb-ring-pct">68%</b>
          </Ring>
          <div style={{ flex: 1, display: 'grid', gap: 12 }}>
            <Progress value={0.25} />
            <Progress value={0.6} color="var(--fdb-cat-produtivo)" />
            <Progress value={0.9} color="var(--fdb-cat-distracao)" />
          </div>
          <Stat label={t('lab.example')} icon="estrela" value="3h 12m" hint={t('lab.hint')} />
          <div style={{ minWidth: 220 }}>
            <Toggle checked={demoToggle} onChange={setDemoToggle} label={t('lab.switch')} />
          </div>
        </div>
        <div className="fdb-lab-section">
          <span className="fdb-lab-label">{t('lab.icons')}</span>
          <div className="fdb-icon-grid">
            {ICONS.map((n) => (
              <div key={n} title={n}>
                <Icon name={n} size={22} />
                <span>{n}</span>
              </div>
            ))}
          </div>
        </div>
      </Panel>
    </div>
  )
}
