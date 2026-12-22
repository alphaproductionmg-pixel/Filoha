/** Types, résultats et actions purs du cabinet présidentiel. */
import { creerGenerateur, melangerSeed } from './random';
import type { GameState } from './types';

export type IdAgentCabinet = 'dircab' | 'sg' | 'enq' | 'com' | 'jur' | 'eco' | 'diplo' | 'parl' | 'secu' | 'med';
export interface MissionCabinetEnCours {
  id: string;
  agentId: IdAgentCabinet;
  debutJour: number;
  echeanceJour: number;
  chance: number;
  coutCapital: number;
}
export interface AgentCabinetEtat {
  niveau: number;
  debloque: boolean;
  mission?: MissionCabinetEnCours;
}
export interface EtatCabinet {
  agents: Record<IdAgentCabinet, AgentCabinetEtat>;
  tirages?: number;
  missionsTerminees?: number;
}
export interface DefinitionMissionCabinet {
  id: string;
  agentId: IdAgentCabinet;
  coutCapital: number;
  dureeJours: number;
  chanceBase: number;
  titre?: string;
  description?: string;
  texteOk?: string;
  texteKo?: string;
  risqueTxt?: string;
}
export interface EffetsMissionCabinet {
  capital?: number;
  popularite?: number;
  scandale?: number;
  prochaineLoiCout?: number;
  corruption?: number;
  tensions?: number;
  deputesReveles?: number;
  positionsFausses?: number;
  stabilite?: number;
  santeConnue?: boolean;
}
export interface RapportMissionCabinet {
  id: string;
  agentId: IdAgentCabinet;
  reussie: boolean;
  chance: number;
  effets: EffetsMissionCabinet;
}
export interface BonusCapitalCabinet {
  libelle: string;
  montant: number;
}
export const REGLAGES_CABINET = {
  bonusCapitalParNiveauDircab: 0.04,
  pointsChanceParNiveau: 8,
  chanceMissionMaximum: 95,
  bonusCapitalMissionDircab: 3,
  malusPopulariteEchecDircab: -0.5,
  coutProchaineLoiAvecSg: 5,
  comPopulariteOk: 1,
  comPopulariteKo: -1,
  comScandaleOk: -3,
  comScandaleKo: 3,
  jurScandaleOk: -5,
  ecoCorruptionOk: -1,
  diploTensionsOk: -2,
  parlDeputesVrais: 12,
  parlPositionsFausses: 8,
  securiteStabiliteOk: 1,
  securiteStabiliteKo: -1,
  securiteTensionsKo: 1,
} as const; // réglage de jeu, validé simulation_decisions 16/12/2026

/** Bonus mensuel Dircab: 4 % du gain mensuel par niveau. */
export function detailBonusCabinet(gainDuMois: number, niveauDircab: number): BonusCapitalCabinet {
  const niveau = Math.max(0, Math.min(5, niveauDircab));
  return { libelle: `Hery, directeur de cabinet (+${4 * niveau} % du gain mensuel)`, montant: gainDuMois * REGLAGES_CABINET.bonusCapitalParNiveauDircab * niveau };
}
export function chanceMissionCabinet(base: number, niveau: number): number {
  return Math.min(REGLAGES_CABINET.chanceMissionMaximum, Math.max(0, base + REGLAGES_CABINET.pointsChanceParNiveau * niveau));
}

export function lancerMissionCabinet(etat: GameState, mission: DefinitionMissionCabinet, jourAbsolu: number): { ok: boolean; raison?: 'cabinet_absent' | 'agent_verrouille' | 'mission_en_cours' | 'capital_insuffisant'; etat: GameState; chance: number } {
  const cabinet = etat.cabinet;
  if (!cabinet) return { ok: false, raison: 'cabinet_absent', etat, chance: 0 };
  const agent = cabinet.agents[mission.agentId];
  if (!agent?.debloque) return { ok: false, raison: 'agent_verrouille', etat, chance: 0 };
  if (agent.mission) return { ok: false, raison: 'mission_en_cours', etat, chance: 0 };
  if (etat.capitalPolitique < mission.coutCapital) return { ok: false, raison: 'capital_insuffisant', etat, chance: 0 };
  const chance = chanceMissionCabinet(mission.chanceBase, agent.niveau);
  const missionEnCours: MissionCabinetEnCours = { id: mission.id, agentId: mission.agentId, debutJour: jourAbsolu, echeanceJour: jourAbsolu + mission.dureeJours, chance, coutCapital: mission.coutCapital };
  return { ok: true, chance, etat: { ...etat, capitalPolitique: etat.capitalPolitique - mission.coutCapital, cabinet: { ...cabinet, agents: { ...cabinet.agents, [mission.agentId]: { ...agent, mission: missionEnCours } } } } };
}

function effetsMission(agentId: IdAgentCabinet, reussie: boolean): EffetsMissionCabinet {
  if (agentId === 'dircab') return reussie ? { capital: REGLAGES_CABINET.bonusCapitalMissionDircab } : { popularite: REGLAGES_CABINET.malusPopulariteEchecDircab };
  if (agentId === 'sg') return reussie ? { prochaineLoiCout: REGLAGES_CABINET.coutProchaineLoiAvecSg } : {};
  if (agentId === 'com') return reussie ? { popularite: REGLAGES_CABINET.comPopulariteOk, scandale: REGLAGES_CABINET.comScandaleOk } : { popularite: REGLAGES_CABINET.comPopulariteKo, scandale: REGLAGES_CABINET.comScandaleKo };
  if (agentId === 'jur') return reussie ? { scandale: REGLAGES_CABINET.jurScandaleOk } : {};
  if (agentId === 'eco') return reussie ? { corruption: REGLAGES_CABINET.ecoCorruptionOk } : {};
  if (agentId === 'diplo') return reussie ? { tensions: REGLAGES_CABINET.diploTensionsOk } : {};
  if (agentId === 'parl') return reussie ? { deputesReveles: REGLAGES_CABINET.parlDeputesVrais } : { positionsFausses: REGLAGES_CABINET.parlPositionsFausses };
  if (agentId === 'secu') return reussie ? { stabilite: REGLAGES_CABINET.securiteStabiliteOk } : { stabilite: REGLAGES_CABINET.securiteStabiliteKo, tensions: REGLAGES_CABINET.securiteTensionsKo };
  if (agentId === 'med') return reussie ? { santeConnue: true } : {};
  return {};
}

/** Termine toute mission échue; le flux `cabinet` ne touche pas aux autres parties. */
export function finMissions(etat: GameState, jourAbsolu: number): { etat: GameState; rapports: RapportMissionCabinet[] } {
  const cabinet = etat.cabinet;
  if (!cabinet) return { etat, rapports: [] };
  let indexAleatoire = cabinet.tirages ?? 0;
  let terminees = 0;
  const rapports: RapportMissionCabinet[] = [];
  const agents = { ...cabinet.agents };
  for (const [id, agent] of Object.entries(agents) as Array<[IdAgentCabinet, AgentCabinetEtat]>) {
    const mission = agent.mission;
    if (!mission || jourAbsolu < mission.echeanceJour) continue;
    const rng = creerGenerateur(melangerSeed(etat.seed + indexAleatoire, 'cabinet'));
    indexAleatoire += 1;
    const reussie = rng.probabilite(mission.chance / 100);
    rapports.push({ id: mission.id, agentId: id, reussie, chance: mission.chance, effets: effetsMission(id, reussie) });
    agents[id] = { ...agent, mission: undefined };
    terminees += 1;
  }
  if (terminees === 0) return { etat, rapports };
  return { etat: { ...etat, cabinet: { ...cabinet, agents, tirages: indexAleatoire, missionsTerminees: (cabinet.missionsTerminees ?? 0) + terminees } }, rapports };
}
