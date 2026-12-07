/**
 * Disposition de l'écran principal (étape 04, point 1).
 * L'écran est organisé en zones fixes, dans un ordre défini. La disposition
 * est décrite en données (ici) pour pouvoir être testée sans rendu React et
 * ajustée sans toucher aux composants (AGENTS.md).
 *
 * ZONES (dans l'ordre d'affichage, haut → bas) :
 * 1. BANDEAU : chef d'État (nom + avatar), pays (drapeau + nom), date du mois,
 *    capital politique, bouton Sondages.
 * 2. BARRE : barre de popularité (chiffre du sondage, pas la valeur exacte).
 * 3. INDICAteurs : grille d'indicateurs (économie, social, politique).
 * 4. TEMPS : contrôle de simulation (⏸ ▶ ⏩).
 * 5. ACTIONS : actions à coût de capital (Discours à la nation…).
 * 6. PANNEAU : panneau détail (indicateur sélectionné) ou rapport mensuel.
 *
 * Module pur TypeScript : pas d'import React, testable seul.
 */

import { CAPITAL_DEPART, CAPITAL_MAX } from './constants';
import { INDICATEURS, indicateursParCategorie } from './icones';

/** Identif d'une zone de l'écran principal. */
export type ZoneEcran =
  | 'bandeau'
  | 'barre'
  | 'indicateurs'
  | 'temps'
  | 'actions'
  | 'panneau';

/** Disposition de l'écran : liste des zones dans l'ordre d'affichage. */
export const DISPOSITION_ECRAN: ZoneEcran[] = [
  'bandeau',
  'barre',
  'indicateurs',
  'temps',
  'actions',
  'panneau',
];

/** Largeur de la grille d'indicateurs (colonnes), CHOIX DE JEU. */
export const GRILLE_INDICATEURS_COLONNES = 3;

/** Étend le capital politique dans sa jauge [0, 100]. */
export function etendueCapital(): [number, number] {
  return [CAPITAL_DEPART, CAPITAL_MAX];
}

/** Nombre total d'indicateurs (économie + social + politique). */
export function compteIndicateurs(): number {
  return INDICATEURS.length;
}

/** Indicateurs de chaque catégorie, dans l'ordre du registre. */
export function indicateursCategorie(categorie: 'economie' | 'social' | 'politique') {
  return indicateursParCategorie(categorie);
}
