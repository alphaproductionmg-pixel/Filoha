import { REGLAGES_DAUPHIN, type PhaseDauphin } from "./dauphin";
import { creerGenerateur, melangerSeed } from "./random";
import { borne } from "./helpers";
import { depenserCapital } from "./capital";
import type { GameState } from "./types";

export type TypeExigence = "poste" | "reforme" | "argent" | "protection" | "reconnaissance" | "defense" | "securite" | "mains_libres" | "campagne_illegale";
export type ReponseExigence = "accepter" | "negocier" | "refuser";
export interface ExigenceDauphin {
  id: string;
  type: TypeExigence;
  texte: string;
  genereeAuTour: number;
  resolue: boolean;
}
export interface ClausePacte {
  id: string;
  type: TypeExigence | "role" | "gouvernement" | "silence" | "finances_propres";
  texte: string;
  promesse: string;
  accepteeAuTour: number;
  respectee?: boolean;
  rompue?: boolean;
}

const exigencesParCaractere: Record<string, TypeExigence[]> = {
  militaire: ["defense", "securite"],
  corrompu: ["argent", "protection", "campagne_illegale"],
  ambitieux: ["poste", "mains_libres"],
  idealiste: ["reforme"],
  loyal: ["reconnaissance"],
};
const textes: Record<TypeExigence, string> = {
  poste: "Le dauphin demande un poste clé.",
  reforme: "Le dauphin demande une réforme publique.",
  argent: "Le dauphin demande des moyens supplémentaires.",
  protection: "Le dauphin demande une protection pour ses proches.",
  reconnaissance: "Le dauphin demande une reconnaissance publique.",
  defense: "Le dauphin demande une hausse du budget de défense.",
  securite: "Le dauphin demande un rôle accru pour les services de sécurité.",
  mains_libres: "Le dauphin demande les mains libres pour gouverner.",
  campagne_illegale: "Le dauphin demande d'utiliser les moyens de l'État pour sa campagne.",
};
export function caractereDauphin(etat: GameState): "militaire" | "corrompu" | "ambitieux" | "idealiste" | "loyal" {
  const d = etat.dauphin;
  if (!d) return "loyal";
  if (d.origine === "militaire") return "militaire";
  if (d.integrite < REGLAGES_DAUPHIN.seuilIntegriteCorrompu) return "corrompu";
  if (d.ambition >= REGLAGES_DAUPHIN.seuilAmbitionScission) return "ambitieux";
  if (d.integrite >= REGLAGES_DAUPHIN.seuilPreparationCredible) return "idealiste";
  return "loyal";
}
export function genererExigence(etat: GameState): ExigenceDauphin | undefined {
  if (!etat.dauphin || !etat.dauphinActif) return undefined;
  const gen = creerGenerateur(melangerSeed(etat.seed, "dauphin") + etat.tour + 0x41f);
  const character = caractereDauphin(etat);
  const liste = exigencesParCaractere[character];
  const type = liste[gen.entier(0, liste.length - 1)];
  return { id: `exigence_${etat.dauphin.id}_${etat.tour}`, type, texte: textes[type], genereeAuTour: etat.tour, resolue: false };
}
function appliquerEffet(etat: GameState, exigence: ExigenceDauphin, reponse: ReponseExigence, demi = false): GameState {
  const d = etat.dauphin;
  if (!d) return etat;
  const exigences = (etat.exigences ?? []).map((e) => e.id === exigence.id ? { ...e, resolue: true } : e);
  const capitalCout = reponse === "accepter" ? REGLAGES_DAUPHIN.coutAction / (demi ? 2 : 1) : 0;
  const depense = capitalCout ? depenserCapital(etat, "dauphin_exigence", capitalCout) : undefined;
  if (capitalCout && !depense?.accepte) return etat;
  const clause: ClausePacte = { id: `clause_${exigence.id}`, type: exigence.type, texte: exigence.texte, promesse: exigence.type, accepteeAuTour: etat.tour };
  let loyaute = d.loyaute;
  let ambition = d.ambition;
  let phase: PhaseDauphin | undefined = etat.dauphinPhase;
  let rupture = false;
  if (reponse === "accepter") {
    loyaute = borne(loyaute + REGLAGES_DAUPHIN.bonusLoyauteExigence * (demi ? REGLAGES_DAUPHIN.facteurNegociationReussie : 1), 0, 100);
    if (["poste", "mains_libres", "argent"].includes(exigence.type)) ambition = borne(ambition + REGLAGES_DAUPHIN.bonusAmbitionPouvoir * (demi ? REGLAGES_DAUPHIN.facteurNegociationReussie : 1), 0, 100);
  } else if (reponse === "refuser") {
    loyaute = borne(loyaute + REGLAGES_DAUPHIN.malusLoyauteRefus, 0, 100);
    if (ambition >= REGLAGES_DAUPHIN.seuilAmbitionRupture) {
      const gen = creerGenerateur(melangerSeed(etat.seed, "dauphin") + etat.tour + 0x70b);
      rupture = gen.probabilite(REGLAGES_DAUPHIN.probabiliteRuptureRefus);
      if (rupture) phase = "preparation";
    }
  }
  const candidate = { ...d, loyaute, ambition, ...(rupture ? { statutRival: "scission" as const } : {}) };
  return { ...etat, dauphin: candidate, vivier: (etat.vivier ?? []).map((c) => c.id === candidate.id ? candidate : c), capitalPolitique: depense?.capital ?? etat.capitalPolitique, exigences, pacte: reponse === "refuser" ? etat.pacte : [...(etat.pacte ?? []), clause], dauphinPhase: phase, dauphinAnnoncee: rupture ? false : etat.dauphinAnnoncee, dauphinRuptureEnCours: rupture || etat.dauphinRuptureEnCours };
}
export function repondreExigence(etat: GameState, exigenceId: string, reponse: ReponseExigence): { ok: boolean; raison: string; etat: GameState; probabilite?: number } {
  const exigence = etat.exigences?.find((e) => e.id === exigenceId && !e.resolue);
  if (!exigence || !etat.dauphin) return { ok: false, raison: "exigence_inconnue", etat };
  if (reponse === "accepter" && etat.capitalPolitique < REGLAGES_DAUPHIN.coutAction) return { ok: false, raison: "capital_insuffisant", etat };
  if (reponse !== "negocier") return { ok: true, raison: "", etat: appliquerEffet(etat, exigence, reponse) };
  const d = etat.dauphin;
  const probabilite = borne(REGLAGES_DAUPHIN.probabiliteNegociationBase + (d.loyaute - REGLAGES_DAUPHIN.scoreReference) * REGLAGES_DAUPHIN.probabiliteNegociationLoyaute - (d.ambition - REGLAGES_DAUPHIN.scoreReference) * REGLAGES_DAUPHIN.probabiliteNegociationAmbition, REGLAGES_DAUPHIN.probabiliteNegociationMin, REGLAGES_DAUPHIN.probabiliteNegociationMax);
  const gen = creerGenerateur(melangerSeed(etat.seed, "dauphin") + etat.tour + 0x6a9);
  const succes = gen.probabilite(probabilite);
  const next = appliquerEffet(etat, exigence, succes ? "accepter" : "refuser", succes);
  return { ok: true, raison: succes ? "negociation_reussie" : "negociation_echouee", etat: next, probabilite };
}

export type DemandeAncien = "protection" | "reforme" | "poste" | "famille" | "role";
export function ajouterDemandeAncien(etat: GameState, type: DemandeAncien): GameState {
  if (!etat.anciensDirigeants?.length && etat.dauphinPhase !== "transition" && etat.dauphinPhase !== "passation") return etat;
  const descriptions: Record<DemandeAncien, string> = {
    protection: "L'ancien dirigeant demande une protection personnelle.",
    reforme: "L'ancien dirigeant demande que ses réformes soient maintenues.",
    poste: "L'ancien dirigeant demande un rôle politique après son mandat.",
    famille: "L'ancien dirigeant demande la protection de sa famille.",
    role: "L'ancien dirigeant demande un rôle de conseiller.",
  };
  const id = `ancien_${etat.tour}_${type}`;
  if ((etat.pacte ?? []).some((clause) => clause.id === id)) return etat;
  const clause: ClausePacte = { id, type: type === "role" || type === "poste" ? "role" : type === "reforme" ? "reforme" : "protection", texte: descriptions[type], promesse: type, accepteeAuTour: etat.tour };
  const phase = etat.dauphinPhase === "transition" || etat.dauphinPhase === "passation" ? "transition" : "mandat";
  return { ...etat, pacte: [...(etat.pacte ?? []), clause], demandeAncienEnCours: id, demandeAncienPhase: phase, dernierRappelAncienTour: etat.tour };
}

export function genererDemandeAncien(etat: GameState): GameState {
  const choix: DemandeAncien[] = ["protection", "reforme", "poste", "famille", "role"];
  const gen = creerGenerateur(melangerSeed(etat.seed, "dauphin") + etat.tour + 0xace);
  return ajouterDemandeAncien(etat, choix[gen.entier(0, choix.length - 1)]);
}

export function respecterClause(etat: GameState, clauseId: string): GameState {
  return { ...etat, pacte: (etat.pacte ?? []).map((c) => c.id === clauseId ? { ...c, respectee: true } : c), ...(etat.demandeAncienEnCours === clauseId ? { demandeAncienEnCours: undefined, demandeAncienPhase: undefined, dernierRappelAncienTour: etat.tour } : {}) };
}
export function rompreClause(etat: GameState, clauseId: string): GameState {
  const clause = etat.pacte?.find((c) => c.id === clauseId && !c.respectee && !c.rompue);
  if (!clause) return etat;
  const piliers = etat.piliers ? { ...etat.piliers, piliers: etat.piliers.piliers.map((p) => p.id === "parti" ? { ...p, satisfaction: Math.max(0, p.satisfaction + REGLAGES_DAUPHIN.malusFidelesRupturePacte) } : p) } : etat.piliers;
  const demandeTransition = etat.demandeAncienEnCours === clauseId && etat.demandeAncienPhase === "transition";
  const dauphin = demandeTransition && etat.dauphin ? { ...etat.dauphin, loyaute: borne(etat.dauphin.loyaute + REGLAGES_DAUPHIN.malusLoyauteRefus, 0, 100) } : etat.dauphin;
  return { ...etat, dauphin, statistiques: { ...etat.statistiques, popularite: demandeTransition ? etat.statistiques.popularite : borne(etat.statistiques.popularite + REGLAGES_DAUPHIN.bonusPopulariteRupturePacte, 0, 100) }, piliers, pacte: (etat.pacte ?? []).map((c) => c.id === clauseId ? { ...c, rompue: true } : c), ...(etat.demandeAncienEnCours === clauseId ? { demandeAncienEnCours: undefined, demandeAncienPhase: undefined, dernierRappelAncienTour: etat.tour } : {}) };
}
