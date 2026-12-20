import { createRoot } from 'react-dom/client'
import { App } from './App'
import { NoticeApp } from './notice/NoticeWindow'
import { initStore } from './core/store'

// A mesma interface serve 3 tipos de janela: painel, toast e tela cheia.
const route = location.hash.replace('#/', '')
const isNotice = route === 'toast' || route === 'overlay'
document.documentElement.dataset.window = isNotice ? route : 'main'

initStore()
createRoot(document.getElementById('root')!).render(isNotice ? <NoticeApp route={route} /> : <App />)
