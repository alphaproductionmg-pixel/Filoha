/**
 * Thème visuel — style illustré V5 (étape 09B, maquette validée 14/12/2026).
 *
 * Toutes les couleurs, rayons et ombres du jeu se règlent **ici, un seul
 * endroit** (AGENTS.md §3). `tailwind.config.js` reprend les couleurs depuis
 * ce fichier : changer une couleur ici suffit à changer l'apparence partout.
 *
 * Fond de l'application : dégradé vertical ciel-haut → ciel-milieu (38 %) →
 * sable. Hausse positive = vert, baisse négative = rouge (règle inchangée).
 */

/** Couleurs du thème V5 (valeurs exactes de la maquette). */
export const COULEURS = {
  bleu: '#1f6fd1',
  bleuFonce: '#0f3f86',
  vert: '#2fb35a',
  vertFonce: '#17773a',
  violet: '#7b4fd6',
  violetFonce: '#4b2b9a',
  orange: '#f39a1e',
  orangeFonce: '#b8600a',
  or: '#ffcf4a',
  orFonce: '#d99a12',
  creme: '#fff8e8',
  encre: '#1d2b45',
  rouge: '#e8443a',
  grisTexte: '#5d7185',
  cielHaut: '#bfe6ff',
  cielMilieu: '#e8f6ff',
  sable: '#fdf6e3',
} as const;

/** Rayon des coins des panneaux et cartes (px). */
export const RAYONS = {
  panneau: 18,
  carte: 14,
  bouton: 12,
} as const;

/** Ombres du style V5 (bordure douce, relief discret). */
export const OMBRES = {
  panneau: '0 2px 8px rgba(29, 43, 69, 0.12)',
  carte: '0 1px 4px rgba(29, 43, 69, 0.1)',
  bouton: '0 2px 5px rgba(29, 43, 69, 0.2)',
} as const;

/** Police de secours quand Nunito n'est pas disponible. */
export const POLICE_SECOURS =
  '"Nunito", "Segoe UI Rounded", "Trebuchet MS", system-ui, sans-serif';
