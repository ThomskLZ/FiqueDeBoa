# Como fazer um tema do FiqueDeBoa

Um tema pode mudar **tudo**: cores, fontes, fundo, sons, frases, os componentes e até o layout inteiro.
Este guia serve para você e para uma IA. Dá para colar ele inteiro num chat e pedir:
"faz um tema do FiqueDeBoa com cara de ___".

## Onde fica

`%APPDATA%\FiqueDeBoa\themes\` (no app: **Temas → Abrir pasta de temas**).

Cada tema é uma pasta:

```
themes/
  meu-tema/
    theme.json     obrigatório: nome, cores, sons, frases
    theme.css      opcional: qualquer CSS, inclusive layout
    theme.js       opcional: troca componentes e o layout com código
    fundo.jpg ...  imagens, fontes e sons que o tema usar
```

- O nome da pasta é o id do tema: letras, números, `-` e `_`.
- Pastas que começam com `_` são ignoradas. A `_exemplo` é um tema completo para copiar.
- **Salvou, mudou.** O app recarrega o tema na hora, sem reiniciar. Bom para ajustar com o app aberto.
- Para mandar para alguém: zipa a pasta. A outra pessoa usa **Temas → Importar tema (.zip)**.

## Nível 1: theme.json (sem código)

```json
{
  "id": "meu-tema",
  "name": "Meu tema",
  "author": "Seu nome",
  "description": { "pt-BR": "Uma frase sobre o tema.", "en": "One line about it." },
  "swatch": ["#101010", "#ffffff", "#ff5a1f", "#2ec4b6"],
  "mode": "dark",
  "extends": "papel",
  "tokens": { "bg": "#101010", "accent": "#ff5a1f" },
  "sounds": { "toast": { "url": "plim.ogg", "volume": 0.6 } },
  "copy": { "pt-BR": { "dormir": ["Vai dormir, criatura."] } },
  "mascot": "pixel"
}
```

| Campo | O que é |
|---|---|
| `swatch` | 3 a 5 cores do cartão de prévia no seletor |
| `mode` | `light` ou `dark` |
| `extends` | herda tudo de um tema embutido (`papel`, `papel-noite`, `aero`, `neo-brutal`, `pixel`, `simples`) e você só muda o que quiser |
| `tokens` | cores e medidas (lista abaixo) |
| `sounds` | por evento: `{ "url": "arquivo.ogg" }` da pasta do tema, ou `{ "synth": [...] }` |
| `copy` | frases suas por idioma (`pt-BR`, `en`), sorteadas sem repetir |
| `mascot` | mascote sugerido (`bolota`, `pixel`); a pessoa pode trocar |

### Tokens

Viram variáveis CSS `--fdb-<nome>`, então dá para usar no seu CSS também.

| Token | Para quê |
|---|---|
| `bg`, `surface`, `surface-2` | fundo do app, cartões, cartões secundários |
| `ink`, `ink-soft`, `line` | texto, texto fraco, linhas e bordas |
| `accent`, `accent-ink` | cor principal e o texto em cima dela |
| `good`, `warn`, `bad` | ok, atenção, erro |
| `tone-warm`, `tone-cool`, `tone-fresh`, `tone-pop`, `tone-calm` | fundos coloridos de cartões |
| `cat-produtivo`, `cat-neutro`, `cat-distracao`, `cat-jogo`, `cat-afk` | cores das categorias (linha do tempo, apps) |
| `radius`, `radius-sm`, `border-w`, `shadow`, `shadow-press` | cantos, borda, sombra |
| `font-display`, `font-body` | fonte dos títulos e do texto |
| `gap`, `pad` | espaço entre cartões e dentro deles |

### Sons

Eventos: `click`, `toast`, `break-start`, `break-end`, `success`, `buddy-hi`, `dismiss`.

Som sintetizado (não precisa de arquivo):

```json
{ "synth": [{ "wave": "sine", "freq": 660, "freqEnd": 990, "dur": 0.15, "gain": 0.3 }] }
```

`wave`: `sine`, `square`, `triangle`, `sawtooth` ou `noise`. Também aceita `delay` (s) e `filter` (Hz).

### Frases (`copy`)

Chaves: `tempo-continuo`, `limite-dia`, `jogo-aviso`, `jogo-chato`, `regra-20`, `micro-pausa`, `pausa-longa`,
`dormir`, `saudacao-manha`, `saudacao-tarde`, `saudacao-noite`.

Variáveis que você pode usar no texto: `{tempo}`, `{hora}`, `{app}`, `{proximo}`, `{evento}`.

## Nível 2: theme.css (layout sem código)

O `theme.css` só vale enquanto o tema está ativo, e pode mexer em qualquer coisa. Imagens e fontes da pasta
funcionam direto: `url('fundo.jpg')`, `@font-face { src: url('minhafonte.woff2') }`.

Peças principais do app:

| Classe | O que é |
|---|---|
| `.fdb-app` | a janela inteira (grid: barra de título + resto) |
| `.fdb-shell` | menu + conteúdo (grid de 2 colunas) |
| `.fdb-nav`, `.fdb-nav-item` | menu lateral e seus botões |
| `.fdb-main`, `.fdb-page` | área de conteúdo e cada página |
| `.fdb-panel`, `.fdb-panel-head` | cartões |
| `.fdb-btn` (`.primary`, `.secondary`, `.ghost`) | botões |
| `.fdb-big`, `.fdb-stat-num` | números grandes da tela Hoje |
| `.fdb-toast`, `.fdb-overlay` | aviso no canto e aviso de tela cheia |
| `.fdb-scene` (`--sc-water`, `--sc-warm`, `--sc-a`...) | cenas animadas dos avisos |
| `html[data-mode=dark]` | modo do tema |

Exemplo: menu embaixo, deitado.

```css
.fdb-shell { grid-template-columns: 1fr; grid-template-rows: 1fr auto; }
.fdb-nav { grid-row: 2; flex-direction: row; justify-content: center; }
```

Dica: em **Temas → Inspecionar**, abre o inspetor do navegador para ver as classes de qualquer coisa.

## Nível 3: theme.js (componentes e layout com código)

Quando o tema tem `theme.js`, o app pergunta **"Este tema roda código. Confia em quem fez?"** antes de usar.
Se o arquivo mudar, pergunta de novo. Só aceite temas de quem você confia.

O arquivo exporta uma função. O app chama ela e passa `fdb`:

```js
export default function (fdb) {
  const { h, React, hooks, ui, api } = fdb
  return {
    primitives: { /* troca peças */ },
    slots: { /* troca páginas ou o layout */ },
    icons: { /* troca ícones */ },
    css: `/* CSS extra */`
  }
}
```

| `fdb.` | O que tem |
|---|---|
| `React`, `h` | React e `h` = `React.createElement` (escreve sem JSX, sem instalar nada) |
| `ui` | os primitivos do tema base, para reaproveitar (`ui.Panel`, `ui.Button`...) |
| `hooks.useToday()` | `{ totalActiveMs, goalMs, sessionMs, apps[], timeline[] }` |
| `hooks.useLive()` | agora: `{ appName, title, afk, todayMs, sessionMs, gaming, watching }` |
| `hooks.useNow(ms)` | relógio que atualiza |
| `hooks.useTheme()` | tema ativo, primitivos (`ui`), `play(som)`, `copy(chave)` |
| `hooks.useT()` | textos do app no idioma da pessoa: `t('nav.today')` |
| `hooks.useStore(sel)` | estado do app (página, configurações, agenda) |
| `api.breakNow()`, `api.setPage(id)` | ações |

Se preferir JSX/TypeScript, gere o `theme.js` com qualquer bundler (formato ESM) e use `fdb.React`
em vez de importar o React.

### Primitivos que dá para trocar

`Panel`, `Button`, `Badge`, `Progress`, `Ring`, `Icon`, `Stat`, `BarRow`, `Timeline`, `NavItem`, `TitleBar`,
`Background`, `ToastFrame`, `OverlayFrame`, `Scene`, `SpeechBubble`, `Toggle`, `Slider`, `Select`, `TextField`.

Trocar um primitivo muda ele **no app inteiro** de uma vez (como o tema Pixel faz).
Os avisos (`ToastFrame`, `OverlayFrame`) sempre recebem `onDismiss`/ações: **todo aviso precisa de um jeito de dispensar.**

### Slots (páginas e layout)

- Páginas: `Today`, `Apps`, `Routine`, `Breaks`, `ThemeLab`, `Settings` (componente sem props; use os hooks).
- `Layout`: a janela inteira. Recebe:

| Prop | O que é |
|---|---|
| `nav` | `[{ id, label, icon, active, onClick }]` das páginas |
| `settings` | o mesmo, para Configurações |
| `page` | a página atual, pronta para colocar onde quiser |
| `banner` | aviso de versão nova (coloque em algum lugar) |
| `ui` | primitivos do tema |
| `minimize`, `close` | botões da janela |

### Ícones

Nomes: `hoje`, `lab`, `config`, `pausa`, `olho`, `agua`, `relogio`, `sessao`, `app`, `foco`, `dormir`, `som`, `mudo`,
`check`, `fechar`, `minimizar`, `play`, `tema`, `sol`, `lua`, `alongar`, `estrela`, `agenda`, `rotina`, `limite`, `mais`,
`lixo`, `editar`, `link`, `aviso`. Cada um é um componente que recebe `{ size }`.

## Regras do FiqueDeBoa (valem para temas)

- Nada trava: todo aviso tem como dispensar.
- Sons sempre podem ser desligados (o app cuida disso; só não toque som por fora do `play`).
- Arte, fontes e sons precisam ser seus ou com licença que permite usar. Nada de logo de marca.

## Pedindo para uma IA

Cole este guia e diga algo como:

> Faz um tema do FiqueDeBoa chamado "Fliperama". Quero fundo roxo escuro, neon rosa e ciano, fonte pixel,
> cartões com borda dupla e o menu em cima como abas. Me dá a pasta com theme.json, theme.css e, se precisar,
> theme.js.

Depois é só colocar a pasta em `themes\` e escolher o tema no app.
