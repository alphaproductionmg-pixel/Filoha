import { donneesNomsPour } from "../data/noms";
import { ELECTIONS } from "../data/elections";
import { resoudreVote, scoreDauphin } from "./elections";
import type { ResultatElection } from "./elections";
import { santeInitiale as santeInitialeDauphin } from "./sante";
import * as pacteModule from "./pacte";
import { ageMinimum, ageValide, finNaturelleAffichee } from "./vie";
import { profilPaysParId } from "../data/profils";
import { tirerNomComplet, type Ministre } from "./ministres";
import { depenserCapital } from "./capital";
import { creerGenerateur, melangerSeed, type GenerateurNombre } from "./random";
import { borne } from "./helpers";
import type { GameState } from "./types";

/** Tous les chiffres d'équilibrage de la succession sont centralisés ici. */
export const REGLAGES_DAUPHIN = {
  vivierDefaut: 4,
  vivierMin: 3,
  vivierMax: 5,
  ageMinDefaut: 35,
  ageMax: 70,
  traitMin: 20,
  traitMax: 80,
  coutAction: 5,
  coutPosteRival: 10,
  coutAmbassadeRival: 5,
  coutPromesseRival: 5,
  loyautAncienDauphin: 15,
  risqueTestDecouvert: 0.2,
  preparationPoste: 10,
  preparationPosteMensuelle: 2,
  ambitionMensuelleCredible: 1,
  seuilPreparationPeuConnu: 40,
  seuilPreparationCredible: 70,
  seuilLoyauteRalliement: 60,
  seuilLoyauteRivalite: 40,
  seuilAmbitionScission: 70,
  malusSabotage: -3,
  malusScission: -6,
  bonusLoyautePoste: 20,
  malusTensionsScission: 5,
  annonceTardiveMois: 6,
  annonceTardiveMalus: -5,
  annoncePrecoceMois: 24,
  coutCanardBoiteuxParMois: 1,
  bonusMission: 5,
  malusMission: -5,
  bonusPartageMerite: 3,
  malusPopularitePartage: -1,
  bonusMediatisation: 5,
  malusMediatisationRivalAmbitieux: 2,
  seuilUSA: 50,
  seuilBresil: 40,
  seuilArgentina2027: 40,
  seuilPopulariteParti: 50,
  seuilReseauParti: 50,
  seuilReseauMDG: 30,
  seuilReseauBresil: 40,
  seuilPreparationCHN: 70,
  preparationCHNMois: 60,
  seuilPilier: 60,
  malusRegionNGA: -10,
  usurePartiParMandat: 2,
  scoreBase: 50,
  poidsPopularite: 0.5,
  poidsCharisme: 0.3,
  poidsCompetence: 0.2,
  scoreMin: 5,
  scoreMax: 95,
  bonusCampagneMin: -5,
  bonusCampagneMax: 5,
  facteurLuneDeMielContinuite: 0.5,
  delaiExigencePreparation: 3,
  probabiliteNegociationBase: 0.5,
  probabiliteNegociationLoyaute: 1 / 100,
  probabiliteNegociationAmbition: 1 / 200,
  probabiliteNegociationMin: 0.1,
  probabiliteNegociationMax: 0.9,
  bonusLoyauteExigence: 10,
  bonusAmbitionPouvoir: 5,
  malusLoyauteRefus: -10,
  seuilAmbitionRupture: 70,
  scandalePresseDiviseur: 200,
  bonusCooperationTransition: 5,
  malusBlocageTransition: -20,
  bonusLoyauteSaleTravail: 15,
  malusHeritageSaleTravail: -5,
  malusNepotisme: -10,
  malusElitesNepotisme: -10,
  bonusPopulariteRupturePacte: 5,
  malusFidelesRupturePacte: -10,
  bonusVictoireChangement: 5,
  vieStressDepart: 30,
  probabiliteRuptureRefus: 0.25,
  bonusPosteReseau: 5,
  bonusPosteAmbition: 5,
  bonusPriseDistance: 3,
  malusLoyautePriseDistance: -10,
  seuilPopularitePriseDistance: 40,
  seuilIntegriteCorrompu: 35,
  scoreReference: 50,
  scandaleExigenceDiviseur: 200,
  malusPopulariteScandaleIllegal: -5,
  seuilRoleMilitaire: 50,
  ageHeritierMaroc: 22,
  valeurAleatoire50: 0.5,
  facteurNegociationReussie: 0.5,
  seuilConseilAllegeanceSAU: 60,
  seuilContrePouvoirFort: 60,
} as const;

/** Décision métier communiquée pour les PASO argentines en 2027. */
export const PASO_SUSPENDUES_2027 = true;

export type OrigineDauphin = "ministre" | "premier_ministre" | "vice_president" | "chef_parti" | "militaire" | "famille" | "figure_nouvelle" | "heritier" | "roi";
export type LigneDauphin = "continuite" | "rupture";
export type PhaseDauphin = "preparation" | "campagne" | "validation" | "transition" | "passation" | "interim" | "termine";
export type StatutRival = "se_rallie" | "boude" | "sabote" | "scission" | "compense" | "retire";
export interface CandidatDauphin {
  id: string;
  nom: string;
  origine: OrigineDauphin;
  age: number;
  competence: number;
  charisme: number;
  popularite: number;
  loyaute: number;
  ambition: number;
  reseau: number;
  integrite: number;
  ligne: LigneDauphin;
  groupe?: string;
  preparation: number;
  preparationDepuisTour?: number;
  loyauteConnue: boolean;
  integriteConnue: boolean;
  posteCleActif?: boolean;
  statutRival?: StatutRival;
  bonusScore?: number;
  malusScore?: number;
  retraite?: boolean;
}
export interface AncienDirigeant {
  nom: string;
  age: number;
  role: "retraite" | "sage" | "chef_parti" | "exil";
  parti: string;
  tourPassation: number;
}
export interface ValidationDauphin {
  ok: boolean;
  procedure: string;
  raison: string;
}

const groupementsNGA = ["haoussa", "yoruba", "igbo"] as const;
const partieMois = (date: GameState["date"]) => date.annee * 12 + date.mois;

function originePour(etat: GameState, index: number, ministere: Ministre | undefined, gen: GenerateurNombre): OrigineDauphin {
  if ((etat.pays.id === "MAR" || etat.pays.id === "SAU") && index === 0) return "heritier";
  if (ministere) return "ministre";
  const possibilites: OrigineDauphin[] = [];
  if (etat.parlement?.premierMinistre) possibilites.push("premier_ministre");
  if (["USA", "BRA", "ARG", "NGA", "ZAF"].includes(etat.pays.id)) possibilites.push("vice_president");
  possibilites.push("chef_parti");
  if ((profilPaysParId(etat.pays.id)?.mentalite.role_politique_armee ?? 0) >= REGLAGES_DAUPHIN.seuilRoleMilitaire) possibilites.push("militaire");
  if ((etat.famille?.enfants ?? 0) > 0) possibilites.push("famille");
  possibilites.push("figure_nouvelle");
  return possibilites[gen.entier(0, possibilites.length - 1)];
}

function groupeNGA(gen: GenerateurNombre, groupeSource?: string): string | undefined {
  const normalise = groupeSource?.toLowerCase();
  const reconnu = groupementsNGA.find((g) => normalise?.includes(g));
  return reconnu ?? groupementsNGA[gen.entier(0, groupementsNGA.length - 1)];
}

function candidatDepuisMinistre(etat: GameState, ministre: Ministre, id: string, gen: GenerateurNombre): CandidatDauphin {
  const minimum = Math.max(ageMinimum(etat.pays.id), REGLAGES_DAUPHIN.ageMinDefaut);
  const age = gen.entier(minimum, Math.max(minimum, REGLAGES_DAUPHIN.ageMax));
  const groupe = etat.pays.id === "NGA" ? groupeNGA(gen, ministre.groupe) : ministre.groupe;
  return {
    id,
    nom: ministre.nomComplet,
    origine: "ministre",
    age,
    competence: borne(Math.round(ministre.competence * 10), 0, 100),
    charisme: gen.entier(REGLAGES_DAUPHIN.traitMin, REGLAGES_DAUPHIN.traitMax),
    popularite: gen.entier(REGLAGES_DAUPHIN.traitMin, REGLAGES_DAUPHIN.traitMax),
    loyaute: borne(Math.round(ministre.loyaute * 10), 0, 100),
    ambition: gen.entier(REGLAGES_DAUPHIN.traitMin, REGLAGES_DAUPHIN.traitMax),
    reseau: gen.entier(REGLAGES_DAUPHIN.traitMin, REGLAGES_DAUPHIN.traitMax),
    integrite: borne(100 - Math.round(ministre.corruption * 10), 0, 100),
    ligne: gen.probabilite(REGLAGES_DAUPHIN.valeurAleatoire50) ? "continuite" : "rupture",
    ...(groupe ? { groupe } : {}),
    preparation: 0,
    loyauteConnue: false,
    integriteConnue: false,
  };
}

/** Tire le vivier une seule fois, à l'ouverture du panneau Succession. */
export function creerVivier(etat: GameState): CandidatDauphin[] {
  const taille = etat.pays.id === "MAR" ? 1 : etat.pays.id === "SAU" ? 3 : REGLAGES_DAUPHIN.vivierDefaut;
  const gen = creerGenerateur(melangerSeed(etat.seed, "dauphin") + etat.tour);
  const ministres = Object.values(etat.ministres ?? {});
  const nomsUtilises = new Set(ministres.map((m) => m.nomComplet));
  const resultats: CandidatDauphin[] = [];
  for (let i = 0; i < taille; i += 1) {
    const id = `dauphin_${etat.seed}_${etat.tour}_${i}`;
    const ministre = etat.pays.id !== "MAR" && i % 2 === 0 && ministres.length ? ministres[i % ministres.length] : undefined;
    if (ministre) {
      resultats.push(candidatDepuisMinistre(etat, ministre, id, gen));
      continue;
    }
    const origine = originePour(etat, i, undefined, gen);
    const genre = gen.probabilite(REGLAGES_DAUPHIN.valeurAleatoire50) ? "feminin" : "masculin";
    const nomTire = tirerNomComplet(gen, donneesNomsPour(etat.pays.id), genre, nomsUtilises);
    const nom = nomTire?.nomComplet ?? `Candidat ${i + 1}`;
    nomsUtilises.add(nom);
    const ageMin = Math.max(ageMinimum(etat.pays.id), REGLAGES_DAUPHIN.ageMinDefaut);
    let age = etat.pays.id === "MAR" ? REGLAGES_DAUPHIN.ageHeritierMaroc : gen.entier(ageMin, Math.max(ageMin, REGLAGES_DAUPHIN.ageMax));
    while (!ageValide(etat.pays.id, age) && age > ageMinimum(etat.pays.id)) age -= 1;
    const groupe = etat.pays.id === "NGA" ? groupeNGA(gen, nomTire?.groupe) : nomTire?.groupe;
    resultats.push({
      id, nom, origine, age,
      competence: gen.entier(REGLAGES_DAUPHIN.traitMin, REGLAGES_DAUPHIN.traitMax),
      charisme: gen.entier(REGLAGES_DAUPHIN.traitMin, REGLAGES_DAUPHIN.traitMax),
      popularite: gen.entier(REGLAGES_DAUPHIN.traitMin, REGLAGES_DAUPHIN.traitMax),
      loyaute: gen.entier(REGLAGES_DAUPHIN.traitMin, REGLAGES_DAUPHIN.traitMax),
      ambition: gen.entier(REGLAGES_DAUPHIN.traitMin, REGLAGES_DAUPHIN.traitMax),
      reseau: gen.entier(REGLAGES_DAUPHIN.traitMin, REGLAGES_DAUPHIN.traitMax),
      integrite: gen.entier(REGLAGES_DAUPHIN.traitMin, REGLAGES_DAUPHIN.traitMax),
      ligne: gen.probabilite(REGLAGES_DAUPHIN.valeurAleatoire50) ? "continuite" : "rupture",
      ...(groupe ? { groupe } : {}),
      preparation: 0,
      loyauteConnue: false,
      integriteConnue: false,
    });
  }
  return resultats;
}

export function ouvrirVivier(etat: GameState): GameState {
  if (etat.vivier && etat.vivier.length > 0) return etat;
  return { ...etat, vivier: creerVivier(etat), dauphinPhase: etat.dauphinPhase ?? "preparation" };
}

export function changerDauphin(etat: GameState, id: string): { ok: boolean; raison: string; etat: GameState } {
  const candidat = etat.vivier?.find((c) => c.id === id);
  if (!candidat) return { ok: false, raison: "dauphin_inconnu", etat };
  const vivier = etat.vivier!.map((c) => c.id === etat.dauphin?.id
    ? { ...c, loyaute: borne(c.loyaute - REGLAGES_DAUPHIN.loyautAncienDauphin, 0, 100) }
    : c);
  const nouveau = vivier.find((c) => c.id === id)!;
  return { ok: true, raison: "", etat: { ...etat, vivier, dauphinActif: true, dauphin: { ...nouveau }, dauphinPhase: "preparation" } };
}

export type ActionDauphin = "poste_cle" | "mission" | "partager_merite" | "mediatiser" | "tester";
export function preparerDauphin(etat: GameState, action: ActionDauphin): { ok: boolean; raison: string; etat: GameState } {
  if (!etat.dauphin || etat.dauphinPhase !== "preparation") return { ok: false, raison: "dauphin_non_choisi", etat };
  if (etat.dauphinActionAuTour === etat.tour) return { ok: false, raison: "action_dauphin_deja_faite", etat };
  const depense = depenserCapital(etat, "dauphin_action", REGLAGES_DAUPHIN.coutAction);
  if (!depense.accepte) return { ok: false, raison: "capital_insuffisant", etat };
  const gen = creerGenerateur(melangerSeed(etat.seed, "dauphin") + etat.tour + 0x2718);
  const d = { ...etat.dauphin };
  let popularite = etat.statistiques.popularite;
  if (action === "poste_cle") {
    d.preparation = borne(d.preparation + REGLAGES_DAUPHIN.preparationPoste, 0, 100);
    d.reseau = borne(d.reseau + REGLAGES_DAUPHIN.bonusPosteReseau, 0, 100);
    d.ambition = borne(d.ambition + REGLAGES_DAUPHIN.bonusPosteAmbition, 0, 100);
    d.posteCleActif = true;
    if (d.preparationDepuisTour === undefined) d.preparationDepuisTour = etat.tour;
  } else if (action === "mission") {
    d.popularite = borne(d.popularite + (gen.probabilite(d.competence / 100) ? REGLAGES_DAUPHIN.bonusMission : REGLAGES_DAUPHIN.malusMission), 0, 100);
  } else if (action === "partager_merite") {
    d.popularite = borne(d.popularite + REGLAGES_DAUPHIN.bonusPartageMerite, 0, 100);
    popularite = borne(popularite + REGLAGES_DAUPHIN.malusPopularitePartage, 0, 100);
  } else if (action === "mediatiser") {
    d.popularite = borne(d.popularite + REGLAGES_DAUPHIN.bonusMediatisation, 0, 100);
    const rivalAmbitieux = (etat.vivier ?? []).some((c) => c.id !== d.id && c.ambition >= REGLAGES_DAUPHIN.seuilAmbitionScission);
    if (rivalAmbitieux) d.popularite = borne(d.popularite - REGLAGES_DAUPHIN.malusMediatisationRivalAmbitieux, 0, 100);
  } else {
    d.loyauteConnue = true;
    d.integriteConnue = true;
    if (gen.probabilite(REGLAGES_DAUPHIN.risqueTestDecouvert)) d.loyaute = borne(d.loyaute - REGLAGES_DAUPHIN.loyautAncienDauphin, 0, 100);
  }
  const vivier = (etat.vivier ?? []).map((c) => c.id === d.id ? d : c);
  return { ok: true, raison: "", etat: { ...etat, dauphin: d, vivier, capitalPolitique: depense.capital, dauphinActionAuTour: etat.tour, statistiques: { ...etat.statistiques, popularite } } };
}

export function annonceDauphin(etat: GameState): { ok: boolean; raison: string; etat: GameState } {
  if (!etat.dauphin) return { ok: false, raison: "dauphin_non_choisi", etat };
  if (etat.dauphinAnnoncee) return { ok: false, raison: "dauphin_deja_annonce", etat };
  const calendrier = etat.calendrierElections ?? [];
  const dateElection = calendrier.filter((e) => e.type === "dirigeant" || etat.pays.id === "CHN" && e.type === "congres_parti").map((e) => e.date).sort().find((d) => {
    const [an, mois] = d.split("-").map(Number);
    return an * 12 + mois >= partieMois(etat.date);
  });
  const [an, mois] = (dateElection ?? `${etat.date.annee + 1}-${String(etat.date.mois).padStart(2, "0")}`).split("-").map(Number);
  const restant = an * 12 + mois - partieMois(etat.date);
  const mode: "tot" | "tard" | "neutre" = restant >= REGLAGES_DAUPHIN.annoncePrecoceMois ? "tot" : restant < REGLAGES_DAUPHIN.annonceTardiveMois ? "tard" : "neutre";
  const vivier = (etat.vivier ?? []).map((c) => {
    if (c.id === etat.dauphin!.id || c.statutRival === "compense") return c;
    const gen = creerGenerateur(melangerSeed(etat.seed, "dauphin") + etat.tour + c.id.length);
    let statutRival: StatutRival = "boude";
    if (c.loyaute >= REGLAGES_DAUPHIN.seuilLoyauteRalliement) statutRival = "se_rallie";
    else if (c.loyaute >= REGLAGES_DAUPHIN.seuilLoyauteRivalite) statutRival = "boude";
    else if (c.ambition < REGLAGES_DAUPHIN.seuilAmbitionScission) statutRival = "sabote";
    else statutRival = "scission";
    // Tirage isolé, effectué une seule fois pour figer la réaction à l'annonce.
    gen.nombre();
    return { ...c, statutRival, malusScore: statutRival === "sabote" ? REGLAGES_DAUPHIN.malusSabotage : statutRival === "scission" ? REGLAGES_DAUPHIN.malusScission : 0 };
  });
  const malusRivaux = vivier.reduce((s, c) => s + (c.statutRival === "sabote" ? REGLAGES_DAUPHIN.malusSabotage : c.statutRival === "scission" ? REGLAGES_DAUPHIN.malusScission : 0), 0);
  const scissions = vivier.filter((c) => c.statutRival === "scission").length;
  const d = { ...etat.dauphin, bonusScore: (etat.dauphin.bonusScore ?? 0) + malusRivaux + (mode === "tard" ? REGLAGES_DAUPHIN.annonceTardiveMalus : 0) };
  let stats = { ...etat.statistiques, tensions: borne(etat.statistiques.tensions + scissions * REGLAGES_DAUPHIN.malusTensionsScission, 0, 100) };
  let piliers = etat.piliers;
  const causesFinMandatPending = [...(etat.causesFinMandatPending ?? [])];
  if (etat.dauphin.origine === "famille") {
    if (stats.liberte >= REGLAGES_DAUPHIN.seuilContrePouvoirFort) {
      const ancien = stats.popularite;
      stats = { ...stats, popularite: borne(stats.popularite + REGLAGES_DAUPHIN.malusNepotisme, 0, 100) };
      if (stats.popularite !== ancien) causesFinMandatPending.push({ cle: "popularite", ancien, nouveau: stats.popularite, cause: "Népotisme" });
    } else if (piliers) {
      piliers = { ...piliers, piliers: piliers.piliers.map((p) => p.id === "elites" ? { ...p, satisfaction: borne(p.satisfaction + REGLAGES_DAUPHIN.malusElitesNepotisme, 0, 100) } : p) };
      causesFinMandatPending.push({ cle: "pilier.elites", ancien: etat.piliers?.piliers.find((p) => p.id === "elites")?.satisfaction ?? 0, nouveau: piliers.piliers.find((p) => p.id === "elites")?.satisfaction ?? 0, cause: "Népotisme" });
    }
  }
  if (stats.tensions !== etat.statistiques.tensions) causesFinMandatPending.push({ cle: "tensions", ancien: etat.statistiques.tensions, nouveau: stats.tensions, cause: "Scission de rivaux du dauphin" });
  return { ok: true, raison: "", etat: { ...etat, dauphin: d, vivier, dauphinPhase: "campagne", dauphinAnnoncee: true, dauphinAnnonceMode: mode, dauphinAnnonceAuTour: etat.tour, dauphinElectionDate: dateElection, dauphinCanardBoiteux: mode === "tot", statistiques: stats, piliers, causesFinMandatPending } };
}

export function compenserRival(etat: GameState, rivalId: string, type: "poste" | "ambassade" | "promesse"): { ok: boolean; raison: string; etat: GameState } {
  const rival = etat.vivier?.find((c) => c.id === rivalId);
  if (!rival || rival.id === etat.dauphin?.id || !rival.statutRival || rival.statutRival === "compense" || rival.statutRival === "retire") return { ok: false, raison: "rival_inconnu", etat };
  const cout = type === "poste" ? REGLAGES_DAUPHIN.coutPosteRival : type === "ambassade" ? REGLAGES_DAUPHIN.coutAmbassadeRival : REGLAGES_DAUPHIN.coutPromesseRival;
  const depense = depenserCapital(etat, `dauphin_compensation_${type}`, cout);
  if (!depense.accepte) return { ok: false, raison: "capital_insuffisant", etat };
  let next = { ...etat, capitalPolitique: depense.capital };
  if (type === "promesse") {
    const { creerPromesse } = requirePromesse();
    const creee = creerPromesse(next, "chomage");
    if (!creee.ok || !creee.etat) return { ok: false, raison: creee.raison, etat };
    next = creee.etat;
  }
  const vivier = (next.vivier ?? []).map((c) => c.id === rivalId ? { ...c, statutRival: type === "ambassade" ? "retire" as const : "compense" as const, malusScore: 0, loyaute: type === "poste" ? borne(c.loyaute + REGLAGES_DAUPHIN.bonusLoyautePoste, 0, 100) : c.loyaute } : c);
  const retire = Math.min(0, rival.malusScore ?? 0);
  const dauphin = next.dauphin ? { ...next.dauphin, bonusScore: (next.dauphin.bonusScore ?? 0) - retire } : undefined;
  return { ok: true, raison: "", etat: { ...next, dauphin, vivier } };
}

function requirePromesse(): typeof import("./promesses") {
  // Static module reference kept out of the candidate-generation path.
  return promessesModule;
}
import * as promessesModule from "./promesses";

export function validerDauphin(etat: GameState): ValidationDauphin {
  const d = etat.dauphin;
  if (!d) return { ok: false, procedure: "aucune", raison: "dauphin_non_choisi" };
  const pays = etat.pays.id;
  let ok = false;
  let procedure = "validation du parti";
  if (pays === "MAR") return { ok: true, procedure: "héritier automatique (Constitution, art. 43)", raison: "" };
  if (pays === "SAU") { ok = d.reseau >= REGLAGES_DAUPHIN.seuilConseilAllegeanceSAU; procedure = "Conseil d'allégeance (jusqu'à trois candidats)"; }
  else if (pays === "USA") { ok = d.popularite >= REGLAGES_DAUPHIN.seuilUSA; procedure = "primaires et caucus, puis convention"; }
  else if (pays === "FRA" || pays === "MDG") { ok = d.reseau >= REGLAGES_DAUPHIN.seuilReseauMDG; procedure = pays === "MDG" ? "règle provisoire comparable à la France" : "500 parrainages d'élus"; }
  else if (pays === "BRA") { ok = d.reseau >= REGLAGES_DAUPHIN.seuilReseauBresil; procedure = "convention du parti"; }
  else if (pays === "ARG") {
    const [anneeElection] = (etat.dauphinElectionDate ?? "2031-01").split("-").map(Number);
    if (PASO_SUSPENDUES_2027 && anneeElection === 2027) { ok = d.reseau >= REGLAGES_DAUPHIN.seuilArgentina2027; procedure = "désignation par le parti (PASO suspendues en 2027)"; }
    else { ok = d.popularite >= REGLAGES_DAUPHIN.seuilPopulariteParti; procedure = "primaires PASO"; }
  } else if (pays === "NGA") { ok = true; procedure = "primaires du parti"; }
  else if (pays === "DEU" || pays === "IND") { ok = d.reseau >= REGLAGES_DAUPHIN.seuilReseauParti && etat.statistiques.soutienParlement >= REGLAGES_DAUPHIN.seuilPopulariteParti; procedure = "désignation du parti et soutien parlementaire"; }
  else if (pays === "JPN") { ok = d.reseau >= REGLAGES_DAUPHIN.seuilReseauParti; procedure = "élection du président du PLD"; }
  else if (pays === "ZAF") { ok = d.reseau >= REGLAGES_DAUPHIN.seuilReseauParti; procedure = "conférence élective de l'ANC"; }
  else if (pays === "CHN") {
    const pilierParti = etat.piliers?.piliers.find((p) => p.id === "parti")?.satisfaction ?? 0;
    ok = d.preparation >= REGLAGES_DAUPHIN.seuilPreparationCHN && d.preparationDepuisTour !== undefined && etat.tour - d.preparationDepuisTour >= REGLAGES_DAUPHIN.preparationCHNMois && pilierParti >= REGLAGES_DAUPHIN.seuilPilier;
    procedure = "congrès du Parti, préparation durable et pilier Parti";
  } else if (pays === "RUS" || pays === "EGY") {
    const ids = ["armee", "elites", "police"];
    const piliers = ids.map((id) => etat.piliers?.piliers.find((p) => p.id === id)?.satisfaction ?? 0);
    ok = piliers.reduce((a, b) => a + b, 0) / ids.length >= REGLAGES_DAUPHIN.seuilPilier;
    procedure = "validation des élites (armée, élites, police)";
  }
  const familleDauphin = d.origine === "famille";
  if (familleDauphin) {
    const ageMinimumFamille = ageMinimum(pays);
    if (d.age < ageMinimumFamille || !ageValide(pays, d.age)) ok = false;
  }
  return { ok, procedure, raison: ok ? "" : "conditions_de_validation_non_remplies" };
}

export function resoudreElectionDauphin(etat: GameState, validationSecours = false): { ok: boolean; raison: string; score?: number; resultat?: ResultatElection; etat: GameState } {
  if (!etat.dauphin) return { ok: false, raison: "dauphin_non_choisi", etat };
  const validation = validerDauphin(etat);
  if (!validation.ok && !validationSecours) {
    const rival = (etat.vivier ?? []).find((c) => c.id !== etat.dauphin?.id && c.origine !== "famille");
    if (rival) {
      const candidatSecours: CandidatDauphin = { ...rival, competence: 50, charisme: 50, popularite: 50, loyaute: 50, ambition: 50, reseau: 50, integrite: 50, bonusScore: undefined };
      const resultatSecours = resoudreElectionDauphin({ ...etat, dauphin: candidatSecours, dauphinActif: true, dauphinAnnoncee: true }, true);
      if (resultatSecours.ok) {
        const gagne = Boolean(resultatSecours.etat.dauphinElectionGagnee);
        return { ...resultatSecours, raison: gagne ? "rival_du_parti_elu" : "rival_du_parti_perd", etat: { ...resultatSecours.etat, dauphinPhase: "termine", finMandatEnAttente: false, fin: { code: gagne ? "depart_volontaire" : "defaite_electorale", date: { ...etat.date }, raison: gagne ? "rival_du_parti_elu" : "defaite_electorale" } } };
      }
    }
    if (etat.dauphinPhase === "interim") return { ok: true, raison: "mort_au_pouvoir", etat: { ...etat, finMandatEnAttente: false, dauphinPhase: "termine", fin: { code: "mort_au_pouvoir", date: { ...etat.date }, raison: "validation_succession_echouee" } } };
    return { ok: false, raison: validation.raison, etat: { ...etat, dauphinPhase: "preparation", dauphinAnnoncee: false, dauphinElectionDate: undefined } };
  }
  const pourScore = etat;
  const score = scoreDauphin(pourScore);
  const date = etat.dauphinElectionDate ?? `${etat.date.annee}-${String(etat.date.mois).padStart(2, "0")}`;
  const isScrutinSuccession = (type: string) => type === "dirigeant" || etat.pays.id === "CHN" && type === "congres_parti";
  const election = etat.calendrierElections?.find((e) => e.date === date && isScrutinSuccession(e.type)) ?? ELECTIONS[etat.pays.id]?.calendrier.find((e) => e.date === date && isScrutinSuccession(e.type));
  const mode = election?.mode ?? ELECTIONS[etat.pays.id]?.mode;
  const vote = resoudreVote(etat.pays.id, score, { mode, crisePiliers: etat.piliers?.criseRegime, pilierParti: etat.piliers?.piliers.find((p) => p.id === "parti")?.satisfaction, popularite: etat.statistiques.popularite, populariteDepart: etat.populariteDepart });
  const resultat: ResultatElection = { date, mode: mode ?? "direct_2_tours", scoreCamp: score, scoreAffiche: vote.scoreAffiche, partSieges: vote.partSieges, gagne: vote.gagne, secondTour: vote.secondTour, type: "dirigeant" };
  const calendrierElections = (etat.calendrierElections ?? []).map((e) => isScrutinSuccession(e.type) && e.date === date ? { ...e, date: dateApresPeriode(date, e.periodiciteAns) } : e);
  const alternanceElectorale = ["USA", "FRA", "DEU", "JPN", "IND", "BRA", "ARG", "ZAF", "NGA", "MDG"].includes(etat.pays.id);
  const usureMandat = Math.max(0, (etat.mandatsConsecutifs ?? 1) - 1) * REGLAGES_DAUPHIN.usurePartiParMandat;
  const baseEtat: GameState = { ...pourScore, statistiques: alternanceElectorale ? pourScore.statistiques : { ...pourScore.statistiques, tensions: borne(pourScore.statistiques.tensions + usureMandat, 0, 100) }, resultatsElections: [...(etat.resultatsElections ?? []), resultat], calendrierElections, campagne: { depensePctPib: 0, meetings: 0, debat: 0, promesses: 0 }, dauphinScoreElection: score };
  if (!vote.gagne) {
    const mortInterim = etat.dauphinPhase === "interim";
    return { ok: true, raison: mortInterim ? "mort_au_pouvoir" : "dauphin_perd", score, resultat, etat: { ...baseEtat, dauphinElectionGagnee: false, dauphinPhase: "termine", finMandatEnAttente: false, fin: { code: mortInterim ? "mort_au_pouvoir" : "defaite_electorale", date: { ...etat.date }, raison: mortInterim ? "election_succession_perdue" : "dauphin_perd" } } };
  }
  const investiture = election?.investiture?.slice(0, 7) ?? date;
  const [ea, em] = date.split("-").map(Number);
  const [ia, im] = investiture.split("-").map(Number);
  const transition = Math.max(0, (ia * 12 + im) - (ea * 12 + em)) || 1;
  let etatTransition: GameState = { ...baseEtat, dauphinElectionGagnee: true, dauphinPhase: transition > 0 ? "transition" : "passation", dauphinTransitionMoisRestants: transition, finMandatEnAttente: false };
  if (etat.dauphinPhase === "interim") {
    const nouveauPresident = continuerAvecDauphin(etatTransition, "retraite");
    const anciens = [...(nouveauPresident.anciensDirigeants ?? [])];
    anciens.pop(); // Le dirigeant décédé ne devient pas un ancien dirigeant actif.
    return { ok: true, raison: "election_gagnee", score, resultat, etat: { ...nouveauPresident, anciensDirigeants: anciens, dauphinForcee: false } };
  }
  etatTransition = pacteModule.genererDemandeAncien(etatTransition);
  return { ok: true, raison: "election_gagnee", score, resultat, etat: etatTransition };
}

export type ChoixTransition = "cooperer" | "bloquer" | "nominations" | "sale_travail";
export function choisirTransition(etat: GameState, choix: ChoixTransition): { ok: boolean; raison: string; etat: GameState } {
  if (!etat.dauphin || etat.dauphinPhase !== "transition") return { ok: false, raison: "transition_indisponible", etat };
  if (etat.dauphinTransitionChoix) return { ok: false, raison: "transition_deja_choisie", etat };
  let d = { ...etat.dauphin };
  let bonus = etat.bonusHeritageStabilite ?? 0;
  if (choix === "cooperer") bonus += REGLAGES_DAUPHIN.bonusCooperationTransition;
  if (choix === "bloquer") d.loyaute = borne(d.loyaute + REGLAGES_DAUPHIN.malusBlocageTransition, 0, 100);
  if (choix === "sale_travail") {
    d.loyaute = borne(d.loyaute + REGLAGES_DAUPHIN.bonusLoyauteSaleTravail, 0, 100);
    bonus += REGLAGES_DAUPHIN.malusHeritageSaleTravail;
  }
  const vivier = (etat.vivier ?? []).map((c) => c.id === d.id ? d : c);
  const clause: import("./pacte").ClausePacte = { id: `transition_${etat.tour}_${choix}`, type: choix === "nominations" ? "gouvernement" : choix === "bloquer" ? "silence" : "role", texte: `Transition : ${choix}`, promesse: choix, accepteeAuTour: etat.tour };
  return { ok: true, raison: "", etat: { ...etat, dauphin: d, vivier, pacte: [...(etat.pacte ?? []), clause], bonusHeritageStabilite: bonus, dauphinTransitionChoix: choix } };
}

export function prendreDistanceDauphin(etat: GameState): { ok: boolean; raison: string; etat: GameState } {
  if (!etat.dauphin || etat.dauphinPriseDistance) return { ok: false, raison: "dauphin_action_indisponible", etat };
  if (etat.statistiques.popularite >= REGLAGES_DAUPHIN.seuilPopularitePriseDistance) return { ok: false, raison: "popularite_trop_elevee", etat };
  const d = { ...etat.dauphin, bonusScore: (etat.dauphin.bonusScore ?? 0) + REGLAGES_DAUPHIN.bonusPriseDistance, loyaute: borne(etat.dauphin.loyaute + REGLAGES_DAUPHIN.malusLoyautePriseDistance, 0, 100) };
  return { ok: true, raison: "", etat: { ...etat, dauphin: d, vivier: (etat.vivier ?? []).map((c) => c.id === d.id ? d : c), dauphinPriseDistance: true } };
}

export function appliquerDauphinMensuel(etat: GameState): { etat: GameState; changements: GameState["causesFinMandatPending"] } {
  if (etat.anciensDirigeants?.length && etat.tourDebutMandatSuccesseur !== undefined && !etat.demandeAncienEnCours && etat.tour - (etat.dernierRappelAncienTour ?? etat.tourDebutMandatSuccesseur) >= 6) {
    const ancienneClause = (etat.pacte ?? []).filter((c) => !c.respectee && !c.rompue).sort((a, b) => a.accepteeAuTour - b.accepteeAuTour)[0];
    const next = ancienneClause ? { ...etat, demandeAncienEnCours: ancienneClause.id, dernierRappelAncienTour: etat.tour } : pacteModule.genererDemandeAncien(etat);
    return { etat: next, changements: [] };
  }
  if (!etat.dauphinActif || !etat.dauphin) return { etat, changements: [] };
  let dauphin = { ...etat.dauphin };
  if (dauphin.posteCleActif) dauphin.preparation = borne(dauphin.preparation + REGLAGES_DAUPHIN.preparationPosteMensuelle, 0, 100);
  if (dauphin.preparation > REGLAGES_DAUPHIN.seuilPreparationCredible) dauphin.ambition = borne(dauphin.ambition + REGLAGES_DAUPHIN.ambitionMensuelleCredible, 0, 100);
  const vivier = (etat.vivier ?? []).map((c) => c.id === dauphin.id ? dauphin : c);
  let capital = etat.capitalPolitique;
  const causes: NonNullable<GameState["causesFinMandatPending"]> = [];
  if (etat.dauphinCanardBoiteux && etat.dauphinPhase === "campagne") {
    const ancien = capital;
    capital = Math.max(0, capital - REGLAGES_DAUPHIN.coutCanardBoiteuxParMois);
    if (capital !== ancien) causes.push({ cle: "capitalPolitique", ancien, nouveau: capital, cause: "Canard boiteux" });
  }
  let next: GameState = { ...etat, dauphin, vivier, capitalPolitique: capital };
  if (etat.anciensDirigeants?.length && etat.tourDebutMandatSuccesseur !== undefined && !etat.demandeAncienEnCours && etat.tour - (etat.dernierRappelAncienTour ?? etat.tourDebutMandatSuccesseur) >= 6) {
    const ancienneClause = (etat.pacte ?? []).filter((c) => !c.respectee && !c.rompue).sort((a, b) => a.accepteeAuTour - b.accepteeAuTour)[0];
    if (ancienneClause) next = { ...next, demandeAncienEnCours: ancienneClause.id, dernierRappelAncienTour: etat.tour };
    else next = pacteModule.genererDemandeAncien(next);
  }
  if ((etat.pacte ?? []).some((clause) => clause.type === "campagne_illegale" && !clause.rompue)) {
    const presse = etat.statistiques.liberte;
    const gen = creerGenerateur(melangerSeed(etat.seed, "dauphin") + etat.tour + 0x46);
    if (gen.probabilite(presse / REGLAGES_DAUPHIN.scandaleExigenceDiviseur)) {
      const ancien = next.statistiques.popularite;
      const nouveau = borne(ancien + REGLAGES_DAUPHIN.malusPopulariteScandaleIllegal, 0, 100);
      next = { ...next, statistiques: { ...next.statistiques, popularite: nouveau } };
      if (nouveau !== ancien) causes.push({ cle: "popularite", ancien, nouveau, cause: "Scandale : moyens publics pour la campagne" });
    }
  }
  const intervalle = etat.dauphinPhase === "preparation" ? REGLAGES_DAUPHIN.delaiExigencePreparation : 1;
  const dernier = etat.dernierDauphinExigenceTour ?? -intervalle;
  if ((etat.dauphinPhase === "preparation" || etat.dauphinPhase === "campagne" || etat.dauphinPhase === "transition") && etat.tour - dernier >= intervalle) {
    const exigence = pacteModule.genererExigence(next);
    if (exigence) next = { ...next, exigences: [...(next.exigences ?? []), exigence], dernierDauphinExigenceTour: etat.tour };
  }
  return { etat: next, changements: causes };
}

export function continuerAvecDauphin(etat: GameState, ancienRole: AncienDirigeant["role"] = "retraite"): GameState {
  const d = etat.dauphin;
  if (!d) return etat;
  const hab = { fumeur: false, poidsNormal: true, sportRegulier: false, alimentationSaine: true, alcoolModere: false, etapeArretTabac: 0 };
  const age = d.age;
  const ancien: AncienDirigeant = { nom: etat.president.nom, age: etat.age ?? etat.president.age ?? 50, role: ancienRole, parti: etat.president.parti, tourPassation: etat.tour };
    return {
    ...etat,
    president: { ...etat.president, nom: d.nom, age, ...(etat.pays.id === "NGA" ? { groupe: d.groupe } : {}) },
    age,
    santeDirigeant: santeInitialeDauphin(age, hab),
    stress: REGLAGES_DAUPHIN.vieStressDepart,
    habitudes: hab,
    habitudesSouhaitees: undefined,
    moisHabitudesEnAttente: 0,
    vieEnCours: undefined,
    incapaciteEnCours: false,
    fin: undefined,
    finMandatEnAttente: false,
    mandatsEffectues: 1,
    mandatsConsecutifs: 1,
    resultatsElections: etat.resultatsElections ?? [],
    campagne: { depensePctPib: 0, meetings: 0, debat: 0, promesses: 0 },
    bonusLuneDeMielMultiplicateur: REGLAGES_DAUPHIN.facteurLuneDeMielContinuite,
    tourDebutMandatSuccesseur: etat.tour,
    dernierRappelAncienTour: etat.tour,
    demandeAncienEnCours: undefined,
    demandeAncienPhase: undefined,
    dauphin: undefined,
    vivier: [],
    dauphinPhase: "preparation",
    dauphinAnnoncee: false,
    dauphinElectionGagnee: false,
    dauphinElectionDate: undefined,
    dauphinAnnonceMode: undefined,
    dauphinCanardBoiteux: false,
    dauphinScoreElection: undefined,
    dauphinForcee: false,
    dauphinTransitionMoisRestants: 0,
    dauphinTransitionChoix: undefined,
    dauphinPriseDistance: false,
    dauphinRuptureEnCours: false,
    anciensDirigeants: [...(etat.anciensDirigeants ?? []), ancien],
  };
}

function dateApresPeriode(date: string, annees: number): string {
  const [annee, mois] = date.split("-").map(Number);
  return dateDepuisMois(annee * 12 + mois + Math.max(1, annees) * 12, date);
}
function dateDepuisMois(numero: number, original: string): string {
  const [an, mois] = original.split("-").map(Number);
  const current = an * 12 + mois;
  const delta = Math.max(0, numero - current);
  return `${an + Math.floor((mois - 1 + delta) / 12)}-${String((mois - 1 + delta) % 12 + 1).padStart(2, "0")}`;
}
export function appliquerSuccessionForcee(etat: GameState): GameState | null {
  if (!etat.dauphinActif || !etat.dauphin) return null;
  const successeurLegal = etat.dauphin.origine === "vice_president" || etat.dauphin.origine === "heritier" || ["IND", "JPN", "DEU"].includes(etat.pays.id) && etat.dauphin.origine === "chef_parti";
  if (successeurLegal) return { ...continuerAvecDauphin(etat, "sage"), dauphinForcee: true };
  if (etat.pays.id === "FRA") return { ...etat, dauphinPhase: "interim", dauphinTransitionMoisRestants: 1, fin: undefined, vieEnCours: undefined };
  return { ...etat, dauphinPhase: "interim", dauphinTransitionMoisRestants: 1, fin: undefined, vieEnCours: undefined };
}

export function esperanceCandidate(candidat: CandidatDauphin, pays: string): number {
  return finNaturelleAffichee(pays, candidat.age);
}
