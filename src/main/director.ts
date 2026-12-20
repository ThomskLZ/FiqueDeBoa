// Diretor: decide COMO avisar (canto da tela, mascote ou tela cheia).
// Insistência gradual em vez de travar: um aviso no canto que passa sem resposta
// faz o próximo do mesmo tipo vir com o mascote. "Agora não" é respeitado e zera a insistência.
import { getSettings } from './settings'
import type { NoticeKind, NoticeLevel, NoticeResult } from '../shared/types'

/** Nível padrão de cada tipo no modo automático. */
export const BASE_LEVEL: Record<NoticeKind, NoticeLevel> = {
  eyes: 'toast',
  micro: 'toast',
  continuous: 'buddy',
  long: 'overlay'
}

const ignoredInRow: Record<NoticeKind, number> = { eyes: 0, micro: 0, long: 0, continuous: 0 }
let lastBuddyAt = 0

export function decideLevel(kind: NoticeKind, now = Date.now()): NoticeLevel {
  const s = getSettings()
  const style = s.breaks[kind].style
  if (style !== 'auto') return style === 'buddy' && !s.buddy.enabled ? 'toast' : style

  let level = BASE_LEVEL[kind]
  if (level === 'toast' && ignoredInRow[kind] > 0) level = 'buddy'
  if (level === 'buddy') {
    const rested = now - lastBuddyAt >= s.buddy.minGapMin * 60_000
    if (!s.buddy.enabled || !rested) level = 'toast'
  }
  return level
}

export function noticeShown(level: NoticeLevel, now = Date.now()): void {
  if (level === 'buddy') lastBuddyAt = now
}

export function recordResult(kind: NoticeKind, result: NoticeResult): void {
  ignoredInRow[kind] = result === 'ignored' ? ignoredInRow[kind] + 1 : 0
}
