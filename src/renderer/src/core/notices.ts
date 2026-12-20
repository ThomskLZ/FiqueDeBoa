// Monta o conteúdo de cada tipo de aviso (texto do tema/idioma + ícone + nível).
// Usado pelas janelas reais de aviso e pelas prévias do Theme Lab.
import type { NoticeKind } from '../../../shared/types'
import type { CopyKey, IconName } from '../theme/types'
import type { MessageKey } from '../i18n'
import { pickCopy } from './copy'
import type { MascotState } from '../mascot/types'

export type PreviewKind = NoticeKind | 'sleep'

export interface NoticeContent {
  level: 'toast' | 'overlay'
  icon: IconName
  kicker?: string
  title: string
  body?: string
  /** Toast: contagem que começa ao clicar em "Bora". Tela cheia: contagem imediata. */
  countdownSec?: number
  /** Gesto do mascote ao avisar e durante a contagem. */
  gesture: MascotState
  countGesture?: MascotState
}

type T = (key: MessageKey, vars?: Record<string, string | number>) => string
type Copy = (key: CopyKey) => string[]

export function noticeContent(kind: PreviewKind, durationSec: number, vars: Record<string, string>, t: T, copy: Copy): NoticeContent {
  switch (kind) {
    case 'eyes':
      return { level: 'toast', icon: 'olho', title: t('notice.eyes'), body: pickCopy(copy('regra-20'), vars), countdownSec: durationSec, gesture: 'point', countGesture: 'idle' }
    case 'micro':
      return { level: 'toast', icon: 'alongar', title: t('notice.micro'), body: pickCopy(copy('micro-pausa'), vars), countdownSec: durationSec, gesture: 'stretch', countGesture: 'stretch' }
    case 'continuous':
      return { level: 'toast', icon: 'sessao', title: pickCopy(copy('tempo-continuo'), vars), body: t('notice.continuousBody'), gesture: 'point' }
    case 'long':
      return {
        level: 'overlay',
        icon: 'alongar',
        kicker: t('notice.long'),
        title: pickCopy(copy('pausa-longa'), vars),
        body: t('notice.longBody'),
        countdownSec: durationSec,
        gesture: 'stretch',
        countGesture: 'stretch'
      }
    case 'sleep':
      return { level: 'overlay', icon: 'dormir', kicker: t('notice.sleep'), title: pickCopy(copy('dormir'), vars), body: t('notice.sleepBody'), gesture: 'yawn' }
  }
}
