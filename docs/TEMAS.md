# Como criar um tema

Crie uma pasta em `src/renderer/src/themes/<id>/` com um `theme.ts` (ou `theme.tsx`). Ela aparece sozinha no Theme Lab e em Config.

Um tema mexe em quantos níveis quiser:

| Nível | O que faz | Exemplo |
|---|---|---|
| **Tokens** | cores, fontes, raios, bordas, sombras | `tokens: { bg: '#FFF4E6', 'border-w': '3px' }` |
| **CSS por cima** | redesenha os primitivos sem trocar o componente | `[data-theme='meu-tema'] .fdb-btn { ... }` |
| **Primitivos** | troca um componente base; todas as telas mudam juntas | `primitives: { Panel: MeuPainel }` |
| **Slots (páginas)** | troca uma página inteira por um layout próprio | `slots: { Today: MinhaHoje }` |
| **Ícones** | troca ícones por nome | `icons: { agua: GotaPixel }` |
| **Sons** | arquivo ou síntese na hora, por evento | `sounds: { toast: { url: somUrl } }` |
| **Frases** | o "jeito de falar" do tema | `copy: { 'pausa-longa': ['Levanta.'] }` |

Primitivos disponíveis: `Panel`, `Button`, `Badge`, `Progress`, `Ring`, `Icon`, `Stat`, `BarRow`, `Timeline`, `NavItem`, `TitleBar`, `Background`, `ToastFrame`, `OverlayFrame`, `SpeechBubble`, `Toggle`, `Slider`, `Select`. O contrato completo está em [src/renderer/src/theme/types.ts](../src/renderer/src/theme/types.ts).

Regras:
- Componentes de tema pegam dados pelos hooks (`useToday`, `useLive`) e outros primitivos por `useTheme().ui`. Nada de dados fixos.
- `OverlayFrame` **sempre** mostra o botão de dispensar (`onDismiss`).
- Escopo o CSS com `[data-theme='<id>']` para não vazar para outros temas.

O exemplo mais completo é o [Neo brutalismo](../src/renderer/src/themes/neo-brutal/theme.tsx): tokens, CSS por cima e três primitivos próprios (fundo com adesivos, toast-adesivo e tela cheia em pôster).

## Testar

Abra **Theme Lab** no app (`npm run dev`). Dá para disparar toast, tela cheia, balão do mascote e cada som, ver todos os primitivos e ligar "Simular um dia cheio". Ao salvar um arquivo, a tela atualiza na hora.

Dica: com `npm run dev` rodando, `http://localhost:5173` abre a interface num navegador comum com dados de mentira.
