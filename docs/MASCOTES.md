# Mascotes

O mascote é um pacote separado do tema: qualquer mascote funciona com qualquer tema. O tema só sugere um padrão (`mascot: 'id'` no `theme.tsx`), e quem usa o app pode trocar em Config → Mascote.

## Onde fica

```
src/renderer/src/mascots/<id>/mascot.tsx   ← entra no app sozinho
```

## Contrato

```ts
const meuMascote: MascotDefinition = {
  id: 'meu-mascote',
  name: 'Meu Mascote',
  size: { w: 150, h: 165 },              // tamanho na tela, em px
  states: ['enter', 'idle', 'talk', 'exit'],  // os que você implementou
  timing: { enter: 700, exit: 550 },     // quanto duram entrada e saída (ms)
  Component: MeuMascote                  // recebe { state, look }
}
export default meuMascote
```

Estados: `enter`, `idle`, `talk`, `point`, `drink`, `stretch`, `yawn`, `celebrate`, `exit`.
Os gestos que faltarem viram `talk` (se existir) ou `idle`.

`look` é um vetor de -1 a 1 apontando para o mouse. Use se quiser que ele olhe para o cursor.

O componente pode usar qualquer tecnologia: SVG + CSS (como o Bolota, o mascote provisório), spritesheet, Lottie, vídeo WebM com transparência ou Rive.

## Testar

Theme Lab → Mascote: escolha o pacote e dispare cada estado. "Testar no PC de verdade → Mascote" abre a janela real flutuante.

## Como ele aparece

A janela do mascote cobre a área de trabalho, mas é transparente e deixa o clique passar. Só o mascote e o balão recebem clique.
Ele entra pela borda de baixo, faz o gesto do aviso, mostra o balão e vai embora sozinho depois de 20 s sem resposta. Dá para arrastar para outro lugar da tela, e ele guarda a posição.
