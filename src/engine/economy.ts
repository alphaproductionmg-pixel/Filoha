/**
 * Économie du pays : recettes, dépenses, trésor, dette, intérêts,
 * croissance, inflation et chômage (cahier des charges, partie 2.3).
 * Module pur TypeScript : aucun import React, testable seul.
 *
 * Équilibrage : la croissance de long terme et le chômage structurel sont
 * propres à chaque pays (repères de départ) — les formules ne mesurent que
 * les ÉCARTS à cette situation de départ. Ainsi chaque pays garde son
 * identité économique au fil des années.
 */

import {
  BORNES,
  CHARGE_INTERETS_MAX_PIB,
  CHOMAGE_CONVERGENCE,
  CHOMAGE_CROISSANCE_REPERE,
  CHOMAGE_EFFET_CROISSANCE,
  CHOMAGE_VARIATION_MAX,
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
  CROISSANCE_SEUIL_INFLATION,
  CROISSANCE_VARIATION_MAX,
  INFLATION_CONVERGENCE,
  INFLATION_EFFET_DEFICIT,
  INFLATION_EFFET_DEFICIT_MAX,
  INFLATION_VARIATION_MAX,
  INFORMEL_DIVISEUR,
  TAUX_INTERET_BASE,
  TAUX_INTERET_EFFET_MAX,
  TAUX_INTERET_MONTANT,
  TRESOR_PART_PIB_MAX,
} from './constants';
import { arrondi, borne, bruit, variationLimitee } from './helpers';
import type { GenerateurNombre } from './random';
import type {
  EconomieStructurelle,
  PolitiqueFiscale,
  ReperesPays,
  Statistiques,
} from './types';

/**
 * Taux d'intérêt annuel de l'État : il monte quand la dette dépasse la
 * tolérance des marchés du pays (docs/profils_pays.md). États-Unis et Japon
 * (monnaie de réserve, dette détenue à l'intérieur) ne sont pas l'Argentine.
 */
export function tauxInteretAnnuel(dettePourcentPib: number, toleranceMarches: number): number {
  const exces = borne(
    (dettePourcentPib - toleranceMarches) / TAUX_INTERET_MONTANT,
    0,
    1,
  );
  return TAUX_INTERET_BASE + exces * TAUX_INTERET_EFFET_MAX;
}

/**
 * Taux fiscalement collectable : le secteur informel réduit le taux nominal
 * réellement collecté, et la capacité de l'État plafonne les recettes
 * (docs/profils_pays.md : au-delà du plafond, hausse d'impôts = fraude et colère).
 */
export function tauxEffectif(tauxImpots: number, economie: EconomieStructurelle): number {
  return Math.min(
    tauxImpots * (1 - economie.part_informel / INFORMEL_DIVISEUR),
    economie.recettes_fiscales_max_pib,
  );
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

/**
 * Avance l'économie du pays d'un mois (modifie `stats`, copie préparée par le
 * module de simulation) : finances, croissance, PIB, inflation, chômage.
 * `reperes` contient la situation de départ du pays : les formules mesurent
 * les écarts à cette référence, jamais des valeurs absolues.
 */
export function majEconomie(
  stats: Statistiques,
  fiscale: PolitiqueFiscale,
  reperes: ReperesPays,
  economie: EconomieStructurelle,
  gen: GenerateurNombre,
): ResultatEconomie {
  // PIB NOMINAL du mois : la valeur stockée (déjà indexée mensuellement sur la
  // croissance réelle + inflation). Les finances publiques (recettes, dette,
  // ratios) se calculent sur le PIB nominal ; le PIB réel (stats.pib) reste la
  // référence de l'économie (étape 03C).
  const pibNominal = stats.pibNominal;

  const dettePourcentPibAvant = (stats.dette / pibNominal) * 100;

  // 1. Finances du mois : recettes, dépenses (ministères + intérêts), trésor, dette.
  const tauxInteret = tauxInteretAnnuel(dettePourcentPibAvant, economie.tolerance_dette_marches);
  const recettes = recettesMensuelles(
    pibNominal,
    tauxEffectif(fiscale.tauxImpots, economie),
    stats.corruption,
  );
  // Les intérêts sont plafonnés à une part du PIB : une dette ancienne ne coûte pas plus que ça.
  const interets = Math.min(
    (stats.dette * tauxInteret) / 100 / 12,
    (pibNominal * CHARGE_INTERETS_MAX_PIB) / 100 / 12,
  );
  // La somme des budgets des ministères (définie en détail à l'étape 05).
  const budgetMinisteres = (pibNominal * fiscale.depensesPubliquesPourcentPib) / 100 / 12;
  const depenses = budgetMinisteres + interets;
  const solde = recettes - depenses;

  // Refinancement : la dette est reconsolidée au même rythme mensuel que le
  // PIB nominal (croissance réelle + inflation, comme les emprunts renégociés).
  // Cela maintient le ratio dette/PIB nominal stable, comme dans les projections
  // du FMI (étape 03C, test : dette de l'Inde stable sur 10 ans). Le déficit
  // budgétaire est financé par la croissance nominale ; seul le surplus au-delà
  // des réserves rembourse la dette.
  const croissanceNominaleMensuelle = (stats.croissance + stats.inflation) / 100 / 12;
  stats.dette = stats.dette * (1 + croissanceNominaleMensuelle);

  // Trésor : le déficit est financé par le refinancement (la dette est
  // reconsolidée au rythme du PIB nominal, ce qui absorbe le déficit). Le
  // trésor ne peut pas devenir négatif ; le surplus au-delà des réserves
  // rembourse la dette.
  stats.tresor = Math.max(stats.tresor + solde, 0);
  const reservesMax = pibNominal * TRESOR_PART_PIB_MAX;
  if (stats.tresor > reservesMax && stats.dette > 0) {
    const remboursement = Math.min(stats.tresor - reservesMax, stats.dette);
    stats.dette -= remboursement;
    stats.tresor -= remboursement;
  }

  // 2. Croissance : la croissance POTENTIELLE du pays, corrigée par les écarts
  //    du joueur (impôts au-dessus du repère → moins de croissance) et par la
  //    conjoncture (inflation forte, dette qui augmente → frein).
  const freinInflation = Math.min(
    Math.max(stats.inflation - CROISSANCE_SEUIL_INFLATION, 0) * CROISSANCE_EFFET_INFLATION,
    CROISSANCE_EFFET_INFLATION_MAX,
  );
  // Frein relatif : ce qui compte est la dette en PLUS de celle de départ du pays.
  const freinDette = Math.max(dettePourcentPibAvant - reperes.dettePourcent, 0) * CROISSANCE_EFFET_DETTE;
  const cibleCroissance =
    reperes.croissancePotentielle -
    (fiscale.tauxImpots - reperes.tauxImpots) * CROISSANCE_EFFET_IMPOTS +
    (stats.infrastructures - reperes.infrastructures) * CROISSANCE_EFFET_INFRASTRUCTURES +
    (stats.education - reperes.education) * CROISSANCE_EFFET_EDUCATION +
    (stats.stabilite - reperes.stabilite) * CROISSANCE_EFFET_STABILITE -
    (stats.corruption - reperes.corruption) * CROISSANCE_EFFET_CORRUPTION -
    freinInflation -
    freinDette +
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
  const deficitAnnuelPourcentPib = Math.max(-solde / pibNominal, 0) * 12 * 100;
  const cibleInflation =
    economie.inflation_habituelle +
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

  // 5. Chômage : ancré sur le niveau structurel du pays (chômage de départ) ;
  //    il ne bouge que avec la conjoncture (croissance) — les décisions du
  //    joueur (budget, lois) déplaceront ce point d'ancrage aux étapes suivantes.
  const variationChomage =
    (economie.chomage_structurel - stats.chomage) * CHOMAGE_CONVERGENCE +
    (CHOMAGE_CROISSANCE_REPERE - Math.max(stats.croissance, 0)) * CHOMAGE_EFFET_CROISSANCE +
    bruit(gen, 0.05);
  stats.chomage = borne(
    stats.chomage + variationLimitee(variationChomage, CHOMAGE_VARIATION_MAX),
    BORNES.chomage.min,
    BORNES.chomage.max,
  );

  // PIB NOMINAL : il est indexé mensuellement sur la croissance réelle +
  // inflation (même rythme que le refinancement de la dette), ce qui sert de
  // base aux ratios publics et maintient le ratio dette/PIB nominal stable
  // (étape 03C).
  stats.pibNominal = Math.max(pibNominal * (1 + croissanceNominaleMensuelle), 0.001);

  return {
    recettes: arrondi(recettes, 3),
    depenses: arrondi(depenses, 3),
    solde: arrondi(solde, 3),
    tauxInteret: arrondi(tauxInteret, 2),
    dettePourcentPib: arrondi((stats.dette / stats.pibNominal) * 100, 1),
  };
}

/** Résultat financier du mois, pour le rapport mensuel. */
export interface ResultatEconomie {
  recettes: number;
  depenses: number;
  solde: number;
  tauxInteret: number;
  dettePourcentPib: number;
}
