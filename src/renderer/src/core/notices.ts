// Monta o conteúdo de cada tipo de aviso (texto do tema/idioma + ícone + gesto do mascote).
// Usado pelas janelas reais de aviso e pelas prévias do Theme Lab.
import type { NoticeKind } from '../../../shared/types'
import type { CopyKey, IconName, SceneName } from '../theme/types'
import type { MessageKey } from '../i18n'
import { pickCopy } from './copy'
import type { MascotState } from '../mascot/types'

export type PreviewKind = NoticeKind | 'sleep'

export interface NoticeContent {
  /** Nível sugerido (o real vem do aviso; isto serve para as prévias). */
  level: 'toast' | 'overlay'
  icon: IconName
  /** Cena animada do tipo de aviso. */
  scene?: SceneName
  kicker?: string
  title: string
  body?: string
  /** Toast: contagem que começa ao clicar em "Bora". Tela cheia: contagem imediata. */
  countdownSec?: number
  /** Gesto do mascote ao avisar e durante a contagem. */
  gesture: MascotState
  countGesture?: MascotState
  /** Só um botão ("Valeu"): lembretes que não pedem decisão. */
  okOnly?: boolean
  /** Some sozinho depois disso (segundos), em vez do tempo normal. */
  ttlSec?: number
  /** Título que conta os segundos que faltam. */
  liveTitle?: (left: number) => string
  /** Botão extra, ex.: "me deixa em paz hoje". */
  extra?: { label: string; result: 'leave-me' | 'snooze' }
}

type T = (key: MessageKey, vars?: Record<string, string | number>) => string
type Copy = (key: CopyKey) => string[]

const SCENE: Record<PreviewKind, SceneName> = {
  eyes: 'eyes',
  micro: 'stretch',
  long: 'water',
  continuous: 'hourglass',
  sleep: 'moon',
  bedtime: 'moon',
  daylimit: 'outside',
  game: 'gameover',
  routine: 'checklist',
  calendar: 'bell',
  focus: 'target',
  quota: 'hourglass'
}

export function noticeContent(kind: PreviewKind, durationSec: number, vars: Record<string, string>, t: T, copy: Copy): NoticeContent {
  const c = build(kind, durationSec, vars, t, copy)
  return { ...c, scene: c.scene ?? SCENE[kind] }
}

function build(kind: PreviewKind, durationSec: number, vars: Record<string, string>, t: T, copy: Copy): NoticeContent {
  switch (kind) {
    case 'eyes':
      return {
        level: 'toast',
        icon: 'olho',
        title: t('notice.eyes'),
        body: pickCopy(copy('regra-20'), vars),
        countdownSec: durationSec,
        gesture: 'point',
        countGesture: 'idle'
      }
    case 'micro':
      return {
        level: 'toast',
        icon: 'alongar',
        title: t('notice.micro'),
        body: pickCopy(copy('micro-pausa'), vars),
        countdownSec: durationSec,
        gesture: 'stretch',
        countGesture: 'stretch'
      }
    case 'continuous':
      return {
        level: 'toast',
        icon: 'sessao',
        title: pickCopy(copy('tempo-continuo'), vars),
        body: t('notice.continuousBody'),
        gesture: 'point',
        okOnly: true
      }

    case 'daylimit':
      return {
        level: 'overlay',
        icon: 'limite',
        kicker: t('notice.dayLimit', vars),
        title: pickCopy(copy('limite-dia'), vars),
        body: t('notice.dayLimitBody', vars),
        gesture: 'point',
        extra: { label: t('notice.leaveMeDay'), result: 'leave-me' }
      }

    case 'game':
      if (vars.fase === 'nag')
        return {
          level: 'overlay',
          icon: 'limite',
          kicker: t('notice.gameNag', vars),
          title: pickCopy(copy('jogo-chato'), vars),
          body: t('notice.gameNagBody', vars),
          gesture: 'point',
          extra: { label: t('notice.leaveMeGame'), result: 'leave-me' }
        }
      return {
        level: 'toast',
        icon: 'limite',
        title: pickCopy(copy('jogo-aviso'), vars),
        body: t('notice.gameWarnBody', vars),
        gesture: 'point',
        okOnly: true,
        extra: { label: t('notice.leaveMeShort'), result: 'leave-me' }
      }
    case 'long':
      if (vars.fase === 'soon')
        return {
          level: 'toast',
          icon: 'pausa',
          scene: 'hourglass',
          title: t('notice.longSoon', { seg: durationSec }),
          liveTitle: (seg) => t('notice.longSoon', { seg }),
          body: t('notice.longSoonBody'),
          gesture: 'point',
          okOnly: true,
          // O de 30 s some logo; o de 10 s fica até a pausa começar.
          ttlSec: durationSec > 10 ? 9 : durationSec + 2,
          extra: { label: t('action.snooze'), result: 'snooze' }
        }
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
      return {
        level: 'overlay',
        icon: 'dormir',
        kicker: t('notice.sleep'),
        title: pickCopy(copy('dormir'), vars),
        body: t('notice.sleepBody'),
        gesture: 'yawn'
      }

    case 'routine':
      if (vars.fase === 'before')
        return {
          level: 'toast',
          icon: 'rotina',
          title: t('notice.routineSoon', vars),
          body: t('notice.routineSoonBody', vars),
          gesture: 'point',
          okOnly: true
        }
      if (vars.fase === 'start')
        return {
          level: 'toast',
          icon: 'rotina',
          title: t('notice.routineStart', vars),
          body: t('notice.routineStartBody', vars),
          gesture: 'celebrate',
          okOnly: true
        }
      return {
        level: 'toast',
        icon: 'rotina',
        title: t('notice.routineEnd', vars),
        body: vars.proximo ? t('notice.routineNext', vars) : t('notice.routineEndBody'),
        gesture: 'point',
        okOnly: true
      }

    case 'bedtime':
      if (vars.fase === 'now')
        return {
          level: 'overlay',
          icon: 'dormir',
          kicker: t('notice.sleep'),
          title: pickCopy(copy('dormir'), vars),
          body: t('notice.sleepBody'),
          gesture: 'yawn'
        }
      if (vars.fase === 'late')
        return {
          level: 'toast',
          icon: 'dormir',
          title: t('notice.bedLate', vars),
          body: t('notice.bedLateBody', vars),
          gesture: 'yawn',
          okOnly: true
        }
      return {
        level: 'toast',
        icon: 'dormir',
        title: t('notice.bedSoon', vars),
        body: t('notice.bedSoonBody'),
        gesture: 'yawn',
        okOnly: true
      }

    case 'calendar':
      return {
        level: 'toast',
        icon: 'agenda',
        title: Number(vars.min) > 0 ? t('notice.calendar', vars) : t('notice.calendarNow', vars),
        body: t('notice.calendarBody', vars),
        gesture: 'point',
        okOnly: true
      }

    case 'focus':
      if (vars.fase === 'break')
        return {
          level: 'toast',
          icon: 'foco',
          title: t('notice.focusBreak'),
          body: t('notice.focusBreakBody', vars),
          gesture: 'celebrate',
          okOnly: true
        }
      if (vars.fase === 'back')
        return {
          level: 'toast',
          icon: 'foco',
          title: t('notice.focusBack'),
          body: t('notice.focusBackBody'),
          gesture: 'point'
        }
      return {
        level: 'toast',
        icon: 'foco',
        title: t('notice.focusNudge', vars),
        body: t('notice.focusNudgeBody', vars),
        gesture: 'point',
        okOnly: true
      }

    case 'quota':
      return {
        level: 'toast',
        icon: 'limite',
        title: t('notice.quota', vars),
        body: t('notice.quotaBody', vars),
        gesture: 'point',
        okOnly: true
      }
  }
}
