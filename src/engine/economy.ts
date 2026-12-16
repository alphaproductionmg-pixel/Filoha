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
import {
  BUDGETS_FMI,
  DETTES_FMI,
  GROUPES_ECONOMIQUES,
  TAUX_INTERET_NETS_FMI,
  TRAJECTOIRES_FMI,
  type SerieAnnuelle,
} from '../data/recherche_economique';
import { RegistreCauses, enregistrerCauses, enregistrerConvergence } from './causes';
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
 * Valeur FMI de l'année civile `annee` pour une série de FLUX (recettes,
 * solde primaire, taux d'intérêt de l'année) — audit 03C, corrections 1 et 2.
 * Comme pour l'inflation et la croissance (trajectoires FMI), chaque mois de
 * l'année prend la valeur de l'année : la moyenne de l'année est donc
 * exactement le chiffre du FMI. Avant la première année : première valeur ;
 * après la dernière (2031) : la dernière valeur est gardée.
 */
export function valeurAnnuelleFmi(serie: SerieAnnuelle, annee: number): number {
  const i = Math.min(Math.max(Math.floor(annee) - serie.debut, 0), serie.valeurs.length - 1);
  return serie.valeurs[i];
}

/**
 * Valeur FMI d'une série de STOCKS (dette de FIN d'année) au temps `t`
 * (années fractionnaires, ex. 2026,5 = fin juin 2026) : ligne droite entre
 * deux fins d'année. Avant la première : première valeur ; après la dernière
 * (fin 2030) : la dernière valeur est gardée.
 */
export function interpolerStockFmi(serie: SerieAnnuelle, t: number): number {
  const position = t - (serie.debut + 1);
  if (position <= 0) return serie.valeurs[0];
  const dernier = serie.valeurs.length - 1;
  if (position >= dernier) return serie.valeurs[dernier];
  const i = Math.floor(position);
  return serie.valeurs[i] + (position - i) * (serie.valeurs[i + 1] - serie.valeurs[i]);
}

/**
 * Budget « sans action » du pays pour l'année (audit 03C, correction 1,
 * règle 20) : recettes et dépenses HORS intérêts prévues par le FMI, en % du
 * PIB. Dépenses hors intérêts = recettes − solde primaire. Ce changement de
 * base N'EST PAS une décision du joueur : les multiplicateurs, la loi d'Okun
 * et la popularité ne réagissent qu'aux décisions du joueur (variations
 * ajoutées à cette base). `null` si le pays n'a pas de trajectoire FMI.
 */
export function budgetSansAction(
  paysId: string,
  annee: number,
): { recettes: number; depensesHorsInterets: number } | null {
  const budget = BUDGETS_FMI[paysId];
  if (!budget) return null;
  const recettes = valeurAnnuelleFmi(budget.recettes, annee);
  const soldePrimaire = valeurAnnuelleFmi(budget.soldePrimaire, annee);
  return { recettes, depensesHorsInterets: recettes - soldePrimaire };
}

/**
 * Taux d'intérêt de BASE de l'année (audit 03C, correction 2a) : taux
 * implicite NET prévu par le FMI (intérêts nets ÷ dette de l'année
 * précédente). `null` si le pays n'a pas de données FMI.
 */
export function tauxInteretBase(paysId: string, annee: number): number | null {
  const serie = TAUX_INTERET_NETS_FMI[paysId];
  return serie ? valeurAnnuelleFmi(serie, annee) : null;
}

/**
 * Dette prévue par le FMI (% du PIB) au temps `t` (audit 03C, correction 2b) :
 * référence de la prime de risque. Une dette qui suit le FMI ne change pas la
 * prime. `null` si le pays n'a pas de données FMI.
 */
export function detteReferenceFmi(paysId: string, t: number): number | null {
  const serie = DETTES_FMI[paysId];
  return serie ? interpolerStockFmi(serie, t) : null;
}

/**
 * Taux d'intérêt MARCHÉ (taux des emprunts nouveaux) = taux de BASE +
 * primes (audit 03C, correction 2b). Le taux de base (taux net prévu par le
 * FMI pour l'année) contient déjà l'inflation et le risque prévus : on ne
 * compte que les ÉCARTS à la trajectoire du FMI.
 *
 * Taux du moment = taux de base
 *   + (excès de dette actuel − excès de la dette FMI de l'année) × TAUX_INTERET_EFFET_MAX
 *   + (inflation actuelle − inflation de la trajectoire FMI) × TRANSMISSION_INFLATION.
 *
 * L'excès de dette = part de la dette au-dessus de la tolérance des marchés
 * (0 à 1). Il est comparé à la dette PRÉVUE PAR LE FMI pour l'année (et non à
 * la dette de départ) : une dette qui suit le FMI ne fait ni monter ni baisser
 * la prime (sinon la prime de l'Égypte baissait à tort). Le taux ne descend
 * jamais sous 0.
 */
export function tauxInteretMarche(
  tauxBase: number,
  detteReferencePourcentPib: number,
  dettePourcentPib: number,
  toleranceMarches: number,
  inflation: number,
  inflationReference: number,
): number {
  return Math.max(
    tauxBase +
      primeRisqueMarche(detteReferencePourcentPib, dettePourcentPib, toleranceMarches, inflation, inflationReference),
    0,
  );
}

/** Excès de dette au-dessus de la tolérance des marchés (0 à 1). */
function excesDette(dettePourcentPib: number, toleranceMarches: number): number {
  return borne((dettePourcentPib - toleranceMarches) / TAUX_INTERET_MONTANT, 0, 1);
}

/**
 * Prime de risque du marché (points de %) par rapport à la trajectoire FMI :
 * dette au-dessus de la dette FMI de l'année, inflation au-dessus de la
 * trajectoire. Peut être négative (dette ou inflation plus basses que prévu).
 */
export function primeRisqueMarche(
  detteReferencePourcentPib: number,
  dettePourcentPib: number,
  toleranceMarches: number,
  inflation: number,
  inflationReference: number,
): number {
  const variationExces =
    excesDette(dettePourcentPib, toleranceMarches) - excesDette(detteReferencePourcentPib, toleranceMarches);
  return variationExces * TAUX_INTERET_EFFET_MAX + (inflation - inflationReference) * TRANSMISSION_INFLATION;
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
  mois: number = 1,
  registre: RegistreCauses = new RegistreCauses(),
  // Étape 05, plan §4c : chocs de prix de la TVA/accises (points d'inflation
  // annuelle). `chocPrixAvant` = part déjà incluse dans stats.inflation (mois
  // précédent) ; `chocPrixApres` = part à inclure ce mois-ci. 0 sans action.
  chocPrixAvant = 0,
  chocPrixApres = 0,
  // Étape 08 : facteur multiplicatif des recettes dû au ministre de
  // l'Économie et des Finances (plan §5 : recettes × (1 + (comp − 5,5) × 0,004)).
  // 1 = ministre neutre ou absent : non-régression parfaite (règle d'or 1).
  facteurRecettesMinistre = 1,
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
  // Année du mois précédent (taux de base du mois précédent, point 1).
  const anneeMoisPrecedent = mois === 1 ? annee - 1 : annee;

  // Budget et taux « SANS ACTION » (audit 03C, corrections 1 et 2) : valeurs
  // FMI de l'année (comme l'inflation). Les décisions du joueur s'ajoutent à
  // cette base comme des VARIATIONS (règle 20).
  const budgetBase = budgetSansAction(paysId, annee);
  const recettesBase = budgetBase?.recettes ?? reperes.recettesPourcent;
  const depensesBase = budgetBase?.depensesHorsInterets ?? reperes.depensesPubliques;
  const tauxBase = tauxInteretBase(paysId, annee) ?? reperes.tauxInteretDepart;
  const tauxBasePrecedent = tauxInteretBase(paysId, anneeMoisPrecedent) ?? reperes.tauxInteretDepart;
  // Dette FMI au début du mois (fin 2025 = départ ; ligne droite ensuite).
  const detteReference = detteReferenceFmi(paysId, annee + (mois - 1) / 12) ?? reperes.dettePourcent;

  // 1. Finances du mois : recettes, dépenses (ministères + intérêts), trésor, dette.
  //
  // Taux d'intérêt EFFECTIF (intérêts NETS, comme le solde global du FMI) =
  // taux de BASE du FMI pour le mois + PRIME effective (audit 03C,
  // correction 2). Le taux de base s'applique tout de suite (il décrit déjà
  // le taux moyen de toute la dette). La prime (dette au-dessus de la dette FMI
  // de l'année, inflation au-dessus de la trajectoire) passe progressivement :
  // chaque année, seule la part de dette arrivant à échéance (1 ÷ durée
  // moyenne) est réempruntée avec la prime du moment.
  const primeMarche = primeRisqueMarche(
    detteReference,
    dettePourcentPibAvant,
    economie.tolerance_dette_marches,
    stats.inflation,
    inflationTraj,
  );
  const fractionRefiMensuelle = 1 / (reperes.dureeMoyenneDette * 12);
  // Prime effective du mois précédent = taux effectif − taux de base précédent.
  const primeEffectiveAvant = stats.tauxInteretEfficace - tauxBasePrecedent;
  const primeEffective = primeEffectiveAvant * (1 - fractionRefiMensuelle) + primeMarche * fractionRefiMensuelle;
  const tauxInteretEfficace = Math.max(tauxBase + primeEffective, 0);
  stats.tauxInteretEfficace = tauxInteretEfficace;

  // Recettes (règle 20) : on part du RÉEL — recettes prévues par le FMI pour
  // le mois (audit 03C, correction 1) ; la variation d'impôts du joueur
  // s'ajoute selon son efficacité (informel + corruption). Le plafond des
  // hausses = recettes de base + 10 points (choix de jeu, audit défaut 3).
  const deltaImpots = fiscale.tauxImpots - reperes.tauxImpots;
  const efficaciteImpots =
    (1 - economie.part_informel / INFORMEL_DIVISEUR) * (1 - stats.corruption / 200);
  const recettesPourcent = recettesPourcentPib(recettesBase, deltaImpots, efficaciteImpots);
  // Étape 08 : le ministre de l'Économie et des Finances module le rendement
  // des impôts (plan §5). Avec un ministre neutre (compétence 5,5) : facteur 1
  // → non-régression parfaite. L'effet s'inscrit naturellement dans le solde
  // et les causes de la dette / du Trésor (causes calculées sur le solde réel).
  const recettes = recettesMensuelles(pibNominal, recettesPourcent) * facteurRecettesMinistre;
  // Intérêts : calculés sur le taux EFFECTIF (progressif). Un plafond très
  // élevé évite seulement les valeurs absurdes.
  const interets = Math.min(
    (stats.dette * tauxInteretEfficace) / 100 / 12,
    (pibNominal * CHARGE_INTERETS_MAX_PIB) / 100 / 12,
  );
  // Dépenses hors intérêts = base FMI du mois + VARIATION décidée par le
  // joueur (somme des budgets des ministères, détaillée à l'étape 05).
  const deltaDepenses = fiscale.depensesPubliquesPourcentPib - reperes.depensesPubliques;
  const depensesPourcent = Math.max(depensesBase + deltaDepenses, 0);
  const budgetMinisteres = (pibNominal * depensesPourcent) / 100 / 12;
  const depenses = budgetMinisteres + interets;
  const solde = recettes - depenses;

  // Dette en devises : en monnaie locale, cette part grandit avec la
  // DÉPRÉCIATION (inflation du pays − inflation USA, si positif). La dette
  // locale n'est pas indexée sur l'inflation.
  const detteDevisesAvant = stats.detteDevises;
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

  // Causes nommées de la dette et du trésor ce mois-ci (point 4).
  const causesDette: { cause: string; valeur: number }[] = [
    { cause: 'depreciation_devises', valeur: stats.detteDevises - detteDevisesAvant },
  ];
  const causesTresor: { cause: string; valeur: number }[] = [];

  if (solde < 0) {
    const deficit = -solde;
    if (criseMarches) {
      // Les marchés ne prêtent plus : le déficit est pris sur le Trésor.
      const payeParTresor = Math.min(stats.tresor, deficit);
      stats.tresor -= payeParTresor;
      // Seule la partie NON payée par le Trésor s'ajoute à la dette (pas de double-comptage).
      const nonFinance = deficit - payeParTresor;
      if (nonFinance > 0) stats.detteLocale += nonFinance;
      // Causes : crise des marchés (trésor) + déficit non financé (dette).
      causesTresor.push({ cause: 'crise_marches', valeur: -payeParTresor });
      causesDette.push({ cause: 'deficit', valeur: nonFinance });
    } else {
      // Les marchés prêtent : la dette locale augmente du déficit.
      stats.detteLocale += deficit;
      causesDette.push({ cause: 'deficit', valeur: deficit });
    }
  } else {
    // Excédent : remplir le Trésor jusqu'au plafond, puis rembourser la dette.
    const capaciteTresor = Math.max(reservesMax - stats.tresor, 0);
    const remplissage = Math.min(solde, capaciteTresor);
    stats.tresor += remplissage;
    causesTresor.push({ cause: 'excedent', valeur: remplissage });
    const reste = solde - remplissage;
    const detteTotale = stats.detteLocale + stats.detteDevises;
    if (reste > 0 && detteTotale > 0) {
      const remboursement = Math.min(reste, detteTotale);
      const partDevises = stats.detteDevises / detteTotale;
      stats.detteDevises -= remboursement * partDevises;
      stats.detteLocale -= remboursement * (1 - partDevises);
      causesDette.push({ cause: 'remboursement', valeur: -remboursement });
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
      causesTresor.push({ cause: 'excedent_sup', valeur: -remboursement });
      causesDette.push({ cause: 'remboursement', valeur: -remboursement });
    }
  }
  // Dette totale = dette locale + dette en devises, à chaque mois (audit défaut 2).
  stats.dette = stats.detteLocale + stats.detteDevises;
  // Causes nommées de la dette et du trésor : contributions EXACTES (déficit,
  // remboursement, dépréciation, crise, excédent). Leur somme est la variation
  // (point 4c : aucune cause « reste »).
  enregistrerCauses(registre, 'dette', causesDette);
  enregistrerCauses(registre, 'tresor', causesTresor);

  // 2. Croissance HORS budget : trajectoire FMI (ancre sans action) + effets
  //    structurels (infrastructures, éducation, stabilité, corruption) −
  //    freins (inflation forte, dette nouvelle) + bruit.
  const freinInflation = Math.min(
    Math.max(stats.inflation - CROISSANCE_SEUIL_INFLATION, 0) * CROISSANCE_EFFET_INFLATION,
    CROISSANCE_EFFET_INFLATION_MAX,
  );
  // Frein relatif : ce qui compte, c'est la dette en PLUS de celle de départ du pays.
  const freinDette = Math.max(dettePourcentPibAvant - reperes.dettePourcent, 0) * CROISSANCE_EFFET_DETTE;
  // Effets d'OFFRE (capacité de production : infrastructures, éducation,
  // corruption). Ils changent le potentiel du pays, pas la demande.
  const effetInfrastructures =
    (stats.infrastructures - reperes.infrastructures) * CROISSANCE_EFFET_INFRASTRUCTURES;
  const effetEducation = (stats.education - reperes.education) * CROISSANCE_EFFET_EDUCATION;
  const effetCorruption = -(stats.corruption - reperes.corruption) * CROISSANCE_EFFET_CORRUPTION;
  const effetsOffre = effetInfrastructures + effetEducation + effetCorruption;
  const bruitCroissance = bruit(gen, CROISSANCE_BRUIT);
  const cibleCroissance =
    croissanceTraj +
    effetsOffre +
    (stats.stabilite - reperes.stabilite) * CROISSANCE_EFFET_STABILITE -
    freinInflation -
    freinDette +
    bruitCroissance;
  const croissanceHorsBudgetAvant = stats.croissanceHorsBudget;
  stats.croissanceHorsBudget = borne(
    stats.croissanceHorsBudget +
      variationLimitee(
        (cibleCroissance - stats.croissanceHorsBudget) * CROISSANCE_CONVERGENCE,
        CROISSANCE_VARIATION_MAX,
      ),
    BORNES.croissance.min,
    BORNES.croissance.max,
  );
  // Causes de la croissance hors budget (point 4, rapport « pourquoi »). La
  // trajectoire FMI est la cible de base ; les effets d'offre, les freins et le
  // bruit sont les composantes. « Retour à la normale » = convergence vers la
  // trajectoire ; « Limite de variation » = ce que le plafond mensuel a omis.
  enregistrerConvergence(
    registre,
    'croissanceHorsBudget',
    stats.croissanceHorsBudget - croissanceHorsBudgetAvant,
    CROISSANCE_CONVERGENCE,
    croissanceTraj,
    croissanceHorsBudgetAvant,
    [
      { cause: 'infrastructures', valeur: effetInfrastructures },
      { cause: 'education', valeur: effetEducation },
      { cause: 'corruption', valeur: effetCorruption },
      { cause: 'stabilite', valeur: (stats.stabilite - reperes.stabilite) * CROISSANCE_EFFET_STABILITE },
      { cause: 'inflation', valeur: -freinInflation },
      { cause: 'dette', valeur: -freinDette },
      { cause: 'bruit', valeur: bruitCroissance },
    ],
    CROISSANCE_VARIATION_MAX,
    1,
    0,
    stats.croissanceHorsBudget === BORNES.croissance.min || stats.croissanceHorsBudget === BORNES.croissance.max,
  );
  // Croissance de RÉFÉRENCE sans action (audit 03C, correction 4) : suit la
  // trajectoire FMI exactement au même rythme que l'économie (même
  // convergence, même limite mensuelle), mais sans les décisions du joueur,
  // les événements ni le bruit. Un saut de la trajectoire FMI (ex. Arabie
  // saoudite −3,3 % en 2026 → +7,9 % en 2027, quotas de l'OPEP+) fait bouger
  // les deux ensemble : il n'est donc pas pris pour un manque de demande.
  stats.croissanceReference = borne(
    stats.croissanceReference +
      variationLimitee((croissanceTraj - stats.croissanceReference) * CROISSANCE_CONVERGENCE, CROISSANCE_VARIATION_MAX),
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
  // Variation de recettes due au JOUEUR (par rapport à la base FMI du mois) :
  // le changement de la base n'est pas une décision du joueur.
  // Étape 05, plan §4b : cette variation est PONDÉRÉE selon le TYPE d'impôt
  // (classement OCDE, Arnold 2008 : les impôts nuisibles freinent plus la
  // croissance) via `facteurCroissanceImpots` (1 = neutre).
  const deltaRecettes =
    (recettesPourcent - recettesBase) * (fiscale.facteurCroissanceImpots ?? 1);
  // Facteur de récession : multiplicateurs plus forts quand l'économie est
  // sous son potentiel par MANQUE DE DEMANDE (jusqu'à ×1,7, Auerbach et
  // Gorodnichenko 2012). Il se déclenche seulement quand la croissance est
  // SOUS la croissance de référence sans action (trajectoire FMI de l'année,
  // au même rythme) à cause du joueur ou d'un événement ; une trajectoire FMI
  // négative ou un saut de trajectoire ne le déclenchent pas à eux seuls
  // (audit 03C, correction 4). Mesuré HORS effet budgétaire (pas
  // d'auto-amplification).
  const croissancePotentielleDuMois = stats.croissanceReference + effetsOffre;
  const facteurRecession =
    1 + RECESSION_EFFET_MAX * borne((croissancePotentielleDuMois - stats.croissanceHorsBudget) / RECESSION_SEUIL, 0, 1);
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
  // Causes du PIB (croissance + effet budget sur le niveau) : contributions
  // EXACTES, leur somme est la variation du PIB (point 4c).
  enregistrerCauses(
    registre,
    'pib',
    [
      { cause: 'croissance', valeur: pibAvant * (Math.exp(stats.croissanceHorsBudget / 1200) - 1) },
      { cause: 'effet_budget', valeur: pibAvant * Math.exp(stats.croissanceHorsBudget / 1200) * (rapportEcart - 1) },
    ],
  );
  // Croissance affichée = croissance hors budget + écart budgétaire (E).
  // Les causes sont la variation de la croissance sous-jacente (ancrée sur la
  // trajectoire FMI) et la variation de l'effet budget sur la croissance.
  const effetBudgetAvant = stats.croissance - croissanceHorsBudgetAvant;
  const effetBudgetApres = 1200 * Math.log(rapportEcart);
  stats.croissance = borne(
    stats.croissanceHorsBudget + effetBudgetApres,
    BORNES.croissance.min,
    BORNES.croissance.max,
  );
  // Causes de la croissance affichée : variation de la croissance sous-jacente
  // + variation de l'effet budget. Contributions EXACTES (point 4c).
  enregistrerCauses(
    registre,
    'croissance',
    [
      { cause: 'trajectoire_fmi', valeur: stats.croissanceHorsBudget - croissanceHorsBudgetAvant },
      { cause: 'effet_budget', valeur: effetBudgetApres - effetBudgetAvant },
    ],
  );

  // 5. Inflation : suit la trajectoire FMI SANS ACTION. Seul le déficit
  //    SUPPLÉMENTAIRE créé par le JOUEUR (au-dessus du déficit sans action du
  //    mois : base FMI + mêmes intérêts) fait monter l'inflation (audit 03C,
  //    correction 1d : le changement de la base n'est pas une décision).
  const interetsPourcent = (interets / pibNominal) * 12 * 100;
  const deficitAnnuelActuel = Math.max(-solde / pibNominal, 0) * 12 * 100;
  const deficitSansAction = Math.max(depensesBase + interetsPourcent - recettesBase, 0);
  const cibleInflation =
    inflationTraj +
    Math.min(
      (deficitAnnuelActuel - deficitSansAction) * INFLATION_EFFET_DEFICIT,
      INFLATION_EFFET_DEFICIT_MAX,
    );
  // Étape 05, plan §4c : la TVA/accises change le NIVEAU des prix une fois
  // (FMI Benedek 2015, passage presque total) : l'inflation annuelle reçoit
  // +choc pendant 12 mois, puis le choc disparaît d'un coup (effet de base).
  // Le choc est donc HORS de la convergence : on fait converger l'inflation
  // « sous-jacente » (sans choc), puis on ajoute le choc du mois.
  const inflationAvant = stats.inflation;
  const sousJacenteAvant = inflationAvant - chocPrixAvant;
  stats.inflation = borne(
    sousJacenteAvant +
      variationLimitee(
        (cibleInflation - sousJacenteAvant) * INFLATION_CONVERGENCE,
        INFLATION_VARIATION_MAX,
      ) +
      chocPrixApres,
    BORNES.inflation.min,
    BORNES.inflation.max,
  );
  const variationChoc = chocPrixApres - chocPrixAvant;
  // Causes de l'inflation : trajectoire FMI + déficit supplémentaire du joueur.
  const primeDeficit = Math.min(
    (deficitAnnuelActuel - deficitSansAction) * INFLATION_EFFET_DEFICIT,
    INFLATION_EFFET_DEFICIT_MAX,
  );
  // Causes de l'inflation : trajectoire FMI (cible de base) + déficit
  // supplémentaire du joueur (composante). « Retour à la normale » = convergence
  // vers la trajectoire ; « Limite de variation » = ce que le plafond a omis.
  enregistrerConvergence(
    registre,
    'inflation',
    stats.inflation - inflationAvant - variationChoc,
    INFLATION_CONVERGENCE,
    inflationTraj,
    sousJacenteAvant,
    [{ cause: 'deficit', valeur: primeDeficit }],
    INFLATION_VARIATION_MAX,
    1,
    0,
    stats.inflation === BORNES.inflation.min || stats.inflation === BORNES.inflation.max,
  );
  // Étape 05 : le choc de prix TVA/accises est une cause à part, nommée
  // (plan §6) : il entre (+choc) puis sort (−choc) 12 mois plus tard.
  registre.ajouter('inflation', 'budget_tva_accises', variationChoc);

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
  // Écart de croissance dû au joueur ou aux événements : mesuré par rapport à
  // la croissance de référence sans action (pas à la trajectoire brute, que
  // l'économie rattrape progressivement) — audit 03C, corrections 1d et 4.
  const ecartCroissanceHorsBudget = stats.croissanceHorsBudget - stats.croissanceReference;
  const variationOkun = (coefficientOkun * ecartCroissanceHorsBudget * CHOMAGE_OKUN_ECART) / 12;
  const bruitChomage = bruit(gen, 0.05);
  const variationChomage =
    (chomageBudgetApres - chomageBudgetAvant) +
    variationOkun +
    (economie.chomage_structurel - chomageBase) * CHOMAGE_CONVERGENCE +
    (CHOMAGE_CROISSANCE_REPERE - Math.max(stats.croissanceHorsBudget, 0)) * CHOMAGE_EFFET_CROISSANCE +
    bruitChomage;
  const chomageAvant = stats.chomage;
  stats.chomage = borne(
    stats.chomage + variationLimitee(variationChomage, CHOMAGE_VARIATION_MAX),
    BORNES.chomage.min,
    BORNES.chomage.max,
  );
  // Causes du chômage (loi d'Okun, convergence vers le structurel, budget,
  // bruit). Les composantes sont des contributions directes (vitesse = 1) ;
  // « Limite de variation » = ce que le plafond mensuel a omis.
  enregistrerConvergence(
    registre,
    'chomage',
    stats.chomage - chomageAvant,
    1,
    0,
    0,
    [
      { cause: 'okun', valeur: variationOkun },
      { cause: 'budget', valeur: chomageBudgetApres - chomageBudgetAvant },
      { cause: 'structurel', valeur: (economie.chomage_structurel - chomageBase) * CHOMAGE_CONVERGENCE },
      { cause: 'croissance', valeur: (CHOMAGE_CROISSANCE_REPERE - Math.max(stats.croissanceHorsBudget, 0)) * CHOMAGE_EFFET_CROISSANCE },
      { cause: 'bruit', valeur: bruitChomage },
    ],
    CHOMAGE_VARIATION_MAX,
    1,
    0,
    stats.chomage === BORNES.chomage.min || stats.chomage === BORNES.chomage.max,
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
    criseMarches,
  };
}

/** Résultat financier du mois, pour le rapport mensuel. */
export interface ResultatEconomie {
  recettes: number;
  depenses: number;
  solde: number;
  tauxInteret: number;
  dettePourcentPib: number;
  /** true si une crise des marchés est en cours ce mois-ci (briefing, point 3). */
  criseMarches: boolean;
}
