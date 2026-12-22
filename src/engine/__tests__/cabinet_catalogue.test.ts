import { describe, expect, it } from 'vitest';
import { AGENTS_CABINET, DEBLOCAGE_AGENTS, RANGS_AGENT } from '../../data/cabinet_agents';
import { actualiserDeblocagesCabinet, catalogueMissionsCabinet, creerEtatCabinet } from '../cabinet_catalogue';

describe('catalogue de données du Cabinet IA3', () => {
  it('C1 initialise les dix agents depuis AGENTS_CABINET avec les déblocages de départ', () => {
    const cabinet = creerEtatCabinet();
    expect(AGENTS_CABINET).toHaveLength(10);
    expect(Object.keys(cabinet.agents)).toHaveLength(10);
    for (const agent of AGENTS_CABINET) {
      expect(cabinet.agents[agent.id as keyof typeof cabinet.agents]).toMatchObject({ niveau: 1, debloque: DEBLOCAGE_AGENTS[agent.id] === null });
      expect(agent.txt(1)).toEqual(expect.any(String));
      expect(agent.fx(1)).toEqual(expect.any(Object));
    }
    expect(RANGS_AGENT).toHaveLength(5);
  });

  it('C2 débloque les agents selon les seuils de lois, budgets, mois, crises et années', () => {
    const initial = creerEtatCabinet();
    const actualise = actualiserDeblocagesCabinet(initial, { lois: 5, budgets: 1, mois: 9, crises: 1, annees: 1 });
    for (const agent of AGENTS_CABINET) expect(actualise.agents[agent.id as keyof typeof actualise.agents].debloque).toBe(true);
    expect(initial.agents).not.toBe(actualise.agents);
    expect(initial.agents.jur.debloque).toBe(false);
  });

  it('C3 adapte les missions source avec textes, coûts, durées et chances, sans table parallèle', () => {
    const missions = catalogueMissionsCabinet();
    const missionDircab = missions.find((mission) => mission.agentId === 'dircab');
    expect(missions).toHaveLength(9);
    expect(missionDircab).toMatchObject({ id: 'dircab:1', coutCapital: 1, dureeJours: 1, chanceBase: 45, titre: 'Libérer votre agenda cette semaine' });
    expect(missions.find((mission) => mission.agentId === 'med')).toMatchObject({ coutCapital: 1, dureeJours: 1, chanceBase: 75 });
  });
});
