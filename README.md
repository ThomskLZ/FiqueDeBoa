<div align="center">

<img src="build/icon.png" width="96" alt="">

# FiqueDeBoa

**Quanto tempo você já tá nesse PC?** O FiqueDeBoa conta, avisa a hora de parar e organiza o seu dia.<br>
Ele avisa, mas nunca trava nada.

[![Versão](https://img.shields.io/github/v/release/ThomskLZ/FiqueDeBoa?label=vers%C3%A3o&color=1e9be0)](https://github.com/ThomskLZ/FiqueDeBoa/releases/latest)
![Windows](https://img.shields.io/badge/Windows-10%20%7C%2011-6fd14a)
[![Licença](https://img.shields.io/badge/licen%C3%A7a-GPL--3.0-f28c5e)](LICENSE)

### [⬇ Baixar para Windows](https://github.com/ThomskLZ/FiqueDeBoa/releases/latest)

<img src="docs/prints/aero-hoje.jpg" width="860" alt="Página Hoje no tema Frutiger Aero: sessão contínua, apps do dia, linha do tempo e agenda">

</div>

## Avisos com jeito de gente

Um toque no canto, um mascote que aparece na tela ou a tela cheia, para o que importa. Todo aviso tem "Dispensar".

| Chegou no limite do dia | Hora de dormir |
|:---:|:---:|
| <img src="docs/prints/aero-limite.jpg" alt="Tela cheia: 5h 12m de PC hoje, chega, vai viver"> | <img src="docs/prints/papel-dormir.jpg" alt="Tela cheia: já são 23:30, que tal ir fechando tudo?"> |
| **Pausa longa** | **Modo game** |
| <img src="docs/prints/aero-pausa.jpg" alt="Tela cheia de pausa longa com contagem"> | <img src="docs/prints/papel-jogo.jpg" alt="Tela cheia: ainda jogando? Já são 2h 40m"> |

Antes da pausa longa, ele ainda dá um toque no canto, faltando 30 s e faltando 10 s:

<p align="center">
<img src="docs/prints/aero-toast.png" width="400" alt="Aviso no canto: pausa longa em 30 s, tema Frutiger Aero">
<img src="docs/prints/papel-toast.png" width="400" alt="Aviso no canto: pausa longa em 30 s, tema Papel">
</p>

## Temas que mudam o app inteiro

| Papel | Papel noite |
|:---:|:---:|
| <img src="docs/prints/papel-hoje.jpg" alt="Tema Papel"> | <img src="docs/prints/papel-noite-hoje.jpg" alt="Tema Papel noite"> |
| **Neo brutalismo** | **Pixel art** |
| <img src="docs/prints/neo-brutal-hoje.jpg" alt="Tema Neo brutalismo"> | <img src="docs/prints/pixel-hoje.jpg" alt="Tema Pixel art"> |

Mudam também os sons, as frases e as animações. E dá para fazer o seu com arquivos numa pasta: veja [como fazer um tema](docs/COMO-FAZER-TEMA.md).

## O que ele faz

- **Conta o tempo** no PC e em cada app. Se você sai, ele pausa. O dia vira de madrugada, não à meia-noite.
- **Pausas**: regra 20-20-20 para os olhos, micro-pausas e pausa longa.
- **Limites**: do dia inteiro, por app e para jogos. São só avisos.
- **Rotina da semana**, junto com os eventos do Google Agenda.
- **Modo foco** e **hora de dormir**.
- **Português e inglês.**

<p align="center"><img src="docs/prints/papel-rotina.jpg" width="760" alt="Rotina da semana no tema Papel"></p>

## Instalar

1. Baixe o `FiqueDeBoa-Setup-x.y.z.exe` na [última versão](https://github.com/ThomskLZ/FiqueDeBoa/releases/latest).
2. Se o Windows mostrar "O Windows protegeu o computador" (o app ainda não tem assinatura digital), clique em **Mais informações** → **Executar assim mesmo**.

Quando sai uma versão nova, o app avisa e pergunta. Nada é baixado sem você clicar.

## Privacidade

Seu tempo de uso fica só no seu PC, em `%APPDATA%\FiqueDeBoa\`: o histórico em `data.db` e as configurações em `settings.json`. O app só usa a internet para procurar versão nova e, se você conectar, para ler o Google Agenda.

<details>
<summary><b>Para quem programa</b></summary>

Electron, React, TypeScript e SQLite.

```powershell
npm install
npm run dev     # roda em desenvolvimento
npm run dist    # gera o instalador em dist/
```

Para publicar uma versão (o GitHub Actions gera o instalador):

```powershell
npm version patch
git push --follow-tags
```

Para refazer os prints desta página, com dados de mentira:

```powershell
npx electron-vite build
npx electron scripts/prints.cjs
```

```
src/main/        processo principal: rastreador, banco, bandeja, janelas
src/preload/     ponte segura entre o Electron e a interface
src/shared/      tipos compartilhados
src/renderer/    interface (React): páginas, componentes base e um tema por pasta
```

Mais: [temas](docs/TEMAS.md) · [mascotes](docs/MASCOTES.md) · [Google Agenda](docs/GOOGLE.md)

</details>

## Licença

GPL-3.0-or-later: veja [LICENSE](LICENSE) e [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Temas e mascotes podem ter licença própria.
