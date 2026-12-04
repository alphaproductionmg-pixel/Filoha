/**
 * Politique du pays : popularité, stabilité, soutien de l'armée et du
 * parlement, risques de coup d'État et de révolution (cahier des charges, 2.3).
 * Module pur TypeScript : aucun import React, testable seul.
 */

import {
  BORNES,
  COUP_DETAT_PROBA,
  COUP_DETAT_SEUIL_ARMEE,
  COUP_DETAT_SEUIL_STABILITE,
  MULTIPLICATEURS_DIFFICULTE,
  POPULARITE_BRUIT,
  POPULARITE_CONVERGENCE,
  POPULARITE_EFFET_CHOMAGE,
  POPULARITE_EFFET_CRIMINALITE,
  POPULARITE_EFFET_EDUCATION,
  POPULARITE_EFFET_IMPOTS,
  POPULARITE_EFFET_IMPOTS_MAX,
  POPULARITE_EFFET_INFLATION,
  POPULARITE_EFFET_INFLATION_MAX,
  POPULARITE_EFFET_SANTE,
  POPULARITE_REPERE,
  POPULARITE_SEUIL_CHOMAGE,
  POPULARITE_SEUIL_CRIMINALITE,
  POPULARITE_SEUIL_INFLATION,
  POPULARITE_VARIATION_MAX,
  REVOLUTION_PROBA,
  REVOLUTION_SEUIL_POPULARITE,
  REVOLUTION_SEUIL_STABILITE,
  RISQUE_PROBA_ALERTE,
  SOUTIEN_ARMEE_BRUIT,
  SOUTIEN_ARMEE_CIBLE,
  SOUTIEN_ARMEE_CONVERGENCE,
  SOUTIEN_ARMEE_VARIATION_MAX,
  SOUTIEN_PARLEMENT_BASE,
  SOUTIEN_PARLEMENT_BONUS_PARTI_UNIQUE,
  SOUTIEN_PARLEMENT_CONVERGENCE,
  SOUTIEN_PARLEMENT_EFFET_POPULARITE,
  SOUTIEN_PARLEMENT_VARIATION_MAX,
  STABILITE_BASE,
  STABILITE_BRUIT,
  STABILITE_CONVERGENCE,
  STABILITE_EFFET_ARMEE,
  STABILITE_EFFET_CHOMAGE,
  STABILITE_EFFET_CRIMINALITE,
  STABILITE_EFFET_LIBERTE,
  STABILITE_EFFET_POPULARITE,
  STABILITE_SEUIL_CHOMAGE,
  STABILITE_VARIATION_MAX,
  TAUX_IMPOTS_REPERE,
} from './constants';
import { borne, bruit, variationLimitee } from './helpers';
import type { GenerateurNombre } from './random';
import type { Difficulte, PolitiqueFiscale, Regime, Statistiques } from './types';

/** Applique les multiplicateurs de difficulté à une variation. */
function appliquerDifficulte(delta: number, difficulte: Difficulte): number {
  const multiplicateurs = MULTIPLICATEURS_DIFFICULTE[difficulte];
  return delta < 0 ? delta * multiplicateurs.negatif : delta * multiplicateurs.positif;
}

/** Cible de stabilité : dépend de la popularité, du chômage, de l'armée, de la liberté et de la criminalité. */
export function stabiliteCible(stats: Statistiques): number {
  return (
    STABILITE_BASE +
    (stats.popularite - POPULARITE_REPERE) * STABILITE_EFFET_POPULARITE -
    Math.max(stats.chomage - STABILITE_SEUIL_CHOMAGE, 0) * STABILITE_EFFET_CHOMAGE +
    (stats.soutienArmee - POPULARITE_REPERE) * STABILITE_EFFET_ARMEE +
    (stats.liberte - POPULARITE_REPERE) * STABILITE_EFFET_LIBERTE -
    Math.max(stats.criminalite - POPULARITE_REPERE, 0) * STABILITE_EFFET_CRIMINALITE
  );
}

/** Cible de soutien du parlement : suit la popularité ; un régime à parti unique est plus docile. */
export function soutienParlementCible(popularite: number, regime: Regime): number {
  return (
    SOUTIEN_PARLEMENT_BASE +
    popularite * SOUTIEN_PARLEMENT_EFFET_POPULARITE +
    (regime === 'parti_unique' ? SOUTIEN_PARLEMENT_BONUS_PARTI_UNIQUE : 0)
  );
}

/**
 * Avance la politique du pays d'un mois (modifie `stats`, copie préparée par
 * le module de simulation) : popularité, stabilité, soutiens.
 */
export function majPolitique(
  stats: Statistiques,
  fiscale: PolitiqueFiscale,
  regime: Regime,
  difficulte: Difficulte,
  gen: GenerateurNombre,
): void {
  // 1. Popularité : chômage (−), inflation (−), impôts élevés (−), santé/éducation (+), sécurité (+).
  const freinInflation = Math.min(
    Math.max(stats.inflation - POPULARITE_SEUIL_INFLATION, 0) * POPULARITE_EFFET_INFLATION,
    POPULARITE_EFFET_INFLATION_MAX,
  );
  const freinChomage =
    Math.max(stats.chomage - POPULARITE_SEUIL_CHOMAGE, 0) * POPULARITE_EFFET_CHOMAGE;
  // Impôts élevés → pénalité ; impôts bas → bonus (effet symétrique, plafonné).
  const effetImpots = borne(
    -(fiscale.tauxImpots - TAUX_IMPOTS_REPERE) * POPULARITE_EFFET_IMPOTS,
    -POPULARITE_EFFET_IMPOTS_MAX,
    POPULARITE_EFFET_IMPOTS_MAX,
  );
  const ciblePopularite = borne(
    POPULARITE_REPERE +
      (stats.sante - POPULARITE_REPERE) * POPULARITE_EFFET_SANTE +
      (stats.education - POPULARITE_REPERE) * POPULARITE_EFFET_EDUCATION -
      Math.max(stats.criminalite - POPULARITE_SEUIL_CRIMINALITE, 0) * POPULARITE_EFFET_CRIMINALITE -
      freinInflation -
      freinChomage +
      effetImpots +
      bruit(gen, POPULARITE_BRUIT),
    0,
    100,
  );
  const deltaPopularite = appliquerDifficulte(
    (ciblePopularite - stats.popularite) * POPULARITE_CONVERGENCE,
    difficulte,
  );
  stats.popularite = borne(
    stats.popularite + variationLimitee(deltaPopularite, POPULARITE_VARIATION_MAX),
    BORNES.popularite.min,
    BORNES.popularite.max,
  );

  // 2. Stabilité : dépend de la popularité, du chômage, de l'armée, de la liberté, de la criminalité.
  const cibleStabilite = borne(stabiliteCible(stats) + bruit(gen, STABILITE_BRUIT), 0, 100);
  const deltaStabilite = appliquerDifficulte(
    (cibleStabilite - stats.stabilite) * STABILITE_CONVERGENCE,
    difficulte,
  );
  stats.stabilite = borne(
    stats.stabilite + variationLimitee(deltaStabilite, STABILITE_VARIATION_MAX),
    BORNES.stabilite.min,
    BORNES.stabilite.max,
  );

  // 3. Soutien de l'armée : revient très lentement vers son niveau d'équilibre.
  stats.soutienArmee = borne(
    stats.soutienArmee +
      variationLimitee(
        (SOUTIEN_ARMEE_CIBLE - stats.soutienArmee) * SOUTIEN_ARMEE_CONVERGENCE +
          bruit(gen, SOUTIEN_ARMEE_BRUIT),
        SOUTIEN_ARMEE_VARIATION_MAX,
      ),
    BORNES.soutienArmee.min,
    BORNES.soutienArmee.max,
  );

  // 4. Soutien du parlement : suit la popularité du président.
  stats.soutienParlement = borne(
    stats.soutienParlement +
      variationLimitee(
        (soutienParlementCible(stats.popularite, regime) - stats.soutienParlement) *
          SOUTIEN_PARLEMENT_CONVERGENCE,
        SOUTIEN_PARLEMENT_VARIATION_MAX,
      ),
    BORNES.soutienParlement.min,
    BORNES.soutienParlement.max,
  );
}

/**
 * Risques de renversement du mois (cahier des charges, 2.3) :
 * coup d'État si soutien de l'armée < 30 et stabilité < 30 ;
 * révolution si popularité < 15 et stabilité < 20.
 * L'application de ces fins de partie arrive à l'étape 13.
 */
export function risquesRenversement(
  stats: Statistiques,
  difficulte: Difficulte,
): { coupDetat: boolean; revolution: boolean; probaCoupDetat: number; probaRevolution: number } {
  const facteur = MULTIPLICATEURS_DIFFICULTE[difficulte].negatif;

  let probaCoupDetat = 0;
  if (stats.soutienArmee < COUP_DETAT_SEUIL_ARMEE && stats.stabilite < COUP_DETAT_SEUIL_STABILITE) {
    probaCoupDetat =
      ((COUP_DETAT_SEUIL_ARMEE - stats.soutienArmee) / COUP_DETAT_SEUIL_ARMEE) *
      ((COUP_DETAT_SEUIL_STABILITE - stats.stabilite) / COUP_DETAT_SEUIL_STABILITE) *
      COUP_DETAT_PROBA *
      facteur;
  }

  let probaRevolution = 0;
  if (stats.popularite < REVOLUTION_SEUIL_POPULARITE && stats.stabilite < REVOLUTION_SEUIL_STABILITE) {
    probaRevolution =
      ((REVOLUTION_SEUIL_POPULARITE - stats.popularite) / REVOLUTION_SEUIL_POPULARITE) *
      ((REVOLUTION_SEUIL_STABILITE - stats.stabilite) / REVOLUTION_SEUIL_STABILITE) *
      REVOLUTION_PROBA *
      facteur;
  }

  return {
    coupDetat: probaCoupDetat >= RISQUE_PROBA_ALERTE,
    revolution: probaRevolution >= RISQUE_PROBA_ALERTE,
    probaCoupDetat: Math.min(probaCoupDetat, 0.95),
    probaRevolution: Math.min(probaRevolution, 0.95),
  };
}
