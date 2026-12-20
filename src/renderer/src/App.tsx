import type { ComponentType } from 'react'
import { ThemeProvider, useTheme } from './theme/ThemeProvider'
import { api, useStore, type Page } from './core/store'
import { TodayPage } from './pages/Today'
import { RoutinePage } from './pages/Routine'
import { AppsPage } from './pages/Apps'
import { BreaksPage } from './pages/Breaks'
import { ThemeLabPage } from './pages/ThemeLab'
import { SettingsPage } from './pages/Settings'
import { UpdateBanner } from './components/Update'
import type { IconName } from './theme/types'
import { useT, type MessageKey } from './i18n'
import './pages/pages.css'

const PAGES: { id: Page; label: MessageKey; icon: IconName; Default: ComponentType }[] = [
  { id: 'Today', label: 'nav.today', icon: 'hoje', Default: TodayPage },
  { id: 'Apps', label: 'nav.apps', icon: 'app', Default: AppsPage },
  { id: 'Routine', label: 'nav.routine', icon: 'rotina', Default: RoutinePage },
  { id: 'Breaks', label: 'nav.breaks', icon: 'aviso', Default: BreaksPage },
  { id: 'ThemeLab', label: 'nav.lab', icon: 'tema', Default: ThemeLabPage },
  { id: 'Settings', label: 'nav.settings', icon: 'config', Default: SettingsPage }
]

function Shell() {
  const { ui, slot, theme } = useTheme()
  const t = useT()
  const page = useStore((s) => s.page)
  const setPage = useStore((s) => s.setPage)
  const current = PAGES.find((p) => p.id === page) ?? PAGES[0]
  // Um tema pode substituir a página inteira (slot); senão usa a padrão.
  const PageComponent = slot(current.id) ?? current.Default
  const nav = PAGES.filter((p) => p.id !== 'Settings')
  const Layout = theme.slots?.Layout

  // Um tema pode trocar o layout inteiro: recebe as peças prontas.
  if (Layout) {
    const item = (p: (typeof PAGES)[number]) => ({ id: p.id, label: t(p.label), icon: p.icon, active: p.id === page, onClick: () => setPage(p.id) })
    return (
      <Layout
        nav={nav.map(item)}
        settings={item(PAGES.find((p) => p.id === 'Settings')!)}
        page={<PageComponent />}
        banner={<UpdateBanner />}
        ui={ui}
        minimize={api.window.minimize}
        close={api.window.close}
      />
    )
  }

  return (
    <div className="fdb-app">
      <ui.Background />
      <ui.TitleBar title="FiqueDeBoa" onMinimize={api.window.minimize} onClose={api.window.close} />
      <div className="fdb-shell">
        <nav className="fdb-nav">
          {nav.map((p) => (
            <ui.NavItem key={p.id} icon={p.icon} label={t(p.label)} active={p.id === page} onClick={() => setPage(p.id)} />
          ))}
          <div className="spacer" />
          <ui.NavItem icon="config" label={t('nav.settings')} active={page === 'Settings'} onClick={() => setPage('Settings')} />
        </nav>
        <main className="fdb-main">
          <UpdateBanner />
          <PageComponent />
        </main>
      </div>
    </div>
  )
}

export function App() {
  return (
    <ThemeProvider>
      <Shell />
    </ThemeProvider>
  )
}
