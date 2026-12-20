// Atualização automática pelo GitHub Releases (electron-updater).
// Baixa em segundo plano e instala ao sair; o usuário também pode reiniciar na hora.
import { app } from 'electron'
import { EventEmitter } from 'node:events'
import electronUpdater from 'electron-updater'
import type { UpdateState } from '../shared/types'

const { autoUpdater } = electronUpdater
let state: UpdateState = { status: 'idle', current: app.getVersion() }
export const updateEvents = new EventEmitter()

function set(patch: Partial<UpdateState>): void {
  state = { ...state, ...patch }
  updateEvents.emit('change', state)
}

export const getUpdate = (): UpdateState => state

export async function checkForUpdate(): Promise<UpdateState> {
  if (!app.isPackaged) {
    set({ status: 'dev' })
    return state
  }
  try {
    await autoUpdater.checkForUpdates()
  } catch (e) {
    set({ status: 'error', error: e instanceof Error ? e.message : String(e) })
  }
  return state
}

export function installUpdate(): void {
  if (state.status === 'ready') autoUpdater.quitAndInstall(true, true)
}

export function startUpdater(): void {
  autoUpdater.autoDownload = true
  autoUpdater.autoInstallOnAppQuit = true
  autoUpdater.on('checking-for-update', () => set({ status: 'checking', error: undefined }))
  autoUpdater.on('update-available', (i) => set({ status: 'downloading', version: i.version, progress: 0 }))
  autoUpdater.on('update-not-available', () => set({ status: 'latest', checkedAt: Date.now() }))
  autoUpdater.on('download-progress', (p) => set({ status: 'downloading', progress: Math.round(p.percent) }))
  autoUpdater.on('update-downloaded', (i) => set({ status: 'ready', version: i.version }))
  autoUpdater.on('error', (e) => set({ status: 'error', error: e.message }))
  setTimeout(() => void checkForUpdate(), 15_000)
  setInterval(() => void checkForUpdate(), 6 * 3_600_000)
}
