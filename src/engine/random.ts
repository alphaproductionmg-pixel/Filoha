/**
 * Générateur de nombres aléatoires avec « seed » (cahier des charges, partie 6) :
 * le même jeu de départ donne toujours les mêmes résultats, pour pouvoir
 * reproduire une partie. Implémentation : mulberry32, simple et rapide.
 */

export interface GenerateurNombre {
  /** Nombre aléatoire entre 0 (inclus) et 1 (exclu). */
  nombre(): number;
  /** Entier aléatoire entre min et max (tous deux inclus). */
  entier(min: number, max: number): number;
  /** true avec une probabilité p (entre 0 et 1). */
  probabilite(p: number): boolean;
}

/** Crée un générateur déterministe à partir d'une graine (seed). */
export function creerGenerateur(seed: number): GenerateurNombre {
  // État interne du générateur ; évite la graine 0, qui donnerait toujours 0.
  let etat = (seed >>> 0) || 1;

  const nombre = (): number => {
    etat = (etat + 0x6d2b79f5) | 0;
    let t = Math.imul(etat ^ (etat >>> 15), 1 | etat);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  return {
    nombre,
    entier: (min, max) => {
      const bas = Math.min(min, max);
      const haut = Math.max(min, max);
      return bas + Math.floor(nombre() * (haut - bas + 1));
    },
    probabilite: (p) => nombre() < p,
  };
}
