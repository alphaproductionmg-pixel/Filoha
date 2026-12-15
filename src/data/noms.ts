/**
 * Chargement des données de noms (`names.json`, étape 08, plan §3).
 * Les noms sont copiés TELS QUELS des instructions (sans modification).
 * Le contrôle sha256 de `pays` est vérifié par le test (test 9) et par
 * le script de contrôle de l'étape.
 */

import rawNoms from './names.json';
import type { DonneesNomsPays } from '../engine/ministres';

/** Structure de `names.json`. */
interface NomsFichier {
  source: string;
  pays: Record<string, DonneesNomsPays>;
}

const fichier = rawNoms as unknown as NomsFichier;

/** Toutes les données de noms, par code pays. */
export const NOMS: Record<string, DonneesNomsPays> = fichier.pays;

/** Source et date de consultation (pour l'affichage et la transparence). */
export const SOURCE_NOMS = fichier.source;

/** Retrouve les données de noms d'un pays. */
export function donneesNomsPour(pays: string): DonneesNomsPays {
  return NOMS[pays];
}
