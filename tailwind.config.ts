import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Fondos
        primary:    '#101A2D', // Azul Imperial Profundo
        secondary:  '#0D1624', // variante más oscura para secciones alternas
        'card-bg':  '#0F1115', // Negro Carbón

        // Dorados
        gold:         '#C9A646', // Dorado Cepillado — color principal
        'gold-light': '#C9A646', // alias del principal
        'gold-bright':'#E0C36E', // Dorado Interacción — hover / CTAs

        // Texto
        'text-light': '#F5F3EE', // Marfil
        'text-muted': '#A7AFB7', // Gris Ejecutivo

        // Bloques claros (alternancia con secciones azules)
        stone:         '#C9C1AE', // Piedra Cálida — fondo de sección clara
        'stone-light': '#DDD7C8', // variante clara — tarjetas dentro de bloques piedra

        // Estructura
        border: '#2B3445', // Líneas divisorias

        // Tokens por función: cambian solos dentro de .sobre-piedra (franjas
        // beige) y del tema claro del panel. Los valores están en globals.css.
        fondo:           'rgb(var(--fondo) / <alpha-value>)',
        panel:           'rgb(var(--panel) / <alpha-value>)',
        barra:           'rgb(var(--barra) / <alpha-value>)',
        texto:           'rgb(var(--texto) / <alpha-value>)',
        suave:           'rgb(var(--suave) / <alpha-value>)',
        acento:          'rgb(var(--acento) / <alpha-value>)',
        linea:           'rgb(var(--linea) / <alpha-value>)',
        campo:           'rgb(var(--campo) / <alpha-value>)',
        peligro:         'rgb(var(--peligro) / <alpha-value>)',
        'peligro-fondo': 'rgb(var(--peligro-fondo) / <alpha-value>)',
      },
      fontSize: {
        portada: ['clamp(1.75rem, 8.2vw, 2rem)', { lineHeight: '1.12' }],
        'portada-lg': ['clamp(2.75rem, 4.1vw, 3.5rem)', { lineHeight: '1.08' }],
      },
      fontFamily: {
        trajan:    ['var(--font-trajan)',     'serif'],
        cinzel:    ['var(--font-cinzel)',     'serif'],
        inter:     ['var(--font-inter)',      'sans-serif'],
        cormorant: ['var(--font-cormorant)', 'serif'],
        // mantenido para compatibilidad con clases existentes
        montserrat:['var(--font-montserrat)','sans-serif'],
      },
      keyframes: {
        aparecer:  { from: { opacity: '0' }, to: { opacity: '1' } },
        entrar:    { from: { transform: 'translateY(28px)', opacity: '0' }, to: { transform: 'none', opacity: '1' } },
        subir:     { from: { transform: 'translateY(16px)', opacity: '0' }, to: { transform: 'none', opacity: '1' } },
      },
      animation: {
        aparecer: 'aparecer 150ms ease-out',
        entrar:   'entrar 700ms ease-out both',
        subir:    'subir 200ms ease-out',
      },
    },
  },
  plugins: [],
}

export default config
