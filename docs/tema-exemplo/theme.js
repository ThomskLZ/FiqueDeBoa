// Opcional. Só carrega depois que você aceita "Este tema roda código" no app.
// O app chama esta função e passa `fdb` (React, primitivos, dados). Não precisa instalar nada:
// escreva com fdb.h (= React.createElement) ou gere este arquivo com qualquer bundler (ESM, React externo).
export default function (fdb) {
  const { h, hooks } = fdb

  // Troca um primitivo: todo "Badge" (as etiquetas, tipo "Agora: Chrome") vira uma pílula neon.
  function Badge({ children, onClick }) {
    return h('span', { className: 'neon-badge', onClick }, h('i', { className: 'neon-dot' }), children)
  }

  // Troca o layout inteiro: título em cima, abas, página. Recebe tudo pronto do app.
  function Layout({ nav, settings, page, banner, ui, minimize, close }) {
    const live = hooks.useLive()
    return h('div', { className: 'fdb-app' },
      h(ui.Background),
      h(ui.TitleBar, { title: 'FiqueDeBoa · ' + (live && live.appName ? live.appName : 'neon'), onMinimize: minimize, onClose: close }),
      h('div', { className: 'neon-tabs' },
        [...nav, settings].map((p) => h('button', { key: p.id, className: 'neon-tab' + (p.active ? ' on' : ''), onClick: p.onClick }, p.label))
      ),
      h('main', { className: 'fdb-main' }, banner, page)
    )
  }

  return {
    primitives: { Badge },
    slots: { Layout },
    // CSS extra só deste arquivo (pode ficar no theme.css também)
    css: `
      .fdb-app { grid-template-rows: auto auto 1fr; }
      .neon-tabs { display: flex; gap: 8px; padding: 6px 24px 10px; }
      .neon-tab { background: none; border: 1px solid var(--fdb-line); color: var(--fdb-ink-soft); padding: 8px 16px; border-radius: 999px; cursor: pointer; font: 600 13px var(--fdb-font-body); }
      .neon-tab.on { color: var(--fdb-accent-ink); background: var(--fdb-accent); border-color: transparent; box-shadow: 0 0 18px -2px var(--fdb-accent); }
      .neon-badge { display: inline-flex; align-items: center; gap: 8px; padding: 6px 14px; border-radius: 999px; border: 1px solid var(--fdb-accent); color: var(--fdb-ink); font: 600 12px var(--fdb-font-body); box-shadow: 0 0 14px -4px var(--fdb-accent), inset 0 0 10px -6px var(--fdb-accent); }
      .neon-dot { width: 7px; height: 7px; border-radius: 50%; background: #36e0ff; box-shadow: 0 0 8px #36e0ff; animation: neon-blink 1.6s steps(2) infinite; }
      @keyframes neon-blink { 50% { opacity: .3; } }
    `
  }
}
