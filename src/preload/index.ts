import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import type { FdbApi, LiveStatus, Settings } from '../shared/types'

function subscribe<T>(channel: string, cb: (v: T) => void): () => void {
  const fn = (_e: IpcRendererEvent, v: T): void => cb(v)
  ipcRenderer.on(channel, fn)
  return () => ipcRenderer.removeListener(channel, fn)
}

const api: FdbApi = {
  systemLocale: ipcRenderer.sendSync('system-locale') as string,
  getNotice: () => ipcRenderer.invoke('notice:get'),
  noticeResult: (id, result) => ipcRenderer.send('notice:result', id, result),
  testNotice: (kind, level) => ipcRenderer.send('notice:test', kind, level),
  setBuddyInteractive: (on) => ipcRenderer.send('buddy:interactive', on),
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
