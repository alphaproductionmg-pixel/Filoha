import type { Country, Langue } from '../engine/types';

/**
 * Outils de formatage des nombres et des noms (utilisables aussi par le moteur de simulation).
 */

/** Transforme un texte pour une recherche sans accents ni majuscules. */
export function normaliser(texte: string): string {
  return texte
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/**
 * Formate une population de façon compacte : « 30 M », « 1,43 Md » (français)
 * ou « 1.43 B » (anglais).
 */
export function formaterPopulation(population: number, langue: Langue = 'fr'): string {
  const separateur = langue === 'fr' ? ',' : '.';
  const suffixeMilliard = langue === 'fr' ? 'Md' : 'B';

  const nombreCompact = (valeur: number, decimales: number): string => {
    let texte = valeur.toFixed(decimales);
    // Retire les zéros inutiles après la virgule (30,0 → 30)
    if (texte.includes('.')) texte = texte.replace(/0+$/, '').replace(/[.,]$/, '');
    return texte.replace('.', separateur);
  };

  if (population >= 1_000_000_000) {
    return `${nombreCompact(population / 1_000_000_000, 2)} ${suffixeMilliard}`;
  }
  if (population >= 1_000_000) {
    return `${nombreCompact(population / 1_000_000, 1)} M`;
  }
  return nombreCompact(population, 0);
}

/** Nom du pays affiché dans la langue choisie par le joueur. */
export function nomPays(pays: Country, langue: Langue): string {
  return pays.nom[langue];
}
