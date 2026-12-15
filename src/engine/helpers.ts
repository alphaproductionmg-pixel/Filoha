/**
 * Petits outils de calcul du moteur (bornes, arrondis, bruit).
 * Ils garantissent la règle AGENTS.md : statistiques progressives,
 * bornées, jamais de NaN.
 */

import type { GenerateurNombre } from './random';

/** Force une valeur à rester entre min et max. */
export function borne(valeur: number, min: number, max: number): number {
  if (!Number.isFinite(valeur)) return min;
  return Math.min(Math.max(valeur, min), max);
}

/** Arrondit à un nombre de décimales donné (2 par défaut). */
export function arrondi(valeur: number, decimales = 2): number {
  const facteur = 10 ** decimales;
  return Math.round(valeur * facteur) / facteur;
}

/** Bruit aléatoire symétrique : nombre entre −amplitude et +amplitude. */
export function bruit(gen: GenerateurNombre, amplitude: number): number {
  return (gen.nombre() * 2 - 1) * amplitude;
}

/** Limite une variation mensuelle à ±maximum (jamais de saut brutal). */
export function variationLimitee(delta: number, maximum: number): number {
  return borne(delta, -maximum, maximum);
}
