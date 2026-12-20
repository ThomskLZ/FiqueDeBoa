# FiqueDeBoa

Acompanhe quanto tempo você passa no PC (e em cada app), receba avisos de pausa e se organize, com temas que mudam o app inteiro.

**Regra da casa: o FiqueDeBoa avisa e organiza, mas nunca trava.** Nenhum app é bloqueado, nenhuma pausa é obrigatória, e todo aviso tem "Dispensar".

> Em construção. Já funciona: rastreamento por app, pausas (20-20-20, micro, longa), mascote flutuante, rotina, hora de dormir, modo foco, limites por app, Google Agenda e temas (Neo brutalismo, Pixel art, Frutiger Aero).

## Baixar

Pegue o instalador `FiqueDeBoa-Setup-x.y.z.exe` na página de [Releases](https://github.com/ThomskLZ/FiqueDeBoa/releases/latest).
O Windows pode mostrar "O Windows protegeu o computador" (o app ainda não tem assinatura digital):
clique em **Mais informações** → **Executar assim mesmo**.

Depois de instalado, o app se atualiza sozinho quando sai uma versão nova.

## Publicar uma versão nova

```powershell
npm version patch
git push --follow-tags
```

O GitHub Actions gera o instalador e publica a release; quem já tem o app instalado recebe a atualização.

## Rodar em desenvolvimento

```powershell
npm install
npm run dev
```

## Gerar o instalador (.exe)

```powershell
npm run dist
```

O instalador sai em `dist/FiqueDeBoa-Setup-<versão>.exe` e cria atalho no Menu Iniciar e na área de trabalho, com desinstalador.

## Onde ficam os dados

Tudo local, em `%APPDATA%\FiqueDeBoa\`:
- `data.db`: SQLite com os blocos de uso (app, título, início, fim, ausente).
- `settings.json`: configurações (dá para editar à mão).

## Estrutura

```
src/main/        processo principal: rastreador, banco, bandeja, janelas
src/preload/     ponte segura entre o Electron e a interface
src/shared/      tipos compartilhados
src/renderer/    interface (React)
  src/primitives/  componentes base que os temas podem trocar
  src/theme/       contrato e carregamento de temas
  src/themes/      um tema por pasta (entra no app sozinho)
  src/pages/       Hoje, Theme Lab, Config
referencias/     referências visuais (fora do git)
```

Para criar um tema, veja [docs/TEMAS.md](docs/TEMAS.md).

## Licença

GPL-3.0-or-later. Veja [LICENSE](LICENSE) e [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
Pacotes de tema e mascote podem ter licença própria (ex.: CC-BY para arte).
