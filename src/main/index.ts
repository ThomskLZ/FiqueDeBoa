import { importTheme, listThemes, openThemesFolder, startThemes, trustTheme } from './themes'
import { app, BrowserWindow, ipcMain, Menu, nativeImage, Tray, shell } from 'electron'
import { checkForUpdate, downloadUpdate, getUpdate, installOnQuit, installUpdate, startUpdater, updateEvents } from './updater'
import { join } from 'node:path'
import * as db from './db'
import { getSettings, loadSettings, settingsEvents, updateSettings } from './settings'
import { getSessionMs, onLive, startTracker, stopTracker } from './tracker'
import { breakNow, resetShortBreaks, startScheduler, nextBreak } from './scheduler'
import { startLimits } from './limits'
import { registerNoticeIpc } from './notices'
import { startDirector } from './director'
import { focusStart, focusStop, getFocus, onFocus, setBreakReset, startFocus } from './focus'
import { startReminders } from './reminders'
import * as calendar from './calendar'
import { testNotice } from './demo'
import { usageDayStart } from './day'
import { abortNotices } from './notices'
import { loadRenderer, preloadPath, resource } from './windows'
import { tr } from './i18n'
import type { Category, NoticeKind, NoticeLevel, Settings, TodayData } from '../shared/types'

app.setName('FiqueDeBoa')
app.setAppUserModelId('app.fiquedeboa')

if (!app.requestSingleInstanceLock()) {
  app.quit()
  process.exit(0)
}

let mainWindow: BrowserWindow | null = null
let tray: Tray | null = null
let quitting = false

function getToday(): TodayData {
  const now = Date.now()
  const from = usageDayStart(now)
  const stats = db.dayStats(from, now)
  return {
    dayStart: from,
    goalMs: getSettings().dayLimit.hours * 3_600_000,
    sessionMs: getSessionMs(now),
    ...stats
  }
}

export function fmtDuration(ms: number): string {
  const m = Math.floor(ms / 60_000)
  const h = Math.floor(m / 60)
  return h ? `${h}h ${String(m % 60).padStart(2, '0')}m` : `${m}m`
}

function createWindow(show: boolean): void {
  if (mainWindow) {
    if (show) showWindow()
    return
  }
  mainWindow = new BrowserWindow({
    width: 1180,
    height: 760,
    minWidth: 880,
    minHeight: 600,
    show: false,
    frame: false,
    backgroundColor: '#00000000',
    icon: resource('icon.png'),
    title: 'FiqueDeBoa',
    webPreferences: {
      preload: preloadPath(),
      sandbox: false,
      contextIsolation: true
    }
  })

  mainWindow.on('close', (e) => {
    if (!quitting) {
      e.preventDefault()
      mainWindow?.hide()
    }
  })
  mainWindow.on('closed', () => (mainWindow = null))
  mainWindow.once('ready-to-show', () => {
    if (show) mainWindow?.show()
  })
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    void shell.openExternal(url)
    return { action: 'deny' }
  })

  loadRenderer(mainWindow)
}

function showWindow(): void {
  if (!mainWindow) return createWindow(true)
  if (mainWindow.isMinimized()) mainWindow.restore()
  mainWindow.show()
  mainWindow.focus()
}

function broadcast(channel: string, payload: unknown): void {
  for (const w of BrowserWindow.getAllWindows()) {
    if (!w.isDestroyed()) w.webContents.send(channel, payload)
  }
}

function applyLoginItem(s: Settings): void {
  // Em desenvolvimento isso registraria o electron.exe cru; só vale no app instalado.
  if (!app.isPackaged) return
  app.setLoginItemSettings({ openAtLogin: s.startWithWindows, args: ['--hidden'] })
}

function buildTrayMenu(): Menu {
  const s = getSettings()
  const muted = s.mutedUntil > Date.now()
  return Menu.buildFromTemplate([
    { label: tr('open'), click: showWindow },
    { label: tr('breakNow'), click: () => breakNow() },
    getFocus().phase === 'idle'
      ? { label: tr('focusStart', { min: String(s.focus.focusMin) }), click: () => focusStart() }
      : { label: tr('focusStop'), click: () => focusStop() },
    { type: 'separator' },
    muted
      ? { label: tr('unmute'), click: () => updateSettings({ mutedUntil: 0 }) }
      : { label: tr('mute'), click: () => updateSettings({ mutedUntil: Date.now() + 3_600_000 }) },
    {
      label: tr('pauseTracking'),
      type: 'checkbox',
      checked: s.trackingPaused,
      click: (item) => updateSettings({ trackingPaused: item.checked })
    },
    {
      label: tr('startWithWindows'),
      type: 'checkbox',
      checked: s.startWithWindows,
      click: (item) => updateSettings({ startWithWindows: item.checked })
    },
    ...(getUpdate().status === 'ready'
      ? [{ type: 'separator' as const }, { label: tr('installUpdate', { v: getUpdate().version ?? '' }), click: installUpdate }]
      : getUpdate().status === 'available'
        ? [{ type: 'separator' as const }, { label: tr('updateAvailable', { v: getUpdate().version ?? '' }), click: showWindow }]
        : []),
    { type: 'separator' },
    {
      label: tr('quit'),
      click: () => {
        quitting = true
        app.quit()
      }
    }
  ])
}

function refreshTray(): void {
  if (!tray) return
  const t = getToday()
  tray.setToolTip(tr('tooltip', { total: fmtDuration(t.totalActiveMs), session: fmtDuration(t.sessionMs) }))
  tray.setContextMenu(buildTrayMenu())
}

function createTray(): void {
  const img = nativeImage.createFromPath(resource('tray.png'))
  const img2x = nativeImage.createFromPath(resource('tray@2x.png'))
  if (!img2x.isEmpty()) img.addRepresentation({ scaleFactor: 2, buffer: img2x.toPNG() })
  tray = new Tray(img)
  tray.on('click', showWindow)
  refreshTray()
  setInterval(refreshTray, 30_000)
}

function registerIpc(): void {
  ipcMain.handle('today', () => getToday())
  ipcMain.on('system-locale', (e) => (e.returnValue = app.getLocale()))
  ipcMain.handle('settings:get', () => getSettings())
  ipcMain.handle('settings:set', (_e, patch: Partial<Settings>) => updateSettings(patch))
  ipcMain.handle('debug:spans', (_e, limit: number) => db.lastSpans(Math.min(limit, 500)))
  ipcMain.handle('app:category', (_e, exe: string, category: Category) => db.setCategory(exe, category))
  ipcMain.on('notice:test', (_e, kind: NoticeKind, level?: NoticeLevel) => testNotice(kind, getSessionMs(), level))
  ipcMain.handle('apps:known', () => db.knownApps())
  ipcMain.handle('focus:get', () => getFocus())
  ipcMain.on('break:now', () => breakNow())
  ipcMain.on('focus:start', () => focusStart())
  ipcMain.on('focus:stop', () => focusStop())
  ipcMain.handle('calendar:events', () => calendar.getEvents())
  ipcMain.handle('calendar:status', () => calendar.getStatus())
  ipcMain.handle('calendar:connect', () => calendar.connect())
  ipcMain.handle('calendar:disconnect', () => calendar.disconnect())
  ipcMain.handle('calendar:sync', () => calendar.sync())
  ipcMain.handle('calendar:connect-ical', (_e, url: string) => calendar.connectIcal(url))
  ipcMain.handle('update:get', () => getUpdate())
  ipcMain.handle('themes:list', () => listThemes())
  ipcMain.handle('themes:import', (e) => importTheme(BrowserWindow.fromWebContents(e.sender)))
  ipcMain.on('themes:open-folder', () => openThemesFolder())
  ipcMain.handle('themes:trust', (_e, folder: string) => {
    trustTheme(folder)
    broadcast('themes:changed', null)
  })
  ipcMain.on('inspector', (e) => e.sender.openDevTools({ mode: 'detach' }))
  ipcMain.handle('update:check', () => checkForUpdate())
  ipcMain.on('update:install', () => installUpdate())
  ipcMain.on('update:download', () => downloadUpdate())
  ipcMain.on('update:install-on-quit', () => installOnQuit())
  ipcMain.on('open-external', (_e, url: string) => {
    // Só links da web, nunca arquivos ou programas.
    if (/^https:\/\//.test(url)) void shell.openExternal(url)
  })
  ipcMain.on('win:minimize', (e) => BrowserWindow.fromWebContents(e.sender)?.minimize())
  ipcMain.on('win:close', (e) => BrowserWindow.fromWebContents(e.sender)?.close())
}

app.on('second-instance', showWindow)

app.whenReady().then(() => {
  const s = loadSettings()
  db.openDb()
  registerIpc()
  startThemes(() => broadcast('themes:changed', null))
  applyLoginItem(s)

  settingsEvents.on('change', (next: Settings) => {
    applyLoginItem(next)
    refreshTray()
    broadcast('settings', next)
  })
  onLive((live) => broadcast('live', { ...live, nextBreak: nextBreak() }))
  onFocus((f) => {
    broadcast('focus', f)
    refreshTray()
  })
  calendar.calendarEvents.on('update', (payload) => broadcast('calendar', payload))
  updateEvents.on('change', (u) => {
    broadcast('update', u)
    refreshTray()
  })

  registerNoticeIpc()
  startTracker()
  setBreakReset(resetShortBreaks)
  startDirector()
  startScheduler()
  startLimits()
  startFocus()
  calendar.startCalendar()
  startReminders()
  createTray()
  startUpdater()
  createWindow(!process.argv.includes('--hidden'))

  // Só desenvolvimento: FDB_DEMO_NOTICE=eyes,long,continuous:buddy dispara avisos de teste ao iniciar.
  process.env.FDB_DEMO_NOTICE?.split(',').forEach((item, i) => {
    const [kind, level] = item.split(':') as [NoticeKind, NoticeLevel | undefined]
    setTimeout(() => testNotice(kind, getSessionMs(), level), 4000 + i * 7000)
  })
})

// Fechar todas as janelas não encerra: o app continua na bandeja.
app.on('window-all-closed', () => {})

app.on('before-quit', () => {
  quitting = true
  stopTracker()
  abortNotices()
})

// Só depois que todas as janelas fecharam: até lá alguma ainda pode pedir dados.
app.on('will-quit', () => db.closeDb())
