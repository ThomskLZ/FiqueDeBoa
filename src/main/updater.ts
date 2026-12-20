// Atualização pelo GitHub Releases (electron-updater), sempre com permissão:
// o app só PROCURA (se a opção estiver ligada) e avisa. Baixar e instalar só quando a pessoa pede.
import { app } from 'electron'
import { EventEmitter } from 'node:events'
import electronUpdater from 'electron-updater'
import type { UpdateState } from '../shared/types'
import { getSettings, settingsEvents } from './settings'

const { autoUpdater } = electronUpdater
let state: UpdateState = { status: 'idle', current: app.getVersion() }
export const updateEvents = new EventEmitter()
let timer: NodeJS.Timeout | null = null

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
  // Já tem uma versão esperando a decisão: não procura de novo por cima.
  if (state.status === 'available' || state.status === 'downloading' || state.status === 'ready') return state
  try {
    await autoUpdater.checkForUpdates()
  } catch (e) {
    set({ status: 'error', error: e instanceof Error ? e.message : String(e) })
  }
  return state
}

/** A pessoa clicou em "Baixar". */
export function downloadUpdate(): void {
  if (state.status !== 'available') return
  set({ status: 'downloading', progress: 0 })
  autoUpdater.downloadUpdate().catch((e) => set({ status: 'error', error: e instanceof Error ? e.message : String(e) }))
}

/** A pessoa clicou em "Reiniciar e instalar". */
export function installUpdate(): void {
  if (state.status === 'ready') autoUpdater.quitAndInstall(true, true)
}

/** A pessoa escolheu "Instalar quando eu fechar o app". */
export function installOnQuit(): void {
  if (state.status !== 'ready') return
  autoUpdater.autoInstallOnAppQuit = true
  set({ installOnQuit: true })
}

function schedule(): void {
  if (timer) clearInterval(timer)
  timer = null
  if (!getSettings().checkUpdates) return
  setTimeout(() => void checkForUpdate(), 15_000)
  timer = setInterval(() => void checkForUpdate(), 6 * 3_600_000)
}

export function startUpdater(): void {
  autoUpdater.autoDownload = false
  autoUpdater.autoInstallOnAppQuit = false
  autoUpdater.on('checking-for-update', () => set({ status: 'checking', error: undefined }))
  autoUpdater.on('update-available', (i) => set({ status: 'available', version: i.version, checkedAt: Date.now() }))
  autoUpdater.on('update-not-available', () => set({ status: 'latest', checkedAt: Date.now() }))
  autoUpdater.on('download-progress', (p) => set({ status: 'downloading', progress: Math.round(p.percent) }))
  autoUpdater.on('update-downloaded', (i) => set({ status: 'ready', version: i.version }))
  autoUpdater.on('error', (e) => set({ status: 'error', error: e.message }))
  let was = getSettings().checkUpdates
  settingsEvents.on('change', (s) => {
    if (s.checkUpdates !== was) {
      was = s.checkUpdates
      schedule()
    }
  })
  schedule()
}
