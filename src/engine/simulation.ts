/**
 * Moteur de simulation de Filoha (étape 03).
 * - `initialiserPartie` : valeurs de départ du pays (statistiques, fiscalité,
 *   repères), à partir des données réalistes de src/data/countries.json.
 * - `nextTurn` : avance d'un mois (1 tour = 1 mois) et renvoie l'état mis à
 *   jour ainsi qu'un rapport des changements.
 * Module pur TypeScript : aucun import React, testé avec Vitest.
 */

import {
  BORNES,
  CLES_RAPPORT,
  CROISSANCE_POTENTIELLE_DEFAUT,
  CROISSANCE_RATTRAPAGE_MAX,
  CROISSANCE_SEUIL_PPC_RATTRAPAGE,
  PIB_HAB_REFERENCE,
  POPULARITE_REPERE,
  REGIME_BONUS_ARMEE,
  REGIME_BONUS_PARLEMENT,
  REGIME_BONUS_STABILITE,
  REGIME_LIBERTE_BASE,
  SOUTIEN_ARMEE_BASE,
  SOUTIEN_ARMEE_CORRUPTION_SEUIL,
  SOUTIEN_ARMEE_EFFET_CORRUPTION,
  SOUTIEN_ARMEE_EFFET_PUISSANCE,
  SOUTIEN_PARLEMENT_BASE,
  SOUTIEN_PARLEMENT_EFFET_CORRUPTION,
  SOUTIEN_PARLEMENT_EFFET_POPULARITE,
  STABILITE_BASE,
  STABILITE_EFFET_ARMEE,
  STABILITE_EFFET_CHOMAGE,
  STABILITE_EFFET_CRIMINALITE,
  STABILITE_EFFET_LIBERTE,
  STABILITE_SEUIL_CHOMAGE,
  TAUX_IMPOTS_EFFET_RICHESSE,
  TAUX_IMPOTS_MAX,
  TAUX_IMPOTS_MIN,
  TRESOR_PART_PIB_INITIALE,
} from './constants';
import { arrondi, borne } from './helpers';
import { creerGenerateur, type GenerateurNombre } from './random';
import { majEconomie } from './economy';
import { majPolitique, risquesRenversement } from './politics';
import { majSociete } from './society';
import type {
  ChangementStat,
  Country,
  DateJeu,
  GameState,
  PolitiqueFiscale,
  RapportMensuel,
  ReperesPays,
  Statistiques,
} from './types';

/** Clés monétaires arrondies à 4 décimales pour garder la précision de la dette. */
const CLES_MONETAIRES = ['pib', 'tresor', 'dette'];

/** PIB par habitant du pays, en dollars. */
function pibParHab(pays: Country): number {
  return (pays.pib_milliards * 1e9) / Math.max(pays.population, 1);
}

/** Richesse relative du pays : 0 pour un pays à 500 $/habitant, grand pour les pays riches. */
function richesseRelative(pays: Country): number {
  return Math.log(Math.max(pibParHab(pays), PIB_HAB_REFERENCE) / PIB_HAB_REFERENCE);
}

/**
 * Croissance annuelle de long terme du pays : le champ `croissance_potentielle`
 * du JSON s'il existe (choix de conception par pays), sinon calculée avec un
 * effet de rattrapage fort pour les pays pauvres et émergents.
 */
export function croissancePotentielle(pays: Country): number {
  if (pays.croissance_potentielle !== undefined) return pays.croissance_potentielle;
  const rattrapage =
    Math.max(0, (CROISSANCE_SEUIL_PPC_RATTRAPAGE - pibParHab(pays)) / CROISSANCE_SEUIL_PPC_RATTRAPAGE) *
    CROISSANCE_RATTRAPAGE_MAX;
  return CROISSANCE_POTENTIELLE_DEFAUT + rattrapage;
}

/** Liberté de départ : selon le régime politique, réduite par la corruption. */
function liberteInitiale(pays: Country): number {
  const base = REGIME_LIBERTE_BASE[pays.regime];
  return borne(base - pays.corruption * 0.15, BORNES.liberte.min, BORNES.liberte.max);
}

/** Équilibre du soutien de l'armée pour ce pays (puissance, corruption, régime). */
function soutienArmeeInitiale(pays: Country): number {
  const valeur =
    SOUTIEN_ARMEE_BASE +
    pays.puissance_militaire * SOUTIEN_ARMEE_EFFET_PUISSANCE +
    Math.max(pays.corruption - SOUTIEN_ARMEE_CORRUPTION_SEUIL, 0) * SOUTIEN_ARMEE_EFFET_CORRUPTION +
    REGIME_BONUS_ARMEE[pays.regime];
  return borne(valeur, BORNES.soutienArmee.min, BORNES.soutienArmee.max);
}

/**
 * Statistiques de départ du pays, calculées à partir de ses données
 * réalistes (PIB par habitant, corruption, régime…) : aucun chiffre en dur,
 * tout vient de countries.json et des coefficients de constants.ts.
 */
export function statistiquesInitiales(pays: Country): Statistiques {
  const richesse = richesseRelative(pays);
  // Indice de développement (santé, éducation, infrastructures) selon la richesse.
  const developpement = 20 + 9 * richesse;

  const soutienArmee = soutienArmeeInitiale(pays);
  const liberte = liberteInitiale(pays);
  const criminalite = borne(
    15 + pays.corruption * 0.3 + Math.max(pays.chomage - 8, 0) * 0.5,
    BORNES.criminalite.min,
    BORNES.criminalite.max,
  );

  const stats: Statistiques = {
    popularite: POPULARITE_REPERE,
    // Stabilité de référence : régime, chômage, armée, liberté, criminalité du pays.
    stabilite: borne(
      STABILITE_BASE +
        REGIME_BONUS_STABILITE[pays.regime] -
        Math.max(pays.chomage - STABILITE_SEUIL_CHOMAGE, 0) * STABILITE_EFFET_CHOMAGE +
        (soutienArmee - POPULARITE_REPERE) * STABILITE_EFFET_ARMEE +
        (liberte - POPULARITE_REPERE) * STABILITE_EFFET_LIBERTE -
        Math.max(criminalite - POPULARITE_REPERE, 0) * STABILITE_EFFET_CRIMINALITE,
      10,
      90,
    ),
    pib: pays.pib_milliards,
    croissance: pays.croissance,
    tresor: arrondi(pays.pib_milliards * TRESOR_PART_PIB_INITIALE, 4),
    dette: arrondi((pays.pib_milliards * pays.dette_pourcent_pib) / 100, 4),
    inflation: pays.inflation,
    chomage: pays.chomage,
    corruption: pays.corruption,
    criminalite,
    sante: borne(developpement, BORNES.sante.min, BORNES.sante.max),
    education: borne(developpement + 5, BORNES.education.min, BORNES.education.max),
    infrastructures: borne(developpement, BORNES.infrastructures.min, BORNES.infrastructures.max),
    environnement: borne(
      45 +
        (55 - pays.corruption) * 0.25 +
        (pibParHab(pays) < 5000 ? 8 : pibParHab(pays) > 20000 ? -5 : 0),
      BORNES.environnement.min,
      BORNES.environnement.max,
    ),
    puissanceMilitaire: pays.puissance_militaire,
    liberte,
    soutienArmee,
    soutienParlement: borne(
      SOUTIEN_PARLEMENT_BASE +
        POPULARITE_REPERE * SOUTIEN_PARLEMENT_EFFET_POPULARITE +
        pays.corruption * SOUTIEN_PARLEMENT_EFFET_CORRUPTION +
        REGIME_BONUS_PARLEMENT[pays.regime],
      BORNES.soutienParlement.min,
      BORNES.soutienParlement.max,
    ),
    population: pays.population,
  };

  return stats;
}

/**
 * Choix fiscaux de départ : pression fiscale selon la richesse du pays
 * (les pays pauvres collectent peu), dépenses publiques au niveau équilibré
 * (budget à l'équilibre au démarrage, hors intérêts de la dette).
 * Le détail par impôt et par ministère arrive à l'étape 05.
 */
export function politiqueFiscaleInitiale(pays: Country): PolitiqueFiscale {
  const tauxImpots = borne(
    TAUX_IMPOTS_MIN + richesseRelative(pays) * TAUX_IMPOTS_EFFET_RICHESSE,
    TAUX_IMPOTS_MIN,
    TAUX_IMPOTS_MAX,
  );
  return {
    tauxImpots: arrondi(tauxImpots, 2),
    // Dépenses = recettes potentielles : le pays démarre à l'équilibre budgétaire.
    depensesPubliquesPourcentPib: arrondi(tauxImpots * (1 - pays.corruption / 200), 2),
  };
}

/** Résultat de l'initialisation d'une nouvelle partie pour un pays. */
export interface InitialisationPartie {
  statistiques: Statistiques;
  politiqueFiscale: PolitiqueFiscale;
  /** Repères du pays : l'identité économique et politique de départ. */
  reperes: ReperesPays;
}

/** Prépare toutes les valeurs de départ d'une partie avec le pays choisi. */
export function initialiserPartie(pays: Country): InitialisationPartie {
  const statistiques = statistiquesInitiales(pays);
  const politiqueFiscale = politiqueFiscaleInitiale(pays);

  const reperes: ReperesPays = {
    tauxImpots: politiqueFiscale.tauxImpots,
    depensesPubliques: politiqueFiscale.depensesPubliquesPourcentPib,
    croissancePotentielle: croissancePotentielle(pays),
    croissanceInitiale: pays.croissance,
    dettePourcent: pays.dette_pourcent_pib,
    corruption: pays.corruption,
    chomage: pays.chomage,
    stabilite: statistiques.stabilite,
    soutienArmee: statistiques.soutienArmee,
    sante: statistiques.sante,
    education: statistiques.education,
    infrastructures: statistiques.infrastructures,
    environnement: statistiques.environnement,
    criminalite: statistiques.criminalite,
    liberte: statistiques.liberte,
  };

  return { statistiques, politiqueFiscale, reperes };
}

/** Avance la date d'un mois (1 tour = 1 mois). */
function moisSuivant(date: DateJeu): DateJeu {
  if (date.mois === 12) return { mois: 1, annee: date.annee + 1 };
  return { mois: date.mois + 1, annee: date.annee };
}

/** Arrondit toutes les statistiques (nombres propres, comparaisons fiables). */
function arrondirStatistiques(stats: Statistiques): void {
  const cles = Object.keys(stats) as (keyof Statistiques)[];
  for (const cle of cles) {
    const valeur = stats[cle];
    if (cle === 'population') {
      stats[cle] = Math.round(valeur);
    } else {
      stats[cle] = arrondi(valeur, CLES_MONETAIRES.includes(cle) ? 4 : 2);
    }
  }
}

/**
 * Avance la partie d'un mois : 1 tour = 1 mois.
 * Renvoie le nouvel état de la partie et le rapport des changements.
 * Le générateur aléatoire est déterministe : même graine → même résultat.
 */
export function nextTurn(
  etat: GameState,
  aleatoire?: GenerateurNombre,
): { etat: GameState; rapport: RapportMensuel } {
  const gen = aleatoire ?? creerGenerateur(etat.seed + etat.tour);

  // Copie de travail : l'état fourni n'est jamais modifié.
  const stats: Statistiques = { ...etat.statistiques };
  const avant: Statistiques = { ...etat.statistiques };

  // 1. Économie : finances, croissance, PIB, inflation, chômage.
  const finances = majEconomie(stats, etat.politiqueFiscale, etat.reperes, gen);
  // 2. Société : santé, éducation, infrastructures, environnement, criminalité, population.
  majSociete(stats, etat.politiqueFiscale, etat.reperes, gen);
  // 3. Politique : popularité, stabilité, soutiens.
  majPolitique(stats, etat.politiqueFiscale, etat.reperes, etat.pays.regime, etat.difficulte, gen);
  // 4. Risques de renversement (coup d'État, révolution) — fins de partie à l'étape 13.
  const risques = risquesRenversement(stats, etat.difficulte);

  arrondirStatistiques(stats);

  // 5. Rapport mensuel des changements (le formatage des textes se fera à l'étape 04).
  const changements: ChangementStat[] = CLES_RAPPORT.map((cle) => {
    const ancien = avant[cle];
    const nouveau = stats[cle];
    return {
      cle,
      ancien: arrondi(ancien, 2),
      nouveau: arrondi(nouveau, 2),
      delta: arrondi(nouveau - ancien, 2),
    };
  });

  const date = moisSuivant(etat.date);
  const nouvelEtat: GameState = {
    ...etat,
    statistiques: stats,
    date,
    tour: etat.tour + 1,
  };

  return {
    etat: nouvelEtat,
    rapport: {
      date,
      finances: {
        recettes: finances.recettes,
        depenses: finances.depenses,
        solde: finances.solde,
        tauxInteret: finances.tauxInteret,
        dettePourcentPib: finances.dettePourcentPib,
      },
      changements,
      risques,
    },
  };
}
