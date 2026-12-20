// Motor de som: toca arquivos ou sintetiza na hora (WebAudio). Respeita mudo e volume.
import type { SoundSpec, SynthLayer } from '../theme/types'

let ctx: AudioContext | null = null
const buffers = new Map<string, Promise<AudioBuffer>>()

function audio(): AudioContext {
  if (!ctx) ctx = new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

let noiseBuf: AudioBuffer | null = null
function noise(ac: AudioContext): AudioBuffer {
  if (!noiseBuf) {
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate)
    const d = noiseBuf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  return noiseBuf
}

function playLayer(ac: AudioContext, out: AudioNode, l: SynthLayer): void {
  const t0 = ac.currentTime + (l.delay ?? 0)
  const g = ac.createGain()
  const peak = l.gain ?? 0.4
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(peak, t0 + 0.005)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + l.dur)
  g.connect(out)

  if (l.wave === 'noise') {
    const src = ac.createBufferSource()
    src.buffer = noise(ac)
    const f = ac.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.value = l.filter ?? l.freq
    src.connect(f).connect(g)
    src.start(t0)
    src.stop(t0 + l.dur + 0.02)
    return
  }
  const osc = ac.createOscillator()
  osc.type = l.wave ?? 'sine'
  osc.frequency.setValueAtTime(l.freq, t0)
  if (l.freqEnd) osc.frequency.exponentialRampToValueAtTime(l.freqEnd, t0 + l.dur)
  osc.connect(g)
  osc.start(t0)
  osc.stop(t0 + l.dur + 0.02)
}

export function playSound(spec: SoundSpec | undefined, volume: number): void {
  if (!spec || volume <= 0) return
  const ac = audio()
  const master = ac.createGain()
  master.gain.value = volume
  master.connect(ac.destination)

  if ('synth' in spec) {
    for (const layer of spec.synth) playLayer(ac, master, layer)
    return
  }
  master.gain.value = volume * (spec.volume ?? 1)
  let p = buffers.get(spec.url)
  if (!p) {
    p = fetch(spec.url)
      .then((r) => r.arrayBuffer())
      .then((b) => ac.decodeAudioData(b))
    buffers.set(spec.url, p)
  }
  void p.then((buf) => {
    const src = ac.createBufferSource()
    src.buffer = buf
    src.connect(master)
    src.start()
  })
}
