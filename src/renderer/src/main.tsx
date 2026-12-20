import { createRoot } from 'react-dom/client'
import { App } from './App'
import { NoticeApp, type NoticeRoute } from './notice/NoticeWindow'
import { initStore } from './core/store'

// A mesma interface serve 4 tipos de janela: painel, toast, mascote e tela cheia.
const route = location.hash.replace('#/', '') as NoticeRoute
const isNotice = ['toast', 'buddy', 'overlay'].includes(route)
document.documentElement.dataset.window = isNotice ? route : 'main'

initStore()
createRoot(document.getElementById('root')!).render(isNotice ? <NoticeApp route={route} /> : <App />)
