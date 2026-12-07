/**
 * Sondage du mois (étape 04, point 5).
 * Le chiffre affiché = vraie popularité + erreur tirée avec la graine, dans la
 * marge du pays. La barre Popularité affiche CE chiffre, pas la valeur réelle
 * (le joueur ne voit pas la popularité exacte).
 *
 * Marges (CHOIX DE JEU) :
 * - ±3 points pour les pays avancés (source : 1000 personnes ≈ ±3,1 pts, 95 %) ;
 * - ±5 points pour les pays émergents ;
 * - ±8 points pour les pays à faible revenu (MDG, NGA).
 * Pour `parti_unique` et `monarchie_absolue` (CHN, SAU) : estimation ×1,5
 * (pas de sondage indépendant des services).
 * Niveau de jeu : Découverte = erreur 0 (valeur exacte), Réaliste = marge
 * normale, Impitoyable = marge ×2.
 *
 * Module pur TypeScript : aucun import React, testable seul.
 */

import {
  SEUIL_SONDAGE_ESTIMATION_MULTIPLICATEUR,
  SEUIL_SONDAGE_MARGE_FAIBLE,
  SEUIL_SONDAGE_MARGE_HAUT,
  SEUIL_SONDAGE_MARGE_MOYEN,
  SEUIL_SONDAGE_MULTIPLICATEUR_NIVEAU,
} from './constants';
import { borne } from './helpers';
import type { GenerateurNombre } from './random';
import type { NiveauDeJeu, Regime, SondageMensuel, Statistiques } from './types';

/** Marge de base selon la richesse du pays (PIB par habitant). */
function margeDeBase(pibParHabitat: number): number {
  if (pibParHabitat < 2000) return SEUIL_SONDAGE_MARGE_FAIBLE; // faible revenu
  if (pibParHabitat < 15000) return SEUIL_SONDAGE_MARGE_MOYEN; // émergent
  return SEUIL_SONDAGE_MARGE_HAUT; // avancé
}

/**
 * Calcule le sondage du mois : un chiffre dans la marge autour de la
 * popularité réelle, tiré avec le générateur (donc reproductible à la graine).
 */
export function sondageMensuel(
  stats: Statistiques,
  gen: GenerateurNombre,
  regime: Regime,
  niveauDeJeu: NiveauDeJeu,
  pibParHabitat: number,
): SondageMensuel {
  let marge = margeDeBase(pibParHabitat);
  // Parti unique / monarchie absolue : estimation des services ×1,5.
  if (regime === 'parti_unique' || regime === 'monarchie_absolue') {
    marge *= SEUIL_SONDAGE_ESTIMATION_MULTIPLICATEUR;
  }
  // Niveau de jeu : Découverte = exact, Impitoyable = marge ×2.
  marge *= SEUIL_SONDAGE_MULTIPLICATEUR_NIVEAU[niveauDeJeu];
  // Erreur tirée avec la graine, dans [−marge, +marge].
  const erreur = (gen.nombre() * 2 - 1) * marge;
  const valeur = borne(stats.popularite + erreur, 0, 100);
  return { valeur, marge };
}
