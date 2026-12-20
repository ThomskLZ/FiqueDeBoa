// Acesso direto à API do Windows via koffi (sem compilar nada).
import koffi from 'koffi'

const user32 = koffi.load('user32.dll')
const kernel32 = koffi.load('kernel32.dll')
const shell32 = koffi.load('shell32.dll')

const GetForegroundWindow = user32.func('void* __stdcall GetForegroundWindow()')
const GetWindowThreadProcessId = user32.func(
  'uint32 __stdcall GetWindowThreadProcessId(void* hWnd, _Out_ uint32* lpdwProcessId)'
)
const GetWindowTextLengthW = user32.func('int __stdcall GetWindowTextLengthW(void* hWnd)')
const GetWindowTextW = user32.func('int __stdcall GetWindowTextW(void* hWnd, uint16* lpString, int nMaxCount)')
const OpenProcess = kernel32.func(
  'void* __stdcall OpenProcess(uint32 dwDesiredAccess, bool bInheritHandle, uint32 dwProcessId)'
)
const CloseHandle = kernel32.func('bool __stdcall CloseHandle(void* hObject)')
const QueryFullProcessImageNameW = kernel32.func(
  'bool __stdcall QueryFullProcessImageNameW(void* hProcess, uint32 dwFlags, uint16* lpExeName, _Inout_ uint32* lpdwSize)'
)
const SHQueryUserNotificationState = shell32.func(
  'int32 __stdcall SHQueryUserNotificationState(_Out_ int32* pquns)'
)

const PROCESS_QUERY_LIMITED_INFORMATION = 0x1000

export interface ForegroundInfo {
  pid: number
  title: string
  exePath: string | null
}

const pathCache = new Map<number, string | null>()

export function exePathOf(pid: number): string | null {
  if (pathCache.has(pid)) return pathCache.get(pid)!
  let result: string | null = null
  const h = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, pid)
  if (h) {
    try {
      const size = [1024]
      const buf = Buffer.alloc(size[0] * 2)
      if (QueryFullProcessImageNameW(h, 0, buf, size)) {
        result = buf.toString('utf16le', 0, size[0] * 2)
      }
    } finally {
      CloseHandle(h)
    }
  }
  if (pathCache.size > 500) pathCache.clear()
  pathCache.set(pid, result)
  return result
}

export function getForeground(): ForegroundInfo | null {
  const hwnd = GetForegroundWindow()
  if (!hwnd) return null
  const pidOut = [0]
  GetWindowThreadProcessId(hwnd, pidOut)
  const pid = pidOut[0]
  if (!pid) return null
  const len = GetWindowTextLengthW(hwnd)
  let title = ''
  if (len > 0) {
    const buf = Buffer.alloc((len + 1) * 2)
    const n = GetWindowTextW(hwnd, buf, len + 1)
    title = buf.toString('utf16le', 0, n * 2)
  }
  return { pid, title, exePath: exePathOf(pid) }
}

/**
 * true quando o Windows diz que não é hora de incomodar:
 * jogo/app D3D em tela cheia, apresentação, app em tela cheia ou modo silencioso.
 */
/** Jogo (Direct3D) em tela cheia exclusiva. */
export function isD3DFullscreen(): boolean {
  const out = [0]
  if (SHQueryUserNotificationState(out) !== 0) return false
  return out[0] === 3
}

export function isUserBusy(): boolean {
  const out = [0]
  if (SHQueryUserNotificationState(out) !== 0) return false
  // 1 NOT_PRESENT, 2 BUSY, 3 RUNNING_D3D_FULL_SCREEN, 4 PRESENTATION_MODE, 5 ACCEPTS_NOTIFICATIONS, 6 QUIET_TIME, 7 APP
  return out[0] === 2 || out[0] === 3 || out[0] === 4
}
