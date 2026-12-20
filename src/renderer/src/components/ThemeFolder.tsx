// Temas da pasta: abrir pasta, importar .zip, inspecionar, confiar no theme.js e o guia dentro do app.
import { useState } from 'react'
import { api, useStore } from '../core/store'
import { useTheme } from '../theme/ThemeProvider'
import { useT } from '../i18n'
import guide from '../../../../docs/COMO-FAZER-TEMA.md?raw'

export function ThemeFolderActions() {
  const { ui } = useTheme()
  const t = useT()
  const updateSettings = useStore((s) => s.updateSettings)
  const [msg, setMsg] = useState<string | null>(null)

  const doImport = async (): Promise<void> => {
    const r = await api.importTheme()
    if (r.ok) {
      setMsg(t('ext.imported'))
      // espera o carregador ver a pasta nova e já liga o tema
      setTimeout(() => void updateSettings({ themeId: `ext:${r.folder}` }), 600)
    } else if (r.reason !== 'canceled') setMsg(r.reason === 'no-manifest' ? t('ext.noManifest') : `${t('ext.invalid')} ${r.detail ?? ''}`)
  }

  return (
    <div className="fdb-row fdb-ext-actions">
      {msg && <span className="fdb-muted fdb-small">{msg}</span>}
      <ui.Button size="sm" variant="ghost" icon="lab" onClick={api.openInspector} title={t('ext.inspectHint')}>
        {t('ext.inspect')}
      </ui.Button>
      <ui.Button size="sm" variant="secondary" icon="link" onClick={api.openThemesFolder}>
        {t('ext.openFolder')}
      </ui.Button>
      <ui.Button size="sm" variant="primary" icon="mais" onClick={() => void doImport()}>
        {t('ext.import')}
      </ui.Button>
    </div>
  )
}

export function TrustBox({ folder, name }: { folder: string; name: string }) {
  const { ui } = useTheme()
  const t = useT()
  return (
    <div className="fdb-trust">
      <ui.Icon name="aviso" size={22} />
      <div>
        <b>{t('ext.trustTitle', { nome: name })}</b>
        <p>{t('ext.trustBody')}</p>
      </div>
      <ui.Button size="sm" variant="primary" onClick={() => void api.trustTheme(folder).then(() => api.listThemes())}>
        {t('ext.trust')}
      </ui.Button>
    </div>
  )
}

export function ThemeGuide() {
  const { ui } = useTheme()
  const t = useT()
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const copy = (): void => {
    void navigator.clipboard.writeText(guide).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    })
  }
  return (
    <div className="fdb-guide">
      <div className="fdb-guide-head">
        <div>
          <b>{t('ext.guideTitle')}</b>
          <p className="fdb-muted fdb-small">{t('ext.guideIntro')}</p>
        </div>
        <div className="fdb-row">
          <ui.Button size="sm" variant="secondary" onClick={copy}>
            {copied ? t('ext.copied') : t('ext.copyGuide')}
          </ui.Button>
          <ui.Button size="sm" variant="ghost" onClick={() => setOpen((v) => !v)}>
            {open ? t('ext.hideGuide') : t('ext.showGuide')}
          </ui.Button>
        </div>
      </div>
      {open && <pre className="fdb-guide-body">{guide}</pre>}
    </div>
  )
}
