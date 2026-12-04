/**
 * Économie du pays : recettes, dépenses, trésor, dette, intérêts,
 * croissance, inflation et chômage (cahier des charges, partie 2.3).
 * Module pur TypeScript : aucun import React, testable seul.
 *
 * Équilibrage : la croissance de long terme et le chômage structurel sont
 * propres à chaque pays (repères de départ) — les formules ne mesurent que
 * les ÉCARTS à cette situation de départ. Ainsi chaque pays garde son
 * identité économique au fil des années.
 *
 * Dette et intérêts (étape 03C, point 2) :
 * - Les intérêts de départ correspondent aux intérêts RÉELS payés en 2024
 *   (recherche FMI PFMH / sources par pays, docs/recherches/etape-03C.md).
 * - Le taux implicite de départ = intérêts 2024 ÷ dette 2024 (tableau de recherche).
 * - Évolution PROGRESSIVE : chaque année, seule la part de la dette arrivant
 *    à échéance (1 ÷ durée moyenne) est réempruntée au taux du moment
 *    (taux de départ + prime de risque : excès de dette, inflation, crise).
 * - Dette en devises : indexée sur la DÉPRÉCIATION (inflation du pays −
 *    inflation USA, si positif). La dette locale n'est PAS indexée sur
 *    l'inflation (supprimé, sans source — l'inflation réduit la dette locale).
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
  INFLATION_USA_REFERENCE,
  TRANSMISSION_INFLATION,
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
 * Taux d'intérêt MARCHÉ (taux du moment) : taux implicite de départ +
 * prime de risque depuis le départ. La prime augmente avec l'excès de dette
 * par rapport à la tolérance des marchés et avec l'inflation (les obligations
 * nominales rémunèrent l'inflation attendue).
 * Ce taux s'applique aux emprunts NOUVEAUX (refinancement de la part de
 * dette arrivant à échéance) ; le taux effectif sur l'ensemble du stock
 * converge progressivement vers ce taux (voir majEconomie).
 */
export function tauxInteretMarche(
  tauxDepart: number,
  dettePourcentPib: number,
  toleranceMarches: number,
  inflation: number,
): number {
  const exces = borne(
    (dettePourcentPib - toleranceMarches) / TAUX_INTERET_MONTANT,
    0,
    1,
  );
  return tauxDepart + exces * TAUX_INTERET_EFFET_MAX + inflation * TRANSMISSION_INFLATION;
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
  //
  // Taux d'intérêt EFFECTIF : converge progressivement vers le taux du marché.
  // Chaque année, la part de dette arrivant à échéance (1 ÷ durée moyenne) est
  // réempruntée au taux du moment (taux de départ + prime de risque). Le taux
  // effectif est la moyenne pondérée du stock existant (ancien taux) et du
  // nouvel emprunt (taux du moment). La convergence mensuelle utilise
  // 1 ÷ (durée × 12) : une durée de 10 ans → ~0,8 % du stock réemprunté chaque mois.
  const tauxMarche = tauxInteretMarche(
    reperes.tauxInteretDepart,
    dettePourcentPibAvant,
    economie.tolerance_dette_marches,
    stats.inflation,
  );
  const fractionRefiMensuelle = 1 / (reperes.dureeMoyenneDette * 12);
  const tauxInteretEfficace =
    stats.tauxInteretEfficace * (1 - fractionRefiMensuelle) + tauxMarche * fractionRefiMensuelle;
  // Mettre à jour le taux effectif pour le mois suivant.
  stats.tauxInteretEfficace = tauxInteretEfficace;

  const recettes = recettesMensuelles(
    pibNominal,
    tauxEffectif(fiscale.tauxImpots, economie),
    stats.corruption,
  );
  // Intérêts : calculés sur le taux EFFECTIF (progressif). Un plafond très
  // élevé évite seulement les valeurs absurdes (étape 03C, point 2).
  const interets = Math.min(
    (stats.dette * tauxInteretEfficace) / 100 / 12,
    (pibNominal * CHARGE_INTERETS_MAX_PIB) / 100 / 12,
  );
  // La somme des budgets des ministères (définie en détail à l'étape 05).
  const budgetMinisteres = (pibNominal * fiscale.depensesPubliquesPourcentPib) / 100 / 12;
  const depenses = budgetMinisteres + interets;
  const solde = recettes - depenses;

  // Dette : le déficit s'ajoute à la dette quand le trésor est vide ; un
  // excédent rembourse la dette. Le ratio dette/PIB NOMINAL se calcule sur le
  // PIB nominal, qui grignote naturellement le ratio par sa croissance
  // (croissance réelle + inflation) — pas de refinancement artificiel (étape
  // 03C : la dette doit bouger avec les décisions du joueur).
  stats.tresor = stats.tresor + solde;
  if (stats.tresor < 0) {
    stats.dette = stats.dette - stats.tresor;
    stats.tresor = 0;
  }
  const reservesMax = pibNominal * TRESOR_PART_PIB_MAX;
  if (stats.tresor > reservesMax && stats.dette > 0) {
    const remboursement = Math.min(stats.tresor - reservesMax, stats.dette);
    stats.dette -= remboursement;
    stats.tresor -= remboursement;
  }

  // Dette en devises (étape 03C, point 2d) : en monnaie locale, cette part
  // grandit avec la DÉPRÉCIATION (inflation du pays − inflation USA, si
  // positif). La dette locale n'est PAS indexée sur l'inflation — suppression
  // de l'indexation min(inflation/50,1), sans source (point 2e).
  const DetteDevisesAvant = stats.detteDevises;
  const detteLocale = stats.dette - DetteDevisesAvant;
  const depreciation = Math.max(stats.inflation - INFLATION_USA_REFERENCE, 0) / 100 / 12;
  stats.detteDevises = DetteDevisesAvant * (1 + depreciation);
  // Le budget ne modifie que la dette locale (emprunts en monnaie locale) :
  // la dette totale = dette locale + dette en devises (dépréciée).
  stats.dette = detteLocale + stats.detteDevises;

  // 2. Croissance : la croissance POTENTIELLE du pays, corrigée par les écarts
  //    du joueur (impôts au-dessus du repère → moins de croissance) et par la
  //    conjoncture (inflation forte, dette qui augmente → frein).
  const freinInflation = Math.min(
    Math.max(stats.inflation - CROISSANCE_SEUIL_INFLATION, 0) * CROISSANCE_EFFET_INFLATION,
    CROISSANCE_EFFET_INFLATION_MAX,
  );
  // Frein relatif : ce qui compte, c'est la dette en PLUS de celle de départ du pays.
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
  // inflation (croissance nominale). Il sert de base aux ratios publics : sa
  // croissance grignote naturellement le ratio dette/PIB nominal (étape 03C).
  const croissanceNominaleMensuelle = (stats.croissance + stats.inflation) / 100 / 12;
  stats.pibNominal = Math.max(pibNominal * (1 + croissanceNominaleMensuelle), 0.001);

  return {
    recettes: arrondi(recettes, 3),
    depenses: arrondi(depenses, 3),
    solde: arrondi(solde, 3),
    tauxInteret: arrondi(tauxInteretEfficace, 2),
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
