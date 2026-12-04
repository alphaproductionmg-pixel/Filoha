/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      // Couleurs du style visuel imposé (AGENTS.md, section 3)
      colors: {
        // Fond bleu nuit
        night: '#0b1a33',
        // Fond des cartes
        card: '#12264a',
        // Accents dorés (+ version claire pour les survols)
        gold: {
          DEFAULT: '#d4af37',
          clair: '#e8c96a',
        },
        // Texte clair
        light: '#f1f5f9',
        // Hausses positives / baisses négatives (jauges, rapports)
        up: '#22c55e',
        down: '#ef4444',
      },
    },
  },
  plugins: [],
};
