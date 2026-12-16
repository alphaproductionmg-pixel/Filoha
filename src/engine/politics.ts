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
  HONEYMOON_DECROISSANCE_MOIS,
  HONEYMOON_DEPART,
  MULTIPLICATEURS_DIFFICULTE,
  MULTIPLICATEURS_NIVEAU_JEU,
  REACTION_IMPOTS_BASE,
  REACTION_IMPOTS_DIVISEUR,
  POPULARITE_BRUIT,
  POPULARITE_CONVERGENCE,
  POPULARITE_EFFET_CRIMINALITE,
  POPULARITE_EFFET_EDUCATION,
  POPULARITE_EFFET_IMPOTS,
  POPULARITE_EFFET_IMPOTS_MAX,
  POPULARITE_EFFET_INFLATION,
  POPULARITE_EFFET_INFLATION_MAX,
  POPULARITE_EFFET_SANTE,
  POPULARITE_REPERE,
  POPULARITE_SEUIL_CHOMAGE,
  POPULARITE_EFFET_CHOMAGE_ECART,
  POPULARITE_EFFET_CHOMAGE_NIVEAU,
  POPULARITE_CHOMAGE_ASYMMETRIE,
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
  STABILITE_EFFET_CRIMINALITE,
  STABILITE_EFFET_LIBERTE,
  STABILITE_EFFET_POPULARITE,
  STABILITE_VARIATION_MAX,
  SOUTIEN_ARMEE_EFFET_BUDGET,
  TENSIONS_CONVERGENCE,
  TENSIONS_EFFET_CHOMAGE,
  TENSIONS_EFFET_INFLATION,
  TENSIONS_EFFET_POPULARITE,
  TENSIONS_EFFET_SOCIAL,
  TENSIONS_VARIATION_MAX,
  USURE_DECROISSANCE_MOIS,
  USURE_EFFET_CONFIANCE,
  USURE_MODULATION_PARLEMENTAIRE,
  USURE_MOIS_BASE,
} from "./constants";
import { arrondi, borne, bruit, variationLimitee } from "./helpers";
import { RegistreCauses, enregistrerConvergence } from "./causes";
import { budgetVide, ecartEquivalentPoste } from "./budget";
import type { GenerateurNombre } from "./random";
import type {
  BudgetDetaille,
  ClePoste,
  Difficulte,
  Mentalite,
  NiveauDeJeu,
  PolitiqueFiscale,
  ReperesPays,
  Regime,
  Statistiques,
  TypeSystemePolitique,
} from "./types";

/**
 * Applique les multiplicateurs de difficulté ET de niveau de jeu à une
 * variation. Le niveau de jeu (choix du joueur) aide (découverte) ou
 * durcit (impitoyable) l'effet des variations ; la difficulté reste la
 * réalité du pays (séparation du §2.2).
 */
function appliquerDifficulte(
  delta: number,
  difficulte: Difficulte,
  niveauDeJeu: NiveauDeJeu = "réaliste",
): number {
  const parDifficulte = MULTIPLICATEURS_DIFFICULTE[difficulte];
  const parNiveau = MULTIPLICATEURS_NIVEAU_JEU[niveauDeJeu];
  const cle = delta < 0 ? "negatif" : "positif";
  return delta * parDifficulte[cle] * parNiveau[cle];
}

/**
 * Cible de stabilité : la référence du pays (régime, corruption, historique),
 * corrigée par les écarts conjoncturels (popularité, armée mécontente,
 * criminalité en hausse, libertés).
 * La stabilité mesure la solidité du régime et des institutions : le chômage
 * et la contestation (grèves, manifestations) n'y sont PAS inclus — ils
 * relevaient de la nouvelle variable « tensions sociales » (étape 03C,
 * docs/feuille_de_route.md) : une démocratie où l'on manifeste beaucoup n'est
 * pas forcément au bord de l'effondrement.
 */
export function stabiliteCible(
  stats: Statistiques,
  reperes: ReperesPays,
): number {
  return (
    reperes.stabilite +
    (stats.popularite - POPULARITE_REPERE) * STABILITE_EFFET_POPULARITE +
    (stats.soutienArmee - reperes.soutienArmee) * STABILITE_EFFET_ARMEE +
    (stats.liberte - reperes.liberte) * STABILITE_EFFET_LIBERTE -
    Math.max(stats.criminalite - reperes.criminalite, 0) *
      STABILITE_EFFET_CRIMINALITE
  );
}

/** Cible de soutien du parlement : popularité + identité du pays (corruption, régime). */
export function soutienParlementCible(
  popularite: number,
  corruption: number,
  regime: Regime,
): number {
  return (
    SOUTIEN_PARLEMENT_BASE +
    popularite * SOUTIEN_PARLEMENT_EFFET_POPULARITE +
    corruption * SOUTIEN_PARLEMENT_EFFET_CORRUPTION +
    REGIME_BONUS_PARLEMENT[regime]
  );
}

/**
 * Avance la politique du pays d'un mois (modifie `stats`, copie préparée par
 * le module de simulation) : popularité, stabilité, soutiens, tensions.
 * `moisDepuisDebutMandat` (nombre de mois écoulés depuis le début du mandat,
 * défaut 0) sert à l'effet « lune de miel » et à l'usure du pouvoir.
 */
export function majPolitique(
  stats: Statistiques,
  fiscale: PolitiqueFiscale,
  reperes: ReperesPays,
  mentalite: Mentalite,
  regime: Regime,
  difficulte: Difficulte,
  gen: GenerateurNombre,
  moisDepuisDebutMandat = 0,
  typeSysteme: TypeSystemePolitique = "presidentiel",
  niveauDeJeu: NiveauDeJeu = "réaliste",
  registre: RegistreCauses = new RegistreCauses(),
  // Étape 05 : budget détaillé (plan §4a : défense → soutien armée,
  // social → tensions). Par défaut : budget vide (aucun effet nouveau).
  budget: BudgetDetaille = budgetVide(),
  paysId: string = "",
  // Étape 08 : efficacité PAR POSTE du ministre (plan §5). Par défaut,
  // capacité de l'État : non-régression parfaite (règle d'or 1).
  capaciteEtat = 100,
  efficacitesParPoste?: Partial<Record<ClePoste, number>>,
  multiplicateurLuneDeMiel = 1,
): void {
  // Écarts équivalents PAR POSTE (points de PIB) pour les effets nouveaux
  // (défense, social). Si toutes les lignes bougent du même %, ils valent
  // l'ancien écart total (règle d'or). Étape 08 : modulés par l'efficacité
  // du ministre (défense / social).
  // Étape 08, point 2 : le facteur est RELATIF — `efficacitePoste /
  // capaciteEtat`. Un ministre NEUTRE (efficacité = capaciteEtat) ou l'absence
  // de ministre donne exactement 1 : l'effet défense/social est identique à
  // l'étape 07 (non-régression règle d'or 1). Un ministre compétent le
  // augmente, un ministre incompétent le diminue.
  const facteurCapacitéPour = (poste: ClePoste): number => {
    const efficacite = efficacitesParPoste?.[poste] ?? capaciteEtat;
    return efficacite / capaciteEtat;
  };
  const eqDefense = ecartEquivalentPoste(paysId, reperes, budget, "defense") * facteurCapacitéPour('defense');
  const eqSocial = ecartEquivalentPoste(paysId, reperes, budget, "social") * facteurCapacitéPour('social');
  // 1. Popularité : chômage (−), inflation (−), impôts élevés (−), santé/éducation (+),
  //    sécurité (+). Les SENSIBILITÉS du pays (mentalité, docs/profils_pays.md)
  //    multiplient chaque effet : une même décision n'a pas le même effet partout.
  const sensibiliteCoutVie =
    (mentalite.sensibilite_inflation +
      mentalite.sensibilite_prix_alimentaires +
      mentalite.sensibilite_energie_services) /
    3 /
    SENSIBILITE_REFERENCE;
  const sensibiliteChomage =
    mentalite.sensibilite_chomage / SENSIBILITE_REFERENCE;
  const freinInflation =
    Math.min(
      Math.max(stats.inflation - POPULARITE_SEUIL_INFLATION, 0) *
        POPULARITE_EFFET_INFLATION,
      POPULARITE_EFFET_INFLATION_MAX,
    ) * sensibiliteCoutVie;
  // Chômage : l'effet principal dépend de l'ÉCART avec le niveau habituel du
  // pays — chaque point au-dessus coûte entre 1 et 3 points de popularité,
  // modulé par la sensibilité (Macri & Adrangi 2019, Berlemann & Enkelmann
  // 2013). ASYMÉTRIQUE (Mueller 1970) : une baisse du chômage fait monter la
  // popularité ~2× moins que la hausse n'en fait descendre. Plus un petit
  // effet du niveau absolu (étape 03C, point 3).
  const ecartChomage = stats.chomage - reperes.chomage;
  const effetHaut =
    Math.max(ecartChomage, 0) *
    POPULARITE_EFFET_CHOMAGE_ECART *
    sensibiliteChomage;
  const effetBas =
    Math.min(ecartChomage, 0) *
    POPULARITE_EFFET_CHOMAGE_ECART *
    POPULARITE_CHOMAGE_ASYMMETRIE *
    sensibiliteChomage;
  const freinChomage =
    effetHaut +
    effetBas +
    Math.max(stats.chomage - POPULARITE_SEUIL_CHOMAGE, 0) *
      POPULARITE_EFFET_CHOMAGE_NIVEAU *
      sensibiliteChomage;
  // Impôts au-dessus du repère du pays → pénalité ; en dessous → bonus. La
  // force de la réaction dépend de la tolérance aux impôts du pays : plus la
  // tolérance est faible, plus la réaction est forte (formule super-linéaire).
  const reactionImpots =
    (REACTION_IMPOTS_BASE - mentalite.tolerance_impots) /
    (mentalite.tolerance_impots + REACTION_IMPOTS_DIVISEUR);
  const plafondImpots = POPULARITE_EFFET_IMPOTS_MAX * reactionImpots;
  const effetImpots = borne(
    -(fiscale.tauxImpots - reperes.tauxImpots) *
      POPULARITE_EFFET_IMPOTS *
      reactionImpots,
    -plafondImpots,
    plafondImpots,
  );
  // Effet « lune de miel » : bonus de popularité au début du mandat, qui
  // décroît exponentiellement (étape 03C) ; usure légère et PROGRESSIVE du
  // pouvoir : l'usure se ralentit avec le temps, modulée par la confiance
  // dans les institutions et par le type de système (un dirigeant élu par le
  // parlement s'use moins vite qu'un président direct — ZAF, étape 03C).
  const luneDeMiel =
    HONEYMOON_DEPART *
    multiplicateurLuneDeMiel *
    Math.exp(-moisDepuisDebutMandat / HONEYMOON_DECROISSANCE_MOIS);
  const facteurUsure =
    1 - ((mentalite.confiance_institutions - 50) / 100) * USURE_EFFET_CONFIANCE;
  const facteurSysteme =
    typeSysteme === "parlementaire" ? USURE_MODULATION_PARLEMENTAIRE : 1;
  const usure =
    USURE_MOIS_BASE *
    USURE_DECROISSANCE_MOIS *
    (1 - Math.exp(-moisDepuisDebutMandat / USURE_DECROISSANCE_MOIS)) *
    facteurUsure *
    facteurSysteme;
  const bruitPopularite = bruit(gen, POPULARITE_BRUIT);
  const ciblePopularite = borne(
    POPULARITE_REPERE +
      luneDeMiel -
      usure +
      (stats.sante - reperes.sante) * POPULARITE_EFFET_SANTE +
      (stats.education - reperes.education) * POPULARITE_EFFET_EDUCATION -
      Math.max(stats.criminalite - POPULARITE_SEUIL_CRIMINALITE, 0) *
        POPULARITE_EFFET_CRIMINALITE -
      freinInflation -
      freinChomage +
      effetImpots +
      bruitPopularite,
    0,
    100,
  );
  const deltaPopularite = appliquerDifficulte(
    (ciblePopularite - stats.popularite) * POPULARITE_CONVERGENCE,
    difficulte,
    niveauDeJeu,
  );
  // Facteur global (difficulté × niveau de jeu) appliqué à la variation : il
  // permet d'enregistrer chaque cause avec sa vraie valeur (point 4c).
  const cleSigne =
    ciblePopularite - stats.popularite < 0 ? "negatif" : "positif";
  const facteurPopularite =
    MULTIPLICATEURS_DIFFICULTE[difficulte][cleSigne] *
    MULTIPLICATEURS_NIVEAU_JEU[niveauDeJeu][cleSigne];
  const populariteAvant = stats.popularite;
  stats.popularite = borne(
    stats.popularite +
      variationLimitee(deltaPopularite, POPULARITE_VARIATION_MAX),
    BORNES.popularite.min,
    BORNES.popularite.max,
  );
  // Causes de la popularité (point 4, rapport « pourquoi »). Cible de base =
  // repère 50 ; composantes = lune de miel, usure, chômage, inflation, impôts,
  // services, criminalité, bruit. « Retour à la normale » = convergence vers 50.
  enregistrerConvergence(
    registre,
    "popularite",
    stats.popularite - populariteAvant,
    POPULARITE_CONVERGENCE,
    POPULARITE_REPERE,
    populariteAvant,
    [
      { cause: "lune_de_miel", valeur: luneDeMiel },
      { cause: "usure", valeur: -usure },
      { cause: "chomage", valeur: -freinChomage },
      { cause: "inflation", valeur: -freinInflation },
      { cause: "impots", valeur: effetImpots },
      {
        cause: "services",
        valeur:
          (stats.sante - reperes.sante) * POPULARITE_EFFET_SANTE +
          (stats.education - reperes.education) * POPULARITE_EFFET_EDUCATION,
      },
      {
        cause: "criminalite",
        valeur:
          -Math.max(stats.criminalite - POPULARITE_SEUIL_CRIMINALITE, 0) *
          POPULARITE_EFFET_CRIMINALITE,
      },
      { cause: "bruit", valeur: bruitPopularite },
    ],
    POPULARITE_VARIATION_MAX,
    facteurPopularite,
    0,
    stats.popularite === BORNES.popularite.min ||
      stats.popularite === BORNES.popularite.max,
  );

  // 2. Stabilité : référence du pays, corrigée par la conjoncture politique.
  const bruitStabilite = bruit(gen, STABILITE_BRUIT);
  const cibleStabilite = borne(
    stabiliteCible(stats, reperes) + bruitStabilite,
    0,
    100,
  );
  const deltaStabilite = appliquerDifficulte(
    (cibleStabilite - stats.stabilite) * STABILITE_CONVERGENCE,
    difficulte,
    niveauDeJeu,
  );
  const cleSigneStabilite =
    cibleStabilite - stats.stabilite < 0 ? "negatif" : "positif";
  const facteurStabilite =
    MULTIPLICATEURS_DIFFICULTE[difficulte][cleSigneStabilite] *
    MULTIPLICATEURS_NIVEAU_JEU[niveauDeJeu][cleSigneStabilite];
  const stabiliteAvant = stats.stabilite;
  stats.stabilite = borne(
    stats.stabilite + variationLimitee(deltaStabilite, STABILITE_VARIATION_MAX),
    BORNES.stabilite.min,
    BORNES.stabilite.max,
  );
  // Causes de la stabilité : référence du pays (cible de base) + conjoncture
  // (popularité, armée, libertés, criminalité) + bruit. « Retour à la normale »
  // = convergence vers la stabilité de référence du pays.
  enregistrerConvergence(
    registre,
    "stabilite",
    stats.stabilite - stabiliteAvant,
    STABILITE_CONVERGENCE,
    reperes.stabilite,
    stabiliteAvant,
    [
      {
        cause: "popularite",
        valeur:
          (stats.popularite - POPULARITE_REPERE) * STABILITE_EFFET_POPULARITE,
      },
      {
        cause: "armee",
        valeur:
          (stats.soutienArmee - reperes.soutienArmee) * STABILITE_EFFET_ARMEE,
      },
      {
        cause: "liberte",
        valeur: (stats.liberte - reperes.liberte) * STABILITE_EFFET_LIBERTE,
      },
      {
        cause: "criminalite",
        valeur:
          -Math.max(stats.criminalite - reperes.criminalite, 0) *
          STABILITE_EFFET_CRIMINALITE,
      },
      { cause: "bruit", valeur: bruitStabilite },
    ],
    STABILITE_VARIATION_MAX,
    facteurStabilite,
    0,
    stats.stabilite === BORNES.stabilite.min ||
      stats.stabilite === BORNES.stabilite.max,
  );

  // 3. Soutien de l'armée : revient très lentement vers l'équilibre du pays,
  //    corrigé par l'écart équivalent du poste Défense (étape 05, plan §4a ;
  //    Powell 2012 : mieux payer l'armée réduit le risque de coup d'État).
  const soutienArmeeAvant = stats.soutienArmee;
  const convergenceArmee =
    (reperes.soutienArmee +
      eqDefense * SOUTIEN_ARMEE_EFFET_BUDGET -
      stats.soutienArmee) *
    SOUTIEN_ARMEE_CONVERGENCE;
  const bruitArmee = bruit(gen, SOUTIEN_ARMEE_BRUIT);
  stats.soutienArmee = borne(
    stats.soutienArmee +
      variationLimitee(
        convergenceArmee + bruitArmee,
        SOUTIEN_ARMEE_VARIATION_MAX,
      ),
    BORNES.soutienArmee.min,
    BORNES.soutienArmee.max,
  );
  enregistrerConvergence(
    registre,
    "soutienArmee",
    stats.soutienArmee - soutienArmeeAvant,
    1,
    0,
    0,
    [
      // « pays » = retour vers l'équilibre du pays SANS la part du budget
      // (sinon la part Défense serait comptée deux fois).
      {
        cause: "pays",
        valeur:
          convergenceArmee -
          eqDefense * SOUTIEN_ARMEE_EFFET_BUDGET * SOUTIEN_ARMEE_CONVERGENCE,
      },
      { cause: "bruit", valeur: bruitArmee },
      // Étape 05 : la cause budgétaire porte le nom du POSTE (plan §6).
      {
        cause: "budget_defense",
        valeur:
          eqDefense * SOUTIEN_ARMEE_EFFET_BUDGET * SOUTIEN_ARMEE_CONVERGENCE,
      },
    ],
    SOUTIEN_ARMEE_VARIATION_MAX,
    1,
    0,
    stats.soutienArmee === BORNES.soutienArmee.min ||
      stats.soutienArmee === BORNES.soutienArmee.max,
  );

  // 4. Soutien du parlement : suit la popularité, teinté par le pays (corruption, régime).
  const soutienParlementAvant = stats.soutienParlement;
  const cibleParlement = soutienParlementCible(
    stats.popularite,
    stats.corruption,
    regime,
  );
  stats.soutienParlement = borne(
    stats.soutienParlement +
      variationLimitee(
        (cibleParlement - stats.soutienParlement) *
          SOUTIEN_PARLEMENT_CONVERGENCE,
        SOUTIEN_PARLEMENT_VARIATION_MAX,
      ),
    BORNES.soutienParlement.min,
    BORNES.soutienParlement.max,
  );
  enregistrerConvergence(
    registre,
    "soutienParlement",
    stats.soutienParlement - soutienParlementAvant,
    SOUTIEN_PARLEMENT_CONVERGENCE,
    SOUTIEN_PARLEMENT_BASE,
    soutienParlementAvant,
    [
      {
        cause: "popularite",
        valeur: stats.popularite * SOUTIEN_PARLEMENT_EFFET_POPULARITE,
      },
      {
        cause: "corruption",
        valeur: stats.corruption * SOUTIEN_PARLEMENT_EFFET_CORRUPTION,
      },
      { cause: "regime", valeur: REGIME_BONUS_PARLEMENT[regime] },
    ],
    SOUTIEN_PARLEMENT_VARIATION_MAX,
    1,
    0,
    stats.soutienParlement === BORNES.soutienParlement.min ||
      stats.soutienParlement === BORNES.soutienParlement.max,
  );

  // 5. Tensions sociales (grèves, manifestations) : niveau de départ propre au
  //    pays (culture de contestation), qui augmente avec le chômage au-dessus
  //    du structurel, l'inflation, et diminue quand la popularité est forte.
  //    Séparées de la stabilité (étape 03C, docs/feuille_de_route.md §2.5).
  //    Étape 05 : les dépenses sociales réduisent les tensions (plan §4a).
  const cibleTensions = borne(
    reperes.tensions +
      (stats.chomage - reperes.chomage) * TENSIONS_EFFET_CHOMAGE +
      (stats.inflation - reperes.inflation) * TENSIONS_EFFET_INFLATION -
      (stats.popularite - POPULARITE_REPERE) * TENSIONS_EFFET_POPULARITE -
      eqSocial * TENSIONS_EFFET_SOCIAL,
    BORNES.tensions.min,
    BORNES.tensions.max,
  );
  const tensionsAvant = stats.tensions;
  stats.tensions = borne(
    stats.tensions +
      variationLimitee(
        (cibleTensions - stats.tensions) * TENSIONS_CONVERGENCE,
        TENSIONS_VARIATION_MAX,
      ),
    BORNES.tensions.min,
    BORNES.tensions.max,
  );
  enregistrerConvergence(
    registre,
    "tensions",
    stats.tensions - tensionsAvant,
    TENSIONS_CONVERGENCE,
    reperes.tensions,
    tensionsAvant,
    [
      {
        cause: "chomage",
        valeur: (stats.chomage - reperes.chomage) * TENSIONS_EFFET_CHOMAGE,
      },
      {
        cause: "inflation",
        valeur:
          (stats.inflation - reperes.inflation) * TENSIONS_EFFET_INFLATION,
      },
      {
        cause: "popularite",
        valeur:
          -(stats.popularite - POPULARITE_REPERE) * TENSIONS_EFFET_POPULARITE,
      },
      // Étape 05 : la cause budgétaire porte le nom du POSTE (plan §6).
      { cause: "budget_social", valeur: -eqSocial * TENSIONS_EFFET_SOCIAL },
    ],
    TENSIONS_VARIATION_MAX,
    1,
    0,
    stats.tensions === BORNES.tensions.min ||
      stats.tensions === BORNES.tensions.max,
  );
}

/**
 * Risques de renversement du mois (cahier des charges, 2.3 + profils_pays.md) :
 * coup d'État si le soutien de l'armée et la stabilité passent sous les seuils
 * PROPRES AU PAYS, calculés d'après son rôle politique de l'armée (Égypte ou
 * Madagascar ≠ France ou Japon) ; révolution si popularité < 15 et stabilité < 20.
 * L'application de ces fins de partie arrive à l'étape 13.
 */
export function ajusterRisqueCoupDetat<
  T extends { coupDetat: boolean; probaCoupDetat: number },
>(
  risques: T,
  soutienArmee: number,
  poidsPilierArmee: number,
  rolePolitiqueArmee: number,
): T {
  let proba =
    risques.probaCoupDetat *
    (0.5 + poidsPilierArmee / 100) *
    (soutienArmee < 30 ? 2 : 1);
  if (rolePolitiqueArmee <= 5 && soutienArmee >= 30) proba = 0;
  return {
    ...risques,
    probaCoupDetat: proba,
    coupDetat: risques.coupDetat && proba > 0,
  };
}

export function risquesRenversement(
  stats: Statistiques,
  difficulte: Difficulte,
  rolePolitiqueArmee: number,
): {
  coupDetat: boolean;
  revolution: boolean;
  probaCoupDetat: number;
  probaRevolution: number;
  seuils: { armee: number; stabilite: number };
} {
  const facteur = MULTIPLICATEURS_DIFFICULTE[difficulte].negatif;

  // Seuils propres au pays : plus le rôle politique de l'armée est fort,
  // plus elle intervient tôt et plus sa probabilité est grande.
  const seuilArmee = borne(
    SEUIL_COUP_ARMEE_BASE +
      (rolePolitiqueArmee - 50) * SEUIL_COUP_ARMEE_EFFET_ROLE,
    10,
    55,
  );
  const seuilStabilite = borne(
    SEUIL_COUP_STABILITE_BASE +
      (rolePolitiqueArmee - 50) * SEUIL_COUP_STABILITE_EFFET_ROLE,
    10,
    40,
  );
  const probaBaseCoup =
    COUP_DETAT_PROBA * (PROBA_COUP_EFFET_ROLE + rolePolitiqueArmee / 100);

  let probaCoupDetat = 0;
  if (stats.soutienArmee < seuilArmee && stats.stabilite < seuilStabilite) {
    probaCoupDetat =
      ((seuilArmee - stats.soutienArmee) / seuilArmee) *
      ((seuilStabilite - stats.stabilite) / seuilStabilite) *
      probaBaseCoup *
      facteur;
  }

  let probaRevolution = 0;
  if (
    stats.popularite < REVOLUTION_SEUIL_POPULARITE &&
    stats.stabilite < REVOLUTION_SEUIL_STABILITE
  ) {
    probaRevolution =
      ((REVOLUTION_SEUIL_POPULARITE - stats.popularite) /
        REVOLUTION_SEUIL_POPULARITE) *
      ((REVOLUTION_SEUIL_STABILITE - stats.stabilite) /
        REVOLUTION_SEUIL_STABILITE) *
      REVOLUTION_PROBA *
      facteur;
  }

  return {
    coupDetat: probaCoupDetat >= RISQUE_PROBA_ALERTE,
    revolution: probaRevolution >= RISQUE_PROBA_ALERTE,
    probaCoupDetat: Math.min(probaCoupDetat, 0.95),
    probaRevolution: Math.min(probaRevolution, 0.95),
    seuils: {
      armee: arrondi(seuilArmee, 1),
      stabilite: arrondi(seuilStabilite, 1),
    },
  };
}
