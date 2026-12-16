/** Actions légales et scrutin nominatif de 09C, sans lien avec l'écran historique. */
import { bonusDuVraiCamp } from './deputes';
import { creerGenerateur, melangerSeed } from './random';
import type { GameState } from './types';
import type { DeputePolitique, EtatPolitique } from './politique_types';

export const REGLAGES_POLITIQUE = {
  coutRendezVous: 2,
  coutPoste: 8,
  bonusRendezVous: 15,
  bonusPoste: 30,
  chanceRendezVousBase: 0.7,
  penaliteRendezVousOpposition: 0.2,
  chanceRendezVousMin: 0.1,
  chanceRendezVousMax: 0.85,
  chancePosteBase: 0.2,
  chancePosteSelonAmbition: 0.7,
  seuilPour: 60,
  seuilContre: 40,
} as const; // réglage de jeu, validé simulation_decisions 16/12/2026

export type ErreurActionPolitique = 'politique_absente' | 'depute_introuvable' | 'capital_insuffisant' | 'poste_deja_attribue';
export interface ResultatActionPolitique {
  ok: boolean;
  raison?: ErreurActionPolitique;
  chance: number;
  reussie: boolean;
  etat: GameState;
}
export interface VoteNominatif {
  loiId: string;
  pour: string[];
  contre: string[];
  absents: string[];
  etat: GameState;
}
const borne = (valeur: number, min: number, max: number) => Math.min(max, Math.max(min, valeur));
function tirage(etat: GameState): { valeur: number; politique: EtatPolitique } {
  const politique = etat.politique;
  if (!politique) return { valeur: 1, politique: { deputes: [], enquetes: [], rapports: [] } };
  const index = politique.tirages ?? 0;
  return { valeur: creerGenerateur(melangerSeed(etat.seed + index, 'politique')).nombre(), politique: { ...politique, tirages: index + 1 } };
}
function resultatErreur(etat: GameState, raison: ErreurActionPolitique): ResultatActionPolitique {
  return { ok: false, raison, chance: 0, reussie: false, etat };
}

export function chanceRendezVous(valeur: number, ideal: number, camp: DeputePolitique['vraiCamp']): number {
  const opposant = ['frondeur', 'proche_opposition', 'opposant'].includes(camp);
  return borne(REGLAGES_POLITIQUE.chanceRendezVousBase - Math.abs(valeur - ideal) / 40 - (opposant ? REGLAGES_POLITIQUE.penaliteRendezVousOpposition : 0), REGLAGES_POLITIQUE.chanceRendezVousMin, REGLAGES_POLITIQUE.chanceRendezVousMax);
}
export function chancePoste(ambitieux: number): number {
  return REGLAGES_POLITIQUE.chancePosteBase + (borne(ambitieux, 0, 100) / 100) * REGLAGES_POLITIQUE.chancePosteSelonAmbition;
}

export function rencontrerDepute(etat: GameState, deputeId: string, valeur: number, ideal: number): ResultatActionPolitique {
  const politique = etat.politique;
  if (!politique) return resultatErreur(etat, 'politique_absente');
  const depute = politique.deputes.find((d) => d.id === deputeId);
  if (!depute) return resultatErreur(etat, 'depute_introuvable');
  if (etat.capitalPolitique < REGLAGES_POLITIQUE.coutRendezVous) return resultatErreur(etat, 'capital_insuffisant');
  const chance = chanceRendezVous(valeur, ideal, depute.vraiCamp);
  const rng = tirage(etat);
  const reussie = rng.valeur < chance;
  const nextDepute: DeputePolitique = { ...depute, connu: true, bonus: depute.bonus + (reussie ? REGLAGES_POLITIQUE.bonusRendezVous : 0) };
  const nextPolitique = { ...rng.politique, deputes: politique.deputes.map((d) => d.id === deputeId ? nextDepute : d) };
  return { ok: true, chance, reussie, etat: { ...etat, capitalPolitique: etat.capitalPolitique - REGLAGES_POLITIQUE.coutRendezVous, politique: nextPolitique } };
}

export function proposerPosteDepute(etat: GameState, deputeId: string): ResultatActionPolitique {
  const politique = etat.politique;
  if (!politique) return resultatErreur(etat, 'politique_absente');
  const depute = politique.deputes.find((d) => d.id === deputeId);
  if (!depute) return resultatErreur(etat, 'depute_introuvable');
  if (depute.poste) return resultatErreur(etat, 'poste_deja_attribue');
  if (etat.capitalPolitique < REGLAGES_POLITIQUE.coutPoste) return resultatErreur(etat, 'capital_insuffisant');
  const chance = chancePoste(depute.ambitieux);
  const rng = tirage(etat);
  const reussie = rng.valeur < chance;
  const nextDepute = { ...depute, connu: true, poste: true, bonus: depute.bonus + (reussie ? REGLAGES_POLITIQUE.bonusPoste : 0) };
  const nextPolitique = { ...rng.politique, deputes: politique.deputes.map((d) => d.id === deputeId ? nextDepute : d) };
  return { ok: true, chance, reussie, etat: { ...etat, capitalPolitique: etat.capitalPolitique - REGLAGES_POLITIQUE.coutPoste, politique: nextPolitique } };
}

/** Vote public nominatif: toutes les positions, y compris les hésitants, sont conservées. */
export function voteNominatif(etat: GameState, loiId: string, soutienParParti: Record<string, number>): VoteNominatif {
  const politique = etat.politique;
  if (!politique) throw new Error('Le vote nominatif exige un état politique initialisé.');
  let indexAleatoire = politique.tirages ?? 0;
  const pour: string[] = [];
  const contre: string[] = [];
  const absents: string[] = [];
  const deputes = politique.deputes.map((depute) => {
    const soutien = soutienParParti[depute.parti] ?? 50;
    const score = depute.force === null ? borne(soutien + bonusDuVraiCamp(depute.vraiCamp) + depute.ecart + depute.bonus, 0, 100) : depute.force;
    let vote: boolean;
    if (score >= REGLAGES_POLITIQUE.seuilPour) vote = true;
    else if (score <= REGLAGES_POLITIQUE.seuilContre) vote = false;
    else {
      const rng = creerGenerateur(melangerSeed(etat.seed + indexAleatoire, 'politique'));
      indexAleatoire += 1;
      vote = rng.probabilite((score - REGLAGES_POLITIQUE.seuilContre) / (REGLAGES_POLITIQUE.seuilPour - REGLAGES_POLITIQUE.seuilContre));
    }
    (vote ? pour : contre).push(depute.id);
    return { ...depute, connu: true, vote };
  });
  const vote = { loiId, pour, contre, absents };
  const nextPolitique: EtatPolitique = { ...politique, deputes, votesPublics: [...(politique.votesPublics ?? []), vote], tirages: indexAleatoire };
  return { loiId, pour, contre, absents, etat: { ...etat, politique: nextPolitique } };
}
