import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import type { CalendarEvent, CalendarStatus, FdbApi, FocusState, LiveStatus, Settings } from '../shared/types'

function subscribe<T>(channel: string, cb: (v: T) => void): () => void {
  const fn = (_e: IpcRendererEvent, v: T): void => cb(v)
  ipcRenderer.on(channel, fn)
  return () => ipcRenderer.removeListener(channel, fn)
}

const api: FdbApi = {
  systemLocale: ipcRenderer.sendSync('system-locale') as string,
  getNotice: () => ipcRenderer.invoke('notice:get'),
  noticeResult: (id, result) => ipcRenderer.send('notice:result', id, result),
  listThemes: () => ipcRenderer.invoke('themes:list'),
  importTheme: () => ipcRenderer.invoke('themes:import'),
  openThemesFolder: () => ipcRenderer.send('themes:open-folder'),
  trustTheme: (folder) => ipcRenderer.invoke('themes:trust', folder),
  onThemesChanged: (cb) => subscribe<void>('themes:changed', cb),
  openInspector: () => ipcRenderer.send('inspector'),
  onNoticeClose: (cb) => subscribe<void>('notice:close', cb),
  getUpdate: () => ipcRenderer.invoke('update:get'),
  checkUpdate: () => ipcRenderer.invoke('update:check'),
  installUpdate: () => ipcRenderer.send('update:install'),
  downloadUpdate: () => ipcRenderer.send('update:download'),
  installUpdateOnQuit: () => ipcRenderer.send('update:install-on-quit'),
  onUpdate: (cb) => subscribe('update', cb),
  openExternal: (url) => ipcRenderer.send('open-external', url),
  testNotice: (kind, level) => ipcRenderer.send('notice:test', kind, level),
  setBuddyInteractive: (on) => ipcRenderer.send('buddy:interactive', on),
  knownApps: () => ipcRenderer.invoke('apps:known'),
  getFocus: () => ipcRenderer.invoke('focus:get'),
  breakNow: () => ipcRenderer.send('break:now'),
  focusStart: () => ipcRenderer.send('focus:start'),
  focusStop: () => ipcRenderer.send('focus:stop'),
  onFocus: (cb) => subscribe<FocusState>('focus', cb),
  getEvents: () => ipcRenderer.invoke('calendar:events'),
  calendarStatus: () => ipcRenderer.invoke('calendar:status'),
  calendarConnect: () => ipcRenderer.invoke('calendar:connect'),
  calendarDisconnect: () => ipcRenderer.invoke('calendar:disconnect'),
  calendarSync: () => ipcRenderer.invoke('calendar:sync'),
  calendarConnectIcal: (url) => ipcRenderer.invoke('calendar:connect-ical', url),
  onCalendar: (cb) => subscribe<{ status: CalendarStatus; events: CalendarEvent[] }>('calendar', cb),
  getToday: () => ipcRenderer.invoke('today'),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  setSettings: (patch) => ipcRenderer.invoke('settings:set', patch),
  debugSpans: (limit) => ipcRenderer.invoke('debug:spans', limit),
  setCategory: (exe, category) => ipcRenderer.invoke('app:category', exe, category),
  onLive: (cb) => subscribe<LiveStatus>('live', cb),
  onSettings: (cb) => subscribe<Settings>('settings', cb),
  window: {
    minimize: () => ipcRenderer.send('win:minimize'),
    close: () => ipcRenderer.send('win:close')
  }
}

contextBridge.exposeInMainWorld('fdb', api)
