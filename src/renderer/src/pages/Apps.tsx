// Apps: todos os programas que o app já viu, com o tempo de hoje e a categoria de cada um.
// A categoria decide as cores, o modo foco (Distração) e o modo game (Jogo).
import { useEffect, useMemo, useState } from 'react'
import { useTheme } from '../theme/ThemeProvider'
import { api } from '../core/store'
import { useToday } from '../core/hooks'
import { fmtDuration } from '../core/format'
import { useT } from '../i18n'
import { CATEGORIES, type Category, type KnownApp } from '../../../shared/types'
import { PageHead } from './kit'

type Filter = Category | 'all'

export function AppsPage() {
  const { ui } = useTheme()
  const t = useT()
  const today = useToday()
  const [apps, setApps] = useState<KnownApp[]>([])
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<Filter>('all')

  useEffect(() => {
    void api.knownApps().then(setApps)
  }, [])

  const msToday = useMemo(() => new Map((today?.apps ?? []).map((a) => [a.exe, a.ms])), [today])

  const setCat = (exe: string, category: Category): void => {
    setApps((list) => list.map((a) => (a.exe === exe ? { ...a, category } : a)))
    void api.setCategory(exe, category)
  }

  const shown = apps
    .filter((a) => filter === 'all' || a.category === filter)
    .filter((a) => !q.trim() || `${a.name} ${a.exe}`.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => (msToday.get(b.exe) ?? 0) - (msToday.get(a.exe) ?? 0) || a.name.localeCompare(b.name))

  const count = (c: Filter): number => (c === 'all' ? apps.length : apps.filter((a) => a.category === c).length)

  return (
    <div className="fdb-page">
      <PageHead kicker={t('apps.kicker')} title={t('apps.title')} sub={t('apps.sub')} />

      <ui.Panel>
        <div className="fdb-apps-tools">
          <div className="fdb-apps-search">
            <ui.TextField value={q} placeholder={t('apps.search')} onChange={setQ} />
          </div>
          <div className="fdb-seg" role="tablist">
            {(['all', ...CATEGORIES] as Filter[]).map((c) => (
              <button key={c} role="tab" aria-selected={filter === c} className={filter === c ? 'on' : ''} onClick={() => setFilter(c)}>
                {c !== 'all' && <i className="fdb-dot" style={{ background: `var(--fdb-cat-${c})` }} />}
                {c === 'all' ? t('apps.all') : t(`cat.${c}`)} <small>{count(c)}</small>
              </button>
            ))}
          </div>
        </div>

        <div className="fdb-cat-help">
          {CATEGORIES.map((c) => (
            <span key={c}>
              <i className="fdb-dot" style={{ background: `var(--fdb-cat-${c})` }} />
              <b>{t(`cat.${c}`)}</b> {t(`apps.help.${c}` as 'apps.help.jogo')}
            </span>
          ))}
        </div>

        {shown.length === 0 && <p className="fdb-empty">{apps.length ? t('apps.none') : t('apps.empty')}</p>}
        <div className="fdb-apps-list">
          {shown.map((a) => (
            <div key={a.exe} className="fdb-apps-row">
              <span className="fdb-apps-icon">{a.icon ? <img src={a.icon} alt="" /> : <ui.Icon name="app" size={20} />}</span>
              <span className="fdb-apps-name">
                <b>{a.name}</b>
                <small>{a.exe}</small>
              </span>
              <span className="fdb-apps-time">{msToday.get(a.exe) ? fmtDuration(msToday.get(a.exe)!) : '—'}</span>
              <div className="fdb-seg fdb-seg-sm" role="radiogroup" aria-label={t('apps.catOf', { app: a.name })}>
                {CATEGORIES.map((c) => (
                  <button
                    key={c}
                    role="radio"
                    aria-checked={a.category === c}
                    className={a.category === c ? 'on' : ''}
                    style={a.category === c ? { boxShadow: `inset 0 -3px 0 var(--fdb-cat-${c})` } : undefined}
                    onClick={() => setCat(a.exe, c)}
                  >
                    <i className="fdb-dot" style={{ background: `var(--fdb-cat-${c})` }} />
                    {t(`cat.${c}`)}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </ui.Panel>
    </div>
  )
}
