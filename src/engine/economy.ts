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
  BUDGET_DECROISSANCE,
  CHARGE_INTERETS_MAX_PIB,
  CHOMAGE_CONVERGENCE,
  CHOMAGE_CROISSANCE_REPERE,
  CHOMAGE_EFFET_CROISSANCE,
  CHOMAGE_OKUN_ECART,
  CHOMAGE_VARIATION_MAX,
  CRISE_MARCHES_MULTIPLICATEUR,
  CRISE_MARCHES_SEUIL_DETTE,
  CROISSANCE_BRUIT,
  CROISSANCE_CONVERGENCE,
  CROISSANCE_EFFET_CORRUPTION,
  CROISSANCE_EFFET_DETTE,
  CROISSANCE_EFFET_EDUCATION,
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
  RECESSION_EFFET_MAX,
  RECESSION_SEUIL,
  TRANSMISSION_INFLATION,
  TAUX_INTERET_EFFET_MAX,
  TAUX_INTERET_MONTANT,
  TRESOR_PART_PIB_MAX,
} from './constants';
import { arrondi, borne, bruit, variationLimitee } from './helpers';
import { TRAJECTOIRES_FMI, GROUPES_ECONOMIQUES } from '../data/recherche_economique';
import type { GenerateurNombre } from './random';
import type {
  EconomieStructurelle,
  PolitiqueFiscale,
  ReperesPays,
  Statistiques,
} from './types';

/**
 * Interpole une trajectoire FMI (valeurs 2026, 2027, 2028, 2030) à une année
 * donnée (peut être fractionnaire). Linear par morceaux ; après 2030, la
 * valeur 2030 est conservée (règle 0bis : la trajectoire sert d'ancre, les
 * décisions du joueur créent des écarts qui se résorbent).
 */
function interpolerTrajectoire(
  traj: { 2026: number; 2027: number; 2028: number; 2030: number },
  annee: number,
): number {
  const annees = [2026, 2027, 2028, 2030];
  const valeurs = annees.map((y) => traj[y as keyof typeof traj]);
  if (annee <= 2026) return valeurs[0];
  if (annee >= 2030) return valeurs[3];
  for (let i = 0; i < annees.length - 1; i++) {
    if (annee >= annees[i] && annee <= annees[i + 1]) {
      const t = (annee - annees[i]) / (annees[i + 1] - annees[i]);
      return valeurs[i] + t * (valeurs[i + 1] - valeurs[i]);
    }
  }
  return valeurs[3];
}

/**
 * Taux d'intérêt MARCHÉ (taux du moment) : taux implicite de départ +
 * VARIATION de la prime de risque depuis le départ. Le taux implicite de
 * départ contient déjà l'inflation et le risque du pays : on ne les compte
 * qu'une fois, en ajoutant seulement leur ÉCART actuel par rapport au départ.
 *
 * Taux du moment = taux de départ
 *   + (excès de dette actuel − excès de dette de départ) × TAUX_INTERET_EFFET_MAX
 *   + (inflation actuelle − inflation de départ) × TRANSMISSION_INFLATION.
 *
 * Ce taux s'applique aux emprunts NOUVEAUX (refinancement de la part de
 * dette arrivant à échéance) ; le taux effectif sur l'ensemble du stock
 * converge progressivement vers ce taux (voir majEconomie). Le taux ne
 * descend jamais sous 0.
 */
export function tauxInteretMarche(
  tauxDepart: number,
  excesDepart: number,
  dettePourcentPib: number,
  toleranceMarches: number,
  inflation: number,
  inflationDepart: number,
): number {
  const excesActuel = borne(
    (dettePourcentPib - toleranceMarches) / TAUX_INTERET_MONTANT,
    0,
    1,
  );
  const variationExces = excesActuel - excesDepart;
  const variationInflation = inflation - inflationDepart;
  const taux = tauxDepart + variationExces * TAUX_INTERET_EFFET_MAX + variationInflation * TRANSMISSION_INFLATION;
  return Math.max(taux, 0);
}

/**
 * Recettes publiques en % du PIB après une variation d'impôts par rapport au
 * départ (problème 2, règle 20). On part du RÉEL (base = recettes de départ,
 * données FMI) ; la variation du joueur s'ajoute selon son efficacité.
 *
 * - Baisser les impôts fait TOUJOURS baisser les recettes (pas de plafond en
 *   dessous).
 * - Le plafond (capacité de l'État) limite UNIQUEMENT les hausses, de façon
 *   progressive (rendement décroissant, fraude) : aucune décision brutale.
 * - L'efficacité d'une variation est réduite par le secteur informel et la
 *   corruption : le joueur récupère moins d'une hausse d'impôts dans un pays
 *   très informel (Madagascar) que dans un pays structuré (France).
 */
export function recettesPourcentPib(
  recettesDepart: number,
  deltaImpots: number,
  efficacite: number,
  plafond: number = Infinity,
): number {
  if (deltaImpots >= 0) {
    // Hausse : rendement décroissant à mesure que les recettes approchent
    // le plafond (pas de mur brutal). room = marge disponible sous le plafond.
    const room = Math.max(plafond - recettesDepart, 0.1);
    const hausseBrut = deltaImpots * efficacite;
    const hausse = room * (1 - Math.exp(-hausseBrut / room));
    return recettesDepart + hausse;
  }
  // Baisse : réduit toujours les recettes, sans plafond en dessous.
  return Math.max(recettesDepart + deltaImpots * efficacite, 0);
}

/**
 * Recettes publiques du mois : PIB NOMINAL × recettes en % du PIB ÷ 12.
 * Les recettes en % du PIB sont calculées par `recettesPourcentPib`
 * (base réelle + variation du joueur).
 */
export function recettesMensuelles(pib: number, recettesPourcent: number): number {
  return (pib * recettesPourcent) / 100 / 12;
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
  paysId: string,
  annee: number,
): ResultatEconomie {
  // PIB NOMINAL du mois : la valeur stockée (déjà indexée mensuellement sur la
  // croissance réelle + inflation). Les finances publiques (recettes, dette,
  // ratios) se calculent sur le PIB nominal ; le PIB réel (stats.pib) reste la
  // référence de l'économie (étape 03C).
  const pibNominal = stats.pibNominal;

  const dettePourcentPibAvant = (stats.dette / pibNominal) * 100;

  // Trajectoires FMI (problème 0bis, règle 20) : ancres de l'inflation et de
  // la croissance SANS ACTION. Les décisions du joueur et les événements
  // créent des écarts par rapport à ces trajectoires.
  const traj = TRAJECTOIRES_FMI[paysId];
  const inflationTraj = traj ? interpolerTrajectoire(traj.inflation, annee) : reperes.inflation;
  const croissanceTraj = traj
    ? interpolerTrajectoire(traj.croissance, annee)
    : reperes.croissancePotentielle;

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
    reperes.excesDetreDepart,
    dettePourcentPibAvant,
    economie.tolerance_dette_marches,
    stats.inflation,
    reperes.inflation,
  );
  const fractionRefiMensuelle = 1 / (reperes.dureeMoyenneDette * 12);
  const tauxInteretEfficace =
    stats.tauxInteretEfficace * (1 - fractionRefiMensuelle) + tauxMarche * fractionRefiMensuelle;
  // Mettre à jour le taux effectif pour le mois suivant.
  stats.tauxInteretEfficace = tauxInteretEfficace;

  // Recettes (problème 1 & 2, règle 20) : on part du RÉEL (recettes de départ,
  // FMI) ; la variation d'impôts du joueur s'ajoute selon son efficacité
  // (informel + corruption). Baisser les impôts fait toujours baisser les
  // recettes ; le plafond limite seulement les hausses (rendement décroissant).
  const deltaImpots = fiscale.tauxImpots - reperes.tauxImpots;
  const efficaciteImpots =
    (1 - economie.part_informel / INFORMEL_DIVISEUR) * (1 - stats.corruption / 200);
  const recettesPourcent = recettesPourcentPib(
    reperes.recettesPourcent,
    deltaImpots,
    efficaciteImpots,
    economie.recettes_fiscales_max_pib,
  );
  const recettes = recettesMensuelles(pibNominal, recettesPourcent);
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

  // Dette en devises (étape 03C, point 2d) : en monnaie locale, cette part
  // grandit avec la DÉPRÉCIATION (inflation du pays − inflation USA, si
  // positif). La dette locale n'est PAS indexée sur l'inflation — suppression
  // de l'indexation min(inflation/50,1), sans source (point 2e). Cette
  // dépréciation est appliquée AVANT la gestion du trésor et du remboursement
  // : elle affecte le stock de dette au début du mois, et le remboursement
  // (excédent) est ensuite appliqué sur la dette totale.
  const DetteDevisesAvant = stats.detteDevises;
  const depreciation = Math.max(stats.inflation - INFLATION_USA_REFERENCE, 0) / 100 / 12;
  stats.detteDevises = DetteDevisesAvant * (1 + depreciation);

  // Dette et trésor (problème 0, règle 20) :
  // - Le déficit est financé par EMPRUNT dès le mois 1 : la dette augmente du
  //   montant du déficit, le Trésor reste stable (réserve de trésorerie).
  // - La crise des marchés ne se déclenche PLUS dès le départ (problème 0a) :
  //   elle se produit quand la dette des MARCHÉS (hors dette concessionnelle,
  //   problème 0b) dépasse tolérance × CRISE_MARCHES_MULTIPLICATEUR ET a
  //   augmenté de plus de CRISE_MARCHES_SEUIL_DETTE points depuis le départ.
  //   Le déficit non financé est alors pris sur le Trésor (signal d'alerte).
  // - Double-comptage corrigé (problème 0c) : seule la partie du déficit NON
  //   payée par le Trésor s'ajoute à la dette.
  // - Un excédent remplit le Trésor jusqu'au plafond, puis rembourse la dette.
  const reservesMax = pibNominal * TRESOR_PART_PIB_MAX;
  const partConcessionnelle = (economie.part_dette_concessionnelle ?? 0) / 100;
  const detteMarchesAvant = dettePourcentPibAvant * (1 - partConcessionnelle);
  const detteMarchesDepart = reperes.dettePourcent * (1 - partConcessionnelle);
  const criseMarches =
    detteMarchesAvant > economie.tolerance_dette_marches * CRISE_MARCHES_MULTIPLICATEUR &&
    detteMarchesAvant - detteMarchesDepart > CRISE_MARCHES_SEUIL_DETTE;

  if (solde < 0) {
    // Déficit : financé par emprunt (marchés prêtent) ou pris sur le Trésor
    // (crise des marchés).
    const deficit = -solde;
    if (criseMarches) {
      // Marché ne prête plus : le déficit est pris sur le Trésor.
      const payeParTresor = Math.min(stats.tresor, deficit);
      stats.tresor -= payeParTresor;
      // Seule la partie NON payée par le Trésor s'ajoute à la dette
      // (crise de paiement : emprunt forcé ou arriérés). Pas de double-comptage.
      const nonFinance = deficit - payeParTresor;
      if (nonFinance > 0) {
        stats.dette += nonFinance;
      }
    } else {
      // Marché prête : la dette augmente du déficit, le Trésor reste stable.
      stats.dette += deficit;
    }
  } else {
    // Excédent : remplir le Trésor jusqu'au plafond, puis rembourser la dette.
    const capaciteTresor = Math.max(reservesMax - stats.tresor, 0);
    const remplissage = Math.min(solde, capaciteTresor);
    stats.tresor += remplissage;
    const reste = solde - remplissage;
    if (reste > 0 && stats.dette > 0) {
      const remboursement = Math.min(reste, stats.dette);
      stats.dette -= remboursement;
    }
  }

  // 2. Croissance (problème 3, règle 20) : la trajectoire FMI est l'ancre
  //    SANS ACTION. Les décisions du joueur (dépenses, impôts) créent des
  //    écarts via les multiplicateurs budgétaires (réponses IIR qui se
  //    dissipent en ~5 ans), complétés par les autres écarts (infrastructures,
  //    stabilité, corruption, inflation forte, dette nouvelle).
  const freinInflation = Math.min(
    Math.max(stats.inflation - CROISSANCE_SEUIL_INFLATION, 0) * CROISSANCE_EFFET_INFLATION,
    CROISSANCE_EFFET_INFLATION_MAX,
  );
  // Frein relatif : ce qui compte, c'est la dette en PLUS de celle de départ du pays.
  const freinDette = Math.max(dettePourcentPibAvant - reperes.dettePourcent, 0) * CROISSANCE_EFFET_DETTE;
  // Multiplicateurs budgétaires propres au groupe du pays (recherche_economique).
  const groupe = GROUPES_ECONOMIQUES[paysId];
  const multDepenses = groupe?.multiplicateurDepenses ?? 0.5;
  const multImpots = groupe?.multiplicateurRecettes ?? 0.25;
  const deltaDepenses = fiscale.depensesPubliquesPourcentPib - reperes.depensesPubliques;
  // Facteur de récession : les multiplicateurs sont plus forts quand la
  // croissance est en dessous de la trajectoire (jusqu'à ×1,7).
  const recessionFactor =
    1 + RECESSION_EFFET_MAX * borne((croissanceTraj - stats.croissance) / RECESSION_SEUIL, 0, 1);
  // Réponses IIR : elles suivent la variation budgétaire actuelle et
  // décroissent en ~5 ans après la fin du choc.
  stats.reponseDepensesBudget =
    stats.reponseDepensesBudget * BUDGET_DECROISSANCE +
    (1 - BUDGET_DECROISSANCE) * multDepenses * deltaDepenses * recessionFactor;
  stats.reponseImpotsBudget =
    stats.reponseImpotsBudget * BUDGET_DECROISSANCE +
    (1 - BUDGET_DECROISSANCE) * (-multImpots) * deltaImpots * recessionFactor;
  const cibleCroissance =
    croissanceTraj +
    stats.reponseDepensesBudget +
    stats.reponseImpotsBudget +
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

  // 4. Inflation (problème 0bis, règle 20) : suit la trajectoire FMI SANS
  //    ACTION. Les décisions du joueur (déficit supplémentaire) créent un
  //    écart : seul le DEUXIÈME déficit (au-dessus du déficit de départ)
  //     fait monter l'inflation (le déficit de base est déjà dans la trajectoire).
  const deficitAnnuelActuel = Math.max(-solde / pibNominal, 0) * 12 * 100;
  const deficitDepart = Math.max(-economie.solde_budget_pourcent_pib, 0);
  const cibleInflation =
    inflationTraj +
    Math.min(
      (deficitAnnuelActuel - deficitDepart) * INFLATION_EFFET_DEFICIT,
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

  // 5. Chômage (problème 3, loi d'Okun) : la variation du chômage ≈
  //    coefficient × écart de croissance (réel − trajectoire FMI), avec un
  //    petit délai (convergence). Ancré sur le chômage structurel du pays.
  const coefficientOkun = groupe?.coefficientOkun ?? -0.3;
  const ecartCroissance = stats.croissance - croissanceTraj;
  const variationOkun = (coefficientOkun * ecartCroissance * CHOMAGE_OKUN_ECART) / 12;
  const variationChomage =
    variationOkun +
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
