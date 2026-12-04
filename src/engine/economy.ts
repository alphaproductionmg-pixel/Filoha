/**
 * Économie du pays : recettes, dépenses, trésor, dette, intérêts,
 * croissance, inflation et chômage (cahier des charges, partie 2.3).
 * Module pur TypeScript : aucun import React, testable seul.
 */

import {
  BORNES,
  CHARGE_INTERETS_MAX_PIB,
  CHOMAGE_CONVERGENCE,
  CHOMAGE_CROISSANCE_REPERE,
  CHOMAGE_EFFET_CORRUPTION,
  CHOMAGE_EFFET_CROISSANCE,
  CHOMAGE_EFFET_EDUCATION,
  CHOMAGE_VARIATION_MAX,
  CROISSANCE_BASE,
  CROISSANCE_BRUIT,
  CROISSANCE_CONVERGENCE,
  CROISSANCE_EFFET_CORRUPTION,
  CROISSANCE_EFFET_DETTE,
  CROISSANCE_EFFET_EDUCATION,
  CROISSANCE_EFFET_IMPOTS,
  CROISSANCE_EFFET_INFRASTRUCTURES,
  CROISSANCE_EFFET_INFLATION,
  CROISSANCE_EFFET_INFLATION_MAX,
  CROISSANCE_EFFET_STABILITE,
  CROISSANCE_RATTRAPAGE_MAX,
  CROISSANCE_SEUIL_DETTE,
  CROISSANCE_SEUIL_INFLATION,
  CROISSANCE_SEUIL_PPC_RATTRAPAGE,
  CROISSANCE_VARIATION_MAX,
  INFLATION_CIBLE,
  INFLATION_CONVERGENCE,
  INFLATION_EFFET_DEFICIT,
  INFLATION_EFFET_DEFICIT_MAX,
  INFLATION_VARIATION_MAX,
  TAUX_INTERET_BASE,
  TAUX_INTERET_EFFET_MAX,
  TAUX_INTERET_MONTANT,
  TAUX_INTERET_SEUIL_DETTE,
  TRESOR_PART_PIB_MAX,
} from './constants';
import { arrondi, borne, bruit, variationLimitee } from './helpers';
import type { GenerateurNombre } from './random';
import type { PolitiqueFiscale, Statistiques } from './types';

/** Taux d'intérêt annuel de l'État : il monte quand la dette dépasse 90 % du PIB. */
export function tauxInteretAnnuel(dettePourcentPib: number): number {
  const exces = borne(
    (dettePourcentPib - TAUX_INTERET_SEUIL_DETTE) / TAUX_INTERET_MONTANT,
    0,
    1,
  );
  return TAUX_INTERET_BASE + exces * TAUX_INTERET_EFFET_MAX;
}

/**
 * Recettes publiques du mois :
 * PIB × pression fiscale ÷ 12 × (1 − corruption ÷ 200) (cahier des charges, 2.3).
 */
export function recettesMensuelles(
  pib: number,
  tauxImpots: number,
  corruption: number,
): number {
  return ((pib * tauxImpots) / 100 / 12) * (1 - corruption / 200);
}

/** Chômage structurel du pays : plus haut si corruption forte ou éducation faible. */
export function chomageStructurel(corruption: number, education: number): number {
  return (
    4 +
    corruption * CHOMAGE_EFFET_CORRUPTION +
    Math.max(0, 55 - education) * CHOMAGE_EFFET_EDUCATION
  );
}

/** Résultat financier du mois, pour le rapport mensuel. */
export interface ResultatEconomie {
  recettes: number;
  depenses: number;
  solde: number;
  tauxInteret: number;
  dettePourcentPib: number;
}

/**
 * Avance l'économie du pays d'un mois (modifie `stats`, qui est une copie
 * préparée par le module de simulation) : finances, croissance, PIB,
 * inflation et chômage. Toutes les valeurs restent bornées et progressives.
 */
export function majEconomie(
  stats: Statistiques,
  fiscale: PolitiqueFiscale,
  gen: GenerateurNombre,
): ResultatEconomie {
  const dettePourcentPibAvant = (stats.dette / stats.pib) * 100;

  // 1. Finances du mois : recettes, dépenses (ministères + intérêts), trésor, dette.
  const tauxInteret = tauxInteretAnnuel(dettePourcentPibAvant);
  const recettes = recettesMensuelles(stats.pib, fiscale.tauxImpots, stats.corruption);
  // Les intérêts sont plafonnés à une part du PIB : une dette ancienne ne coûte pas plus que ça.
  const interets = Math.min(
    (stats.dette * tauxInteret) / 100 / 12,
    (stats.pib * CHARGE_INTERETS_MAX_PIB) / 100 / 12,
  );
  // La somme des budgets des ministères (définie en détail à l'étape 05).
  const budgetMinisteres = (stats.pib * fiscale.depensesPubliquesPourcentPib) / 100 / 12;
  const depenses = budgetMinisteres + interets;
  const solde = recettes - depenses;

  // Trésor : si les caisses sont vides, l'État s'endette ; le surplus au-delà des réserves rembourse la dette.
  stats.tresor = stats.tresor + solde;
  if (stats.tresor < 0) {
    stats.dette = stats.dette - stats.tresor;
    stats.tresor = 0;
  }
  const reservesMax = stats.pib * TRESOR_PART_PIB_MAX;
  if (stats.tresor > reservesMax && stats.dette > 0) {
    const remboursement = Math.min(stats.tresor - reservesMax, stats.dette);
    stats.dette -= remboursement;
    stats.tresor -= remboursement;
  }

  // 2. Croissance : cible selon impôts, infrastructures, éducation, stabilité,
  //    corruption (−), inflation (−), dette (−) et rattrapage des pays pauvres (+).
  const pibParHab = (stats.pib * 1e9) / Math.max(stats.population, 1);
  const rattrapage =
    Math.max(0, (CROISSANCE_SEUIL_PPC_RATTRAPAGE - pibParHab) / CROISSANCE_SEUIL_PPC_RATTRAPAGE) *
    CROISSANCE_RATTRAPAGE_MAX;
  const freinInflation = Math.min(
    Math.max(stats.inflation - CROISSANCE_SEUIL_INFLATION, 0) * CROISSANCE_EFFET_INFLATION,
    CROISSANCE_EFFET_INFLATION_MAX,
  );
  const freinDette = Math.max(dettePourcentPibAvant - CROISSANCE_SEUIL_DETTE, 0) * CROISSANCE_EFFET_DETTE;
  const cibleCroissance =
    CROISSANCE_BASE +
    (18 - fiscale.tauxImpots) * CROISSANCE_EFFET_IMPOTS +
    (stats.infrastructures - 50) * CROISSANCE_EFFET_INFRASTRUCTURES +
    (stats.education - 50) * CROISSANCE_EFFET_EDUCATION +
    (stats.stabilite - 50) * CROISSANCE_EFFET_STABILITE -
    stats.corruption * CROISSANCE_EFFET_CORRUPTION -
    freinInflation -
    freinDette +
    rattrapage +
    bruit(gen, CROISSANCE_BRUIT);
  stats.croissance = borne(
    stats.croissance +
      variationLimitee(
        (cibleCroissance - stats.croissance) * CROISSANCE_CONVERGENCE,
        CROISSANCE_VARIATION_MAX,
      ),
    BORNES.croissance.min,
    BORNES.croissance.max,
  );

  // 3. PIB : la croissance annuelle est appliquée mois par mois, jamais de valeur absurde.
  stats.pib = Math.max(stats.pib * Math.exp(stats.croissance / 1200), 0.001);

  // 4. Inflation : elle augmente quand les dépenses dépassent beaucoup les recettes.
  const deficitAnnuelPourcentPib = Math.max(-solde / stats.pib, 0) * 12 * 100;
  const cibleInflation =
    INFLATION_CIBLE +
    Math.min(
      deficitAnnuelPourcentPib * INFLATION_EFFET_DEFICIT,
      INFLATION_EFFET_DEFICIT_MAX,
    );
  stats.inflation = borne(
    stats.inflation +
      variationLimitee(
        (cibleInflation - stats.inflation) * INFLATION_CONVERGENCE,
        INFLATION_VARIATION_MAX,
      ),
    BORNES.inflation.min,
    BORNES.inflation.max,
  );

  // 5. Chômage : revient lentement vers son niveau structurel, aggravé par une croissance faible.
  const structurel = chomageStructurel(stats.corruption, stats.education);
  const variationChomage =
    (structurel - stats.chomage) * CHOMAGE_CONVERGENCE +
    (CHOMAGE_CROISSANCE_REPERE - Math.max(stats.croissance, 0)) * CHOMAGE_EFFET_CROISSANCE +
    bruit(gen, 0.05);
  stats.chomage = borne(
    stats.chomage + variationLimitee(variationChomage, CHOMAGE_VARIATION_MAX),
    BORNES.chomage.min,
    BORNES.chomage.max,
  );

  return {
    recettes: arrondi(recettes, 3),
    depenses: arrondi(depenses, 3),
    solde: arrondi(solde, 3),
    tauxInteret: arrondi(tauxInteret, 2),
    dettePourcentPib: arrondi((stats.dette / stats.pib) * 100, 1),
  };
}
