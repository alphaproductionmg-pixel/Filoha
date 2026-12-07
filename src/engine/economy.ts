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
  BUDGET_K_LENTE,
  BUDGET_K_RAPIDE,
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
  TRESOR_PART_PIB_INITIALE,
} from './constants';
import { arrondi, borne, bruit, variationLimitee } from './helpers';
import {
  TRAJECTOIRES_FMI,
  TRAJECTOIRES_BUDGET_FMI,
  GROUPES_ECONOMIQUES,
} from '../data/recherche_economique';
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
 * Interpole une série budgétaire FMI (Record<année → valeur) à une année
 * donnée (peut être fractionnaire). Linéaire par morceaux ; avant la première
 * année et après la dernière, la valeur de l'extrémité est conservée (règle 20 :
 * la trajectoire est l'ancre « sans action », les décisions du joueur créent
 * des écarts).
 */
function interpolerSerie(serie: Record<number, number>, annee: number): number {
  const annees = Object.keys(serie)
    .map((k) => Number(k))
    .sort((a, b) => a - b);
  const valeurs = annees.map((y) => serie[y]);
  if (annee <= annees[0]) return valeurs[0];
  if (annee >= annees[annees.length - 1]) return valeurs[annees.length - 1];
  for (let i = 0; i < annees.length - 1; i++) {
    if (annee >= annees[i] && annee <= annees[i + 1]) {
      const t = (annee - annees[i]) / (annees[i + 1] - annees[i]);
      return valeurs[i] + t * (valeurs[i + 1] - valeurs[i]);
    }
  }
  return valeurs[annees.length - 1];
}

/**
 * Taux d'intérêt MARCHÉ (taux du moment) : taux implicite NET de la
 * TRAJECTOIRE FMI du mois (tableau C) + primes. Les primes ne sont comptées
 * qu'en ÉCART par rapport à la trajectoire « sans action » (règle 20) :
 *
 * - Prime de dette : la dette au-dessus de la DETTE FMI du mois (tableau B)
 *   crée une prime. Une dette qui suit le FMI ne fait pas baisser la prime
 *  (mesurée par rapport à la dette de départ auparavant, ce qui faussait
 *  l'Égypte). Le taux de base (tableau C) contient déjà le risque du pays.
 * - Prime d'inflation : écart entre l'inflation actuelle et la trajectoire
 *  FMI du mois. La baisse d'inflation fait partie de la trajectoire « sans
 *  action » : elle ne doit pas faire baisser le taux.
 *
 * Ce taux s'applique aux intérêts payés par l'État (intérêts NETS, cohérents
 * avec le solde global du FMI). Le taux effectif sur le stock converge
 * progressivement vers ce taux pour le rapport (voir majEconomie). Le taux
 * ne descend jamais sous 0.
 */
export function tauxInteretMarche(
  tauxBaseTraj: number,
  dettePourcentPib: number,
  detteFmiTraj: number,
  inflation: number,
  inflationTraj: number,
): number {
  const excesActuel = borne(
    (dettePourcentPib - detteFmiTraj) / TAUX_INTERET_MONTANT,
    0,
    1,
  );
  const variationInflation = inflation - inflationTraj;
  const taux =
    tauxBaseTraj +
    excesActuel * TAUX_INTERET_EFFET_MAX +
    variationInflation * TRANSMISSION_INFLATION;
  return Math.max(taux, 0);
}

/**
 * Recettes publiques en % du PIB après une variation d'impôts par rapport au
 * départ (problème 2, règle 20). On part du RÉEL (base = recettes de départ,
 * données FMI) ; la variation du joueur s'ajoute selon son efficacité.
 *
 * - Baisser les impôts fait TOUJOURS baisser les recettes (pas de plafond en
 *   dessous).
 * - PLAFOND DE JEU (problème 3) : l'efficacité d'une HAUSSE diminue
 *   progressivement et est nulle vers recettes de départ + 10 points de PIB.
 *   C'est un CHOIX DE JEU, sans source exacte (l'ancien `recettes_fiscales_max_pib`
 *   était parfois en dessous des recettes réelles de départ et étouffait la
 *   hausse — voir `a_verifier.md`). room = 10 points de PIB : rendement
 *   décroissant, pas de mur brutal.
 * - L'efficacité d'une variation est réduite par le secteur informel et la
 *   corruption : le joueur récupère moins d'une hausse d'impôts dans un pays
 *   très informel (Madagascar) que dans un pays structuré (France).
 */
export const RECETTES_PLAFOND_JEU = 10;
export function recettesPourcentPib(
  recettesDepart: number,
  deltaImpots: number,
  efficacite: number,
): number {
  if (deltaImpots >= 0) {
    // Hausse : rendement décroissant vers le plafond de jeu (recettesDepart
    // + 10 pts PIB). room = marge disponible jusqu'à ce plafond.
    const room = RECETTES_PLAFOND_JEU;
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

  // Trajectoires FMI (problème 1 & 2, règle 20) : ancres SANS ACTION de l'inflation,
  // de la croissance et du BUDGET. Les décisions du joueur et les événements
  // créent des écarts par rapport à ces trajectoires ; les formules ne calculent
  // que les VARIATIONS.
  const traj = TRAJECTOIRES_FMI[paysId];
  const budg = TRAJECTOIRES_BUDGET_FMI[paysId];
  const inflationTraj = traj ? interpolerTrajectoire(traj.inflation, annee) : reperes.inflation;
  const croissanceTraj = traj
    ? interpolerTrajectoire(traj.croissance, annee)
    : reperes.croissancePotentielle;
  // Dette FMI du mois (tableau B) : référence de la dette « sans action »
  // (pour la crise marché et la dette de l'année suivante).
  const detteFmiTraj = budg
    ? interpolerSerie(budg.dette, annee)
    : (stats.dette / pibNominal) * 100;

  // 1. Finances du mois : recettes, dépenses (ministères + intérêts), trésor, dette.
  //
  // Taux d'intérêt EFFECTIF : converge progressivement vers le taux du marché.
  // Chaque année, la part de dette arrivant à échéance (1 ÷ durée moyenne) est
  // réempruntée au taux du moment (taux de base FMI + primes). Le taux effectif
  // est la moyenne pondérée du stock existant (ancien taux) et du nouvel
  // emprunt (taux du moment). La convergence mensuelle utilise
  // 1 ÷ (durée × 12) : une durée de 10 ans → ~0,8 % du stock réemprunté chaque mois.
  // Taux du marché : base = taux implicite NET FMI du mois (tableau C) ; prime
  // de dette mesurée vs la DETTE FMI du mois (tableau B) ; prime d'inflation
  // vs la trajectoire FMI du mois (problème 4).
  const tauxBaseTraj = budg ? interpolerSerie(budg.tauxInteret, annee) : reperes.tauxInteretDepart;
  const tauxMarche = tauxInteretMarche(
    tauxBaseTraj,
    dettePourcentPibAvant,
    detteFmiTraj,
    stats.inflation,
    inflationTraj,
  );
  const fractionRefiMensuelle = 1 / (reperes.dureeMoyenneDette * 12);
  const tauxInteretEfficace =
    stats.tauxInteretEfficace * (1 - fractionRefiMensuelle) + tauxMarche * fractionRefiMensuelle;
  // Mettre à jour le taux effectif pour le mois suivant.
  stats.tauxInteretEfficace = tauxInteretEfficace;

  // Recettes (problème 1, règle 20) : base SANS ACTION = recettes FMI du mois
  // (tableau A). La variation d'impôts du joueur s'ajoute selon son efficacité
  // (informel + corruption). Baisser les impôts fait toujours baisser les
  // recettes ; le plafond de jeu (base + 10 pts) limite seulement les hausses
  // (rendement décroissant). La base FMI est une référence, pas une décision :
  // les multiplicateurs ne réagissent qu'à la décision du joueur.
  const deltaImpots = fiscale.tauxImpots - reperes.tauxImpots;
  const efficaciteImpots =
    (1 - economie.part_informel / INFORMEL_DIVISEUR) * (1 - stats.corruption / 200);
  const recettesBasePourcent = budg ? interpolerSerie(budg.recettes, annee) : reperes.recettesPourcent;
  const recettesPourcent = Math.min(
    recettesBasePourcent + deltaImpots * efficaciteImpots,
    recettesBasePourcent + 10,
  );
  const recettes = recettesMensuelles(pibNominal, recettesPourcent);
  // Intérêts : calculés sur le taux EFFECTIF (progressif). Un plafond très
  // élevé évite seulement les valeurs absurdes (étape 03C, point 2). Intérêts
  // NETS (payés − reçus), cohérents avec le solde global du FMI (tableau B).
  const interets = Math.min(
    (stats.dette * tauxInteretEfficace) / 100 / 12,
    (pibNominal * CHARGE_INTERETS_MAX_PIB) / 100 / 12,
  );
  // Dépenses (problème 1, règle 20) : base SANS ACTION hors intérêts =
  // recettes FMI − solde primaire FMI du mois (tableau A : la trajectoire du
  // FMI détermine les dépenses si le joueur n'agit pas). La décision du
  // joueur (variation des dépenses publiques par rapport au départ) s'ajoute
  // selon son efficacité. Les intérêts sont calculés par le moteur (hors base).
  const deltaDepenses = fiscale.depensesPubliquesPourcentPib - reperes.depensesPubliques;
  const efficaciteDepenses =
    (1 - economie.part_informel / INFORMEL_DIVISEUR) * (1 - stats.corruption / 200);
  const depensesBasePourcent = budg
    ? interpolerSerie(budg.recettes, annee) - interpolerSerie(budg.soldePrimaire, annee)
    : reperes.recettesPourcent - reperes.depensesPubliques;
  const depensesBase = (pibNominal * depensesBasePourcent) / 100 / 12;
  // Décision du joueur : la variation se mesure à la décision, pas au
  // changement de base (règle 20).
  const budgetMinisteres = depensesBase + (deltaDepenses * efficaciteDepenses * pibNominal) / 100 / 12;
  const depenses = budgetMinisteres + interets;
  const solde = recettes - depenses;

  // Dette en devises (problème 2, étape 03C point 2d) : en monnaie locale,
  // cette part grandit avec la DÉPRÉCIATION (inflation du pays − inflation
  // USA, si positif). La dette locale n'est PAS indexée sur l'inflation.
  // La dette TOTALE = dette locale + dette en devises, à chaque mois
  // (problème 2a). Le déficit s'ajoute à la dette locale (emprunt local) ;
  // le remboursement d'un excédent réduit les deux au prorata.
  let detteLocale = stats.dette - stats.detteDevises;
  const DetteDevisesAvant = stats.detteDevises;
  const depreciation = Math.max(stats.inflation - INFLATION_USA_REFERENCE, 0) / 100 / 12;
  stats.detteDevises = DetteDevisesAvant * (1 + depreciation);

  // Dette et trésor (problème 0, règle 20) :
  // - Le déficit est financé par EMPRUNT dès le mois 1 : la dette locale
  //   augmente du montant du déficit, le Trésor reste stable (réserve).
  // - La crise des marchés ne se déclenche PLUS dès le départ (problème 0a) :
  //   elle se produit quand la dette des MARCHÉS (hors dette concessionnelle,
  //   problème 0b) dépasse tolérance × CRISE_MARCHES_MULTIPLICATEUR ET a
  //   augmenté de plus de CRISE_MARCHES_SEUIL_DETTE points depuis le départ.
  //   Le déficit non financé est alors pris sur le Trésor (signal d'alerte).
  // - Double-comptage corrigé (problème 0c) : seule la partie du déficit NON
  //   payée par le Trésor s'ajoute à la dette.
  // - Un excédent remplit le Trésor jusqu'à son niveau de départ (problème 5 :
  //   plafond = 5 % du PIB, valeur de jeu), puis rembourse la dette.
  const reservesMax = pibNominal * TRESOR_PART_PIB_INITIALE;
  const partConcessionnelle = (economie.part_dette_concessionnelle ?? 0) / 100;
  const detteMarchesAvant = dettePourcentPibAvant * (1 - partConcessionnelle);
  // Crise des marchés : référence = la DETTE FMI du mois (tableau B). Une
  // dette qui suit le FMI ne déclenche pas la crise (problème 0a) ; la crise
  // se produit quand la dette simulée dépasse la trajectoire « sans action ».
  const detteFmiTrajMarches = detteFmiTraj * (1 - partConcessionnelle);
  const criseMarches =
    detteMarchesAvant > economie.tolerance_dette_marches * CRISE_MARCHES_MULTIPLICATEUR &&
    detteMarchesAvant - detteFmiTrajMarches > CRISE_MARCHES_SEUIL_DETTE;

  if (solde < 0) {
    // Déficit : financé par emprunt (marchés prêtent) ou pris sur le Trésor
    // (crise des marchés). Le déficit s'ajoute à la dette LOCALE.
    const deficit = -solde;
    if (criseMarches) {
      // Marché ne prête plus : le déficit est pris sur le Trésor.
      const payeParTresor = Math.min(stats.tresor, deficit);
      stats.tresor -= payeParTresor;
      // Seule la partie NON payée par le Trésor s'ajoute à la dette locale
      // (crise de paiement : emprunt forcé ou arriérés). Pas de double-comptage.
      const nonFinance = deficit - payeParTresor;
      if (nonFinance > 0) {
        detteLocale += nonFinance;
      }
    } else {
      // Marché prête : la dette locale augmente du déficit, le Trésor reste stable.
      detteLocale += deficit;
    }
  } else {
    // Excédent : remplir le Trésor jusqu'à son niveau de départ, puis
    // rembourser la dette (locale + devises) au prorata.
    const capaciteTresor = Math.max(reservesMax - stats.tresor, 0);
    const remplissage = Math.min(solde, capaciteTresor);
    stats.tresor += remplissage;
    const reste = solde - remplissage;
    if (reste > 0 && stats.dette > 0) {
      const detTotale = detteLocale + stats.detteDevises;
      const remboursement = Math.min(reste, detTotale);
      const facteur = 1 - remboursement / detTotale;
      detteLocale = Math.max(detteLocale * facteur, 0);
      stats.detteDevises = Math.max(stats.detteDevises * facteur, 0);
    }
  }
  // Dette totale = dette locale + dette en devises (problème 2a).
  stats.dette = detteLocale + stats.detteDevises;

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
  // Facteur de récession (problème 4) : Auerbach–Gorodnichenko. Il ne se
  // déclenche QUE quand la croissance est SOU la trajectoire FMI du mois
  // (décision du joueur ou événement). Une trajectoire FMI négative (OPEP+
  // Arabie saoudite) ne le déclenche pas : il ne s'agit pas d'une décision.
  const recessionFactor =
    stats.croissance < croissanceTraj
      ? 1 + RECESSION_EFFET_MAX * borne((croissanceTraj - stats.croissance) / RECESSION_SEUIL, 0, 1)
      : 1;
  // Problème 1 — MULTIPLICATEUR SUR LE NIVEAU, pas sur le taux (FMI
  // TNM/14/04 : l'effet sur la production disparaît en ~5 ans). Le choc
  // crée un ÉCART DE NIVEAU du PIB : deux composantes (rapide + lente)
  // convergent vers le même choc ; l'écart = rapide − lente remonte puis
  // redescend vers 0. La croissance additionnelle = dérivée de l'écart.
  const facteurEffetMax = 1.1; // l'effet maximal arrive la 2e année (+10 %)
  const chocDep = multDepenses * deltaDepenses * recessionFactor * facteurEffetMax;
  const chocImp = -multImpots * deltaImpots * recessionFactor * facteurEffetMax;
  // Composante rapide : converge vite vers le choc.
  stats.reponseDepensesBudget += (chocDep - stats.reponseDepensesBudget) * BUDGET_K_RAPIDE;
  stats.reponseImpotsBudget += (chocImp - stats.reponseImpotsBudget) * BUDGET_K_RAPIDE;
  // Composante lente : converge lentement vers le même choc (dissipation).
  stats.reponseDepensesLente += (chocDep - stats.reponseDepensesLente) * BUDGET_K_LENTE;
  stats.reponseImpotsLente += (chocImp - stats.reponseImpotsLente) * BUDGET_K_LENTE;
  // Écart de niveau du PIB (points de PIB) et croissance additionnelle
  // (dérivée de l'écart : plus forte au début, légèrement négative quand
  // l'écart redescend vers 0).
  const croissanceAddDep =
    (chocDep - stats.reponseDepensesBudget) * BUDGET_K_RAPIDE -
    (chocDep - stats.reponseDepensesLente) * BUDGET_K_LENTE;
  const croissanceAddImp =
    (chocImp - stats.reponseImpotsBudget) * BUDGET_K_RAPIDE -
    (chocImp - stats.reponseImpotsLente) * BUDGET_K_LENTE;
  const cibleCroissance =
    croissanceTraj +
    croissanceAddDep +
    croissanceAddImp +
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

  // 5. Chômage (problème 1b, loi d'Okun) : le chômage suit l'ÉCART DE
  //    NIVEAU du PIB (écart de niveau = rapide − lente). Il baisse quand
  //    le PIB est au-dessus de la trajectoire, et revient vers son niveau
  //    structurel quand l'effet du multiplicateur s'efface (l'écart de
  //    niveau redescend vers 0). Ancré sur le chômage structurel du pays.
  const coefficientOkun = groupe?.coefficientOkun ?? -0.3;
  const ecartNiveauDep = stats.reponseDepensesBudget - stats.reponseDepensesLente;
  const ecartNiveauImp = stats.reponseImpotsBudget - stats.reponseImpotsLente;
  const ecartNiveau = (ecartNiveauDep + ecartNiveauImp) * CHOMAGE_OKUN_ECART;
  const cibleChomage = economie.chomage_structurel + coefficientOkun * ecartNiveau;
  const variationChomage =
    (cibleChomage - stats.chomage) * CHOMAGE_CONVERGENCE +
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
