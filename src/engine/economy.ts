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
 * - Dette totale = dette locale + dette en devises, recalculée chaque mois
 *    (audit défaut 2).
 *
 * Croissance (audit défaut 1) : les décisions budgétaires créent un écart de
 * NIVEAU du PIB qui s'efface en ~5 ans (FMI TNM/14/04), jamais un écart de
 * taux de croissance permanent.
 */

import {
  BORNES,
  BUDGET_ECHELLE_ECART,
  BUDGET_VITESSE_AJUSTEMENT,
  BUDGET_VITESSE_IMPULSION,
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
  MARGE_HAUSSE_RECETTES_PIB,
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
export function interpolerTrajectoire(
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
 * VARIATION de la prime de risque. Le taux implicite de départ contient déjà
 * l'inflation et le risque du pays : on ne les compte qu'une fois.
 *
 * Taux du moment = taux de départ
 *   + (excès de dette actuel − excès de dette de départ) × TAUX_INTERET_EFFET_MAX
 *   + (inflation actuelle − inflation de RÉFÉRENCE) × TRANSMISSION_INFLATION.
 *
 * L'inflation de référence est celle de la TRAJECTOIRE FMI du mois en cours
 * (audit défaut 4) : la baisse d'inflation prévue par le FMI fait partie de la
 * situation « sans action » et ne doit pas faire baisser le taux (sinon le taux
 * argentin tombait de 2,2 à 0,4 % en 10 ans). Seul l'écart d'inflation créé
 * par le joueur ou les événements change la prime.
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
  inflationReference: number,
): number {
  const excesActuel = borne(
    (dettePourcentPib - toleranceMarches) / TAUX_INTERET_MONTANT,
    0,
    1,
  );
  const variationExces = excesActuel - excesDepart;
  const variationInflation = inflation - inflationReference;
  const taux = tauxDepart + variationExces * TAUX_INTERET_EFFET_MAX + variationInflation * TRANSMISSION_INFLATION;
  return Math.max(taux, 0);
}

/**
 * Recettes publiques en % du PIB après une variation d'impôts par rapport au
 * départ (règle 20 : on part du RÉEL, base = recettes de départ FMI).
 *
 * - Baisser les impôts fait TOUJOURS baisser les recettes.
 * - Hausse (audit défaut 3) : le plafond se mesure À PARTIR DES RECETTES DE
 *   DÉPART (recettes de départ + `marge`, 10 points de PIB par défaut) : il ne
 *   peut jamais être en dessous. L'efficacité d'une hausse diminue
 *   progressivement : forte au début, de plus en plus faible, nulle vers
 *   départ + marge (rendement décroissant, fraude). CHOIX DE JEU, sans source
 *   exacte (docs/recherches/a_verifier.md).
 * - `efficacite` (0–1) : le secteur informel et la corruption réduisent ce
 *   que l'État récupère réellement d'une variation (Madagascar < France).
 */
export function recettesPourcentPib(
  recettesDepart: number,
  deltaImpots: number,
  efficacite: number,
  marge: number = MARGE_HAUSSE_RECETTES_PIB,
): number {
  if (deltaImpots >= 0) {
    // Hausse : rendement décroissant, plafond = départ + marge (jamais en dessous du départ).
    const room = Math.max(marge, 0.1);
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
  // PIB NOMINAL du mois : la valeur stockée (indexée chaque mois sur la
  // croissance réelle + inflation). Les finances publiques (recettes, dette,
  // ratios) se calculent sur le PIB nominal ; le PIB réel (stats.pib) reste la
  // référence de l'économie (étape 03C).
  const pibNominal = stats.pibNominal;

  // Dette totale = dette locale + dette en devises (audit défaut 2). La dette
  // totale peut avoir été modifiée de l'extérieur (effet différé, événement) :
  // la dette locale est alors la différence, pour que l'égalité reste vraie.
  stats.detteLocale = stats.dette - stats.detteDevises;

  const dettePourcentPibAvant = (stats.dette / pibNominal) * 100;

  // Trajectoires FMI (règle 20) : ancres de l'inflation et de la croissance
  // SANS ACTION. Les décisions du joueur et les événements créent des écarts
  // par rapport à ces trajectoires.
  const traj = TRAJECTOIRES_FMI[paysId];
  const inflationTraj = traj ? interpolerTrajectoire(traj.inflation, annee) : reperes.inflation;
  const croissanceTraj = traj
    ? interpolerTrajectoire(traj.croissance, annee)
    : reperes.croissancePotentielle;

  // 1. Finances du mois : recettes, dépenses (ministères + intérêts), trésor, dette.
  //
  // Taux d'intérêt EFFECTIF : converge progressivement vers le taux du marché.
  // Chaque année, la part de dette arrivant à échéance (1 ÷ durée moyenne) est
  // réempruntée au taux du moment. La prime d'inflation se mesure par rapport
  // à la trajectoire FMI du mois (audit défaut 4).
  const tauxMarche = tauxInteretMarche(
    reperes.tauxInteretDepart,
    reperes.excesDetreDepart,
    dettePourcentPibAvant,
    economie.tolerance_dette_marches,
    stats.inflation,
    inflationTraj,
  );
  const fractionRefiMensuelle = 1 / (reperes.dureeMoyenneDette * 12);
  const tauxInteretEfficace =
    stats.tauxInteretEfficace * (1 - fractionRefiMensuelle) + tauxMarche * fractionRefiMensuelle;
  stats.tauxInteretEfficace = tauxInteretEfficace;

  // Recettes (règle 20) : on part du RÉEL (recettes de départ, FMI) ; la
  // variation d'impôts du joueur s'ajoute selon son efficacité (informel +
  // corruption). Le plafond des hausses = recettes de départ + 10 points
  // (choix de jeu, audit défaut 3).
  const deltaImpots = fiscale.tauxImpots - reperes.tauxImpots;
  const efficaciteImpots =
    (1 - economie.part_informel / INFORMEL_DIVISEUR) * (1 - stats.corruption / 200);
  const recettesPourcent = recettesPourcentPib(reperes.recettesPourcent, deltaImpots, efficaciteImpots);
  const recettes = recettesMensuelles(pibNominal, recettesPourcent);
  // Intérêts : calculés sur le taux EFFECTIF (progressif). Un plafond très
  // élevé évite seulement les valeurs absurdes.
  const interets = Math.min(
    (stats.dette * tauxInteretEfficace) / 100 / 12,
    (pibNominal * CHARGE_INTERETS_MAX_PIB) / 100 / 12,
  );
  // La somme des budgets des ministères (définie en détail à l'étape 05).
  const budgetMinisteres = (pibNominal * fiscale.depensesPubliquesPourcentPib) / 100 / 12;
  const depenses = budgetMinisteres + interets;
  const solde = recettes - depenses;

  // Dette en devises : en monnaie locale, cette part grandit avec la
  // DÉPRÉCIATION (inflation du pays − inflation USA, si positif). La dette
  // locale n'est pas indexée sur l'inflation.
  const depreciation = Math.max(stats.inflation - INFLATION_USA_REFERENCE, 0) / 100 / 12;
  stats.detteDevises = stats.detteDevises * (1 + depreciation);

  // Dette et trésor :
  // - Le déficit est financé par EMPRUNT dès le mois 1 : il s'ajoute à la
  //   dette LOCALE, le Trésor reste stable (réserve de trésorerie).
  // - Crise des marchés : quand la dette des MARCHÉS (hors concessionnelle)
  //   dépasse tolérance × CRISE_MARCHES_MULTIPLICATEUR ET a augmenté de plus
  //   de CRISE_MARCHES_SEUIL_DETTE points depuis le départ, le déficit est
  //   pris sur le Trésor ; seule la partie non payée s'ajoute à la dette.
  // - Un excédent remplit le Trésor jusqu'à son niveau de départ (5 % du PIB,
  //   audit défaut 5), puis rembourse la dette locale et la dette en devises
  //   AU PRORATA (audit défaut 2).
  const reservesMax = pibNominal * TRESOR_PART_PIB_MAX;
  const partConcessionnelle = (economie.part_dette_concessionnelle ?? 0) / 100;
  const detteMarchesAvant = dettePourcentPibAvant * (1 - partConcessionnelle);
  const detteMarchesDepart = reperes.dettePourcent * (1 - partConcessionnelle);
  const criseMarches =
    detteMarchesAvant > economie.tolerance_dette_marches * CRISE_MARCHES_MULTIPLICATEUR &&
    detteMarchesAvant - detteMarchesDepart > CRISE_MARCHES_SEUIL_DETTE;

  if (solde < 0) {
    const deficit = -solde;
    if (criseMarches) {
      // Les marchés ne prêtent plus : le déficit est pris sur le Trésor.
      const payeParTresor = Math.min(stats.tresor, deficit);
      stats.tresor -= payeParTresor;
      // Seule la partie NON payée par le Trésor s'ajoute à la dette (pas de double-comptage).
      const nonFinance = deficit - payeParTresor;
      if (nonFinance > 0) stats.detteLocale += nonFinance;
    } else {
      // Les marchés prêtent : la dette locale augmente du déficit.
      stats.detteLocale += deficit;
    }
  } else {
    // Excédent : remplir le Trésor jusqu'au plafond, puis rembourser la dette.
    const capaciteTresor = Math.max(reservesMax - stats.tresor, 0);
    const remplissage = Math.min(solde, capaciteTresor);
    stats.tresor += remplissage;
    const reste = solde - remplissage;
    const detteTotale = stats.detteLocale + stats.detteDevises;
    if (reste > 0 && detteTotale > 0) {
      const remboursement = Math.min(reste, detteTotale);
      const partDevises = stats.detteDevises / detteTotale;
      stats.detteDevises -= remboursement * partDevises;
      stats.detteLocale -= remboursement * (1 - partDevises);
    }
  }
  // Un Trésor au-dessus du plafond (PIB en baisse, effet différé) rembourse aussi la dette.
  if (stats.tresor > reservesMax) {
    const surplus = stats.tresor - reservesMax;
    const detteTotale = stats.detteLocale + stats.detteDevises;
    const remboursement = Math.min(surplus, Math.max(detteTotale, 0));
    if (remboursement > 0) {
      const partDevises = stats.detteDevises / detteTotale;
      stats.detteDevises -= remboursement * partDevises;
      stats.detteLocale -= remboursement * (1 - partDevises);
      stats.tresor -= remboursement;
    }
  }
  // Dette totale = dette locale + dette en devises, à chaque mois (audit défaut 2).
  stats.dette = stats.detteLocale + stats.detteDevises;

  // 2. Croissance HORS budget : trajectoire FMI (ancre sans action) + effets
  //    structurels (infrastructures, éducation, stabilité, corruption) −
  //    freins (inflation forte, dette nouvelle) + bruit.
  const freinInflation = Math.min(
    Math.max(stats.inflation - CROISSANCE_SEUIL_INFLATION, 0) * CROISSANCE_EFFET_INFLATION,
    CROISSANCE_EFFET_INFLATION_MAX,
  );
  // Frein relatif : ce qui compte, c'est la dette en PLUS de celle de départ du pays.
  const freinDette = Math.max(dettePourcentPibAvant - reperes.dettePourcent, 0) * CROISSANCE_EFFET_DETTE;
  const cibleCroissance =
    croissanceTraj +
    (stats.infrastructures - reperes.infrastructures) * CROISSANCE_EFFET_INFRASTRUCTURES +
    (stats.education - reperes.education) * CROISSANCE_EFFET_EDUCATION +
    (stats.stabilite - reperes.stabilite) * CROISSANCE_EFFET_STABILITE -
    (stats.corruption - reperes.corruption) * CROISSANCE_EFFET_CORRUPTION -
    freinInflation -
    freinDette +
    bruit(gen, CROISSANCE_BRUIT);
  stats.croissanceHorsBudget = borne(
    stats.croissanceHorsBudget +
      variationLimitee(
        (cibleCroissance - stats.croissanceHorsBudget) * CROISSANCE_CONVERGENCE,
        CROISSANCE_VARIATION_MAX,
      ),
    BORNES.croissance.min,
    BORNES.croissance.max,
  );

  // 3. Effet des décisions budgétaires sur le NIVEAU du PIB (audit défaut 1,
  //    FMI Batini et al. 2014, TNM/14/04). Le multiplicateur s'applique au
  //    NIVEAU du PIB, jamais au taux de croissance :
  //    - impulsion visée = multiplicateur × variation (en % du PIB) ;
  //    - elle arrive dans l'économie en ~1 an (deux étapes de montée) ;
  //    - l'ajustement de l'économie l'efface en ~5 ans, même si la mesure est
  //      maintenue ;
  //    - écart de niveau = BUDGET_ECHELLE_ECART × (impulsion − ajustement).
  //    Les recettes comptent pour la variation RÉELLEMENT collectée (une hausse
  //    d'impôts qui ne rapporte rien ne freine pas l'économie comme une vraie).
  const groupe = GROUPES_ECONOMIQUES[paysId];
  const multDepenses = groupe?.multiplicateurDepenses ?? 0.5;
  const multRecettes = groupe?.multiplicateurRecettes ?? 0.25;
  const deltaDepenses = fiscale.depensesPubliquesPourcentPib - reperes.depensesPubliques;
  const deltaRecettes = recettesPourcent - reperes.recettesPourcent;
  // Facteur de récession : multiplicateurs plus forts quand l'économie est
  // sous sa trajectoire (jusqu'à ×1,7, Auerbach et Gorodnichenko 2012). Mesuré
  // HORS effet budgétaire, pour que la mesure ne s'amplifie pas elle-même.
  const facteurRecession =
    1 + RECESSION_EFFET_MAX * borne((croissanceTraj - stats.croissanceHorsBudget) / RECESSION_SEUIL, 0, 1);
  const impulsionVisee = (multDepenses * deltaDepenses - multRecettes * deltaRecettes) * facteurRecession;
  stats.impulsionBudgetMontee += (impulsionVisee - stats.impulsionBudgetMontee) * BUDGET_VITESSE_IMPULSION;
  stats.impulsionBudget += (stats.impulsionBudgetMontee - stats.impulsionBudget) * BUDGET_VITESSE_IMPULSION;
  stats.ajustementBudget += (stats.impulsionBudget - stats.ajustementBudget) * BUDGET_VITESSE_AJUSTEMENT;
  const ecartAvant = stats.ecartPibBudget;
  const ecartApres = BUDGET_ECHELLE_ECART * (stats.impulsionBudget - stats.ajustementBudget);
  stats.ecartPibBudget = ecartApres;
  // Variation du niveau due au budget ce mois-ci (rapport des niveaux).
  const rapportEcart = Math.max((1 + ecartApres / 100) / (1 + ecartAvant / 100), 0.5);

  // 4. PIB réel : croissance hors budget + variation de l'écart de niveau.
  //    Croissance de l'année = trajectoire + variation de l'écart : plus forte
  //    au début, légèrement plus faible quand l'effet s'efface.
  const pibAvant = stats.pib;
  stats.pib = Math.max(stats.pib * Math.exp(stats.croissanceHorsBudget / 1200) * rapportEcart, 0.001);
  stats.croissance = borne(
    stats.croissanceHorsBudget + 1200 * Math.log(rapportEcart),
    BORNES.croissance.min,
    BORNES.croissance.max,
  );

  // 5. Inflation : suit la trajectoire FMI SANS ACTION. Seul le déficit
  //    SUPPLÉMENTAIRE (au-dessus du déficit de départ) fait monter l'inflation.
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

  // 6. Chômage (loi d'Okun, Ball et al. 2017) :
  //    - partie budgétaire : le chômage suit l'ÉCART DE NIVEAU du PIB dû au
  //      budget (chômage = base + coefficient × écart). Il revient donc vers sa
  //      trajectoire quand l'effet s'efface (audit défaut 1b) ;
  //    - partie hors budget : variation ≈ coefficient × écart de croissance
  //      (croissance hors budget − trajectoire FMI) ;
  //    - la base (hors effet budgétaire) revient vers le chômage structurel.
  const coefficientOkun = groupe?.coefficientOkun ?? -0.3;
  const chomageBudgetAvant = coefficientOkun * ecartAvant;
  const chomageBudgetApres = coefficientOkun * ecartApres;
  const chomageBase = stats.chomage - chomageBudgetAvant;
  const ecartCroissanceHorsBudget = stats.croissanceHorsBudget - croissanceTraj;
  const variationOkun = (coefficientOkun * ecartCroissanceHorsBudget * CHOMAGE_OKUN_ECART) / 12;
  const variationChomage =
    (chomageBudgetApres - chomageBudgetAvant) +
    variationOkun +
    (economie.chomage_structurel - chomageBase) * CHOMAGE_CONVERGENCE +
    (CHOMAGE_CROISSANCE_REPERE - Math.max(stats.croissanceHorsBudget, 0)) * CHOMAGE_EFFET_CROISSANCE +
    bruit(gen, 0.05);
  stats.chomage = borne(
    stats.chomage + variationLimitee(variationChomage, CHOMAGE_VARIATION_MAX),
    BORNES.chomage.min,
    BORNES.chomage.max,
  );

  // PIB NOMINAL : suit le PIB réel (même variation) et l'inflation. Il sert de
  // base aux ratios publics.
  const croissanceReelleMois = stats.pib / pibAvant;
  stats.pibNominal = Math.max(pibNominal * croissanceReelleMois * (1 + stats.inflation / 100 / 12), 0.001);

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
