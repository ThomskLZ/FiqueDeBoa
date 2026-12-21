import { useEffect, useState } from 'react'
import { useTheme } from '../theme/ThemeProvider'
import { api, useStore } from '../core/store'
import { noticeContent, type NoticeContent } from '../core/notices'
import { useT } from '../i18n'
import type { Notice } from '../../../shared/types'

/** Chamado quando o app pede para o aviso sair (ex.: outro aviso entrou no lugar). */
export function useCloseRequest(cb: () => void): void {
  useEffect(() => api.onNoticeClose(cb), []) // eslint-disable-line react-hooks/exhaustive-deps
}

export function useNotice(): Notice | null {
  const [notice, setNotice] = useState<Notice | null>(null)
  // Espera as configurações (tema, idioma, som) antes de mostrar qualquer coisa.
  // Com um tema da pasta, espera ele carregar também: senão frase, som e visual sairiam do tema reserva.
  const ready = useStore((s) => s.ready && (s.extReady || !s.settings.themeId.startsWith('ext:')))
  useEffect(() => {
    if (ready) void api.getNotice().then(setNotice)
  }, [ready])
  return notice
}

export function useContent(notice: Notice | null): NoticeContent | null {
  const { copy } = useTheme()
  const t = useT()
  const [content, setContent] = useState<NoticeContent | null>(null)
  // Sorteia a frase uma vez só (não a cada render).
  useEffect(() => {
    if (notice) setContent(noticeContent(notice.kind, notice.durationSec, notice.vars, t, copy))
  }, [notice]) // eslint-disable-line react-hooks/exhaustive-deps
  return content
}
