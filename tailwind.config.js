import { COULEURS } from './src/ui/theme';

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      // Couleurs du style illustré V5 — reprises depuis src/ui/theme.ts (§2).
      colors: {
        bleu: COULEURS.bleu,
        'bleu-f': COULEURS.bleuFonce,
        vert: COULEURS.vert,
        'vert-f': COULEURS.vertFonce,
        violet: COULEURS.violet,
        'violet-f': COULEURS.violetFonce,
        orange: COULEURS.orange,
        'orange-f': COULEURS.orangeFonce,
        or: COULEURS.or,
        'or-f': COULEURS.orFonce,
        // Hausses positives / baisses négatives (jauges, rapports) — inchangés
        up: '#22c55e',
        down: '#ef4444',
        creme: COULEURS.creme,
        encre: COULEURS.encre,
        rouge: COULEURS.rouge,
        'gris-texte': COULEURS.grisTexte,
        'ciel-haut': COULEURS.cielHaut,
        'ciel-milieu': COULEURS.cielMilieu,
        sable: COULEURS.sable,
        // Couleurs du style visuel imposé (main — AGENTS.md, section 3)
        night: '#0b1a33',
        card: '#12264a',
        gold: {
          DEFAULT: '#d4af37',
          clair: '#e8c96a',
        },
        light: '#f1f5f9',
      },
    },
  },
  plugins: [],
};
