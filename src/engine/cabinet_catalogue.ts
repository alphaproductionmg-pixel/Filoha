import { AGENTS_CABINET, DEBLOCAGE_AGENTS, type DonneesAgent } from '../data/cabinet_agents';
import type { AgentCabinetEtat, DefinitionMissionCabinet, EtatCabinet, IdAgentCabinet } from './cabinet';

export interface ProgressionCabinet {
  lois: number;
  budgets: number;
  mois: number;
  crises: number;
  annees: number;
}

const IDS_AGENTS = new Set<IdAgentCabinet>(['dircab', 'sg', 'enq', 'com', 'jur', 'eco', 'diplo', 'parl', 'secu', 'med']);
function idAgent(id: string): IdAgentCabinet {
  if (!IDS_AGENTS.has(id as IdAgentCabinet)) throw new Error(`Agent Cabinet inconnu dans les données : ${id}`);
  return id as IdAgentCabinet;
}

function agentDebloque(agent: DonneesAgent, progression: ProgressionCabinet): boolean {
  const condition = DEBLOCAGE_AGENTS[agent.id];
  if (condition === undefined) throw new Error(`Condition de déblocage manquante pour ${agent.id}`);
  return condition === null || progression[condition[0] as keyof ProgressionCabinet] >= condition[1];
}

/** Initialise les 10 niveaux et leurs déblocages directement depuis le catalogue. */
export function creerEtatCabinet(progression: ProgressionCabinet = { lois: 0, budgets: 0, mois: 0, crises: 0, annees: 0 }): EtatCabinet {
  const agents = {} as EtatCabinet['agents'];
  for (const donnees of AGENTS_CABINET) {
    const id = idAgent(donnees.id);
    const niveau = 1;
    const etat: AgentCabinetEtat = { niveau, debloque: agentDebloque(donnees, progression) };
    agents[id] = etat;
  }
  return { agents, tirages: 0, missionsTerminees: 0 };
}

/** Recalcule les verrous en fonction de la progression courante, sans écraser les niveaux/missions. */
export function actualiserDeblocagesCabinet(etat: EtatCabinet, progression: ProgressionCabinet): EtatCabinet {
  const agents = { ...etat.agents };
  for (const donnees of AGENTS_CABINET) {
    const id = idAgent(donnees.id);
    const ancien = agents[id] ?? { niveau: 1, debloque: false };
    agents[id] = { ...ancien, debloque: agentDebloque(donnees, progression) };
  }
  return { ...etat, agents };
}

/** Traduit les missions source en définitions exécutables, sans recopier les tables en dur. */
export function catalogueMissionsCabinet(): DefinitionMissionCabinet[] {
  return AGENTS_CABINET.flatMap((agent) => (agent.missions ?? []).map((mission, index) => ({
    id: `${agent.id}:${index + 1}`,
    agentId: idAgent(agent.id),
    coutCapital: mission.cap,
    dureeJours: mission.jours,
    chanceBase: mission.base,
    titre: mission.t,
    description: mission.x,
    texteOk: mission.ok,
    texteKo: mission.ko,
    ...(mission.risqueTxt ? { risqueTxt: mission.risqueTxt } : {}),
  })));
}

export function donneesAgentCabinet(id: IdAgentCabinet): DonneesAgent {
  const agent = AGENTS_CABINET.find((entree) => entree.id === id);
  if (!agent) throw new Error(`Agent Cabinet absent des données : ${id}`);
  return agent;
}
