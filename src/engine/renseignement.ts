/** Enquêtes nominatives du Parlement: création et rapport, sans mutation de l'entrée. */
import { creerDeputes } from './deputes';
import { RANGS_AGENT } from '../data/cabinet_agents';
import { creerGenerateur, melangerSeed } from './random';
import type { GameState } from './types';
import type { DeputePolitique, EnquetePolitique, EtatPolitique } from './politique_types';
import type { EcheanceHorloge } from './horloge';

export const REGLAGES_RENSEIGNEMENT = {
  dureeJours: 3,
  enqueteMaxSimultanee: 5,
  fractionPibParHabitant: 0.5,
  fiabiliteBase: 60,
  fiabiliteParCompetence: 8,
  fiabiliteMaximum: 95,
  risqueDecouverteBase: 3,
  competenceSansMinistre: 5,
} as const; // Fidy : 60 + 8 × niveau, nombre d'enquêtes = niveau (max rangs Cabinet)

export interface RapportEnquete {
  deputeId: string;
  vraiCampRapporte: DeputePolitique['vraiCamp'];
  fiabilite: number;
  faux: boolean;
  champFaux: 'camp' | 'corruptible' | 'peureux' | 'ambitieux' | 'dossier' | null;
  decouvert: boolean;
  causeDecouverte: 'politique:filature_decouverte' | null;
}
export interface ResultatLancementEnquete {
  ok: boolean;
  raison?: 'depute_introuvable' | 'deja_connu' | 'enquete_en_cours' | 'limite_enquetes';
  etat: GameState;
  coutTresor: number;
  causeTresor: 'politique:fonds_speciaux' | null;
  echeance?: EcheanceHorloge;
}

function ajouterJours(tour: number, jour: number, jours: number): EcheanceHorloge {
  const absolu = (tour * 30) + (jour - 1) + jours;
  return { tour: Math.floor(absolu / 30), jour: (absolu % 30) + 1 };
}
export function competenceEnqueteur(etat: GameState): number {
  const cabinet = (etat as GameState & { cabinet?: { agents?: { enq?: { niveau: number; debloque: boolean } } } }).cabinet;
  const chef = cabinet?.agents?.enq;
  if (chef?.debloque) return chef.niveau;
  const interieur = etat.ministres?.interieur;
  if (interieur) return interieur.competence;
  return REGLAGES_RENSEIGNEMENT.competenceSansMinistre;
}
export function fiabiliteRapport(competence: number): number {
  return Math.min(REGLAGES_RENSEIGNEMENT.fiabiliteMaximum, REGLAGES_RENSEIGNEMENT.fiabiliteBase + REGLAGES_RENSEIGNEMENT.fiabiliteParCompetence * competence);
}
export function capaciteEnquetes(etat: GameState): number {
  return Math.max(1, Math.min(REGLAGES_RENSEIGNEMENT.enqueteMaxSimultanee, RANGS_AGENT.length, Math.floor(competenceEnqueteur(etat))));
}
export function coutEnqueteTresorMilliards(etat: GameState): number {
  const population = etat.statistiques.population || etat.pays.population;
  if (population <= 0) return 0;
  // PIB est en milliards de dollars; le coût par habitant est converti en milliards.
  return REGLAGES_RENSEIGNEMENT.fractionPibParHabitant * etat.statistiques.pib / population;
}
function politiqueCourante(etat: GameState): EtatPolitique {
  return etat.politique ?? { deputes: creerDeputes(etat), enquetes: [], rapports: [] };
}

export function lancerEnquete(etat: GameState, deputeId: string, tour: number, horloge: { jour: number; heure: number }): ResultatLancementEnquete {
  const politique = politiqueCourante(etat);
  const depute = politique.deputes.find((d) => d.id === deputeId);
  const rejeter = (raison: NonNullable<ResultatLancementEnquete['raison']>): ResultatLancementEnquete => ({ ok: false, raison, etat, coutTresor: 0, causeTresor: null });
  if (!depute) return rejeter('depute_introuvable');
  if (depute.connu) return rejeter('deja_connu');
  if (politique.enquetes.some((enquete) => enquete.deputeId === deputeId)) return rejeter('enquete_en_cours');
  if (politique.enquetes.length >= capaciteEnquetes(etat)) return rejeter('limite_enquetes');
  const fiabilite = fiabiliteRapport(competenceEnqueteur(etat));
  const echeance = ajouterJours(tour, horloge.jour, REGLAGES_RENSEIGNEMENT.dureeJours);
  const enquete: EnquetePolitique = {
    deputeId, fin: echeance, coutTresor: coutEnqueteTresorMilliards(etat), fiabilite,
    risqueDecouverte: REGLAGES_RENSEIGNEMENT.risqueDecouverteBase * Math.max(0, etat.statistiques.liberte) / 50,
  };
  const next: GameState = {
    ...etat,
    statistiques: { ...etat.statistiques, tresor: etat.statistiques.tresor - enquete.coutTresor },
    politique: { ...politique, enquetes: [...politique.enquetes, enquete] },
  };
  return { ok: true, etat: next, coutTresor: enquete.coutTresor, causeTresor: 'politique:fonds_speciaux', echeance };
}

export function terminerEnquete(etat: GameState, deputeId: string, tour: number, horloge: { jour: number; heure: number }, indexAleatoire: number): { etat: GameState; rapport: RapportEnquete | null } {
  const politique = politiqueCourante(etat);
  const enquete = politique.enquetes.find((e) => e.deputeId === deputeId);
  if (!enquete || tour < enquete.fin.tour || (tour === enquete.fin.tour && horloge.jour < enquete.fin.jour)) return { etat, rapport: null };
  const depute = politique.deputes.find((d) => d.id === deputeId);
  if (!depute) return { etat, rapport: null };
  const rng = creerGenerateur(melangerSeed(etat.seed + indexAleatoire, 'politique'));
  const faux = !rng.probabilite(enquete.fiabilite / 100);
  const champs: RapportEnquete['champFaux'][] = ['camp', 'corruptible', 'peureux', 'ambitieux', 'dossier'];
  const champFaux = faux ? champs[rng.entier(0, champs.length - 1)] : null;
  const decouvert = rng.probabilite(enquete.risqueDecouverte / 100);
  const rapport: RapportEnquete = { deputeId, vraiCampRapporte: depute.vraiCamp, fiabilite: enquete.fiabilite, faux, champFaux, decouvert, causeDecouverte: decouvert ? 'politique:filature_decouverte' : null };
  const nextDepute: DeputePolitique = { ...depute, connu: true, rapportFaux: faux, fiabilite: enquete.fiabilite };
  const nextPolitique: EtatPolitique = {
    ...politique,
    deputes: politique.deputes.map((d) => d.id === deputeId ? nextDepute : d),
    enquetes: politique.enquetes.filter((e) => e.deputeId !== deputeId),
    rapports: [...politique.rapports, { deputeId, vraiCampRapporte: rapport.vraiCampRapporte, faux, fiabilite: rapport.fiabilite }],
  };
  return { etat: { ...etat, politique: nextPolitique }, rapport };
}
