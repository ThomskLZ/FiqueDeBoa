// Papel noite: o mesmo Papel no escuro. Fundo café, cartões um tom acima, texto cor de papel
// e o mesmo sol laranja (que no escuro brilha mais). As regras visuais ficam em ../papel/papel.css.
import papel from '../papel/theme'
import type { ThemeDefinition } from '../../theme/types'

const theme: ThemeDefinition = {
  ...papel,
  id: 'papel-noite',
  name: 'Papel noite',
  description: {
    'pt-BR': 'O Papel no escuro: café, cor de papel e o sol laranja brilhando.',
    en: 'Papel in the dark: coffee tones, paper-colored text and a glowing orange sun.'
  },
  swatch: ['#171412', '#221e1a', '#f3ebdf', '#ee9a68', '#7cc79a'],
  mode: 'dark',
  tokens: {
    ...papel.tokens,
    bg: '#171412',
    surface: '#221e1a',
    'surface-2': '#2c2722',
    ink: '#f3ebdf',
    'ink-soft': '#b3a796',
    line: '#342e28',
    accent: '#f3ebdf',
    'accent-ink': '#1a1613',
    good: '#7cc79a',
    bad: '#f08a5d',
    'tone-warm': '#221e1a',
    'tone-cool': '#1f2833',
    'tone-fresh': '#22352a',
    'tone-pop': '#3a261c',
    'tone-calm': '#2a2533',
    'cat-produtivo': '#7cc79a',
    'cat-neutro': '#6d6357',
    'cat-distracao': '#f08a5d',
    'cat-jogo': '#b3a3f0',
    shadow: '0 1px 2px rgba(0,0,0,.3), 0 16px 36px -12px rgba(0,0,0,.55)',
    'shadow-press': '0 1px 2px rgba(0,0,0,.4)'
  }
}

export default theme
