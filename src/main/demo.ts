// Avisos de teste (Theme Lab e FDB_DEMO_NOTICE): abrem a janela real com dados de exemplo.
import { showNotice } from './notices'
import { testBreak } from './scheduler'
import { BASE_LEVEL } from './director'
import { currentLocale } from './i18n'
import { BREAK_KINDS, type BreakKind, type NoticeKind, type NoticeLevel } from '../shared/types'

const SAMPLES: Record<'pt-BR' | 'en', Record<Exclude<NoticeKind, BreakKind>, { level: NoticeLevel; vars: Record<string, string> }>> = {
  'pt-BR': {
    routine: { level: 'buddy', vars: { fase: 'end', bloco: 'Estudar', proximo: 'Caminhada', hora: '18:00' } },
    bedtime: { level: 'overlay', vars: { fase: 'now', hora: '23:30' } },
    calendar: { level: 'buddy', vars: { evento: 'Reunião de design', hora: '15:00', min: '10' } },
    focus: { level: 'buddy', vars: { fase: 'nudge', app: 'YouTube', min: '12' } },
    quota: { level: 'toast', vars: { app: 'Discord', alvo: 'app', tempo: '1h 05m', limite: '1h 00m' } },
    daylimit: { level: 'overlay', vars: { tempo: '6h 12m', limite: '6h' } },
    game: { level: 'overlay', vars: { fase: 'nag', tempo: '2h 40m' } }
  },
  en: {
    routine: { level: 'buddy', vars: { fase: 'end', bloco: 'Study', proximo: 'Walk', hora: '6:00 PM' } },
    bedtime: { level: 'overlay', vars: { fase: 'now', hora: '11:30 PM' } },
    calendar: { level: 'buddy', vars: { evento: 'Design review', hora: '3:00 PM', min: '10' } },
    focus: { level: 'buddy', vars: { fase: 'nudge', app: 'YouTube', min: '12' } },
    quota: { level: 'toast', vars: { app: 'Discord', alvo: 'app', tempo: '1h 05m', limite: '1h 00m' } },
    daylimit: { level: 'overlay', vars: { tempo: '6h 12m', limite: '6h' } },
    game: { level: 'overlay', vars: { fase: 'nag', tempo: '2h 40m' } }
  }
}

export function testNotice(kind: NoticeKind, sessionMs: number, level?: NoticeLevel): void {
  if ((BREAK_KINDS as string[]).includes(kind)) {
    const k = kind as BreakKind
    testBreak(k, sessionMs, level ?? BASE_LEVEL[k])
    return
  }
  const sample = SAMPLES[currentLocale()][kind as Exclude<NoticeKind, BreakKind>]
  showNotice({ id: `test-${Date.now()}`, kind, level: level ?? sample.level, durationSec: 0, vars: sample.vars, test: true }, () => {})
}
