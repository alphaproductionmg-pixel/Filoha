/**
 * Sondage du mois (étape 04, point 5).
 * Le chiffre affiché = vraie popularité + erreur tirée avec la graine, dans la
 * marge du pays. La barre Popularité affiche CE chiffre, pas la valeur réelle
 * (le joueur ne voit pas la popularité exacte).
 *
 * Marges (tableau par pays, CHOIX DE JEU — point 5) :
 * - ±3 : FRA, USA, DEU, JPN ;
 * - ±8 : MDG, NGA ;
 * - ±5 : tous les autres (RUS, BRA, IND, ZAF, MAR, EGY, ARG) ;
 * - CHN, SAU : base ±5, puis estimation des services ×1,5 → ±7,5.
 * Niveau de jeu : Découverte = erreur 0 (valeur exacte), Réaliste = marge
 * normale, Impitoyable = marge ×2.
 *
 * GÉNÉRATEUR RÉSERVÉ (correction point 5) : le sondage a sa propre graine
 * (graine de la partie + constante « sondage » + tour), INDÉPENDANTE du
 * générateur du tour. Ainsi, si une étape ajoute un tirage au hasard dans le
 * moteur, les sondages ne changent pas.
 *
 * Module pur TypeScript : aucun import React, testable seul.
 */

import {
  GRAINE_SONDAGE,
  MARGES_SONDAGE,
  SEUIL_SONDAGE_ESTIMATION_MULTIPLICATEUR,
  SEUIL_SONDAGE_MULTIPLICATEUR_NIVEAU,
  SEUIL_SONDAGE_MARGE_DEFAUT,
} from './constants';
import { borne } from './helpers';
import { creerGenerateur, type GenerateurNombre } from './random';
import type { NiveauDeJeu, Regime, SondageMensuel, Statistiques } from './types';

/**
 * Crée le générateur RÉSERVÉ au sondage : sa propre graine, indépendante du
 * générateur du tour (point 5). Même graine de partie → même sondage.
 */
export function generateurSondage(seed: number, tour: number): GenerateurNombre {
  return creerGenerateur(seed + GRAINE_SONDAGE + tour);
}

/**
 * Calcule le sondage du mois : un chiffre dans la marge autour de la
 * popularité réelle, tiré avec le générateur (donc reproductible à la graine).
 * La vraie popularité n'est jamais affichée (sauf niveau Découverte, où la
 * marge est nulle et le sondage = valeur exacte).
 */
export function sondageMensuel(
  stats: Statistiques,
  gen: GenerateurNombre,
  regime: Regime,
  niveauDeJeu: NiveauDeJeu,
  paysId: string,
): SondageMensuel {
  // Marge de base selon le tableau par pays.
  let marge = MARGES_SONDAGE[paysId] ?? SEUIL_SONDAGE_MARGE_DEFAUT;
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
