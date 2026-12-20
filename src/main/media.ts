// "Tem alguém usando o PC sem tocar no mouse?" Duas pistas além do teclado/mouse:
// 1) som saindo de um programa (vídeo tocando); 2) controle (gamepad) sendo usado.
// Tudo pela API do Windows via koffi. Se algo falhar, devolve "não sei" e o app segue a regra normal.
import koffi from 'koffi'
import { basename } from 'node:path'
import { exePathOf } from './win32'

// ---------------------------------------------------------------- COM básico
const ole32 = koffi.load('ole32.dll')
const GUID = koffi.struct('FDB_GUID', { a: 'uint32', b: 'uint16', c: 'uint16', d: koffi.array('uint8', 8) })
const CoInitializeEx = ole32.func('int32 __stdcall CoInitializeEx(void* reserved, uint32 coInit)')
const CoCreateInstance = ole32.func(
  'int32 __stdcall CoCreateInstance(FDB_GUID* clsid, void* outer, uint32 ctx, FDB_GUID* iid, _Out_ void** out)'
)

function guid(s: string): Record<string, unknown> {
  const h = s.replace(/-/g, '')
  const d: number[] = []
  for (let i = 16; i < 32; i += 2) d.push(parseInt(h.slice(i, i + 2), 16))
  return { a: parseInt(h.slice(0, 8), 16), b: parseInt(h.slice(8, 12), 16), c: parseInt(h.slice(12, 16), 16), d }
}

const CLSID_MMDeviceEnumerator = guid('BCDE0395-E52F-467C-8E3D-C4579291692E')
const IID_IMMDeviceEnumerator = guid('A95664D2-9614-4F35-A746-DE8DB63617E6')
const IID_IAudioSessionManager2 = guid('77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F')
const IID_IAudioSessionControl2 = guid('BFB7FF88-7239-4FC9-8FA2-07C950BE9C6D')
const IID_IAudioMeterInformation = guid('C02216F6-8C67-4B5B-9D00-D008E73E0064')
const CLSCTX_ALL = 0x17

const P_RELEASE = koffi.proto('uint32 __stdcall FdbRelease(void* self)')
const P_QI = koffi.proto('int32 __stdcall FdbQI(void* self, FDB_GUID* iid, _Out_ void** out)')
const P_DEFAULT_ENDPOINT = koffi.proto('int32 __stdcall FdbDefEp(void* self, int32 flow, int32 role, _Out_ void** out)')
const P_ACTIVATE = koffi.proto('int32 __stdcall FdbActivate(void* self, FDB_GUID* iid, uint32 ctx, void* params, _Out_ void** out)')
const P_GET_ENUM = koffi.proto('int32 __stdcall FdbGetEnum(void* self, _Out_ void** out)')
const P_GET_COUNT = koffi.proto('int32 __stdcall FdbGetCount(void* self, _Out_ int32* n)')
const P_GET_SESSION = koffi.proto('int32 __stdcall FdbGetSession(void* self, int32 i, _Out_ void** out)')
const P_GET_PID = koffi.proto('int32 __stdcall FdbGetPid(void* self, _Out_ uint32* pid)')
const P_GET_PEAK = koffi.proto('int32 __stdcall FdbGetPeak(void* self, _Out_ float* peak)')

/** Chama o método `index` da vtable de um objeto COM. */
function vcall(obj: unknown, index: number, proto: ReturnType<typeof koffi.proto>, ...args: unknown[]): unknown {
  const vtbl = koffi.decode(obj, 'void*')
  const fn = koffi.decode(vtbl, 'void*', index + 1)[index]
  return koffi.call(fn, proto, obj, ...args)
}
const release = (obj: unknown): void => {
  if (obj) vcall(obj, 2, P_RELEASE)
}

let comReady = false
let comBroken = false

/**
 * Programas (nome do .exe, minúsculo) que estão tocando som agora.
 * null = não deu para saber.
 */
export function audibleApps(): Set<string> | null {
  if (comBroken) return null
  const out = new Set<string>()
  const held: unknown[] = []
  try {
    if (!comReady) {
      CoInitializeEx(null, 0) // já inicializado em outro modo também serve
      comReady = true
    }
    const pp: unknown[] = [null]
    if (CoCreateInstance(CLSID_MMDeviceEnumerator, null, CLSCTX_ALL, IID_IMMDeviceEnumerator, pp) < 0) throw new Error('enum')
    const enumerator = pp[0]
    held.push(enumerator)
    // eRender = 0, eMultimedia = 1
    if ((vcall(enumerator, 4, P_DEFAULT_ENDPOINT, 0, 1, pp) as number) < 0) return out // sem saída de som
    const device = pp[0]
    held.push(device)
    if ((vcall(device, 3, P_ACTIVATE, IID_IAudioSessionManager2, CLSCTX_ALL, null, pp) as number) < 0) throw new Error('mgr')
    const mgr = pp[0]
    held.push(mgr)
    if ((vcall(mgr, 5, P_GET_ENUM, pp) as number) < 0) throw new Error('sessions')
    const sessions = pp[0]
    held.push(sessions)
    const n = [0]
    vcall(sessions, 3, P_GET_COUNT, n)
    for (let i = 0; i < n[0]; i++) {
      if ((vcall(sessions, 4, P_GET_SESSION, i, pp) as number) < 0) continue
      const ctl = pp[0]
      held.push(ctl)
      if ((vcall(ctl, 0, P_QI, IID_IAudioMeterInformation, pp) as number) < 0) continue
      const meter = pp[0]
      held.push(meter)
      const peak = [0]
      vcall(meter, 3, P_GET_PEAK, peak)
      if (peak[0] < 0.001) continue
      if ((vcall(ctl, 0, P_QI, IID_IAudioSessionControl2, pp) as number) < 0) continue
      const ctl2 = pp[0]
      held.push(ctl2)
      const pid = [0]
      vcall(ctl2, 14, P_GET_PID, pid)
      const path = pid[0] ? exePathOf(pid[0]) : null
      if (path) out.add(basename(path).toLowerCase())
    }
    return out
  } catch {
    comBroken = true // não fica tentando a cada segundo
    return null
  } finally {
    for (const o of held.reverse()) {
      try {
        release(o)
      } catch {
        /* ignora */
      }
    }
  }
}

// ---------------------------------------------------------------- controle (XInput)
let XInputGetState: ((i: number, s: Buffer) => number) | null = null
try {
  const xinput = koffi.load('xinput1_4.dll')
  XInputGetState = xinput.func('uint32 __stdcall XInputGetState(uint32 user, _Out_ uint8* state)') as unknown as (i: number, s: Buffer) => number
} catch {
  XInputGetState = null
}

const DEAD = 9000
const lastSig = ['', '', '', '']
let lastPadInput = 0
const stateBuf = Buffer.alloc(16)

/** Assinatura do controle ignorando o "drift" dos analógicos. */
function signature(b: Buffer): string {
  const buttons = b.readUInt16LE(4)
  const lt = b.readUInt8(6) > 40 ? 1 : 0
  const rt = b.readUInt8(7) > 40 ? 1 : 0
  const axes = [8, 10, 12, 14].map((o) => {
    const v = b.readInt16LE(o)
    return v > DEAD ? Math.min(4, Math.floor(v / 8000)) : v < -DEAD ? -Math.min(4, Math.floor(-v / 8000)) : 0
  })
  return `${buttons}|${lt}${rt}|${axes.join(',')}`
}

/** Segundos desde o último uso de um controle (Infinity se nunca/nenhum controle). */
export function gamepadIdleSec(now = Date.now()): number {
  if (XInputGetState) {
    for (let i = 0; i < 4; i++) {
      if (XInputGetState(i, stateBuf) !== 0) {
        lastSig[i] = ''
        continue
      }
      const sig = signature(stateBuf)
      if (lastSig[i] && sig !== lastSig[i]) lastPadInput = now
      lastSig[i] = sig
    }
  }
  return lastPadInput ? (now - lastPadInput) / 1000 : Infinity
}
