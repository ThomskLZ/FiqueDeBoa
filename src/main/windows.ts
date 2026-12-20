import { app, BrowserWindow } from 'electron'
import { join } from 'node:path'

export const resource = (file: string): string => join(app.getAppPath(), 'resources', file)
export const preloadPath = (): string => join(__dirname, '../preload/index.js')

/** Carrega a interface numa janela; `route` escolhe o que ela mostra (#/toast, #/overlay). */
export function loadRenderer(win: BrowserWindow, route = ''): void {
  if (process.env.ELECTRON_RENDERER_URL) {
    void win.loadURL(`${process.env.ELECTRON_RENDERER_URL}${route ? `#/${route}` : ''}`)
  } else {
    void win.loadFile(join(__dirname, '../renderer/index.html'), route ? { hash: `/${route}` } : undefined)
  }
}
