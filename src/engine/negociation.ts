/** Noyau pur des décisions de négociation (données de cartes injectées). */
import { creerGenerateur, melangerSeed } from './random';

export type TypeNegociation = 'neg' | 'inv' | 'dose';
export type EffetsNegociation = Record<string, number>;
export interface CarteNegociation {
  id: string;
  type: TypeNegociation;
  min: number;
  max: number;
  pas: number;
  depart: number;
  unite: string;
  plancher?: (valeur: number, statistiques: Readonly<Record<string, number>>) => number;
  echelle?: number;
  succes?: (valeur: number, statistiques: Readonly<Record<string, number>>) => number;
  cout?: (valeur: number, statistiques: Readonly<Record<string, number>>) => number;
  capCout?: (valeur: number, statistiques: Readonly<Record<string, number>>) => number;
  effetOptionMinimum?: number;
  effetOptionCout?: number;
  bonusOption?: EffetsNegociation;
  diplo?: boolean;
  effetsOk: EffetsNegociation;
  effetsOkValeur?: (valeur: number, statistiques: Readonly<Record<string, number>>) => EffetsNegociation;
  effetsKo: EffetsNegociation;
  effetsToujours?: EffetsNegociation;
  effetsToujoursValeur?: (valeur: number, statistiques: Readonly<Record<string, number>>) => EffetsNegociation;
  effetsAttente?: EffetsNegociation;
  effetsRisque?: EffetsNegociation;
  risque?: (valeur: number, statistiques: Readonly<Record<string, number>>) => number;
  effetsDifferes?: Array<{ dansJours: number; effets: EffetsNegociation }>;
  effetsDifferesValeur?: (valeur: number, statistiques: Readonly<Record<string, number>>) => Array<{ dansJours: number; effets: EffetsNegociation }>;
  koTresor?: number;
  risqueSuite?: string;
  koSuite?: [carteId: string, chance: number];
  etal?: boolean;
}
export interface ChoixNegociation {
  valeur: number;
  etalementMois?: 0 | 6 | 12;
  option?: boolean;
}
export interface EtatNegociation {
  manches: number;
  refusMois: number;
  refusPersistants: number;
  etalementMois: 0 | 6 | 12;
  option: boolean;
  prochaineEcheanceJour?: number;
  terminee: boolean;
}
export interface StatutNegociation {
  capital: number;
  jour: number;
  seed: number;
  tirages: number;
  refusPersistantsParCarte: Record<string, number>;
}
export interface ResumeNegociation {
  avantageSiAccord: EffetsNegociation;
  consequenceSiEchec: EffetsNegociation;
  paiementDansTousLesCas: { capital: number; tresorMaintenant: number; tresorDiffere: number };
  risqueEnPlus: { chance: number; effets: EffetsNegociation; suite?: string };
  rupture?: { carteId: string; chance: number };
  effetsDifferes: Array<{ dansJours: number; effets: EffetsNegociation }>;
}
export interface ResultatEssai {
  ok: boolean;
  raison?: 'capital_insuffisant' | 'negociation_terminee';
  etat: EtatNegociation;
  statut: StatutNegociation;
  effetsAppliques: EffetsNegociation;
  tresorPaye: number;
  effetsDifferes: Array<{ dansJours: number; effets: EffetsNegociation }>;
  suiteKo: boolean;
  suiteKoCarte?: string;
  suiteKoChance?: number;
}

export const REGLAGES_NEGOCIATION = {
  capitalParEssai: 3,
  maximumEssais: 3,
  partPaiement6Mois: 0.5,
  partPaiement12Mois: 1 / 12,
  bonusDiplomatiqueParNiveau: 4,
  chanceDoseMaximum: 95,
  chanceAvecDiplomatieMaximum: 97,
  prereglages: { prudent: 0.25, equilibre: 0.5, genereux: 0.8 },
} as const; // réglage de jeu, validé simulation_decisions 16/12/2026

const borner = (v: number, min: number, max: number): number => Math.max(min, Math.min(max, v));
const ajouter = (...effets: Array<EffetsNegociation | undefined>): EffetsNegociation => {
  const resultat: EffetsNegociation = {};
  for (const effet of effets) for (const [cle, valeur] of Object.entries(effet ?? {})) resultat[cle] = (resultat[cle] ?? 0) + valeur;
  return resultat;
};

export function etatNegociationInitiale(carte: CarteNegociation, refusPersistants = 0): EtatNegociation {
  void carte;
  return { manches: 0, refusMois: 0, refusPersistants, etalementMois: 0, option: false, terminee: false };
}

export function preReglageNegociation(carte: CarteNegociation, fraction: number): number {
  const part = borner(fraction, 0, 1);
  const crans = Math.round(((carte.min + part * (carte.max - carte.min)) - carte.min) / carte.pas);
  return borner(carte.min + crans * carte.pas, carte.min, carte.max);
}

export function minimumNegociation(carte: CarteNegociation, choix: ChoixNegociation, etat: EtatNegociation, statistiques: Readonly<Record<string, number>>): number {
  if (carte.type === 'dose') return 0;
  const echelleSens = carte.type === 'inv' ? -1 : 1;
  const paiement = choix.etalementMois ?? etat.etalementMois;
  const ajustementEchelon = paiement === 6 ? 1.5 : paiement === 12 ? 3 : 0;
  const minimumBase = (carte.plancher?.(choix.valeur, statistiques) ?? 0) + ((choix.option ?? etat.option) ? (carte.effetOptionMinimum ?? 0) : 0) + ajustementEchelon;
  return minimumBase + echelleSens * (etat.refusPersistants + etat.refusMois) * carte.pas;
}

export function chanceNegociation(carte: CarteNegociation, choix: ChoixNegociation, etat: EtatNegociation, statistiques: Readonly<Record<string, number>>, niveauDiplomatique = 0): number {
  let chance: number;
  if (carte.type === 'dose') chance = borner(carte.succes?.(choix.valeur, statistiques) ?? 0, 0, REGLAGES_NEGOCIATION.chanceDoseMaximum);
  else {
    const minimum = minimumNegociation(carte, choix, etat, statistiques);
    const ecart = carte.type === 'inv' ? minimum - choix.valeur : choix.valeur - minimum;
    chance = 100 / (1 + Math.exp(-ecart / Math.max(Number.EPSILON, carte.echelle ?? 1)));
  }
  if (carte.diplo) chance = Math.min(REGLAGES_NEGOCIATION.chanceAvecDiplomatieMaximum, chance + REGLAGES_NEGOCIATION.bonusDiplomatiqueParNiveau * niveauDiplomatique);
  return chance;
}

export function resumeNegociation(carte: CarteNegociation, choix: ChoixNegociation, etat: EtatNegociation, statistiques: Readonly<Record<string, number>>): ResumeNegociation {
  const cout = Math.max(0, (carte.cout?.(choix.valeur, statistiques) ?? 0) + ((choix.option ?? etat.option) ? (carte.effetOptionCout ?? 0) : 0));
  const paiement = choix.etalementMois ?? etat.etalementMois;
  const partImmediate = paiement === 6 ? REGLAGES_NEGOCIATION.partPaiement6Mois : paiement === 12 ? REGLAGES_NEGOCIATION.partPaiement12Mois : 1;
  const chanceRisque = borner(carte.risque?.(choix.valeur, statistiques) ?? 0, 0, 100);
  const nombreVersements = paiement === 12 ? 11 : 0;
  const diff = [...(carte.effetsDifferes ?? []), ...(carte.effetsDifferesValeur?.(choix.valeur, statistiques) ?? [])];
  if (paiement === 6 && cout > 0) diff.push({ dansJours: 180, effets: { tresor: -(cout * (1 - partImmediate)) } });
  if (paiement === 12 && cout > 0) for (let mois = 1; mois <= nombreVersements; mois++) diff.push({ dansJours: mois * 30, effets: { tresor: -(cout / 12) } });
  return {
    avantageSiAccord: effetsCarte(carte, { ...choix, option: choix.option ?? etat.option }, statistiques, true),
    consequenceSiEchec: effetsCarte(carte, { ...choix, option: choix.option ?? etat.option }, statistiques, false),
    paiementDansTousLesCas: { capital: REGLAGES_NEGOCIATION.capitalParEssai + Math.max(0, carte.capCout?.(choix.valeur, statistiques) ?? 0), tresorMaintenant: cout * partImmediate, tresorDiffere: cout * (1 - partImmediate) },
    risqueEnPlus: { chance: chanceRisque, effets: { ...(carte.effetsRisque ?? {}) }, ...(carte.risqueSuite ? { suite: carte.risqueSuite } : {}) },
    ...(carte.koSuite ? { rupture: { carteId: carte.koSuite[0], chance: carte.koSuite[1] } } : {}),
    effetsDifferes: diff,
  };
}

/** Tirage isolé, reproductible, sans consommer les flux des autres parties. */
export function tirageNegociation(seed: number, numeroTirage: number): number {
  return creerGenerateur(melangerSeed(seed + numeroTirage, 'negociation')).nombre() * 100;
}

function effetsCarte(carte: CarteNegociation, choix: ChoixNegociation, statistiques: Readonly<Record<string, number>>, reussite: boolean): EffetsNegociation {
  return ajouter(
    reussite ? carte.effetsOk : carte.effetsKo,
    reussite ? carte.effetsOkValeur?.(choix.valeur, statistiques) : undefined,
    carte.effetsToujours,
    carte.effetsToujoursValeur?.(choix.valeur, statistiques),
    reussite && (choix.option ?? false) ? carte.bonusOption : undefined,
  );
}

export function resoudreEssaiNegociation(carte: CarteNegociation, choix: ChoixNegociation, etat: EtatNegociation, statut: StatutNegociation, statistiques: Readonly<Record<string, number>>, tireAleatoire: number): ResultatEssai {
  if (etat.terminee || (carte.type !== 'dose' && etat.manches >= REGLAGES_NEGOCIATION.maximumEssais)) return { ok: false, raison: 'negociation_terminee', etat, statut, effetsAppliques: {}, tresorPaye: 0, effetsDifferes: [], suiteKo: false };
  const capCout = Math.max(0, carte.capCout?.(choix.valeur, statistiques) ?? 0);
  if (carte.type !== 'dose' && statut.capital < REGLAGES_NEGOCIATION.capitalParEssai + capCout) return { ok: false, raison: 'capital_insuffisant', etat, statut, effetsAppliques: {}, tresorPaye: 0, effetsDifferes: [], suiteKo: false };
  const chance = chanceNegociation(carte, choix, etat, statistiques);
  const ok = tireAleatoire < chance;
  if (carte.type === 'dose') {
    const effetsAppliques = effetsCarte(carte, choix, statistiques, ok);
    return { ok, etat: { ...etat, terminee: true }, statut: { ...statut, tirages: statut.tirages + 1 }, effetsAppliques, tresorPaye: Math.max(0, carte.cout?.(choix.valeur, statistiques) ?? 0), effetsDifferes: ok ? [...(carte.effetsDifferes ?? [])] : [], suiteKo: false };
  }
  const manches = etat.manches + 1;
  const statutMaj = { ...statut, capital: statut.capital - REGLAGES_NEGOCIATION.capitalParEssai - capCout, tirages: statut.tirages + 1 };
  if (ok) {
    const partImmediate = (choix.etalementMois ?? etat.etalementMois) === 6 ? 0.5 : (choix.etalementMois ?? etat.etalementMois) === 12 ? 1 / 12 : 1;
    const cout = Math.max(0, (carte.cout?.(choix.valeur, statistiques) ?? 0) + ((choix.option ?? etat.option) ? (carte.effetOptionCout ?? 0) : 0));
    const resultat = resumeNegociation(carte, choix, etat, statistiques);
    return { ok, etat: { ...etat, manches, terminee: true }, statut: { ...statutMaj, refusPersistantsParCarte: { ...statut.refusPersistantsParCarte, [carte.id]: 0 } }, effetsAppliques: effetsCarte(carte, choix, statistiques, true), tresorPaye: cout * partImmediate, effetsDifferes: resultat.effetsDifferes, suiteKo: false };
  }
  const refusMois = etat.refusMois + 1;
  const fini = manches >= REGLAGES_NEGOCIATION.maximumEssais;
  const effects = fini ? ajouter(carte.effetsKo, carte.effetsToujours) : {};
  return { ok: false, etat: { ...etat, manches, refusMois, terminee: fini }, statut: { ...statutMaj, refusPersistantsParCarte: fini ? { ...statut.refusPersistantsParCarte, [carte.id]: 0 } : statut.refusPersistantsParCarte }, effetsAppliques: effects, tresorPaye: fini ? (carte.koTresor ?? 0) : 0, effetsDifferes: [], suiteKo: fini, ...(fini && carte.koSuite ? { suiteKoCarte: carte.koSuite[0], suiteKoChance: carte.koSuite[1] } : {}) };
}

export function reporterNegociation(carte: CarteNegociation, etat: EtatNegociation, statut: StatutNegociation, effetsAttente: EffetsNegociation = carte.effetsAttente ?? {}): { etat: EtatNegociation; statut: StatutNegociation; effetsAppliques: EffetsNegociation } {
  const totalRefus = 1 + etat.refusMois;
  const echeance = statut.jour + 30;
  return {
    etat: { ...etat, manches: 0, refusMois: 0, refusPersistants: etat.refusPersistants + totalRefus, prochaineEcheanceJour: echeance, terminee: false },
    statut: { ...statut, refusPersistantsParCarte: { ...statut.refusPersistantsParCarte, [carte.id]: (statut.refusPersistantsParCarte[carte.id] ?? 0) + totalRefus } },
    effetsAppliques: { ...effetsAttente },
  };
}

export function affichageNegociation(chance: number, minimum: number | null, difficulte: 'decouverte' | 'realiste' | 'impitoyable', pas: number): { minimum: { bas: number; haut: number } | null; chance: number | 'Faible' | 'Moyenne' | 'Forte' } {
  if (difficulte === 'impitoyable') return { minimum: null, chance: chance < 35 ? 'Faible' : chance < 65 ? 'Moyenne' : 'Forte' };
  if (minimum === null) return { minimum: null, chance: difficulte === 'realiste' ? Math.round(chance / 5) * 5 : Math.round(chance) };
  return { minimum: difficulte === 'realiste' ? { bas: minimum - 2 * pas, haut: minimum + 2 * pas } : { bas: minimum, haut: minimum }, chance: difficulte === 'realiste' ? Math.round(chance / 5) * 5 : Math.round(chance) };
}
