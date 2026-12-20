import type { ThemeDefinition } from '../../theme/types'

// Tema neutro: só os tokens-base. Serve de referência e de "fallback".
const theme: ThemeDefinition = {
  id: 'simples',
  name: 'Simples',
  description: { 'pt-BR': 'Neutro e limpo. Base para outros temas.', en: 'Neutral and clean. A base for other themes.' },
  swatch: ['#f6f6f4', '#ffffff', '#2f6fed', '#e8833a'],
  mode: 'light'
}

export default theme
