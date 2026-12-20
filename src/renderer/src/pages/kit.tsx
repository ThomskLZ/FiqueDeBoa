// Peças de layout das páginas de ajustes: seção com título e descrição, e linha "rótulo à esquerda,
// controle à direita" (como nos ajustes do Windows/macOS). Usam os primitivos do tema, então
// cada tema continua mandando no visual.
import type { ReactNode } from 'react'
import { useTheme } from '../theme/ThemeProvider'
import type { IconName } from '../theme/types'

export function Section({ title, icon, description, aside, children }: { title: string; icon?: IconName; description?: ReactNode; aside?: ReactNode; children: ReactNode }) {
  const { ui } = useTheme()
  return (
    <ui.Panel title={title} icon={icon} aside={aside} className="fdb-section">
      {description && <p className="fdb-section-desc">{description}</p>}
      <div className="fdb-rows">{children}</div>
    </ui.Panel>
  )
}

export function Row({ label, description, hint, children, wide }: { label: ReactNode; description?: ReactNode; hint?: ReactNode; children?: ReactNode; wide?: boolean }) {
  const { ui } = useTheme()
  return (
    <div className={`fdb-setting ${wide ? 'wide' : ''}`}>
      <div className="fdb-setting-text">
        <div className="fdb-setting-label">
          {label}
          {hint && <ui.Hint>{hint}</ui.Hint>}
        </div>
        {description && <div className="fdb-setting-desc">{description}</div>}
      </div>
      {children && <div className="fdb-setting-control">{children}</div>}
    </div>
  )
}

export function PageHead({ kicker, title, sub, aside }: { kicker: string; title: string; sub?: string; aside?: ReactNode }) {
  return (
    <header className="fdb-hero">
      <div>
        <div className="fdb-hero-date">{kicker}</div>
        <h1 className="fdb-hero-title">{title}</h1>
        {sub && <p className="fdb-hero-sub">{sub}</p>}
      </div>
      {aside}
    </header>
  )
}
