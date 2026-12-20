import type { SoundEvent, SoundSpec } from '../theme/types'

/** Sons neutros e suaves, usados quando o tema não traz os seus. */
export const DEFAULT_SOUNDS: Record<SoundEvent, SoundSpec> = {
  click: { synth: [{ wave: 'sine', freq: 900, freqEnd: 700, dur: 0.05, gain: 0.15 }] },
  toast: {
    synth: [
      { wave: 'sine', freq: 660, dur: 0.18, gain: 0.25 },
      { wave: 'sine', freq: 990, dur: 0.25, gain: 0.2, delay: 0.09 }
    ]
  },
  'break-start': {
    synth: [
      { wave: 'triangle', freq: 523, dur: 0.3, gain: 0.25 },
      { wave: 'triangle', freq: 659, dur: 0.3, gain: 0.22, delay: 0.12 },
      { wave: 'triangle', freq: 784, dur: 0.45, gain: 0.2, delay: 0.24 }
    ]
  },
  'break-end': {
    synth: [
      { wave: 'triangle', freq: 784, dur: 0.25, gain: 0.2 },
      { wave: 'triangle', freq: 1046, dur: 0.4, gain: 0.2, delay: 0.1 }
    ]
  },
  success: {
    synth: [
      { wave: 'sine', freq: 784, dur: 0.15, gain: 0.2 },
      { wave: 'sine', freq: 988, dur: 0.15, gain: 0.2, delay: 0.08 },
      { wave: 'sine', freq: 1318, dur: 0.35, gain: 0.2, delay: 0.16 }
    ]
  },
  'buddy-hi': { synth: [{ wave: 'sine', freq: 500, freqEnd: 900, dur: 0.18, gain: 0.25 }] },
  dismiss: { synth: [{ wave: 'sine', freq: 600, freqEnd: 380, dur: 0.12, gain: 0.15 }] }
}
