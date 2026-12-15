/**
 * Moteur des événements (étape 07).
 *
 * Chaque mois, 0, 1 ou 2 situations réalistes arrivent. Les événements sont
 * tirés avec leur PROPRE flux de hasard :
 *   `creerGenerateur(melangerSeed(seed, 'evenements') + tour)`
 * pour ne JAMAIS consommer le flux principal (sondage, économie) — règle
 * d'or de non-régression (plan §1.2).
 *
 * Règles respectées :
 * - Plafond [réglage de jeu] : 2 événements par mois, dont 1 « majeur » max.
 * - Délai de réapparition et `unique` respectés.
 * - Chaînes (grève des enseignants §7c), crises en phases (cyclone §5),
 *   résultat incertain (§6).
 * - Causes nommées : chaque effet d'événement est une cause ; la somme des
 *   causes = variation du mois (§4.3).
 * - Avec `evenementsActifs = false`, aucun événement : audit identique.
 *
 * Module pur TypeScript : aucun import React, testable seul.
 */
import { creerGenerateur, melangerSeed, type GenerateurNombre } from './random';
import { RegistreCauses } from './causes';
import { programmerEffet } from './simulation';
import { profilPaysParId } from '../data/profils';
import { ajouterReaction } from './groupes';
import type { IdGroupe } from '../data/groupes';
import universels from '../data/events_universels.json';
import mdf from '../data/events_pays/MDG.json';
import fra from '../data/events_pays/FRA.json';
import usa from '../data/events_pays/USA.json';
import chn from '../data/events_pays/CHN.json';
import rus from '../data/events_pays/RUS.json';
import bra from '../data/events_pays/BRA.json';
import nga from '../data/events_pays/NGA.json';
import ind from '../data/events_pays/IND.json';
import deu from '../data/events_pays/DEU.json';
import jpn from '../data/events_pays/JPN.json';
import zaf from '../data/events_pays/ZAF.json';
import mar from '../data/events_pays/MAR.json';
import egy from '../data/events_pays/EGY.json';
import sau from '../data/events_pays/SAU.json';
import arg from '../data/events_pays/ARG.json';
import type {
  ChoixEvenement,
  Evenement,
  EffetsStats,
  EtatEvenements,
  GameState,
  ProfilPays,
  Statistiques,
} from './types';

/* ------------------------------------------------------------------ */
/* Chargement des données                                             */
/* ------------------------------------------------------------------ */

const EVENTS_PAYS: Record<string, Evenement[]> = {
  MDG: mdf as unknown as Evenement[],
  FRA: fra as unknown as Evenement[],
  USA: usa as unknown as Evenement[],
  CHN: chn as unknown as Evenement[],
  RUS: rus as unknown as Evenement[],
  BRA: bra as unknown as Evenement[],
  NGA: nga as unknown as Evenement[],
  IND: ind as unknown as Evenement[],
  DEU: deu as unknown as Evenement[],
  JPN: jpn as unknown as Evenement[],
  ZAF: zaf as unknown as Evenement[],
  MAR: mar as unknown as Evenement[],
  EGY: egy as unknown as Evenement[],
  SAU: sau as unknown as Evenement[],
  ARG: arg as unknown as Evenement[],
};

/** Tous les événements (universels + par pays), indexés par identifiant. */
const EVENEMENTS_PAR_ID: Map<string, Evenement> = new Map();
for (const ev of universels as unknown as Evenement[]) EVENEMENTS_PAR_ID.set(ev.id, ev);
for (const liste of Object.values(EVENTS_PAYS)) {
  for (const ev of liste) EVENEMENTS_PAR_ID.set(ev.id, ev);
}

/** Événements applicables à un pays : universels + ceux du pays. */
export function evenementsPourPays(paysId: string): Evenement[] {
  const universelsListe = universels as unknown as Evenement[];
  const duPays = EVENTS_PAYS[paysId] ?? [];
  return [...universelsListe, ...duPays];
}

export function recupererEvenement(id: string): Evenement | undefined {
  return EVENEMENTS_PAR_ID.get(id);
}

/* ------------------------------------------------------------------ */
/* États et états par défaut                                          */
/* ------------------------------------------------------------------ */

/** État d'événements tolérant si absent : listes vides (§9). */
export function etatEvenementsVide(): EtatEvenements {
  return { enCours: [], historique: [], derniereApparition: {}, drapeaux: [], forcesEnAttente: [] };
}

export function etatEvenementsDe(etat: GameState): EtatEvenements {
  return etat.evenements ?? etatEvenementsVide();
}

/** Mois écoulés entre deux dates (1 tour = 1 mois). */
function moisEcoules(depuis: { mois: number; annee: number }, jusqua: { mois: number; annee: number }): number {
  return (jusqua.annee - depuis.annee) * 12 + (jusqua.mois - depuis.mois);
}

/* ------------------------------------------------------------------ */
/* Conditions et probabilités                                         */
/* ------------------------------------------------------------------ */

/** Vérifie un bloc de conditions (ET interne). */
function conditionsBloc(
  bloc: NonNullable<Evenement['conditions']>,
  etat: GameState,
  profil: ProfilPays,
): boolean {
  const stats = etat.statistiques;
  if (bloc.stat_min) {
    for (const [cle, seuil] of Object.entries(bloc.stat_min)) {
      // stat_min = « stat ≥ seuil ».
      if ((stats as unknown as Record<string, number>)[cle] < seuil) return false;
    }
  }
  if (bloc.stat_max) {
    for (const [cle, seuil] of Object.entries(bloc.stat_max)) {
      // stat_max = « stat ≤ seuil ».
      if ((stats as unknown as Record<string, number>)[cle] > seuil) return false;
    }
  }
  if (bloc.type_systeme) {
    if (!bloc.type_systeme.includes(profil.systeme_politique.type)) return false;
  }
  if (bloc.regime_actuel) {
    if (!bloc.regime_actuel.includes(etat.pays.regime)) return false;
  }
  if (bloc.mentalite_min) {
    for (const [cle, seuil] of Object.entries(bloc.mentalite_min)) {
      if ((profil.mentalite as unknown as Record<string, number>)[cle] < seuil) return false;
    }
  }
  if (bloc.mentalite_max) {
    for (const [cle, seuil] of Object.entries(bloc.mentalite_max)) {
      if ((profil.mentalite as unknown as Record<string, number>)[cle] > seuil) return false;
    }
  }
  if (bloc.budget_poste_variation_max) {
    const budget = etat.budget;
    for (const [poste, seuil] of Object.entries(bloc.budget_poste_variation_max)) {
      const variation = (budget.variationsPostes as unknown as Record<string, number>)[poste];
      if (variation === undefined || variation > seuil) return false;
    }
  }
  if (bloc.evenement_passe) {
    const dernier = etatEvenementsDe(etat).derniereApparition[bloc.evenement_passe.id];
    if (dernier === undefined) return false;
    if (etat.tour - dernier > bloc.evenement_passe.delaiMois) return false;
  }
  if (bloc.drapeau) {
    const drapeaux = etatEvenementsDe(etat).drapeaux;
    for (const drapeau of bloc.drapeau) {
      if (!drapeaux.includes(drapeau)) return false;
    }
  }
  return true;
}

/** Conditions principales + alternatives (OU) du plan §7a. */
function conditionsSatisfaites(etat: GameState, profil: ProfilPays, ev: Evenement): boolean {
  // Un événement sans conditions (ex. `secheresse`) est toujours satisfait.
  if (!ev.conditions) return true;
  const principal = conditionsBloc(ev.conditions, etat, profil);
  // Le bloc principal est satisfait, ou (OU) une des alternatives.
  if (principal) return true;
  if (ev.conditions.ou && ev.conditions.ou.length > 0) {
    return ev.conditions.ou.some((alt) => conditionsBloc(alt, etat, profil));
  }
  return false;
}

/**
 * Multiplicateur de mémoire historique (§4.2) : produit des multiplicateurs
 * de probabilité de manifestation (`probabilite_manifestation_x`) des mémoires
 * dont le déclencheur est atteint. Appliqué à la probabilité des événements
 * sociaux (ex. crises_place_13_mai : probabilite_manifestation_x 2,5).
 */
export function multiplicateurMemoires(etat: GameState, profil: ProfilPays): number {
  const stats = etat.statistiques;
  let produit = 1;
  for (const memoire of profil.memoires_historiques) {
    const declencheur = memoire.declencheur;
    let active = false;
    if (declencheur.seuil_max !== undefined) {
      active = (stats as unknown as Record<string, number>)[declencheur.variable] <= declencheur.seuil_max;
    } else if (declencheur.seuil_min !== undefined) {
      active = (stats as unknown as Record<string, number>)[declencheur.variable] >= declencheur.seuil_min;
    }
    if (active) {
      // Seul `probabilite_manifestation_x` multiplie la probabilité de tirage
      // (§4.2). Les autres effets (role_armee_x, nationalisme_x) sont appliqués
      // ailleurs, pas sur la probabilité des événements.
      const mult = memoire.effet.probabilite_manifestation_x;
      if (mult !== undefined) produit *= mult;
    }
  }
  return produit;
}

/** Probabilité de tirage d'un événement ce mois-ci (après multiplicateurs). */
function probabiliteTirage(etat: GameState, ev: Evenement, profil: ProfilPays): number {
  // Mois saisonnier (si l'événement définit des mois).
  if (ev.mois && etat.date.mois !== undefined && !ev.mois.includes(etat.date.mois)) return 0;
  let p = ev.probabiliteMensuelle;
  // Multiplicateur de mentalité pour les événements sociaux (§4.3) :
  // × (0,5 + culture_contestation / 100).
  if (ev.categorie === 'social') {
    p *= 0.5 + profil.mentalite.culture_contestation / 100;
  }
  // Multiplicateur de mémoires historiques (§4.2) : s'applique aux événements
  // sociaux seulement (les mémoires agissent sur la probabilité de manifestation
  // et de crise sociale, pas sur les catastrophes).
  if (ev.categorie === 'social') {
    p *= multiplicateurMemoires(etat, profil);
  }
  return Math.max(0, Math.min(1, p));
}

/* ------------------------------------------------------------------ */
/* Résultat incertain (§6)                                            */
/* ------------------------------------------------------------------ */

/** chanceSucces = base + Σ facteur × (stat − 50)/50, borné [0,05 ; 0,95]. */
export function chanceSucces(etat: GameState, incertain: NonNullable<ChoixEvenement['incertain']>): number {
  const stats = etat.statistiques;
  let chance = incertain.base;
  for (const { cle, facteur } of incertain.facteurs) {
    const stat = (stats as unknown as Record<string, number>)[cle];
    if (stat !== undefined) chance += facteur * ((stat - 50) / 50);
  }
  return Math.max(0.05, Math.min(0.95, chance));
}

/** Niveau de risque affiché : faible / moyen / élevé. */
export function niveauRisque(chance: number, langue: 'fr' | 'en'): string {
  if (chance < 0.4) return langue === 'fr' ? 'faible' : 'low';
  if (chance < 0.6) return langue === 'fr' ? 'moyen' : 'medium';
  return langue === 'fr' ? 'élevé' : 'high';
}

/* ------------------------------------------------------------------ */
/* Application des effets + causes                                   */
/* ------------------------------------------------------------------ */

/** Applique des deltas de statistiques et enregistre chaque effet comme cause. */
function appliquerEffetsStats(
  stats: Statistiques,
  effets: EffetsStats,
  registre: RegistreCauses,
  cause: string,
): void {
  for (const [cle, delta] of Object.entries(effets)) {
    if (typeof delta !== 'number' || delta === 0) continue;
    const cleStat = cle as keyof Statistiques;
    if (cleStat in stats) {
      stats[cleStat] = (stats[cleStat] as number) + delta;
      registre.ajouter(cle, cause, delta);
    }
  }
}

/**
 * Étape 08, point 5 : facteurs d'efficacité des ministres sans poste de
 * dépenses. Les événements dont l'id correspond à un poste (agriculture,
 * énergie, travail) ont leurs effets modulés par le facteur du ministre :
 * - un ministre compétent (compétence > 5,5) → f < 1 → atténue les effets
 *   (bons et mauvais) ;
 * - un ministre incompétent (compétence < 5,5) → f > 1 → amplifie.
 * Neutre → f = 1 : aucun effet (non-régression règle d'or 1).
 */
export interface FacteurEffetsMinistres {
  fAgriculture?: number;
  fEnergie?: number;
  fTravail?: number;
}

/** Map événement → poste (étape 08, point 5). */
const POSTE_PAR_EVENEMENT: Record<string, 'fAgriculture' | 'fEnergie' | 'fTravail'> = {
  secheresse: 'fAgriculture',
  mousson_inondations_ou_secheresse_ind: 'fAgriculture',
  secheresse_mar: 'fAgriculture',
  secheresses_recolte_soja_arg: 'fAgriculture',
  prix_oignons: 'fAgriculture',
  prix_du_pain: 'fAgriculture',
  delestages_eskom: 'fEnergie',
  delestages_jirama: 'fEnergie',
  greve_generale: 'fTravail',
  greve_longue: 'fTravail',
  greve_enseignants: 'fTravail',
  greve_medecins: 'fTravail',
  greve_generale_fra: 'fTravail',
  greves_generales_arg: 'fTravail',
  greves_manifestations_fra: 'fTravail',
  greves_mines_zaf: 'fTravail',
  greves_transports_deu: 'fTravail',
};

/** Multiplie les effets d'un événement par le facteur de son poste. */
function appliquerEffetsStatsModules(
  stats: Statistiques,
  effets: EffetsStats,
  registre: RegistreCauses,
  cause: string,
  facteurs: FacteurEffetsMinistres | undefined,
  evId: string,
): void {
  const clé = POSTE_PAR_EVENEMENT[evId];
  const f = clé ? facteurs?.[clé] ?? 1 : 1;
  if (f === 1) {
    appliquerEffetsStats(stats, effets, registre, cause);
    return;
  }
  // Effets modulés : le delta est multiplié (attenuation ou amplification).
  for (const [cle, delta] of Object.entries(effets)) {
    if (typeof delta !== 'number' || delta === 0) continue;
    const cleStat = cle as keyof Statistiques;
    if (cleStat in stats) {
      const modulé = delta * f;
      stats[cleStat] = (stats[cleStat] as number) + modulé;
      registre.ajouter(cle, cause, modulé);
    }
  }
}

/** Coût en capital appliqué (multiplié par le niveau de jeu). */
function coutCapitalChoix(choix: ChoixEvenement, niveauDeJeu: GameState['niveauDeJeu']): number {
  const facteur = niveauDeJeu === 'impitoyable' ? 1.5 : niveauDeJeu === 'decouverte' ? 0.5 : 1;
  return Math.round(choix.coutCapital * facteur);
}

/** Coût en trésor (en milliards) d'une dépense ponctuelle en % du PIB. */
function coutTresorChiffre(choix: ChoixEvenement, stats: Statistiques): number {
  const pct = choix.coutTresorPctPib ?? 0;
  return -(pct / 100) * stats.pibNominal;
}

/** Gain en trésor (en milliards) d'un apport ponctuel en % du PIB (signe +). */
function gainTresorChiffre(choix: ChoixEvenement, stats: Statistiques): number {
  const pct = choix.gainTresorPctPib ?? 0;
  return (pct / 100) * stats.pibNominal;
}

/* ------------------------------------------------------------------ */
/* Suites et effets différés                                         */
/* ------------------------------------------------------------------ */

/** Programme une suite d'événement (§7c) : pose un drapeau pour le déclenchement futur. */
function programmerSuite(
  etat: GameState,
  suite: NonNullable<ChoixEvenement['suite']>[number],
): GameState {
  // Drapeau temporaire : `suite:{id}:{moisMin}:{moisMax}:{probabilite}:{tourDuChoix}`.
  // Le déclenchement se fait dans `calculerEvenements` (flux événements), puis
  // le drapeau est retiré.
  const drapeau = `suite:${suite.evenementId}:${suite.dansMois[0]}:${suite.dansMois[1]}:${suite.probabilite}:${etat.tour}`;
  return {
    ...etat,
    evenements: {
      ...etatEvenementsDe(etat),
      drapeaux: [...etatEvenementsDe(etat).drapeaux, drapeau],
    },
  };
}

/** Programme les effets différés d'un choix (§3, « Dans N mois : … »). */
function programmerEffetsDifferesChoix(
  etat: GameState,
  choix: ChoixEvenement,
): GameState {
  let nouvelEtat = etat;
  for (const diff of choix.effetsDifferes ?? []) {
    for (const [cle, delta] of Object.entries(diff.effets)) {
      if (typeof delta !== 'number' || delta === 0) continue;
      // Cause nommée portée par l'effet différé (appliquée dans appliquerEffetsDifferes).
      nouvelEtat = programmerEffet(nouvelEtat, cle, delta, diff.dansMois);
    }
  }
  return nouvelEtat;
}

/* ------------------------------------------------------------------ */
/* Application d'un choix                                             */
/* ------------------------------------------------------------------ */

export interface ResultatChoix {
  capitalCout: number;
  stats: Statistiques;
  etat: GameState;
  incertainSucces?: number;
}

/** Applique un choix d'événement : effets immédiats, coûts, suite, effets différés.
 *  Si `capitalDisponible` est fourni (mode auto / audit) et que le choix
 *  demandé coûte plus que le capital disponible, on prend le choix le moins
 *  cher possible (règle : le capital ne descend jamais sous 0). */
export function appliquerChoix(
  etat: GameState,
  ev: Evenement,
  choixIndex: number,
  registre: RegistreCauses,
  gen: GenerateurNombre,
  capitalDisponible?: number,
  facteurs?: FacteurEffetsMinistres,
): ResultatChoix {
  // En mode auto : si le choix coûte plus que le capital, prends le moins cher.
  let indexAppalique = choixIndex;
  if (capitalDisponible !== undefined && capitalDisponible >= 0) {
    const coutDemande = coutCapitalChoix(ev.choix[choixIndex], etat.niveauDeJeu);
    if (coutDemande > capitalDisponible) {
      let minCout = Infinity;
      let minIdx = choixIndex;
      for (let i = 0; i < ev.choix.length; i++) {
        const c = coutCapitalChoix(ev.choix[i], etat.niveauDeJeu);
        if (c < minCout) { minCout = c; minIdx = i; }
      }
      indexAppalique = minIdx;
    }
  }
  const choix = ev.choix[indexAppalique];
  const stats: Statistiques = { ...etat.statistiques };
  const causeBase = `evenement.${ev.id}`;
  // Effets immédiats + causes nommées (modulés par le facteur du ministre
  // si l'événement correspond à un poste sans dépenses, étape 08 point 5).
  appliquerEffetsStatsModules(stats, choix.effets, registre, causeBase, facteurs, ev.id);
  // Coût en trésor (dépense ponctuelle en % du PIB) + cause.
  const coutTresor = coutTresorChiffre(choix, stats);
  if (coutTresor !== 0) {
    stats.tresor += coutTresor;
    registre.ajouter('tresor', `${causeBase}.cout`, coutTresor);
  }
  // Gain en trésor (apport ponctuel en % du PIB, signe +) + cause.
  const gainTresor = gainTresorChiffre(choix, stats);
  if (gainTresor !== 0) {
    stats.tresor += gainTresor;
    registre.ajouter('tresor', `${causeBase}.gain`, gainTresor);
  }
  // Résultat incertain (§6) : tirage du succès avec le flux événements.
  let incertainSucces: number | undefined;
  if (choix.incertain) {
    incertainSucces = chanceSucces(etat, choix.incertain);
    const reussite = gen.probabilite(incertainSucces);
    // En cas d'échec, l'effet négatif est renforcé (le choix « rate »).
    if (!reussite) {
      appliquerEffetsStats(stats, { popularite: -2, stabilite: -1 }, registre, `${causeBase}.echec`);
    }
  }
  // Suites (§7c) : programme le déclenchement futur.
  let nouvelEtat = { ...etat, statistiques: stats };
  for (const [groupe, valeur] of Object.entries(choix.groupes ?? {})) {
    if (Number.isFinite(valeur)) nouvelEtat = ajouterReaction(nouvelEtat, groupe as IdGroupe, valeur, `evenement:${ev.id}`);
  }
  for (const suite of choix.suite ?? []) {
    nouvelEtat = programmerSuite(nouvelEtat, suite);
  }
  // Effets différés du choix.
  nouvelEtat = programmerEffetsDifferesChoix(nouvelEtat, choix);
  const capitalCout = coutCapitalChoix(choix, etat.niveauDeJeu);
  return { capitalCout, stats, etat: nouvelEtat, incertainSucces };
}

/* ------------------------------------------------------------------ */
/* Phases (crises sur plusieurs mois, §5)                             */
/* ------------------------------------------------------------------ */

/** Niveau de gravité du cyclone (réglage : parts 70/25/5 ; dégâts 1/3,4/4,8 % PIB). */
type NiveauCyclone = 'ordinaire' | 'fort' | 'extreme';
const PARTS_CYCLONE: [number, NiveauCyclone][] = [
  [70, 'ordinaire'],
  [25, 'fort'],
  [5, 'extreme'],
];
const DEGATS_CYCLONE: Record<NiveauCyclone, number> = {
  ordinaire: 1.0,
  fort: 3.4,
  extreme: 4.8,
};

/** Applique la phase « impact » du cyclone (phase automatique, §5 phase 2). */
function appliquerImpactCyclone(
  stats: Statistiques,
  etat: GameState,
  profil: ProfilPays,
  gen: GenerateurNombre,
  registre: RegistreCauses,
  evacue: boolean,
): { stats: Statistiques; etat: GameState } {
  // Tirage de la gravité (70/25/5).
  const tirage = gen.entier(0, 99);
  let niveau: NiveauCyclone = 'ordinaire';
  let cumul = 0;
  for (const [part, niv] of PARTS_CYCLONE) {
    if (tirage < cumul + part) { niveau = niv; break; }
    cumul += part;
  }
  const degats = DEGATS_CYCLONE[niveau];
  // Dégâts sur les infrastructures : −(dégâts × 0,8) points.
  const degatsInfra = -(degats * 0.8);
  stats.infrastructures += degatsInfra;
  registre.ajouter('infrastructures', 'evenement.cyclone_mdg', degatsInfra);
  // Victimes ÷ 3 si évacuation (phase 1).
  const facteurVictimes = evacue ? 1 / 3 : 1;
  // Croissance : −0,15 (ordinaire), −0,3 (fort), −0,5 (extrême) étalé sur 12 mois.
  const baisseCroissance = -(niveau === 'ordinaire' ? 0.15 : niveau === 'fort' ? 0.3 : 0.5);
  const parMois = baisseCroissance / 12;
  // Inflation alimentaire : +0,3 à +0,8 sur 6 mois, pondéré par la sensibilité.
  const sensibiliteAlimentaire = profil.mentalite.sensibilite_prix_alimentaires / 100;
  const inflationAlimentaire = (0.3 + 0.5 * sensibiliteAlimentaire) * facteurVictimes;
  // Étalement de la baisse de croissance sur 12 mois (effets différés mensuels).
  let nouvelEtat: GameState = { ...etat, statistiques: stats };
  for (let m = 1; m <= 12; m++) {
    nouvelEtat = programmerEffet(nouvelEtat, 'croissance', parMois, m);
  }
  // Inflation alimentaire sur 6 mois.
  for (let m = 1; m <= 6; m++) {
    nouvelEtat = programmerEffet(nouvelEtat, 'inflation', inflationAlimentaire, m);
  }
  // Les effets différés de croissance et inflation enregistrent leurs propres
  // causes au moment de leur application (pas de double comptage ici).
  return { stats, etat: nouvelEtat };
}

/* ------------------------------------------------------------------ */
/* Tirage des événements + plafond (§4)                              */
/* ------------------------------------------------------------------ */

/** Événements récurrents du profil dont la probabilité/saison est OK. */
function recurrentsCandidats(etat: GameState, profil: ProfilPays, ev: Evenement): boolean {
  // Les événements par pays liés à un récurrent sont tirés via le profil.
  if (!ev.recurrentId) return false;
  const recurrent = profil.evenements_recurrents.find((r) => r.id === ev.recurrentId);
  if (!recurrent) return false;
  if (!recurrent.mois.includes(etat.date.mois)) return false;
  return true;
}

/** Vérifie le délai de réapparition, `unique` et qu'il n'est pas déjà en cours. */
function disponible(etat: GameState, ev: Evenement): boolean {
  const ee = etatEvenementsDe(etat);
  // Ne pas redéclencher un événement dont la crise est en cours (§5).
  if (ee.enCours.some((e) => e.id === ev.id)) return false;
  const dernier = ee.derniereApparition[ev.id];
  if (dernier !== undefined && etat.tour - dernier < ev.delaiReapparitionMois) return false;
  if (ev.unique) {
    // Déjà apparu une fois (dans l'historique ou en cours).
    if (ee.historique.some((h) => h.id === ev.id)) return false;
  }
  return true;
}

/**
 * Tire les événements pour le mois : récurrents du profil + universels +
 * mémoires actives, applique les conditions, le délai, le plafond.
 * Renvoie les événements retenus (≤ 2, dont ≤ 1 majeur).
 */
function tirerEvenements(
  etat: GameState,
  profil: ProfilPays,
  gen: GenerateurNombre,
  facteurs?: FacteurEffetsMinistres,
): Evenement[] {
  const candidats: { ev: Evenement; p: number; estRecurrent: boolean }[] = [];
  const evs = evenementsPourPays(etat.pays.id);
  for (const ev of evs) {
    if (!conditionsSatisfaites(etat, profil, ev)) continue;
    if (!disponible(etat, ev)) continue;
    // Les événements liés à un récurrent ne sont tirés que via le profil.
    if (ev.recurrentId) {
      if (!recurrentsCandidats(etat, profil, ev)) continue;
      const recurrent = profil.evenements_recurrents.find((r) => r.id === ev.recurrentId)!;
      const p = recurrent.probabilite_mensuelle *
        (ev.categorie === 'social' ? multiplicateurMemoires(etat, profil) : 1);
      candidats.push({ ev, p, estRecurrent: true });
      continue;
    }
    // Les événements liés à une mémoire se déclenchent toujours (§4.2) : le
    // seuil du déclencheur n'est PAS une condition — il ne fait que multiplier
    // la probabilité. p = fréquence historique réelle × multiplicateur de la
    // mémoire UNIQUEMENT si le seuil est atteint ; sinon p = fréquence seule.
    // Si la variable du seuil n'existe pas dans Statistiques (ex.
    // inflation_alimentaire, prix_energie), la fréquence seule est utilisée
    // (pas de multiplicateur, la variable ne peut être évaluée).
    if (ev.memoireId) {
      const memoire = profil.memoires_historiques.find((m) => m.id === ev.memoireId);
      if (memoire) {
        const d = memoire.declencheur;
        const frequence = memoire.frequenceMensuelle ?? 0;
        if (frequence > 0) {
          const variableExiste = d.variable in etat.statistiques;
          // Le seuil est atteint (variable existante + seuil franchi). Sinon,
          // p = fréquence seule (le multiplicateur ne s'applique pas).
          const seuilAtteint = variableExiste && (
            (d.seuil_max !== undefined &&
              (etat.statistiques as unknown as Record<string, number>)[d.variable] <= d.seuil_max) ||
            (d.seuil_min !== undefined &&
              (etat.statistiques as unknown as Record<string, number>)[d.variable] >= d.seuil_min)
          );
          // Multiplicateur de la mémoire seulement si le seuil est atteint.
          const multiplicateur = variableExiste && seuilAtteint ? multiplicateurMemoires(etat, profil) : 1;
          const p = Math.min(1, frequence * multiplicateur);
          if (p > 0) candidats.push({ ev, p, estRecurrent: false });
        }
      }
      continue;
    }
    // Règle des doublons : un universel ne sort pas dans un pays qui a déjà un
    // récurrent du même type (§4.1). Si `remplacePar` liste un récurrent
    // présent dans le profil du pays, l'universel est remplacé par ce récurrent
    // (ex. `secheresse` universel remplacé par le récurrent `secheresse` de MAR).
    if (ev.remplacePar && ev.remplacePar.length > 0) {
      const recurrentsDuPays = profil.evenements_recurrents.map((r) => r.id);
      if (ev.remplacePar.some((id) => recurrentsDuPays.includes(id))) continue;
    }
    // Universel : probabilité mensuelle × multiplicateurs.
    // Étape 08, point 9b : les délestages (énergie) ont leur probabilité
    // multipliée par le facteur efficacité du ministre Énergie (fEnergie).
    let p = probabiliteTirage(etat, ev, profil);
    if (POSTE_PAR_EVENEMENT[ev.id] === 'fEnergie' && ev.id.startsWith('delestages')) {
      p = p * (facteurs?.fEnergie ?? 1);
    }
    if (p <= 0) continue;
    candidats.push({ ev, p, estRecurrent: false });
  }
  // Tri stable par id (§4.5), puis tirage.
  candidats.sort((a, b) => a.ev.id.localeCompare(b.ev.id));
  const tires: { ev: Evenement; p: number }[] = [];
  for (const c of candidats) {
    if (gen.probabilite(c.p)) tires.push(c);
  }
  // Plafond : 2 événements / mois, dont 1 majeur max (§4.4).
  const majeurs = tires.filter((t) => t.ev.majeur);
  const mineurs = tires.filter((t) => !t.ev.majeur);
  const retenus: Evenement[] = [];
  // Garde les majeurs d'abord (au plus 1), puis les mineurs par probabilité.
  majeurs.sort((a, b) => b.p - a.p);
  mineurs.sort((a, b) => b.p - a.p);
  if (majeurs.length > 0) retenus.push(majeurs[0].ev);
  for (const m of mineurs) {
    if (retenus.length >= 2) break;
    retenus.push(m.ev);
  }
  return retenus;
}

/* ------------------------------------------------------------------ */
/* Orchestration principale                                           */
/* ------------------------------------------------------------------ */

export interface ResultatEvenements {
  stats: Statistiques;
  capitalCout: number;
  etat: GameState;
  evenements: EtatEvenements;
  evenementsTires: Evenement[];
}

/**
 * Calcule les événements du mois et applique leurs effets.
 * Utilise le flux de hasard SÉPARÉ `melangerSeed(seed, 'evenements') + tour`.
 * Avec `evenementsActifs = false`, retourne l'état sans changement (non-régression).
 * `modeAuto` (audit, plan §11b) : applique `choixParDefaut` aux phases à choix.
 * En mode jeu, les phases à choix restent en attente jusqu'au choix du joueur.
 */
export function calculerEvenements(
  etat: GameState,
  registre: RegistreCauses,
  modeAuto = false,
  facteurs?: FacteurEffetsMinistres,
): ResultatEvenements {
  // Non-régression : événements désactivés (ou absents = état par défaut
  // de l'étape 06) → rien ne change. Seul `evenementsActifs === true` active
  // le moteur d'événements.
  if (etat.evenementsActifs !== true) {
    return {
      stats: { ...etat.statistiques },
      capitalCout: 0,
      etat: { ...etat, evenements: etatEvenementsDe(etat) },
      evenements: etatEvenementsDe(etat),
      evenementsTires: [],
    };
  }
  const profil = profilPaysParId(etat.pays.id);
  if (!profil) {
    return {
      stats: { ...etat.statistiques },
      capitalCout: 0,
      etat: { ...etat, evenements: etatEvenementsDe(etat) },
      evenements: etatEvenementsDe(etat),
      evenementsTires: [],
    };
  }
  // Flux de hasard SÉPARÉ (§1.2).
  const gen: GenerateurNombre = creerGenerateur(melangerSeed(etat.seed, 'evenements') + etat.tour);
  let stats: Statistiques = { ...etat.statistiques };
  let nouvelEtat: GameState = { ...etat };
  let capitalCout = 0;
  let evenements = etatEvenementsDe(etat);

  // Applique une phase automatique (impact) et avance le curseur de phase.
  const appliquerPhaseAuto = (
    ev: Evenement,
    phase: NonNullable<Evenement['phases']>[number],
  ): { stats: Statistiques; etat: GameState; evacue: boolean } => {
    if (ev.id === 'cyclone_mdg' && phase.id === 'impact') {
      const res = appliquerImpactCyclone(stats, nouvelEtat, profil, gen, registre, evacueCyclone);
      stats = res.stats;
      nouvelEtat = res.etat;
    }
    return { stats, etat: nouvelEtat, evacue: evacueCyclone };
  };
  let evacueCyclone = false;

  // 1. Déclenchement des suites programmées (drapeaux `suite:{id}:...:{tour}`).
  // Le drapeau est conservé tant que la fenêtre `[moisMin, moisMax]` n'est pas
  // écoulée et que le tirage n'a pas réussi : il peut ainsi se déclencher sur
  // plusieurs mois (ex. greve_generale : dansMois [1,2], proba 0,5).
  const drapeauxNouveaux: string[] = [];
  for (const drapeau of etatEvenementsDe(etat).drapeaux) {
    if (!drapeau.startsWith('suite:')) {
      drapeauxNouveaux.push(drapeau);
      continue;
    }
    // Parse : suite:{id}:{moisMin}:{moisMax}:{probabilite}:{tourDuChoix}
    const parties = drapeau.split(':');
    if (parties.length === 6) {
      const idSuite = parties[1];
      const moisMin = Number(parties[2]);
      const moisMax = Number(parties[3]);
      const proba = Number(parties[4]);
      const tourDuChoix = Number(parties[5]);
      const moisEcoule = etat.tour - tourDuChoix;
      if (moisEcoule > moisMax) {
        // Fenêtre écoulée : drapeau consommé.
        continue;
      }
      if (moisEcoule >= moisMin) {
        const evSuite = recupererEvenement(idSuite);
        if (evSuite && gen.probabilite(proba) && conditionsSatisfaites(etat, profil, evSuite)) {
          // Déclenche la suite comme un événement.
          if (modeAuto) {
            // Mode auto / audit : applique le choix par défaut (avec fallback
            // capital si le coût dépasse le capital disponible).
            const res = appliquerChoix(nouvelEtat, evSuite, evSuite.choixParDefaut, registre, gen, etat.capitalPolitique);
            stats = res.stats;
            capitalCout += res.capitalCout;
            nouvelEtat = res.etat;
          }
          if (evSuite.phases && evSuite.phases.length > 0) {
            // Crise sur plusieurs mois : la phase 0 est appliquée en mode auto,
            // le reste est géré par l'avancement des phases (step 2).
            // En mode jeu, la phase 0 reste en attente de choix.
            evenements.enCours = [
              ...evenements.enCours,
              { id: evSuite.id, date: etat.date, phaseIndex: 0, choix: modeAuto ? evSuite.choixParDefaut : null, titre: evSuite.titre },
            ];
          } else if (modeAuto) {
            // Événement simple (sans phases), mode auto : va dans l'historique.
            evenements.historique = [
              ...evenements.historique,
              { id: evSuite.id, date: etat.date, choix: evSuite.choixParDefaut },
            ];
          } else {
            // Événement simple (sans phases), mode jeu : va dans enCours avec
            // choix = null, la carte s'ouvre pour le joueur.
            evenements.enCours = [
              ...evenements.enCours,
              { id: evSuite.id, date: etat.date, phaseIndex: 0, choix: null, titre: evSuite.titre },
            ];
          }
          evenements.derniereApparition[evSuite.id] = etat.tour;
          continue; // Drapeau consommé : la suite a déclenché.
        }
        // Tirage échoué ou conditions non réunies : on garde le drapeau pour
        // le mois suivant (si la fenêtre le permet).
      }
      drapeauxNouveaux.push(drapeau);
    }
  }
  evenements.drapeaux = drapeauxNouveaux;

  // Compte les événements NOUVEAUMENT déclenchés ce mois-ci (suites en step 1)
  // pour respecter le plafond de 2 nouveaux événements / mois (§4.4).
  const moisActuel = etat.date;
  const nouveauxCeMois = () =>
    (evenements.enCours ?? []).filter(
      (ce) => ce.date.annee === moisActuel.annee && ce.date.mois === moisActuel.mois,
    ).length +
    (evenements.historique ?? []).filter(
      (he) => he.date.annee === moisActuel.annee && he.date.mois === moisActuel.mois,
    ).length;

  // 2. Avancement des phases en cours (crises sur plusieurs mois, §5) +
  //    résolution des événements sans phases dont le joueur a choisi.
  const enCoursApres: typeof evenements.enCours = [];
  for (const encours of evenements.enCours) {
    const ev = recupererEvenement(encours.id);
    if (!ev) continue;
    // Événement SANS phases : si le choix est stocké (joueur a choisi, ou
    // mode auto), applique-le et passe à l'historique. Sinon (mode jeu,
    // choix = null), l'événement reste en attente.
    if (!ev.phases || ev.phases.length === 0) {
      if (encours.choix !== null && encours.choix !== undefined) {
        const ci = Math.max(0, Math.min(ev.choix.length - 1, encours.choix));
        const res = appliquerChoix(nouvelEtat, ev, ci, registre, gen, etat.capitalPolitique, facteurs);
        stats = res.stats;
        capitalCout += res.capitalCout;
        nouvelEtat = res.etat;
        evenements.historique = [
          ...evenements.historique,
          { id: encours.id, date: encours.date, choix: encours.choix },
        ];
      } else {
        enCoursApres.push(encours);
      }
      continue;
    }
    const moisEcoule = moisEcoules(encours.date, etat.date);
    let phaseIndex = encours.phaseIndex;
    // Applique toutes les phases dont le moment est atteint (≤ moisEcoule).
    while (phaseIndex < ev.phases.length) {
      const phase = ev.phases[phaseIndex];
      if (phase.moment > moisEcoule) break;
      if (phase.choix === undefined) {
        // Phase automatique.
        appliquerPhaseAuto(ev, phase);
        phaseIndex++;
        continue;
      }
      // Phase à choix : applique le choix stocké, ou `choixParDefaut` en mode
      // auto / audit. En mode jeu, si le joueur n'a pas encore choisi, la phase
      // reste en attente (break — ne pas avancer le curseur).
      if (!modeAuto && encours.choix === null) break;
      const ci = Math.max(0, Math.min(phase.choix.length - 1, encours.choix ?? ev.choixParDefaut));
      const res = appliquerChoix(nouvelEtat, { ...ev, choix: phase.choix } as Evenement, ci, registre, gen, etat.capitalPolitique, facteurs);
      stats = res.stats;
      capitalCout += res.capitalCout;
      nouvelEtat = res.etat;
      if (ev.id === 'cyclone_mdg' && phase.id === 'alerte' && ci === 0) evacueCyclone = true;
      phaseIndex++;
    }
    if (phaseIndex >= ev.phases.length) {
      // Terminé : vers l'historique (Dossiers, §8).
      evenements.historique = [...evenements.historique, { id: encours.id, date: encours.date, choix: encours.choix ?? 0 }];
    } else {
      enCoursApres.push({ ...encours, phaseIndex, choix: encours.choix });
    }
  }
  evenements.enCours = enCoursApres;

  // 3. Tirage des nouveaux événements (récurrents + universels + mémoires).
  const tirés = tirerEvenements(etat, profil, gen, facteurs);
  // Plafond : 2 nouveaux événements / mois (§4.4). Si des suites ont déjà
  // déclenché ce mois-ci, on ne tire que ce qui reste dans la jauge.
  const budgetRestant = Math.max(0, 2 - nouveauxCeMois());
  let tiresAppliques = 0;
  for (const ev of tirés) {
    if (tiresAppliques >= budgetRestant) break;
    if (ev.phases && ev.phases.length > 0) {
      // En mode auto / audit (§11b) : applique les phases de moment 0 au
      // déclenchement (alerte + impact, §5). En mode jeu : laisse la phase 0
      // en attente de choix (le joueur choisit, l'avancement applique ensuite).
      let phaseIndex = 0;
      evacueCyclone = false;
      if (modeAuto) {
        while (phaseIndex < ev.phases.length && ev.phases[phaseIndex].moment <= 0) {
          const phase = ev.phases[phaseIndex];
          if (phase.choix === undefined) {
            appliquerPhaseAuto(ev, phase);
            phaseIndex++;
            continue;
          }
          const res = appliquerChoix(nouvelEtat, { ...ev, choix: phase.choix } as Evenement, ev.choixParDefaut, registre, gen, etat.capitalPolitique, facteurs);
          stats = res.stats;
          capitalCout += res.capitalCout;
          nouvelEtat = res.etat;
          if (phase.id === 'alerte' && ev.choixParDefaut === 0) evacueCyclone = true;
          phaseIndex++;
        }
      }
      evenements.enCours = [
        ...evenements.enCours,
        { id: ev.id, date: etat.date, phaseIndex, choix: modeAuto ? ev.choixParDefaut : null, titre: ev.titre },
      ];
      tiresAppliques++;
    } else {
      // Événement sans phases. En mode auto / audit : applique le choix par
      // défaut immédiatement (historique). En mode jeu : l'événement va dans
      // `enCours` avec choix = null ; la carte s'ouvre, le joueur choisit, et
      // le choix est appliqué au tour suivant (étape 2).
      if (modeAuto) {
        const res = appliquerChoix(nouvelEtat, ev, ev.choixParDefaut, registre, gen, etat.capitalPolitique, facteurs);
        stats = res.stats;
        capitalCout += res.capitalCout;
        nouvelEtat = res.etat;
        evenements.historique = [...evenements.historique, { id: ev.id, date: etat.date, choix: ev.choixParDefaut }];
      } else {
        evenements.enCours = [
          ...evenements.enCours,
          { id: ev.id, date: etat.date, phaseIndex: 0, choix: null, titre: ev.titre },
        ];
      }
      tiresAppliques++;
    }
    evenements.derniereApparition[ev.id] = etat.tour;
  }

  // Fusionne les drapeaux de suite programmés par `appliquerChoix` (qui les
  // pose sur `nouvelEtat.evenements`) dans l'état local des événements,
  // sinon ils sont perdus à la fin du calcul (chaînes §7c).
  const drapeauxProgrammes = etatEvenementsDe(nouvelEtat).drapeaux.filter(
    (d) => !evenements.drapeaux.includes(d),
  );
  if (drapeauxProgrammes.length > 0) {
    evenements.drapeaux = [...evenements.drapeaux, ...drapeauxProgrammes];
  }
  nouvelEtat = { ...nouvelEtat, statistiques: stats, evenements };
  return { stats, capitalCout, etat: nouvelEtat, evenements, evenementsTires: tirés };
}

/** Choix par défaut d'un événement (mode auto / audit, §11b). */
export function choixParDefaut(ev: Evenement): number {
  return Math.max(0, Math.min(ev.choix.length - 1, ev.choixParDefaut));
}
