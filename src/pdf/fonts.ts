import { Font } from '@react-pdf/renderer'

export const fontNames: Record<string, string> = {
  carlito: 'Carlito (mirip Calibri)', arimo: 'Arimo (mirip Arial)', tinos: 'Tinos (mirip Times New Roman)',
  roboto: 'Roboto', 'open-sans': 'Open Sans', lato: 'Lato', montserrat: 'Montserrat', poppins: 'Poppins',
  inter: 'Inter', nunito: 'Nunito', raleway: 'Raleway', 'work-sans': 'Work Sans', 'source-sans-3': 'Source Sans',
  merriweather: 'Merriweather', lora: 'Lora', 'playfair-display': 'Playfair Display', 'eb-garamond': 'EB Garamond',
  'cormorant-garamond': 'Cormorant Garamond', 'libre-baskerville': 'Libre Baskerville', 'pt-serif': 'PT Serif',
}

const files = import.meta.glob<string>('/node_modules/@fontsource/*/files/*-latin-{400,700}-{normal,italic}.woff', { eager: true, query: '?url', import: 'default' })

Object.keys(fontNames).forEach((id) => {
  Font.register({
    family: id,
    fonts: [400, 700].flatMap((weight) => (['normal', 'italic'] as const).map((style) => ({
      src: files[`/node_modules/@fontsource/${id}/files/${id}-latin-${weight}-${style}.woff`],
      fontWeight: weight,
      fontStyle: style,
    }))),
  })
})

Font.registerHyphenationCallback((word) => [word])