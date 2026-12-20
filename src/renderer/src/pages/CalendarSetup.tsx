// Conectar o Google Agenda sem sair do app: passo a passo com links diretos.
// Jeito fácil (recomendado): colar o "endereço secreto no formato iCal". Avançado: login OAuth.
import { useState, type ReactNode } from 'react'
import { useTheme } from '../theme/ThemeProvider'
import { api, useStore } from '../core/store'
import { fmtClock } from '../core/format'
import { useT } from '../i18n'
import { Row, Section } from './kit'

const LINKS = {
  calSettings: 'https://calendar.google.com/calendar/r/settings',
  project: 'https://console.cloud.google.com/projectcreate',
  api: 'https://console.cloud.google.com/apis/library/calendar-json.googleapis.com',
  branding: 'https://console.cloud.google.com/auth/branding',
  audience: 'https://console.cloud.google.com/auth/audience',
  client: 'https://console.cloud.google.com/auth/clients/create'
}

const ICAL_RE = /^(https|webcal):\/\/calendar\.google\.com\/calendar\/ical\/[^/\s]+\/[^/\s]+\/basic\.ics$/

function Step({ n, state, title, children }: { n: number; state: 'done' | 'current' | 'todo'; title: ReactNode; children?: ReactNode }) {
  return (
    <li className={`fdb-step ${state}`}>
      <span className="fdb-step-num">{state === 'done' ? '✓' : n}</span>
      <div>
        <div className="fdb-step-title">{title}</div>
        {children && <div className="fdb-step-body">{children}</div>}
      </div>
    </li>
  )
}

function LinkButton({ href, children }: { href: string; children: ReactNode }) {
  const { ui } = useTheme()
  return (
    <ui.Button size="sm" icon="link" onClick={() => api.openExternal(href)}>
      {children}
    </ui.Button>
  )
}

function EasySetup() {
  const { ui } = useTheme()
  const t = useT()
  const [url, setUrl] = useState('')
  const [opened, setOpened] = useState(false)
  const [busy, setBusy] = useState(false)
  const error = useStore((s) => s.calendar.status.error)
  const clean = url.trim()
  const looksPublic = clean.includes('/public/')
  const valid = ICAL_RE.test(clean)

  const connect = async (): Promise<void> => {
    setBusy(true)
    try {
      await api.calendarConnectIcal(clean)
    } finally {
      setBusy(false)
    }
  }

  return (
    <ol className="fdb-steps">
      <Step n={1} state={opened ? 'done' : 'current'} title={t('cal.e1')}>
        {t('cal.e1b')}
        <div className="fdb-step-actions">
          <span onClick={() => setOpened(true)}>
            <LinkButton href={LINKS.calSettings}>{t('cal.e1btn')}</LinkButton>
          </span>
        </div>
      </Step>
      <Step n={2} state={opened ? 'current' : 'todo'} title={t('cal.e2')}>
        {t('cal.e2b')}
      </Step>
      <Step n={3} state={opened ? 'current' : 'todo'} title={<>{t('cal.e3')}<ui.Hint>{t('cal.e3hint')}</ui.Hint></>}>
        <span dangerouslySetInnerHTML={{ __html: t('cal.e3b') }} />
      </Step>
      <Step n={4} state={valid ? 'current' : 'todo'} title={t('cal.e4')}>
        <div className="fdb-step-actions">
          <ui.TextField value={url} onChange={setUrl} placeholder="https://calendar.google.com/calendar/ical/…/private-…/basic.ics" />
          <ui.Button variant="primary" icon="agenda" onClick={() => valid && !busy && void connect()}>
            {busy ? t('cal.connecting') : t('cal.connect')}
          </ui.Button>
        </div>
        {clean && !valid && <p className="fdb-error fdb-small">{looksPublic ? t('cal.errPublic') : t('cal.errFormat')}</p>}
        {error && clean && valid && !busy && <p className="fdb-error fdb-small">{error === 'ical-404' ? t('cal.err404') : t('cal.errNet', { erro: error })}</p>}
      </Step>
    </ol>
  )
}

function AdvancedSetup() {
  const { ui } = useTheme()
  const t = useT()
  const s = useStore((st) => st.settings)
  const update = useStore((st) => st.updateSettings)
  const { status } = useStore((st) => st.calendar)
  const cal = s.calendar
  const ready = cal.clientId.trim().endsWith('.apps.googleusercontent.com') && cal.clientSecret.trim().length > 10
  return (
    <ol className="fdb-steps">
      <Step n={1} state="current" title={t('cal.a1')}>
        {t('cal.a1b')}
        <div className="fdb-step-actions">
          <LinkButton href={LINKS.project}>{t('cal.a1btn')}</LinkButton>
        </div>
      </Step>
      <Step n={2} state="current" title={t('cal.a2')}>
        {t('cal.a2b')}
        <div className="fdb-step-actions">
          <LinkButton href={LINKS.api}>{t('cal.a2btn')}</LinkButton>
        </div>
      </Step>
      <Step n={3} state="current" title={t('cal.a3')}>
        {t('cal.a3b')}
        <div className="fdb-step-actions">
          <LinkButton href={LINKS.branding}>{t('cal.a3btn')}</LinkButton>
          <LinkButton href={LINKS.audience}>{t('cal.a3btn2')}</LinkButton>
        </div>
      </Step>
      <Step n={4} state="current" title={t('cal.a4')}>
        {t('cal.a4b')}
        <div className="fdb-step-actions">
          <LinkButton href={LINKS.client}>{t('cal.a4btn')}</LinkButton>
        </div>
      </Step>
      <Step n={5} state={ready ? 'done' : 'current'} title={t('cal.a5')}>
        <div className="fdb-cal-fields">
          <ui.TextField
            label={<>{t('cal.clientId')}<ui.Hint>{t('cal.clientIdHint')}</ui.Hint></>}
            value={cal.clientId}
            placeholder="123456-abc.apps.googleusercontent.com"
            onChange={(clientId) => void update({ calendar: { ...cal, clientId: clientId.trim() } })}
          />
          <ui.TextField
            type="password"
            label={<>{t('cal.secret')}<ui.Hint>{t('cal.secretHint')}</ui.Hint></>}
            value={cal.clientSecret}
            placeholder="GOCSPX-…"
            onChange={(clientSecret) => void update({ calendar: { ...cal, clientSecret: clientSecret.trim() } })}
          />
        </div>
      </Step>
      <Step n={6} state={ready ? 'current' : 'todo'} title={t('cal.a6')}>
        {t('cal.a6b')}
        <div className="fdb-step-actions">
          <ui.Button variant="primary" icon="agenda" onClick={() => ready && void api.calendarConnect()}>
            {t('cal.loginBtn')}
          </ui.Button>
        </div>
        {status.connecting && <p className="fdb-small">{t('settings.calConnecting')}</p>}
        {status.error && status.error !== 'bad-ical' && <p className="fdb-error fdb-small">{t('settings.calError', { erro: status.error })}</p>}
      </Step>
    </ol>
  )
}

export function CalendarSection() {
  const { ui, locale } = useTheme()
  const t = useT()
  const s = useStore((st) => st.settings)
  const update = useStore((st) => st.updateSettings)
  const { status, events } = useStore((st) => st.calendar)
  const [advanced, setAdvanced] = useState(false)
  const cal = s.calendar

  if (status.connected) {
    return (
      <Section
        title={t('settings.calendar')}
        icon="agenda"
        aside={<ui.Badge tone="fresh">{t('cal.on')}</ui.Badge>}
        description={t('cal.onDesc', { n: events.length })}
      >
        <Row
          label={status.mode === 'google' ? t('settings.calConnected', { email: status.email ?? 'Google' }) : t('cal.viaLink')}
          description={status.lastSync ? t('settings.calLastSync', { hora: fmtClock(status.lastSync, locale) }) : undefined}
        >
          <ui.Button size="sm" icon="relogio" onClick={() => void api.calendarSync()}>
            {t('settings.calSync')}
          </ui.Button>
          <ui.Button size="sm" variant="ghost" onClick={() => void api.calendarDisconnect()}>
            {t('settings.calDisconnect')}
          </ui.Button>
        </Row>
        <Row label={t('settings.calLead')} description={t('cal.leadDesc')}>
          <ui.Slider
            value={cal.leadMin}
            min={0}
            max={30}
            step={5}
            format={(n) => (n === 0 ? t('cal.leadOff') : t('routine.minFmt', { n }))}
            onChange={(leadMin) => void update({ calendar: { ...cal, leadMin } })}
          />
        </Row>
        <Row label={t('cal.busy')} description={t('cal.busyDesc')}>
          <ui.Toggle checked={cal.busyHolds} onChange={(busyHolds) => void update({ calendar: { ...cal, busyHolds } })} />
        </Row>
      </Section>
    )
  }

  return (
    <Section title={t('settings.calendar')} icon="agenda" description={t('cal.intro')}>
      <div className="fdb-callout">
        <span>🔒</span>
        <span>{t('cal.privacy')}</span>
      </div>
      <div className="fdb-seg" role="tablist">
        <button role="tab" aria-selected={!advanced} className={!advanced ? 'on' : ''} onClick={() => setAdvanced(false)}>
          {t('cal.easy')} <small>{t('cal.easyTag')}</small>
        </button>
        <button role="tab" aria-selected={advanced} className={advanced ? 'on' : ''} onClick={() => setAdvanced(true)}>
          {t('cal.adv')} <small>{t('cal.advTag')}</small>
        </button>
      </div>
      {advanced ? <AdvancedSetup /> : <EasySetup />}
    </Section>
  )
}
