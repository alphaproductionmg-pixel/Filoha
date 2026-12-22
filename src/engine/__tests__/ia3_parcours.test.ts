import { describe, expect, it } from 'vitest';
import { preparerCurseurLoi } from '../../data/adaptateur_lois';
import { creerDeputes } from '../deputes';
import { lancerEnquete } from '../renseignement';
import { rencontrerDepute, voteNominatif } from '../politique';
import type { EtatPolitique } from '../politique_types';
import type { GameState } from '../types';
import { etatPour } from './helpers';

describe('parcours politique intégrés IA3', () => {
  it('P10 MDG : prépare 350 000 Ar, réalise cinq enquêtes et cinq rendez-vous puis vote nominatif', () => {
    const base = etatPour('MDG', { seed: 30_121_626, capitalPolitique: 100 });
    const deputes = creerDeputes(base);
    let etat: GameState = { ...base, politique: { deputes, enquetes: [], rapports: [] } as EtatPolitique };
    const rendezVous = deputes.slice(0, 5);
    const aEnqueter = deputes.slice(5, 10);
    const loi = preparerCurseurLoi('MDG', 'salaire_minimum', 350_000);

    for (const depute of rendezVous) {
      const resultat = rencontrerDepute(etat, depute.id, 5, 5);
      expect(resultat.ok).toBe(true);
      etat = resultat.etat;
    }
    for (const depute of aEnqueter) {
      const resultat = lancerEnquete(etat, depute.id, 0, { jour: 1, heure: 8 });
      expect(resultat.ok).toBe(true);
      etat = resultat.etat;
    }
    expect(etat.politique?.enquetes).toHaveLength(5);
    expect(etat.politique?.deputes.filter((d) => rendezVous.some((r) => r.id === d.id && d.connu))).toHaveLength(5);

    const vote = voteNominatif(etat, `${loi.loi}:${loi.proposition}`, { IRMAR: 70, independants: 55, Firaisankina: 45, autres: 50 });
    expect(vote.loiId).toBe('salaire_minimum:350000');
    expect(vote.pour.length + vote.contre.length + vote.absents.length).toBe(163);
    expect(vote.etat.politique?.votesPublics).toHaveLength(1);
    expect(vote.etat.politique?.votesPublics?.[0]).toEqual({ loiId: vote.loiId, pour: vote.pour, contre: vote.contre, absents: vote.absents });
  });
});
