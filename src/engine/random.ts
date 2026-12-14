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

/**
 * Mélange une graine avec une « marque » (texte) pour obtenir une graine
 * DÉTERMINISTE et distincte. Utilisé par l'étape 07 (événements) : les
 * événements consomment leur propre flux de hasard,
 * `creerGenerateur(melangerSeed(seed, 'evenements') + tour)`, pour ne JAMAIS
 * toucher au flux principal (sondage, économie) — règle d'or de non-régression.
 * Même `seed` + même `marque` → même graine mélangée (reproductibilité).
 * Implémentation : hachage FNV-1a sur la marque, puis combinaison xor avec la graine.
 */
export function melangerSeed(seed: number, marque: string): number {
  // Hachage FNV-1a (32 bits) de la marque.
  let hachage = 0x811c9dc5;
  for (let i = 0; i < marque.length; i++) {
    hachage ^= marque.charCodeAt(i);
    hachage = Math.imul(hachage, 0x01000193);
  }
  // Combinaison déterministe : graine et hachage mélangés (éviter les collisions
  // triviales et la graine 0).
  let resultat = (seed >>> 0) ^ (hachage >>> 0);
  resultat = Math.imul(resultat ^ (resultat >>> 15), 0x2c1b3c6d);
  resultat = (resultat ^ (resultat >>> 12)) >>> 0;
  return resultat || 1;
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
