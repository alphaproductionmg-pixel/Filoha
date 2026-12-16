/**
 * Moteur de simulation de Filoha (étape 03 + réalisme docs/profils_pays.md).
 * - `initialiserPartie` : valeurs de départ du pays (statistiques, fiscalité,
 *   repères), à partir des données réalistes de src/data/countries.json et du
 *   profil du pays (économie structurelle, mentalité, régime, scénario 2026).
 * - `nextTurn` : avance d'un mois (1 tour = 1 mois) et renvoie l'état mis à
 *   jour ainsi qu'un rapport des changements.
 * Le profil du pays est retrouvé automatiquement à partir de son identifiant.
 * Module pur TypeScript : aucun import React, testé avec Vitest.
 */

import { profilPaysParId } from "../data/profils";
import {
  AJUSTEMENTS_MODE_REEL,
  BORNES,
  CLES_RAPPORT,
  CROISSANCE_POTENTIELLE_DEFAUT,
  CROISSANCE_RATTRAPAGE_MAX,
  CROISSANCE_SEUIL_PPC_RATTRAPAGE,
  HONEYMOON_DEPART,
  INFORMEL_DIVISEUR,
  PIB_HAB_REFERENCE,
  POPULARITE_REPERE,
  REGIME_BONUS_ARMEE,
  REGIME_BONUS_PARLEMENT,
  REGIME_LIBERTE_BASE,
  SOUTIEN_ARMEE_BASE,
  SOUTIEN_ARMEE_CORRUPTION_SEUIL,
  SOUTIEN_ARMEE_EFFET_CORRUPTION,
  SOUTIEN_ARMEE_EFFET_PUISSANCE,
  SOUTIEN_PARLEMENT_BASE,
  SOUTIEN_PARLEMENT_EFFET_CORRUPTION,
  SOUTIEN_PARLEMENT_EFFET_POPULARITE,
  TENSIONS_BASE_MIN,
  TENSIONS_EFFET_CONTESTATION,
  TAUX_IMPOTS_EFFET_RICHESSE,
  TAUX_IMPOTS_MAX,
  TAUX_IMPOTS_MIN,
  TRESOR_PART_PIB_INITIALE,
} from "./constants";
import { budgetSansAction, majEconomie, tauxInteretBase } from "./economy";
import { agregerBudget, budgetVide, chocPrixTvaAccises } from "./budget";
import {
  DONNEE_FISCALES,
  SCORES_STABILITE_WGI,
  TRAJECTOIRES_FMI,
} from "../data/recherche_economique";
import { arrondi, borne } from "./helpers";
import { RegistreCauses } from "./causes";
import { calculerEvenements, etatEvenementsDe, etatEvenementsVide } from "./events";
import { appliquerGainCapital, depenserCapital } from "./capital";
import { sondageMensuel, generateurSondage } from "./sondage";
import { majPolitique, risquesRenversement, ajusterRisqueCoupDetat } from "./politics";
import { creerGenerateur, melangerSeed, type GenerateurNombre } from "./random";
import {
  facteursMinistres,
  appliquerEffetsMinistres,
  appliquerReglesConstitutionnelles,
  criseCoalition,
} from "./ministres";
import { majSociete } from "./society";
import { chargerScenario } from "./scenarios";
import { appliquerEtape13 } from "./etape13";
import { appliquerAgenda, criseGravePour } from "./agenda";
import { appliquerSanteMensuelle, appliquerHabitudesDuMois } from "./sante";
import { avancerParlement, soutienParlementEtat } from "./parlement";
import {
  appliquerReactions,
  actualiserGroupes,
  reactionsBudget,
  reactionsLoi,
  decroitreReactions,
} from "./groupes";
import { actualiserRue, rueInitiale } from "./rue";
import { evaluerPromesses } from "./promesses";
import { synchroniserPiliers, initialiserPiliers } from "./piliers";
import { initialiserSociete } from "./societe";
import type { EtatSocialInitial } from "./societe";
import { LOIS } from "../data/lois";
import type {
  BudgetDetaille,
  ChangementStat,
  Country,
  DateJeu,
  EffetDiffere,
  GameState,
  ModeDepart,
  PolitiqueFiscale,
  ProfilPays,
  RapportMensuel,
  ReperesPays,
  Statistiques,
} from "./types";

/** Clés monétaires arrondies à 4 décimales pour garder la précision de la dette. */
const CLES_MONETAIRES = [
  "pib",
  "pibNominal",
  "tresor",
  "dette",
  "detteLocale",
  "detteDevises",
];
/**
 * États internes du moteur arrondis à 6 décimales : un arrondi à 0,01 bloquait
 * les petites variations mensuelles (taux effectif, effet budgétaire).
 */
const CLES_PRECISES = [
  "tauxInteretEfficace",
  "impulsionBudgetMontee",
  "impulsionBudget",
  "ajustementBudget",
  "ecartPibBudget",
];

/** PIB par habitant du pays, en dollars. */
function pibParHab(pays: Country): number {
  return (pays.pib_milliards * 1e9) / Math.max(pays.population, 1);
}

/** Richesse relative du pays : 0 pour un pays à 500 $/habitant, grand pour les pays riches. */
function richesseRelative(pays: Country): number {
  return Math.log(
    Math.max(pibParHab(pays), PIB_HAB_REFERENCE) / PIB_HAB_REFERENCE,
  );
}

/**
 * Croissance annuelle de long terme du pays : celle du profil
 * (economie_structurelle.croissance_potentielle) s'il existe ; sinon le champ
 * `croissance_potentielle` de countries.json ; sinon calculée avec un effet de
 * rattrapage fort pour les pays pauvres et émergents (étape 15).
 */
export function croissancePotentielle(
  pays: Country,
  profil?: ProfilPays,
): number {
  if (profil) return profil.economie_structurelle.croissance_potentielle;
  if (pays.croissance_potentielle !== undefined)
    return pays.croissance_potentielle;
  const rattrapage =
    Math.max(
      0,
      (CROISSANCE_SEUIL_PPC_RATTRAPAGE - pibParHab(pays)) /
        CROISSANCE_SEUIL_PPC_RATTRAPAGE,
    ) * CROISSANCE_RATTRAPAGE_MAX;
  return CROISSANCE_POTENTIELLE_DEFAUT + rattrapage;
}

/** Liberté de départ : selon le régime politique, réduite par la corruption. */
function liberteInitiale(pays: Country): number {
  const base = REGIME_LIBERTE_BASE[pays.regime];
  return borne(
    base - pays.corruption * 0.15,
    BORNES.liberte.min,
    BORNES.liberte.max,
  );
}

/** Équilibre du soutien de l'armée pour ce pays (puissance, corruption, régime, rôle politique). */
function soutienArmeeInitiale(pays: Country, roleArmee: number): number {
  const valeur =
    SOUTIEN_ARMEE_BASE +
    pays.puissance_militaire * SOUTIEN_ARMEE_EFFET_PUISSANCE +
    Math.max(pays.corruption - SOUTIEN_ARMEE_CORRUPTION_SEUIL, 0) *
      SOUTIEN_ARMEE_EFFET_CORRUPTION +
    (roleArmee - 50) * 0.15 +
    REGIME_BONUS_ARMEE[pays.regime];
  return borne(valeur, BORNES.soutienArmee.min, BORNES.soutienArmee.max);
}

/** Ajustements du mode « Situation réelle 2026 » selon le régime actuel du pays. */
function ajustementsModeReel(
  profil: ProfilPays,
): Partial<Record<keyof Statistiques, number>> {
  const scenario = chargerScenario(`${profil.id}_2026`);
  return AJUSTEMENTS_MODE_REEL[scenario.regime_actuel] ?? {};
}

/** Mentalité et économie de repli si un profil manque (ne devrait pas arriver). */
const ECONOMIE_REPLI = {
  croissance_potentielle: 1.5,
  chomage_structurel: 6,
  inflation_habituelle: 3,
  croissance_population: 0.8,
  part_informel: 30,
  tolerance_dette_marches: 90,
  interets_pourcent_pib_depart: 2,
  duree_moyenne_dette_ans: 7,
  part_dette_devises: 10,
  solde_budget_pourcent_pib: -3,
  monnaie: { nom: "", reserve_mondiale: false, arrimee: false, volatilite: 30 },
  dependances: [],
} satisfies ProfilPays["economie_structurelle"];

const MENTALITE_NEUTRE = {
  sensibilite_inflation: 50,
  sensibilite_chomage: 50,
  sensibilite_prix_alimentaires: 50,
  sensibilite_energie_services: 50,
  tolerance_impots: 50,
  tolerance_corruption: 50,
  attente_libertes: 50,
  tolerance_autoritarisme: 50,
  culture_contestation: 50,
  poids_religion: 50,
  nationalisme: 50,
  confiance_institutions: 50,
  role_politique_armee: 50,
  poids_jeunesse_connectee: 50,
} satisfies ProfilPays["mentalite"];

/** Retrouve l'économie structurelle du pays, avec un repli prudent si le profil manque. */
function economieDe(pays: Country): ProfilPays["economie_structurelle"] {
  const profil = profilPaysParId(pays.id);
  return profil ? profil.economie_structurelle : ECONOMIE_REPLI;
}

/** Retrouve la mentalité du pays, avec un repli neutre (50 = moyenne mondiale) si le profil manque. */
function mentaliteDe(pays: Country): ProfilPays["mentalite"] {
  const profil = profilPaysParId(pays.id);
  return profil ? profil.mentalite : MENTALITE_NEUTRE;
}

/**
 * La partie commence en janvier 2026 ; les données de départ sont celles de
 * 2025 (FMI). Le budget et le taux de départ sont donc ceux de 2025 ; dès le
 * premier mois, le moteur passe aux valeurs FMI de 2026.
 */
const ANNEE_DONNEES_DEPART = 2025;

/**
 * Taux d'intérêt de départ : taux implicite NET du FMI 2025 (tableau C) ; à
 * défaut, intérêts de départ du profil ÷ dette.
 */
function tauxDepart(
  pays: Country,
  economie: ProfilPays["economie_structurelle"],
): number {
  return (
    tauxInteretBase(pays.id, ANNEE_DONNEES_DEPART) ??
    (economie.interets_pourcent_pib_depart / pays.dette_pourcent_pib) * 100
  );
}

/**
 * Statistiques de départ du pays, calculées à partir de ses données
 * réalistes et de son profil (aucun chiffre en dur) : tout vient de
 * countries.json, profils_pays.json et des coefficients de constants.ts.
 */
export function statistiquesInitiales(
  pays: Country,
  modeDepart: ModeDepart = "classique",
): Statistiques {
  const profil = profilPaysParId(pays.id);
  const mentalite = mentaliteDe(pays);
  const economie = economieDe(pays);
  const richesse = richesseRelative(pays);
  // Indice de développement (santé, éducation, infrastructures) selon la richesse.
  const developpement = 20 + 9 * richesse;

  const soutienArmee = soutienArmeeInitiale(
    pays,
    mentalite.role_politique_armee,
  );
  const liberte = liberteInitiale(pays);
  const criminalite = borne(
    15 + pays.corruption * 0.3 + Math.max(pays.chomage - 8, 0) * 0.5,
    BORNES.criminalite.min,
    BORNES.criminalite.max,
  );
  // Stabilité de départ (problème 4) : score WGI « Political Stability and
  // Absence of Violence » 2024 (Banque mondiale, 0–100). Madagascar : le
  // score 2024 date d'avant la prise de pouvoir militaire d'octobre 2025,
  // applique une baisse de départ estimée (statut « estimation »).
  const stabiliteScoreWgi = SCORES_STABILITE_WGI[pays.id] ?? 50;
  const abatStabiliteMDG = pays.id === "MDG" ? 8 : 0;
  const stabilite = borne(
    stabiliteScoreWgi - abatStabiliteMDG,
    BORNES.stabilite.min,
    BORNES.stabilite.max,
  );
  // Niveau de départ des tensions sociales : culture de contestation du pays
  // (grèves, manifestations) — séparé de la stabilité (étape 03C).
  const tensions = borne(
    TENSIONS_BASE_MIN +
      mentalite.culture_contestation * TENSIONS_EFFET_CONTESTATION,
    BORNES.tensions.min,
    BORNES.tensions.max,
  );

  const detteDepart = (pays.pib_milliards * pays.dette_pourcent_pib) / 100;
  const detteDevisesDepart = detteDepart * (economie.part_dette_devises / 100);

  const stats: Statistiques = {
    // Effet « lune de miel » : la popularité démarre au-dessus de 50 au début
    // du mandat, puis s'use progressivement (étape 03C).
    popularite: POPULARITE_REPERE + HONEYMOON_DEPART,
    stabilite,
    tensions,
    pib: pays.pib_milliards,
    pibNominal: pays.pib_milliards,
    croissance:
      TRAJECTOIRES_FMI[pays.id]?.croissance["2026"] ?? pays.croissance,
    tresor: arrondi(pays.pib_milliards * TRESOR_PART_PIB_INITIALE, 4),
    // Dette totale = dette locale + dette en devises (audit défaut 2).
    // Arrondis séparés puis somme exacte : l'égalité est vraie dès le départ.
    dette: arrondi(
      arrondi(detteDepart - detteDevisesDepart, 4) +
        arrondi(detteDevisesDepart, 4),
      4,
    ),
    detteLocale: arrondi(detteDepart - detteDevisesDepart, 4),
    // Dette en devises : part de la dette en devises étrangères, en milliards
    // de dollars (valeur en monnaie locale). Départ = dette × part_dette_devises %.
    detteDevises: arrondi(detteDevisesDepart, 4),
    // Taux d'intérêt effectif de départ = taux implicite NET du FMI 2025
    // (audit 03C, correction 2). Ensuite : taux de base FMI de l'année + prime
    // (majEconomie).
    tauxInteretEfficace: tauxDepart(pays, economie),
    inflation: TRAJECTOIRES_FMI[pays.id]?.inflation["2026"] ?? pays.inflation,
    chomage: pays.chomage,
    // Effet budgétaire sur le niveau du PIB : nul au départ (audit défaut 1).
    impulsionBudgetMontee: 0,
    impulsionBudget: 0,
    ajustementBudget: 0,
    ecartPibBudget: 0,
    croissanceHorsBudget:
      TRAJECTOIRES_FMI[pays.id]?.croissance["2026"] ?? pays.croissance,
    croissanceReference:
      TRAJECTOIRES_FMI[pays.id]?.croissance["2026"] ?? pays.croissance,
    corruption: pays.corruption,
    criminalite,
    sante: borne(developpement, BORNES.sante.min, BORNES.sante.max),
    education: borne(
      developpement + 5,
      BORNES.education.min,
      BORNES.education.max,
    ),
    infrastructures: borne(
      developpement,
      BORNES.infrastructures.min,
      BORNES.infrastructures.max,
    ),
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

  // Mode « Situation réelle 2026 » : petits ajustements neutres selon la
  // situation politique réelle du pays (transition, coalition, ajustement…).
  if (profil && modeDepart === "reel_2026") {
    const ajustements = ajustementsModeReel(profil);
    for (const cle of Object.keys(ajustements) as (keyof Statistiques)[]) {
      const delta = ajustements[cle] ?? 0;
      const limites = BORNES[cle as keyof typeof BORNES];
      stats[cle] = limites
        ? borne(stats[cle] + delta, limites.min, limites.max)
        : stats[cle] + delta;
    }
  }

  return stats;
}

/**
 * Choix fiscaux de départ (problème 1, règle 20). La pression fiscale nominale
 * est un levier du joueur (popularité, variations) ; les RECETTES de départ
 * viennent des données RÉELLES (FMI Fiscal Monitor 2026). Les dépenses des
 * ministères (hors intérêts) = recettes − solde réel − intérêts de départ : le
 * pays démarre avec son déficit (ou excédent) réel. L'informel, la corruption
 * et la capacité de l'État sont DÉJÀ inclus dans les chiffres réels : ils ne
 * réduisent plus le niveau de départ, seulement l'efficacité d'une variation.
 */
export function politiqueFiscaleInitiale(pays: Country): PolitiqueFiscale {
  const tauxImpots = borne(
    TAUX_IMPOTS_MIN + richesseRelative(pays) * TAUX_IMPOTS_EFFET_RICHESSE,
    TAUX_IMPOTS_MIN,
    TAUX_IMPOTS_MAX,
  );
  const economie = economieDe(pays);
  // Dépenses des ministères (hors intérêts) au départ = base FMI 2025 :
  // recettes − solde primaire (audit 03C, correction 1).
  // À défaut : recettes réelles − solde réel − intérêts du profil.
  const base = budgetSansAction(pays.id, ANNEE_DONNEES_DEPART);
  const depenses =
    base?.depensesHorsInterets ??
    (DONNEE_FISCALES[pays.id]?.recettes ?? 20) -
      economie.solde_budget_pourcent_pib -
      economie.interets_pourcent_pib_depart;
  return {
    tauxImpots: arrondi(tauxImpots, 2),
    depensesPubliquesPourcentPib: arrondi(depenses, 2),
  };
}

/** Résultat de l'initialisation d'une nouvelle partie pour un pays. */
export interface InitialisationPartie {
  statistiques: Statistiques;
  politiqueFiscale: PolitiqueFiscale;
  /** Repères du pays : l'identité économique et politique de départ. */
  reperes: ReperesPays;
  /** Blocs sociaux initiaux créés par le moteur, jamais par le store. */
  societe: EtatSocialInitial;
}

/** Prépare toutes les valeurs de départ d'une partie avec le pays choisi. */
export function initialiserPartie(
  pays: Country,
  modeDepart: ModeDepart = "classique",
): InitialisationPartie {
  const statistiques = statistiquesInitiales(pays, modeDepart);
  const politiqueFiscale = politiqueFiscaleInitiale(pays);
  const economie = economieDe(pays);

  const reperes: ReperesPays = {
    // Recettes de départ RÉELLES (FMI 2025).
    // Ensuite, la base suit la trajectoire FMI mois par mois (majEconomie).
    recettesPourcent:
      budgetSansAction(pays.id, ANNEE_DONNEES_DEPART)?.recettes ??
      DONNEE_FISCALES[pays.id]?.recettes ??
      20,
    tauxImpots: politiqueFiscale.tauxImpots,
    depensesPubliques: politiqueFiscale.depensesPubliquesPourcentPib,
    // Croissance potentielle = valeur 2030 de la trajectoire FMI (ancre de
    // long terme ; la trajectoire annuelle est dans recherche_economique).
    croissancePotentielle:
      TRAJECTOIRES_FMI[pays.id]?.croissance["2030"] ?? pays.croissance,
    croissanceInitiale:
      TRAJECTOIRES_FMI[pays.id]?.croissance["2026"] ?? pays.croissance,
    dettePourcent: pays.dette_pourcent_pib,
    // Intérêts de départ du profil (2024, recherche 03C) et taux de départ
    // (taux NET du FMI, audit 03C correction 2).
    interetsDepartPourcent: economie.interets_pourcent_pib_depart,
    tauxInteretDepart: statistiques.tauxInteretEfficace,
    dureeMoyenneDette: economie.duree_moyenne_dette_ans,
    partDetteDevises: economie.part_dette_devises,
    corruption: pays.corruption,
    // Chômage structurel : celui du profil (identité du pays).
    chomage: economie.chomage_structurel,
    // Inflation et tensions de départ (repères des cibles, étape 03C).
    inflation: statistiques.inflation,
    tensions: statistiques.tensions,
    stabilite: statistiques.stabilite,
    soutienArmee: statistiques.soutienArmee,
    sante: statistiques.sante,
    education: statistiques.education,
    infrastructures: statistiques.infrastructures,
    environnement: statistiques.environnement,
    criminalite: statistiques.criminalite,
    liberte: statistiques.liberte,
  };

  const societe = initialiserSociete({ pays, statistiques, tour: 0 });
  return { statistiques, politiqueFiscale, reperes, societe };
}

/** Avance la date d'un mois (1 tour = 1 mois). */
function moisSuivant(date: DateJeu): DateJeu {
  if (date.mois === 12) return { mois: 1, annee: date.annee + 1 };
  return { mois: date.mois + 1, annee: date.annee };
}

/**
 * Rapport de DÉPART (étape 04, correction A1) : le premier briefing et le
 * premier sondage, calculés au mois 1 AVANT tout tour. La partie commence en
 * pause avec ce rapport ouvert (le briefing ne plante pas : `rapport` n'est
 * jamais null quand l'écran principal s'affiche).
 *
 * Les changements sont nuls (pas de tour joué) : les causes sont vides et les
 * deltas à 0. Les finances sont estimées à partir de l'état initial (base FMI
 * de départ), sans avancer la simulation.
 */
export function rapportDepart(etat: GameState): RapportMensuel {
  const stats = etat.statistiques;
  const pibNominal = stats.pibNominal;
  // Finances de départ (base FMI du pays, sans tour).
  const recettes = (pibNominal * etat.reperes.recettesPourcent) / 100 / 12;
  const depensesHorsInterets =
    (pibNominal * etat.reperes.depensesPubliques) / 100 / 12;
  const interets = (stats.dette * stats.tauxInteretEfficace) / 100 / 12;
  const depenses = depensesHorsInterets + interets;
  const risques = risquesRenversement(
    stats,
    etat.difficulte,
    mentaliteDe(etat.pays).role_politique_armee,
  );
  // Sondage de départ (tour 0), avec le générateur réservé au sondage.
  const sondage = sondageMensuel(
    stats,
    generateurSondage(etat.seed, 0),
    etat.pays.regime,
    etat.niveauDeJeu,
    etat.pays.id,
  );
  const changements: ChangementStat[] = CLES_RAPPORT.map((cle) => ({
    cle,
    ancien: stats[cle as keyof Statistiques] as number,
    nouveau: stats[cle as keyof Statistiques] as number,
    delta: 0,
    causes: [],
  }));
  return {
    date: { ...etat.date },
    finances: {
      recettes: arrondi(recettes, 3),
      depenses: arrondi(depenses, 3),
      solde: arrondi(recettes - depenses, 3),
      tauxInteret: arrondi(stats.tauxInteretEfficace, 2),
      dettePourcentPib: arrondi((stats.dette / pibNominal) * 100, 1),
      criseMarches: false,
    },
    changements,
    risques,
    sondage,
  };
}

/** Arrondit toutes les statistiques (nombres propres, comparaisons fiables). */
function arrondirStatistiques(stats: Statistiques): void {
  const cles = Object.keys(stats) as (keyof Statistiques)[];
  for (const cle of cles) {
    const valeur = stats[cle];
    if (cle === "population") {
      stats[cle] = Math.round(valeur);
    } else {
      const decimales = CLES_PRECISES.includes(cle)
        ? 6
        : CLES_MONETAIRES.includes(cle)
          ? 4
          : 2;
      stats[cle] = arrondi(valeur, decimales);
    }
  }
  // Dette totale = dette locale + dette en devises, exactement (audit défaut 2).
  stats.dette = arrondi(stats.detteLocale + stats.detteDevises, 4);
}

/**
 * Avance la partie d'un mois : 1 tour = 1 mois.
 * Renvoie le nouvel état de la partie et le rapport des changements.
 * Le générateur aléatoire est déterministe : même graine → même résultat.
 */
export function nextTurn(
  etat: GameState,
  aleatoire?: GenerateurNombre,
  modeAuto = false,
): {
  etat: GameState;
  rapport: RapportMensuel;
  raison?: "partie_terminee" | "choix_fin_mandat_requis";
} {
  if (etat.fin) {
    return { etat, rapport: rapportDepart(etat), raison: "partie_terminee" };
  }
  if (etat.finMandatEnAttente) {
    return {
      etat,
      rapport: rapportDepart(etat),
      raison: "choix_fin_mandat_requis",
    };
  }
  // Un renversement parlementaire ne vaut que pour le mois qui vient d'être joué.
  // On réinitialise une copie avant de calculer le mois suivant : l'état fourni reste immuable.
  etat = { ...etat, renverseParlement: false };
  const gen = aleatoire ?? creerGenerateur(etat.seed + etat.tour);
  const pays = etat.pays;
  const economie = economieDe(pays);
  const mentalite = mentaliteDe(pays);
  const profilSociete = profilPaysParId(pays.id);
  const groupesAvantAction = etat.groupes;
  const groupesAvantMois = groupesAvantAction
    ? decroitreReactions(groupesAvantAction)
    : undefined;
  const etatSociete: GameState = groupesAvantMois
    ? {
        ...etat,
        groupes: groupesAvantMois,
        loyautePolice:
          etat.loyautePolice ??
          Number(
            profilSociete?.indicateurs_realisme.loyaute_police.valeur ?? 50,
          ),
        rue: etat.rue ?? rueInitiale(),
      }
    : etat;
  if (!etatSociete.piliers && etatSociete.groupes)
    etatSociete.piliers = initialiserPiliers(etatSociete, etatSociete.groupes);

  // Copie de travail : l'état fourni n'est jamais modifié.
  let stats: Statistiques = { ...etat.statistiques };
  const avant: Statistiques = { ...etat.statistiques };
  // Registre des causes du mois (rapport « pourquoi », étape 04 point 4).
  // Collecte passive : ne modifie aucun calcul (non-régression règle 21).
  const registre = new RegistreCauses();

  // Étape 05 : calcul des leviers globaux à partir du budget détaillé
  // (plan §3). Sans action (budget vide), on retrouve exactement les repères
  // du pays : les chiffres de l'audit sont identiques (règle d'or 1).
  // Compatibilité non-régression : si le budget est VIDE (toutes les
  // variations à 0), le levier fiscale de l'état est utilisé tel quel
  // (comme avant l'étape 05) : les appels directs sur le levier fiscale
  // (tests du moteur) conservent leur comportement.
  const budget = etat.budget ?? budgetVide();
  const budgetActif =
    Object.values(budget.variationsImpots).some((v) => v !== 0) ||
    Object.values(budget.variationsPostes).some((v) => v !== 0);
  let fiscale: PolitiqueFiscale;
  if (budgetActif) {
    const leviers = agregerBudget(etat.pays.id, etat.reperes, budget);
    fiscale = {
      tauxImpots: leviers.tauxImpots,
      depensesPubliquesPourcentPib: leviers.depensesPubliquesPourcentPib,
      facteurCroissanceImpots: leviers.facteurCroissanceImpots,
    };
  } else {
    fiscale = etat.politiqueFiscale;
  }
  // Chocs de prix de la TVA/accises (plan §4c) : la somme des chocs encore
  // actifs s'ajoute à l'inflation ce mois-ci ; `chocPrixApplique` est la part
  // déjà incluse dans l'inflation du mois précédent.
  const chocsPrix = etat.chocsPrix ?? [];
  const chocPrixAvant = etat.chocPrixApplique ?? 0;
  const chocPrixApres = chocsPrix.reduce((somme, c) => somme + c.valeur, 0);

  // Étape 08 : la capacité de l'État est calculée AVANT l'économie et la
  // société : elle est remplacée, PAR POSTE, par l'efficacité du ministre
  // (plan §5). Avec des ministres neutres ou absents, l'efficacité = capacité
  // de l'État : non-régression parfaite (règle d'or 1).
  const capaciteEtat = profilPaysParId(etat.pays.id)?.indicateurs_realisme.capacite_etat.valeur as number ?? 100;
  // Étape 08 : ministres en poste (absent = neutres implicites). Les facteurs
  // sont calculés à partir des statistiques de départ du mois. Étape 08,
  // point 6 : `corruptionNeutre` utilise la corruption de DÉPART du pays
  // (repères), pas celle du mois.
  const ministres = etat.ministres ?? {};
  const facteursMinistresMois = facteursMinistres(ministres, capaciteEtat, stats, etat.reperes.corruption);
  const libertePresse =
    profilPaysParId(etat.pays.id)?.indicateurs_realisme.liberte_presse.valeur as number ?? 50;

  // 1. Économie : finances (informel + capacité fiscale, tolérance dette du
  //    pays), croissance (potentielle du pays), PIB, inflation (ancre du pays),
  //    chômage (ancré sur le structurel du pays).
  // Étape 08 : le ministre de l'Économie module le rendement des impôts
  // (plan §5) : facteur multiplicatif sur les recettes. 1 = ministre neutre.
  const finances = majEconomie(
    stats,
    fiscale,
    etat.reperes,
    economie,
    gen,
    etat.pays.id,
    etat.date.annee,
    etat.date.mois,
    registre,
    chocPrixAvant,
    chocPrixApres,
    facteursMinistresMois.facteurRecettes,
  );
  // 2. Société : santé, éducation, infrastructures, environnement, criminalité,
  //    population (démographie propre au pays). L'efficacité des dépenses est
  //    modulée par la capacité de l'État (étape 03C, « annoncer ≠ réaliser »).
  //    Étape 05 : les effets sur les indices sociaux utilisent des écarts
  //    PAR POSTE du budget (plan §4a).
  // Étape 08 : l'efficacité PAR POSTE du ministre remplace la capacité de
  // l'État (plan §5). Avec des ministres neutres : efficacité = capacité →
  // non-régression parfaite (règle d'or 1).
  majSociete(
    stats,
    fiscale,
    etat.reperes,
    economie,
    gen,
    capaciteEtat,
    registre,
    budget,
    etat.pays.id,
    facteursMinistresMois.efficacitesParPoste,
  );
  // 3. Politique : popularité (sensibilités du pays, lune de miel et usure du
  //    pouvoir), stabilité, soutiens, tensions sociales. Le type de système
  //    et le niveau de jeu modulent la vitesse de convergence et l'usure.
  //    Étape 05 : les effets nouveaux (défense, social) utilisent des écarts
  //    PAR POSTE du budget (plan §4a).
  majPolitique(
    stats,
    fiscale,
    etat.reperes,
    mentalite,
    etat.pays.regime,
    etat.difficulte,
    gen,
    etat.tourDebutMandatSuccesseur === undefined ? etat.tour : Math.max(0, etat.tour - etat.tourDebutMandatSuccesseur),
    profilPaysParId(etat.pays.id)?.systeme_politique.type,
    etat.niveauDeJeu,
    registre,
    budget,
    etat.pays.id,
    capaciteEtat,
    facteursMinistresMois.efficacitesParPoste,
    etat.bonusLuneDeMielMultiplicateur ?? 1,
  );
  // Étape 08 : effets mensuels des ministres (Justice §5, environnement §5,
  // scandales §8, vérité §7). Flux de hasard SÉPARÉ (plan §1.2).
  // Avec des ministres neutres : aucun effet (non-régression règle d'or 1).
  // Les scandales / vérité ne se déclenchent que si les événements sont activés.
  const ministresGen = creerGenerateur(melangerSeed(etat.seed, 'ministres') + etat.tour);
  const effetsMinistres = appliquerEffetsMinistres(
    stats,
    ministres,
    ministresGen,
    libertePresse,
    registre,
    etat.evenementsActifs ?? true,
  );
  // Étape 08, point 2 : règles constitutionnelles mensuelles (IND départ
  // technocrate, crise de coalition DEU/ZAF).
  const reglesConstitutionnelles = appliquerReglesConstitutionnelles(
    ministres,
    etat.pays.id,
    etat.tour,
  );
  // Étape 08, point 4 : crise de coalition — le choc (stabilité −5,
  // popularité −2) s'applique une seule fois, au mois où la crise COMMUNE
  // (passage pas de crise → crise), via le drapeau `criseCoalitionEnCours`.
  // Les mois suivants où la crise persiste : PAS de nouveau choc.
  const ministresApres = reglesConstitutionnelles.ministres;
  // Étape 08, point 4 (série 3) : révélation des chiffres sur une COPY.
  // `appliquerEffetsMinistres` ne touche pas à l'état d'avant ; on applique
  // `chiffresReveles: true` sur `ministresApres` (copie), sans mutation de
  // l'état d'avant : `etat.ministres` garde `chiffresReveles` absent/false.
  for (const nom of effetsMinistres.chiffresTruques) {
    for (const [id, m] of Object.entries(ministresApres)) {
      if (m.nomComplet === nom) {
        ministresApres[id] = { ...m, chiffresReveles: true };
        break;
      }
    }
  }
  const criseAvant =
    etat.criseCoalitionEnCours ?? criseCoalition(ministres, etat.pays.id);
  const criseApres = criseCoalition(ministresApres, etat.pays.id);
  // Messages du rapport (étape 08, points 4 et 5) : causes nommées pour le
  // briefing (crise de coalition, départ du technocrate IND).
  const messagesRapport: { cle: string; nom?: string }[] = [];
  for (const msg of reglesConstitutionnelles.messages) {
    if (msg === 'crise_coalition') {
      // Afficher la crise chaque mois où elle est active (le CHOC n'est qu'une fois).
      if (criseApres) messagesRapport.push({ cle: 'ministeres.crise_coalition' });
    } else if (msg.startsWith('indis_depart_technocrate:')) {
      messagesRapport.push({ cle: 'ministeres.indis_depart_technocrate', nom: msg.split(':')[1] });
    }
  }
  if (!criseAvant && criseApres) {
    stats.stabilite = borne(stats.stabilite - 5, 0, 100);
    stats.popularite = borne(stats.popularite - 2, 0, 100);
    registre.ajouter('stabilite', 'crise_coalition', -5);
    registre.ajouter('popularite', 'crise_coalition', -2);
  }
  // Étape 08, point 4 : scandales → événement `scandale_ministre` forcé
  // (avec le nom du ministre). Étape 08, point 3 : vérité sort → événement
  // « Chiffres truqués ». Si une carte est déjà ouverte, le mois suivant.
  const evenementsAvant = etatEvenementsDe(etat);
  const enCoursAvant = evenementsAvant.enCours ?? [];
  const forcesEnAttenteAvant = evenementsAvant.forcesEnAttente ?? [];
  // Étape 08, point 3b : si une carte est déjà ouverte, les scandales /
  // chiffres truqués ne sont PAS perdus — ils vont dans `forcesEnAttente` et
  // sont injectés le premier mois sans carte ouverte (une seule carte forcée
  // par mois). Point 10 : quand une carte est forcée, on passe une COPIE de
  // `evenements` dans etatPourEvenements (pas de mutation de l'objet du mois
  // précédent).
  const nouvelles: { id: string; nomMinistre: string }[] = [];
  for (const nom of effetsMinistres.scandales) {
    nouvelles.push({ id: 'scandale_ministre', nomMinistre: nom });
  }
  for (const nom of effetsMinistres.chiffresTruques) {
    nouvelles.push({ id: 'chiffres_truques_ministre', nomMinistre: nom });
  }
  const forces: { id: string; nomMinistre: string }[] = [];
  const forcesEnAttente = [...forcesEnAttenteAvant];
  if (etat.evenementsActifs !== false) {
    if (enCoursAvant.length === 0) {
      // Pas de carte ouverte : injecter une seule carte forcée (en attente
      // d'abord, puis les nouvelles). Le reste va en attente.
      const prise = forcesEnAttente.shift() ?? nouvelles.shift();
      if (prise) forces.push(prise);
      forcesEnAttente.push(...nouvelles);
    } else {
      // Une carte est ouverte : les nouvelles vont en attente (non perdues).
      forcesEnAttente.push(...nouvelles);
    }
  }
  // Étape 07 : événements (flux de hasard SÉPARÉ, plan §1.2). Appliqués après
  // la politique, avant les effets différés. Collecte passive des causes.
  // `etatApresEvenements` porte les effets différés des choix et l'état
  // `evenements` (en cours, historique, délais, drapeaux, §9).
  // On passe les statistiques APRÈS la politique : les effets des événements
  // s'appliquent sur le résultat de la convergence, pas sur les stats initiales
  // (sinon les causes de la politique seraient perdues et ne correspondraient
  // plus au delta du rapport).
  // Étape 08 : les événements forcés (scandale / chiffres truqués) sont
  // injectés dans `enCours` AVANT le calcul, pour qu'ils s'affichent en
  // priorité (la carte s'ouvre sur le 1er en attente).
  // NON-RÉGRESSION : l'objet `evenements` est injecté MÊME REFÉRENCE que
  // celui de `etat` (comme avant l'étape 08) — `calculerEvenements` le
  // mute en place et le rend au nouvel état. Créer un objet nouveau briserait
  // l'aliasing des états historisés (les tests de saison dépendent de ce
  // comportement : les snapshots partagent l'objet `evenements` final).
  const enCoursInjectes =
    forces.length > 0
      ? [
          ...enCoursAvant,
          ...forces.map((f) => ({
            id: f.id,
            date: etat.date,
            phaseIndex: 0,
            choix: modeAuto ? (f.id === 'scandale_ministre' ? 2 : 1) : null,
            titre: { fr: 'Événement ministériel', en: 'Ministerial event' },
            nomMinistre: f.nomMinistre,
          })),
        ]
      : enCoursAvant;
  // `etat.evenements` est garanti présent (etatEvenementsDe crée un vide
  // temporaire si absent). Point 10 : si des cartes sont forcées (ou qu'il y
  // a des forces en attente à persister), on ne mute PAS l'objet `etat.evenements`
  // du mois précédent — on passe une COPIE dans etatPourEvenements. Sans
  // carte forcée et sans attente, rien ne change.
  if (!etat.evenements) etat.evenements = etatEvenementsVide();
  const evenementsModifie = forces.length > 0 || forcesEnAttente.length !== forcesEnAttenteAvant.length;
  let etatPourEvenements: GameState = {
    ...etatSociete,
    statistiques: stats,
    ministres: ministresApres,
  };
  if (evenementsModifie) {
    etatPourEvenements = {
      ...etatSociete,
      statistiques: stats,
      ministres: ministresApres,
      evenements: {
        ...evenementsAvant,
        enCours: forces.length > 0 ? enCoursInjectes : enCoursAvant,
        forcesEnAttente,
      },
    };
  }
  const eve = calculerEvenements(etatPourEvenements, registre, modeAuto, {
    fAgriculture: facteursMinistresMois.fAgriculture,
    fEnergie: facteursMinistresMois.fEnergie,
    fTravail: facteursMinistresMois.fTravail,
  });
  stats = eve.stats;
  let etatApresEvenements = eve.etat;
  const capitalCoutEvenements = eve.capitalCout;

  // Les risques de renversement sont calculés après l'ensemble des effets sociaux du mois.

  // 5. Effets différés : les décisions dont le délai est écoulé se produisent
  //    aujourd'hui (système d'effets différés, feuille de route §2.5). La liste
  //    est mise à jour : les effets appliqués ne restent pas en attente. Les
  //    effets différés des choix d'événements (étape 07) sont inclus.
  const {
    stats: statsApresEffets,
    restants: effetsRestants,
    promesses: promessesApresEffets,
  } = appliquerEffetsDifferes(
    stats,
    etatApresEvenements.effetsDifferes,
    etat.tour,
    registre,
    etatApresEvenements.promesses,
  );
  stats = statsApresEffets;
  etatApresEvenements = {
    ...etatApresEvenements,
    promesses: promessesApresEffets,
  };

  // Étape 09 : flux de hasard institutionnel séparé du moteur économique.
  // Sans loi/action, les seules statistiques potentiellement différentes sont
  // le soutien parlementaire dérivé des sièges (règle d'or §1).
  const resultatParlement = avancerParlement(etatSociete, stats, registre);
  if (resultatParlement.parlement) {
    const soutienAvantAjustement = stats.soutienParlement;
    const soutienSieges = soutienParlementEtat(
      etat.pays.id,
      resultatParlement.parlement,
    );
    if (soutienSieges !== undefined) {
      stats.soutienParlement = soutienSieges;
      registre.ajouter(
        "soutienParlement",
        "parlement",
        soutienSieges - soutienAvantAjustement,
      );
    }
  }

  let etatSocial = etatApresEvenements;
  if (etatSocial.groupes) {
    let groupesCourants = etatSocial.groupes!;
    const loisPassees = resultatParlement.loisPassees
      .map((id) => LOIS.find((loi) => loi.id === id))
      .filter((loi): loi is NonNullable<typeof loi> => !!loi);
    for (const loi of loisPassees)
      if (loi.reactionsGroupes) {
        etatSocial = appliquerReactions(
          etatSocial,
          reactionsLoi(loi.reactionsGroupes, groupesCourants).map((r) => ({
            ...r,
            cause: `loi:${loi.id}`,
          })),
        );
        groupesCourants = etatSocial.groupes!;
      }
    if (loisPassees.some((loi) => loi.id === "censure_internet")) {
      const media = groupesCourants.groupes.medias;
      groupesCourants = {
        ...groupesCourants,
        groupes: {
          ...groupesCourants.groupes,
          medias: { ...media, influence: borne(media.influence - 30, 0, 100) },
        },
      };
      etatSocial = { ...etatSocial, groupes: groupesCourants };
      etatSocial = appliquerReactions(etatSocial, [
        { groupe: "jeunes", valeur: -8, cause: "loi:censure_internet" },
      ]);
      groupesCourants = etatSocial.groupes!;
    }
    const refAvant = etatSociete.parlement?.budgetReference;
    const refApres = resultatParlement.parlement?.budgetReference;
    const budgetAdopte =
      !!refApres &&
      (!!resultatParlement.parlement?.budgetCause ||
        JSON.stringify(refAvant) !== JSON.stringify(refApres));
    if (budgetAdopte && resultatParlement.budget) {
      const ancienBudget = refAvant
        ? {
            ...resultatParlement.budget,
            variationsImpots:
              refAvant.variationsImpots as typeof resultatParlement.budget.variationsImpots,
            variationsPostes:
              refAvant.variationsPostes as typeof resultatParlement.budget.variationsPostes,
          }
        : (etat.budget ?? budgetVide());
      let reactions = reactionsBudget(ancienBudget, resultatParlement.budget);
      if (
        loisPassees.some(
          (loi) => loi.id === "ir_hausse" || loi.id === "ir_baisse",
        )
      )
        reactions = reactions.filter((r) => r.cause !== "budget:ir");
      if (loisPassees.some((loi) => loi.id === "hausse_tva"))
        reactions = reactions.filter((r) => r.cause !== "budget:tva");
      etatSocial = appliquerReactions(etatSocial, reactions);
      groupesCourants = etatSocial.groupes!;
    }
    const groupeResultat = actualiserGroupes(
      stats,
      groupesCourants,
      registre,
      groupesAvantAction,
    );
    stats = groupeResultat.stats;
    etatSocial = { ...etatSocial, groupes: groupeResultat.groupes };
    const rueResultat = actualiserRue(etatSocial, stats, registre);
    stats = rueResultat.stats;
    etatSocial = { ...etatSocial, rue: rueResultat.rue };
    if (etatSocial.piliers) {
      const piliers = synchroniserPiliers(
        etatSocial.piliers,
        stats,
        groupeResultat.groupes,
        etatSocial.loyautePolice ?? 50,
      );
      const criseAvant = etatSocial.piliers.criseRegime;
      etatSocial = {
        ...etatSocial,
        piliers: { ...piliers, criseRegime: piliers.criseRegime || criseAvant },
        rue: {
          ...(etatSocial.rue ?? rueInitiale()),
          crisesRegime:
            (etatSocial.rue?.crisesRegime ?? 0) +
            (!criseAvant && piliers.criseRegime ? 1 : 0),
        },
      };
    }
  }
  if (etatSocial.promesses) {
    const promesses = evaluerPromesses(
      { ...etatSocial, statistiques: stats },
      registre,
    );
    stats = promesses.stats;
    etatSocial = { ...promesses.etat, statistiques: stats };
  }
  const risquesBruts = risquesRenversement(
    stats,
    etat.difficulte,
    mentalite.role_politique_armee,
  );
  const poidsPilierArmee =
    etatSocial.piliers?.piliers.find((pilier) => pilier.id === "armee")
      ?.poids ?? mentalite.role_politique_armee;
  const risques = ajusterRisqueCoupDetat(
    risquesBruts,
    stats.soutienArmee,
    poidsPilierArmee,
    mentalite.role_politique_armee,
  );

  arrondirStatistiques(stats);

  // 6. Capital politique : régénération mensuelle (point 6). Le gain dépend
  //    de la popularité, du parlement et de la stabilité du mois. Le coût en
  //    capital des choix d'événements (étape 07) est déduit du gain.
  // Le capital politique ne descend jamais sous 0 (règle de correction
  // étape 07) : le coût des choix d'événements ne peut pas rendre le
  // capital négatif, même en mode jeu où le joueur pourrait choisir un
  // choix coûteux avec un capital insuffisant.
  const capitalRaw =
    appliquerGainCapital(
      etat.capitalPolitique,
      stats,
      etat.niveauDeJeu,
      etat.tourDebutMandatSuccesseur === undefined ? etat.tour : Math.max(0, etat.tour - etat.tourDebutMandatSuccesseur),
      etat.bonusLuneDeMielMultiplicateur ?? 1,
    ) - capitalCoutEvenements;
  const capital = Math.max(0, capitalRaw);

  // 7. Sondage du mois (point 5) : chiffre affiché dans la barre Popularité.
  // Générateur RÉSERVÉ au sondage (graine indépendante du tour).
  const sondage = sondageMensuel(
    stats,
    generateurSondage(etat.seed, etat.tour),
    etat.pays.regime,
    etat.niveauDeJeu,
    etat.pays.id,
  );

  // 5. Rapport mensuel des changements (le formatage des textes se fera à l'étape 04).
  const changements: ChangementStat[] = CLES_RAPPORT.map((cle) => {
    const ancien = avant[cle];
    const nouveau = stats[cle];
    return {
      cle,
      ancien: arrondi(ancien, 2),
      nouveau: arrondi(nouveau, 2),
      delta: arrondi(nouveau - ancien, 2),
      causes: registre.causesPour(cle),
    };
  });
  const credibiliteAvant = etat.promesses?.credibilite;
  const credibiliteApres = etatSocial.promesses?.credibilite;
  if (
    credibiliteAvant !== undefined &&
    credibiliteApres !== undefined &&
    credibiliteAvant !== credibiliteApres
  ) {
    changements.push({
      cle: "credibilite",
      ancien: arrondi(credibiliteAvant, 2),
      nouveau: arrondi(credibiliteApres, 2),
      delta: arrondi(credibiliteApres - credibiliteAvant, 2),
      causes: registre.causesPour("credibilite"),
    });
  }

  const date = moisSuivant(etat.date);
  // Étape 05, plan §7 : le budget fait partie de l'état — il est copié par
  // la simulation comme les autres champs (prêt pour la sauvegarde, §7).
  // Chaque choc de prix perd un mois ; il disparaît après son 12e mois (§4c).
  const chocsRestants = chocsPrix
    .map((c) => ({ valeur: c.valeur, moisRestants: c.moisRestants - 1 }))
    .filter((c) => c.moisRestants > 0);
  const nouvelEtat: GameState = {
    ...etat,
    statistiques: stats,
    date,
    tour: etat.tour + 1,
    effetsDifferes: effetsRestants,
    capitalPolitique: capital,
    budget: resultatParlement.budget ?? etat.budget ?? budgetVide(),
    chocsPrix: chocsRestants,
    chocPrixApplique: chocPrixApres,
    // Étape 07 : état des événements (en cours, historique, délais, drapeaux).
    evenements: etatApresEvenements.evenements,
    evenementsActifs: etat.evenementsActifs,
    // Étape 08 : ministres en poste (règles constitutionnelles appliquées :
    // départ du technocrate IND au point 5) et candidats en cours (copiés
    // par la simulation comme les autres champs — prêts pour la sauvegarde, §9).
    ministres: ministresApres,
    candidatsEnCours: etat.candidatsEnCours,
    // Étape 08, point 8d : la liste des postes remaniés est vidée à la fin
    // du mois (le bénéfice « nomination gratuite » ne dure qu'un mois).
    remaniementPostes: [],
    // Étape 08, point 4 : drapeau de crise de coalition (rémémoré pour que
    // le choc ne se répète pas les mois suivants).
    criseCoalitionEnCours: criseApres,
    ...(etatSocial.groupes ? { groupes: etatSocial.groupes } : {}),
    ...(etatSocial.piliers ? { piliers: etatSocial.piliers } : {}),
    ...(etatSocial.loyautePolice !== undefined
      ? { loyautePolice: etatSocial.loyautePolice }
      : {}),
    ...(etatSocial.promesses ? { promesses: etatSocial.promesses } : {}),
    ...(etatSocial.rue ? { rue: etatSocial.rue } : {}),
    ...(resultatParlement.parlement
      ? { parlement: resultatParlement.parlement }
      : {}),
    ...(resultatParlement.motionAdoptee ? { renverseParlement: true } : {}),
  };

  const resultatBase = {
    etat: nouvelEtat,
    rapport: {
      date,
      finances: {
        recettes: finances.recettes,
        depenses: finances.depenses,
        solde: finances.solde,
        tauxInteret: finances.tauxInteret,
        dettePourcentPib: finances.dettePourcentPib,
        criseMarches: finances.criseMarches,
      },
      changements,
      risques,
      sondage,
      budgetEnVigueur: etat.budgetValideAuTour === etat.tour,
      messages: messagesRapport,
    },
  };
  const etatHabitudes = appliquerHabitudesDuMois(resultatBase.etat as GameState & Partial<import("./sante").EtatSanteDirigeant>);
  const criseGraveVie = criseGravePour(etatHabitudes);
  const resultatAgenda = appliquerAgenda(etatHabitudes, criseGraveVie);
  const resultatSante = appliquerSanteMensuelle(resultatAgenda.etat);
  const textesSante: Record<string, [string, string]> = {
    crise_medicale_obligatoire: ["Crise médicale : des soins immédiats sont indispensables.", "Medical emergency: immediate treatment is required."],
    fuite_secret_medical: ["Le secret médical a fuité dans la presse.", "Medical information leaked to the press."],
    malaise_medical: ["Un malaise médical impose du repos.", "A medical episode requires rest."],
    incapacite_menace: ["L’opposition évoque publiquement une incapacité.", "The opposition is publicly questioning the leader’s fitness."],
    attentat_blessure: ["Un attentat blesse le dirigeant; la sécurité est renforcée.", "An attack injured the leader; security is being reviewed."],
    maladie_detectee_tot: ["Un bilan a détecté tôt une maladie grave; les soins ont commencé.", "A check-up detected a serious illness early; treatment has started."],
    maladie_detectee_tard: ["Une maladie grave, détectée tard, nécessite un traitement prolongé.", "A late diagnosis of a serious illness requires prolonged treatment."],
    evenement_famille: ["Un événement familial réclame l'attention du dirigeant.", "A family event requires the leader's attention."],
    procedure_incapacite: ["La procédure constitutionnelle d'incapacité peut être engagée (25e amendement aux États-Unis ou empêchement en France).", "A constitutional incapacity procedure may begin (25th Amendment in the United States or incapacity procedure in France)."],
  };
  const messagesSante = resultatSante.messages.map((cle) => ({ cle, fr: textesSante[cle]?.[0] ?? cle, en: textesSante[cle]?.[1] ?? cle }));
  const rapportBaseEtape13 = resultatBase.rapport as RapportMensuel;
  const changementsAvecVie = [...rapportBaseEtape13.changements];
  for (const changement of [...resultatAgenda.changements, ...resultatSante.changements]) {
    const precedent = changementsAvecVie.find((c) => c.cle === changement.cle);
    if (precedent) {
      precedent.nouveau = changement.nouveau;
      precedent.delta = precedent.nouveau - precedent.ancien;
      precedent.causes = [...precedent.causes, ...changement.causes];
    } else changementsAvecVie.push(changement);
  }
  const rapportAvecVie: RapportMensuel = {
    ...rapportBaseEtape13,
    changements: changementsAvecVie,
    messagesEtape13: [...(rapportBaseEtape13.messagesEtape13 ?? []), ...messagesSante],
  };
  const resultat = appliquerEtape13(etat, resultatSante.etat, rapportAvecVie);
  return {
    ...resultat,
    etat: {
      ...resultat.etat,
      croissanceCumulee:
        (etat.croissanceCumulee ?? 0) + resultat.etat.statistiques.croissance,
      moisJoues: (etat.moisJoues ?? etat.tour) + 1,
    },
  };
}

/**
 * Applique les effets différés dont le délai est écoulé (système d'effets
 * différés, feuille de route §2.5 : court 0–1 an, moyen 1–3 ans, long 3–8 ans).
 * Une décision annoncée se produit plus tard, pas immédiatement.
 */
export function appliquerEffetsDifferes(
  stats: Statistiques,
  effetsDifferes: EffetDiffere[],
  tour: number,
  registre?: RegistreCauses,
  promessesInitiales?: GameState["promesses"],
): {
  stats: Statistiques;
  appliques: EffetDiffere[];
  restants: EffetDiffere[];
  promesses?: GameState["promesses"];
} {
  // Nouvelle copie des statistiques : l'état fourni n'est jamais modifié.
  const nouvellesStats: Statistiques = { ...stats };
  const appliques: EffetDiffere[] = [];
  const restants: EffetDiffere[] = [];
  let promesses = promessesInitiales;
  for (const effet of effetsDifferes) {
    // Règle d'échéance (étape 03C, point 3b) : « délai 12 = visible dans le
    // rapport 12 mois plus tard ». L'échéance est absolue (tour de programmation
    // + délai) : l'effet se produit dans le rapport du tour `echeanceMois`. Le
    // rapport du tour T est produit par nextTurn quand etat.tour = T − 1, donc
    // l'effet se produit quand etat.tour = echeanceMois − 1 (condition
    // echeanceMois > etat.tour + 1 pour rester en attente).
    if (effet.applique || effet.echeanceMois > tour + 1) {
      restants.push(effet);
      continue;
    }
    const { cle, delta } = effet.effet;
    if (cle === "credibilitePromesses" && promesses) {
      promesses = {
        ...promesses,
        credibilite: borne(
          promesses.credibilite + (effet.deltaCredibilite ?? delta),
          0,
          100,
        ),
      };
      registre?.ajouter(
        "credibilite",
        effet.cause ?? "effet_differe",
        effet.deltaCredibilite ?? delta,
      );
      appliques.push({ ...effet, applique: true });
      continue;
    }
    if (
      cle in nouvellesStats &&
      typeof nouvellesStats[cle as keyof Statistiques] === "number"
    ) {
      const avantEffet = nouvellesStats[cle as keyof Statistiques] as number;
      const cible =
        (nouvellesStats[cle as keyof Statistiques] as number) + delta;
      // Bornes (étape 03C, point 3a) : on ne borne que les statistiques qui
      // ont des bornes (popularite, sante, etc.). Les statistiques sans bornes
      // (tresor, dette, pib…) ne sont pas bornées en max, seulement à 0 (l'argent
      // ne peut pas être négatif). Un effet de +5 sur le trésor ne le trunque
      // pas à 100.
      if (cle in BORNES) {
        const b = BORNES[cle as keyof typeof BORNES];
        nouvellesStats[cle as keyof Statistiques] = borne(cible, b.min, b.max);
      } else {
        nouvellesStats[cle as keyof Statistiques] = Math.max(cible, 0);
      }
      // Dette totale = dette locale + dette en devises (audit défaut 2) : un
      // effet sur une partie de la dette met à jour la dette totale (et un
      // effet sur la dette totale porte sur la dette locale).
      if (cle === "dette") {
        nouvellesStats.detteLocale =
          nouvellesStats.dette - nouvellesStats.detteDevises;
      } else if (cle === "detteLocale" || cle === "detteDevises") {
        nouvellesStats.dette =
          nouvellesStats.detteLocale + nouvellesStats.detteDevises;
      }
      // Cause : effet différé (décision prise plus tôt, effet ce mois-ci).
      // La cause porte le nom de l'action (ex. « discours_nation »), pas un
      // nom générique (point 6 : « Discours à la nation » dans le rapport).
      registre?.ajouter(
        cle,
        effet.cause ?? "effet_differe",
        (nouvellesStats[cle as keyof Statistiques] as number) - avantEffet,
      );
      // Nouveau objet (l'état fourni n'est jamais modifié).
      appliques.push({ ...effet, applique: true });
    } else {
      restants.push(effet);
    }
  }
  return { stats: nouvellesStats, appliques, restants, promesses };
}

/**
 * Étape 05, plan §5 : valider un budget. Déduit le capital politique (coût
 * fixe `budget: 10`, sans multiplicateur de niveau, comme le Discours),
 * copie le nouveau budget dans l'état et programme le choc de prix de la
 * TVA/accises (plan §4c) : le choc s'applique pendant 12 mois à partir du
 * mois suivant la décision. Une nouvelle décision remplace l'ancienne (pas
 * de cumul infini). Sans changement en attente : aucun coût, aucun choc.
 * Le budget s'applique au mois suivant, pas au mois en cours.
 */
export function validerBudget(
  etat: GameState,
  budget: BudgetDetaille,
): { accepte: boolean; raison: string; etat?: GameState } {
  // Sans aucun changement en attente : aucun coût (bouton grisé dans l'UI).
  const identique =
    JSON.stringify(budget) === JSON.stringify(etat.budget ?? budgetVide());
  if (identique) {
    return { accepte: true, raison: "", etat: { ...etat } };
  }
  // La validation coûte 10 de capital politique (coût fixe, COUTS_ACTIONS).
  const res = depenserCapital(etat, "budget");
  if (!res.accepte) return res;
  // Choc de prix de la TVA/accises (plan §4c) : seulement la DIFFÉRENCE
  // avec le budget précédent (changer la Santé ne relance pas la TVA ;
  // repasser la TVA de +10 % à +5 % donne un choc négatif). Calculé avec
  // l'efficacité des impôts du moteur (informel + corruption).
  const economie = economieDe(etat.pays);
  const efficaciteImpots =
    (1 - economie.part_informel / INFORMEL_DIVISEUR) *
    (1 - etat.statistiques.corruption / 200);
  const choc =
    chocPrixTvaAccises(etat.pays.id, etat.reperes, budget, efficaciteImpots) -
    chocPrixTvaAccises(
      etat.pays.id,
      etat.reperes,
      etat.budget ?? budgetVide(),
      efficaciteImpots,
    );
  const chocsPrix = [...(etat.chocsPrix ?? [])];
  if (Math.abs(choc) > 1e-9) chocsPrix.push({ valeur: choc, moisRestants: 12 });
  return {
    accepte: true,
    raison: "",
    etat: {
      ...etat,
      capitalPolitique: res.capital,
      budget,
      chocsPrix,
      budgetValideAuTour: etat.tour,
    },
  };
}

/**
 * Programme un effet différé (la décision est prise aujourd'hui, l'effet se
 * produit à l'échéance). Retourne le nouvel état avec l'effet en attente.
 * L'identifiant est déterministe (tour + compteur) : le jeu reste
 * reproductible avec la même seed.
 */
export function programmerEffet(
  etat: GameState,
  cle: string,
  delta: number,
  delaiMois: number,
): GameState {
  const effet: EffetDiffere = {
    id: `effet_${etat.tour}_${etat.effetsDifferes.length}_${cle}`,
    effet: { cle, delta },
    delaiMois,
    echeanceMois: etat.tour + delaiMois,
    applique: false,
  };
  return { ...etat, effetsDifferes: [...etat.effetsDifferes, effet] };
}
