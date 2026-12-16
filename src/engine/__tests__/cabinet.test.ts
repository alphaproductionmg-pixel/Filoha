import { describe, expect, it } from 'vitest';
import { etatPour } from './helpers';
import { chanceMissionCabinet, detailBonusCabinet, finMissions, lancerMissionCabinet, type EtatCabinet, type IdAgentCabinet } from '../cabinet';

function cabinetTest(): EtatCabinet {
  const ids: IdAgentCabinet[] = ['dircab', 'sg', 'enq', 'com', 'jur', 'eco', 'diplo', 'parl', 'secu', 'med'];
  return { agents: Object.fromEntries(ids.map((id) => [id, { niveau: 1, debloque: ['dircab', 'com', 'enq'].includes(id) }])) as EtatCabinet['agents'] };
}

describe('calculs et missions cabinet purs', () => {
  it('calcule le bonus du directeur de cabinet sans modifier le gain', () => {
    const bonus = detailBonusCabinet(10, 3);
    expect(bonus.libelle).toBe('Hery, directeur de cabinet (+12 % du gain mensuel)');
    expect(bonus.montant).toBeCloseTo(1.2, 12);
    expect(detailBonusCabinet(10, 0).montant).toBe(0);
  });

  it('borne la chance de mission à 95 %', () => {
    expect(chanceMissionCabinet(45, 1)).toBe(53);
    expect(chanceMissionCabinet(92, 5)).toBe(95);
  });

  it('prélève le capital, refuse un agent verrouillé et une seconde mission', () => {
    const base = etatPour('MDG', { capitalPolitique: 10, cabinet: cabinetTest() });
    const mission = { id: 'test', agentId: 'com' as const, coutCapital: 2, dureeJours: 3, chanceBase: 40 };
    const started = lancerMissionCabinet(base, mission, 10);
    expect(started.ok).toBe(true);
    expect(started.etat.capitalPolitique).toBe(8);
    expect(started.chance).toBe(48);
    expect(lancerMissionCabinet(started.etat, mission, 10).raison).toBe('mission_en_cours');
    expect(lancerMissionCabinet(base, { ...mission, agentId: 'jur' }, 10).raison).toBe('agent_verrouille');
  });

  it('ne clôt pas avant l’échéance puis applique les effets attendus en cas de réussite', () => {
    const base = etatPour('MDG', { seed: 4, capitalPolitique: 10, cabinet: cabinetTest() });
    const started = lancerMissionCabinet(base, { id: 'presse', agentId: 'com', coutCapital: 1, dureeJours: 3, chanceBase: 100 }, 2);
    expect(finMissions(started.etat, 4).rapports).toHaveLength(0);
    const done = finMissions(started.etat, 5);
    expect(done.rapports[0]).toMatchObject({ agentId: 'com', reussie: true, effets: { popularite: 1, scandale: -3 } });
  });

  it('sur 200 graines, les réussites restent à moins de 8 points de la chance annoncée', () => {
    const mission = { id: 'test', agentId: 'com' as const, coutCapital: 1, dureeJours: 1, chanceBase: 55 };
    let reussites = 0;
    for (let seed = 0; seed < 200; seed++) {
      const base = etatPour('MDG', { seed, capitalPolitique: 4, cabinet: cabinetTest() });
      const started = lancerMissionCabinet(base, mission, 10);
      if (finMissions(started.etat, 11).rapports[0].reussie) reussites += 1;
    }
    expect(reussites / 2).toBeGreaterThanOrEqual(55);
    expect(reussites / 2).toBeLessThanOrEqual(71);
  });

  it('une mission parlementaire ratée signale huit positions comme fausses', () => {
    const cabinet = cabinetTest();
    cabinet.agents.parl.debloque = true;
    const base = etatPour('MDG', { seed: 42, capitalPolitique: 10, cabinet });
    const started = lancerMissionCabinet(base, { id: 'deputes', agentId: 'parl', coutCapital: 1, dureeJours: 1, chanceBase: 0 }, 0);
    const done = finMissions(started.etat, 1);
    expect(done.rapports[0].reussie).toBe(false);
    expect(done.rapports[0].effets.positionsFausses).toBe(8);
  });
});
