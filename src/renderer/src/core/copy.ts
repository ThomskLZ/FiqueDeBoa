// Frases dos avisos, por idioma. Variáveis: {tempo} {app} {proximo} {evento} {hora}
// Cada tema pode trazer as suas (theme.copy[idioma]) — elas substituem estas.
import type { Locale } from '../../../shared/types'
import type { CopyKey } from '../theme/types'

export const DEFAULT_COPY: Record<Locale, Record<CopyKey, string[]>> = {
  'pt-BR': {
    'tempo-continuo': [
      'Já são {tempo} seguidos. Bora levantar um pouco?',
      '{tempo} de PC direto. Água, alongamento, janela.',
      'Você tá há {tempo} sem parar. Respira.'
    ],
    'regra-20': [
      'Olha pra algo a 6 metros por 20 segundos.',
      'Descansa a vista: 20 segundos olhando longe.',
      'Pisca bastante e olha pela janela um pouquinho.'
    ],
    'micro-pausa': ['Solta os ombros, estica os dedos.', 'Endireita a coluna. Isso.', 'Gira o pescoço devagar, pros dois lados.'],
    'pausa-longa': ['Hora de levantar de verdade.', 'Levanta, anda um pouco, bebe água.', 'Pausa grande: sai da cadeira 5 minutos.'],
    dormir: ['Já são {hora}. Que tal ir fechando tudo?', 'Amanhã você agradece se dormir agora.', 'Hora de desligar a cabeça.'],
    'saudacao-manha': ['Bom dia.', 'Bom dia, vamo com calma.'],
    'saudacao-tarde': ['Boa tarde.', 'Boa tarde. Fica de boa.'],
    'saudacao-noite': ['Boa noite.', 'Boa noite. Pega leve.']
  },
  en: {
    'tempo-continuo': [
      "That's {tempo} straight. How about getting up for a bit?",
      '{tempo} at the PC. Water, stretch, window.',
      "You've been at it for {tempo}. Breathe."
    ],
    'regra-20': [
      'Look at something 20 feet away for 20 seconds.',
      'Rest your eyes: 20 seconds looking far away.',
      'Blink a lot and look out the window for a moment.'
    ],
    'micro-pausa': ['Drop your shoulders, stretch your fingers.', 'Straighten your back. There you go.', 'Roll your neck slowly, both ways.'],
    'pausa-longa': ['Time to actually get up.', 'Get up, walk around, drink some water.', 'Big break: leave the chair for 5 minutes.'],
    dormir: ["It's {hora}. Maybe start wrapping up?", "Tomorrow-you will thank you for sleeping now.", 'Time to switch your brain off.'],
    'saudacao-manha': ['Good morning.', 'Good morning, take it easy.'],
    'saudacao-tarde': ['Good afternoon.', 'Good afternoon. Stay chill.'],
    'saudacao-noite': ['Good evening.', 'Good evening. Go easy.']
  }
}

const lastPick = new Map<string, number>()

/** Sorteia uma frase sem repetir a anterior e preenche as variáveis. */
export function pickCopy(list: string[], vars: Record<string, string> = {}): string {
  if (!list.length) return ''
  const key = list.join('|')
  let i = Math.floor(Math.random() * list.length)
  if (list.length > 1 && i === lastPick.get(key)) i = (i + 1) % list.length
  lastPick.set(key, i)
  return list[i].replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? `{${k}}`)
}

/** Versão estável (sem sorteio) para títulos que não devem piscar a cada render. */
export function firstCopy(list: string[], vars: Record<string, string> = {}): string {
  return (list[0] ?? '').replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? `{${k}}`)
}
