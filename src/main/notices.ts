// Janelas de aviso: toast no canto (não rouba o foco) e tela cheia em todos os monitores.
// Toda janela pode ser dispensada: nada aqui é obrigatório.
import { BrowserWindow, ipcMain, screen } from 'electron'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { loadRenderer, preloadPath } from './windows'
import type { Notice, NoticeResult } from '../shared/types'

const TOAST_W = 470
const TOAST_H = 230
/** Tempo da animação de saída antes de destruir a janela. */
const CLOSE_ANIM_MS = 650

interface Active {
  notice: Notice
  windows: BrowserWindow[]
  onResult: (r: NoticeResult) => void
  settled: boolean
}

let active: Active | null = null
const byWebContents = new Map<number, Notice>()

/** Tem aviso na tela? O "pausa em 30 s" não conta: ele dá lugar ao próximo. */
export function isShowing(): boolean {
  return active !== null && active.notice.vars.fase !== 'soon'
}

/** O app está fechando (ou reiniciando para atualizar): some com tudo sem registrar resposta. */
export function abortNotices(): void {
  const a = active
  active = null
  byWebContents.clear()
  for (const w of a?.windows ?? []) if (!w.isDestroyed()) w.destroy()
}

function settle(result: NoticeResult): void {
  if (!active || active.settled) return
  const a = active
  a.settled = true
  active = null
  // Pede a animação de saída a todas as janelas (em vários monitores, as outras também saem
  // bonitas) e só destrói depois que ela termina.
  for (const w of a.windows) {
    // Janela já destruída (app fechando, por exemplo): nem o webContents pode ser lido.
    if (w.isDestroyed()) continue
    byWebContents.delete(w.webContents.id)
    w.setIgnoreMouseEvents(true)
    w.webContents.send('notice:close')
  }
  setTimeout(() => {
    for (const w of a.windows) if (!w.isDestroyed()) w.destroy()
  }, CLOSE_ANIM_MS)
  a.onResult(result)
}

/** Só desenvolvimento: FDB_CAPTURE_DIR salva um print de cada janela de aviso. */
function devCapture(win: BrowserWindow, name: string): void {
  const dir = process.env.FDB_CAPTURE_DIR
  if (!dir) return
  setTimeout(() => {
    if (win.isDestroyed()) return
    void win.webContents.capturePage().then((img) => {
      writeFileSync(join(dir, `${name}.png`), img.toPNG())
      // Fecha logo depois do print para não atrapalhar quem está usando o PC.
      if (!process.env.FDB_CAPTURE_CLOSE) return
      settle('dismiss')
      // Print no meio da animação de saída.
      setTimeout(() => {
        if (!win.isDestroyed()) void win.webContents.capturePage().then((i) => writeFileSync(join(dir, `${name}-exit.png`), i.toPNG()))
      }, 430)
    })
  }, 2500)
}

function baseOptions(): Electron.BrowserWindowConstructorOptions {
  return {
    frame: false,
    transparent: true,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    hasShadow: false,
    show: false,
    backgroundColor: '#00000000',
    webPreferences: { preload: preloadPath(), sandbox: false, contextIsolation: true }
  }
}

export function showNotice(notice: Notice, onResult: (r: NoticeResult) => void): void {
  if (active) settle('dismiss')
  const windows: BrowserWindow[] = []
  active = { notice, windows, onResult, settled: false }

  if (notice.level === 'toast') {
    const wa = screen.getPrimaryDisplay().workArea
    const win = new BrowserWindow({
      ...baseOptions(),
      width: TOAST_W,
      height: TOAST_H,
      x: wa.x + wa.width - TOAST_W,
      y: wa.y + wa.height - TOAST_H,
      focusable: false
    })
    win.setAlwaysOnTop(true, 'screen-saver')
    byWebContents.set(win.webContents.id, { ...notice, primary: true })
    win.once('ready-to-show', () => {
      win.showInactive()
      devCapture(win, `toast-${notice.kind}`)
    })
    win.on('closed', () => settle('dismiss'))
    loadRenderer(win, 'toast')
    windows.push(win)
    return
  }

  if (notice.level === 'buddy') {
    // Janela transparente do tamanho da área de trabalho: o clique passa para o que está
    // embaixo, menos em cima do mascote e do balão (a interface avisa por buddy:interactive).
    const wa = screen.getPrimaryDisplay().workArea
    const win = new BrowserWindow({ ...baseOptions(), ...wa, focusable: false })
    win.setIgnoreMouseEvents(true, { forward: true })
    win.setAlwaysOnTop(true, 'screen-saver')
    byWebContents.set(win.webContents.id, { ...notice, primary: true })
    win.once('ready-to-show', () => {
      win.setBounds(wa)
      win.showInactive()
      devCapture(win, `buddy-${notice.kind}`)
    })
    win.on('closed', () => settle('dismiss'))
    loadRenderer(win, 'buddy')
    windows.push(win)
    return
  }

  const primaryId = screen.getPrimaryDisplay().id
  for (const d of screen.getAllDisplays()) {
    const win = new BrowserWindow({ ...baseOptions(), ...d.bounds, focusable: true })
    win.setAlwaysOnTop(true, 'screen-saver')
    win.setVisibleOnAllWorkspaces(true)
    byWebContents.set(win.webContents.id, { ...notice, primary: d.id === primaryId })
    win.once('ready-to-show', () => {
      win.setBounds(d.bounds)
      win.show()
      if (d.id === primaryId) win.focus()
      devCapture(win, `overlay-${notice.kind}-${d.id}`)
    })
    win.on('closed', () => settle('dismiss'))
    loadRenderer(win, 'overlay')
    windows.push(win)
  }
}

export function registerNoticeIpc(): void {
  ipcMain.handle('notice:get', (e) => byWebContents.get(e.sender.id) ?? null)
  ipcMain.on('buddy:interactive', (e, on: boolean) => {
    BrowserWindow.fromWebContents(e.sender)?.setIgnoreMouseEvents(!on, { forward: true })
  })
  ipcMain.on('notice:result', (_e, id: string, result: NoticeResult) => {
    if (active && active.notice.id === id) settle(result)
  })
}
