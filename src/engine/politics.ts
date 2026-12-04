/**
 * Politique du pays : popularité, stabilité, soutien de l'armée et du
 * parlement, risques de coup d'État et de révolution (cahier des charges, 2.3).
 * Module pur TypeScript : aucun import React, testable seul.
 *
 * Équilibrage : la stabilité de référence et les équilibres de l'armée et du
 * parlement sont propres à chaque pays (régime, corruption, historique) via
 * les repères de départ — chaque pays garde sa personnalité politique.
 */

import {
  BORNES,
  COUP_DETAT_PROBA,
  MULTIPLICATEURS_DIFFICULTE,
  REACTION_IMPOTS_BASE,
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
  REGIME_BONUS_PARLEMENT,
  REVOLUTION_PROBA,
  REVOLUTION_SEUIL_POPULARITE,
  REVOLUTION_SEUIL_STABILITE,
  RISQUE_PROBA_ALERTE,
  SOUTIEN_ARMEE_BRUIT,
  SOUTIEN_ARMEE_CONVERGENCE,
  SOUTIEN_ARMEE_VARIATION_MAX,
  SOUTIEN_PARLEMENT_BASE,
  SOUTIEN_PARLEMENT_CONVERGENCE,
  SOUTIEN_PARLEMENT_EFFET_CORRUPTION,
  SOUTIEN_PARLEMENT_EFFET_POPULARITE,
  SOUTIEN_PARLEMENT_VARIATION_MAX,
  SENSIBILITE_REFERENCE,
  SEUIL_COUP_ARMEE_BASE,
  SEUIL_COUP_ARMEE_EFFET_ROLE,
  SEUIL_COUP_STABILITE_BASE,
  SEUIL_COUP_STABILITE_EFFET_ROLE,
  PROBA_COUP_EFFET_ROLE,
  STABILITE_BRUIT,
  STABILITE_CONVERGENCE,
  STABILITE_EFFET_ARMEE,
  STABILITE_EFFET_CHOMAGE,
  STABILITE_EFFET_CRIMINALITE,
  STABILITE_EFFET_LIBERTE,
  STABILITE_EFFET_POPULARITE,
  STABILITE_VARIATION_MAX,
} from './constants';
import { arrondi, borne, bruit, variationLimitee } from './helpers';
import type { GenerateurNombre } from './random';
import type {
  Difficulte,
  Mentalite,
  PolitiqueFiscale,
  ReperesPays,
  Regime,
  Statistiques,
} from './types';

/** Applique les multiplicateurs de difficulté à une variation. */
function appliquerDifficulte(delta: number, difficulte: Difficulte): number {
  const multiplicateurs = MULTIPLICATEURS_DIFFICULTE[difficulte];
  return delta < 0 ? delta * multiplicateurs.negatif : delta * multiplicateurs.positif;
}

/**
 * Cible de stabilité : la référence du pays (régime, corruption, historique),
 * corrigée par les écarts conjoncturels (popularité, chômage au-dessus du
 * niveau structurel, armée mécontente, criminalité en hausse, libertés).
 */
export function stabiliteCible(stats: Statistiques, reperes: ReperesPays): number {
  return (
    reperes.stabilite +
    (stats.popularite - POPULARITE_REPERE) * STABILITE_EFFET_POPULARITE -
    Math.max(stats.chomage - reperes.chomage, 0) * STABILITE_EFFET_CHOMAGE +
    (stats.soutienArmee - reperes.soutienArmee) * STABILITE_EFFET_ARMEE +
    (stats.liberte - reperes.liberte) * STABILITE_EFFET_LIBERTE -
    Math.max(stats.criminalite - reperes.criminalite, 0) * STABILITE_EFFET_CRIMINALITE
  );
}

/** Cible de soutien du parlement : popularité + identité du pays (corruption, régime). */
export function soutienParlementCible(popularite: number, corruption: number, regime: Regime): number {
  return (
    SOUTIEN_PARLEMENT_BASE +
    popularite * SOUTIEN_PARLEMENT_EFFET_POPULARITE +
    corruption * SOUTIEN_PARLEMENT_EFFET_CORRUPTION +
    REGIME_BONUS_PARLEMENT[regime]
  );
}

/**
 * Avance la politique du pays d'un mois (modifie `stats`, copie préparée par
 * le module de simulation) : popularité, stabilité, soutiens.
 */
export function majPolitique(
  stats: Statistiques,
  fiscale: PolitiqueFiscale,
  reperes: ReperesPays,
  mentalite: Mentalite,
  regime: Regime,
  difficulte: Difficulte,
  gen: GenerateurNombre,
): void {
  // 1. Popularité : chômage (−), inflation (−), impôts élevés (−), santé/éducation (+),
  //    sécurité (+). Les SENSIBILITÉS du pays (mentalité, docs/profils_pays.md)
  //    multiplient chaque effet : une même décision n'a pas le même effet partout.
  const sensibiliteCoutVie =
    (mentalite.sensibilite_inflation +
      mentalite.sensibilite_prix_alimentaires +
      mentalite.sensibilite_energie_services) /
    3 /
    SENSIBILITE_REFERENCE;
  const sensibiliteChomage = mentalite.sensibilite_chomage / SENSIBILITE_REFERENCE;
  const freinInflation =
    Math.min(
      Math.max(stats.inflation - POPULARITE_SEUIL_INFLATION, 0) * POPULARITE_EFFET_INFLATION,
      POPULARITE_EFFET_INFLATION_MAX,
    ) * sensibiliteCoutVie;
  const freinChomage =
    Math.max(stats.chomage - POPULARITE_SEUIL_CHOMAGE, 0) *
    POPULARITE_EFFET_CHOMAGE *
    sensibiliteChomage;
  // Impôts au-dessus du repère du pays → pénalité ; en dessous → bonus. La
  // force de la réaction dépend de la tolérance aux impôts du pays.
  const reactionImpots =
    (REACTION_IMPOTS_BASE - mentalite.tolerance_impots) / SENSIBILITE_REFERENCE;
  const plafondImpots = POPULARITE_EFFET_IMPOTS_MAX * reactionImpots;
  const effetImpots = borne(
    -(fiscale.tauxImpots - reperes.tauxImpots) * POPULARITE_EFFET_IMPOTS * reactionImpots,
    -plafondImpots,
    plafondImpots,
  );
  const ciblePopularite = borne(
    POPULARITE_REPERE +
      (stats.sante - reperes.sante) * POPULARITE_EFFET_SANTE +
      (stats.education - reperes.education) * POPULARITE_EFFET_EDUCATION -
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

  // 2. Stabilité : référence du pays, corrigée par la conjoncture politique.
  const cibleStabilite = borne(
    stabiliteCible(stats, reperes) + bruit(gen, STABILITE_BRUIT),
    0,
    100,
  );
  const deltaStabilite = appliquerDifficulte(
    (cibleStabilite - stats.stabilite) * STABILITE_CONVERGENCE,
    difficulte,
  );
  stats.stabilite = borne(
    stats.stabilite + variationLimitee(deltaStabilite, STABILITE_VARIATION_MAX),
    BORNES.stabilite.min,
    BORNES.stabilite.max,
  );

  // 3. Soutien de l'armée : revient très lentement vers l'équilibre du pays.
  stats.soutienArmee = borne(
    stats.soutienArmee +
      variationLimitee(
        (reperes.soutienArmee - stats.soutienArmee) * SOUTIEN_ARMEE_CONVERGENCE +
          bruit(gen, SOUTIEN_ARMEE_BRUIT),
        SOUTIEN_ARMEE_VARIATION_MAX,
      ),
    BORNES.soutienArmee.min,
    BORNES.soutienArmee.max,
  );

  // 4. Soutien du parlement : suit la popularité, teinté par le pays (corruption, régime).
  stats.soutienParlement = borne(
    stats.soutienParlement +
      variationLimitee(
        (soutienParlementCible(stats.popularite, stats.corruption, regime) -
          stats.soutienParlement) *
          SOUTIEN_PARLEMENT_CONVERGENCE,
        SOUTIEN_PARLEMENT_VARIATION_MAX,
      ),
    BORNES.soutienParlement.min,
    BORNES.soutienParlement.max,
  );
}

/**
 * Risques de renversement du mois (cahier des charges, 2.3 + profils_pays.md) :
 * coup d'État si le soutien de l'armée et la stabilité passent sous les seuils
 * PROPRES AU PAYS, calculés d'après son rôle politique de l'armée (Égypte ou
 * Madagascar ≠ France ou Japon) ; révolution si popularité < 15 et stabilité < 20.
 * L'application de ces fins de partie arrive à l'étape 13.
 */
export function risquesRenversement(
  stats: Statistiques,
  difficulte: Difficulte,
  rolePolitiqueArmee: number,
): { coupDetat: boolean; revolution: boolean; probaCoupDetat: number; probaRevolution: number; seuils: { armee: number; stabilite: number } } {
  const facteur = MULTIPLICATEURS_DIFFICULTE[difficulte].negatif;

  // Seuils propres au pays : plus le rôle politique de l'armée est fort,
  // plus elle intervient tôt et plus sa probabilité est grande.
  const seuilArmee = borne(
    SEUIL_COUP_ARMEE_BASE + (rolePolitiqueArmee - 50) * SEUIL_COUP_ARMEE_EFFET_ROLE,
    10,
    55,
  );
  const seuilStabilite = borne(
    SEUIL_COUP_STABILITE_BASE + (rolePolitiqueArmee - 50) * SEUIL_COUP_STABILITE_EFFET_ROLE,
    10,
    40,
  );
  const probaBaseCoup = COUP_DETAT_PROBA * (PROBA_COUP_EFFET_ROLE + rolePolitiqueArmee / 100);

  let probaCoupDetat = 0;
  if (stats.soutienArmee < seuilArmee && stats.stabilite < seuilStabilite) {
    probaCoupDetat =
      ((seuilArmee - stats.soutienArmee) / seuilArmee) *
      ((seuilStabilite - stats.stabilite) / seuilStabilite) *
      probaBaseCoup *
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
    seuils: { armee: arrondi(seuilArmee, 1), stabilite: arrondi(seuilStabilite, 1) },
  };
}
