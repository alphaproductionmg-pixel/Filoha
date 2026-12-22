import { describe, expect, it } from 'vitest';
import { etatPour } from './helpers';
import { creerDeputes } from '../deputes';
import { chancePoste, chanceRendezVous, proposerPosteDepute, rencontrerDepute, voteNominatif } from '../politique';

describe('actions politiques pures', () => {
  it('réduit la chance de rendez-vous quand la position s’écarte de l’idéal', () => {
    const proche = chanceRendezVous(5, 5, 'fidèle');
    const éloignée = chanceRendezVous(20, 5, 'fidèle');
    const opposition = chanceRendezVous(5, 5, 'opposant');
    expect(proche).toBeGreaterThan(éloignée);
    expect(opposition).toBeLessThan(proche);
    expect(chancePoste(100)).toBeCloseTo(0.9);
  });

  it('débite le capital d’un rendez-vous et dévoile l’intention, même si la tentative échoue', () => {
    const base = etatPour('MDG', { seed: 5, capitalPolitique: 20 });
    const deputes = creerDeputes(base);
    const withPolicy = { ...base, politique: { deputes, enquetes: [], rapports: [] } };
    const result = rencontrerDepute(withPolicy, deputes[0].id, 5, 5);
    expect(result.ok).toBe(true);
    expect(result.etat.capitalPolitique).toBe(18);
    expect(result.etat.politique?.deputes[0].connu).toBe(true);
    expect(result.etat.politique?.deputes[0].bonus).toBe(result.reussie ? 15 : 0);
  });

  it('refuse un second poste pour le même député et débite 8 points au premier essai', () => {
    const base = etatPour('MDG', { seed: 8, capitalPolitique: 20 });
    const deputes = creerDeputes(base);
    const withPolicy = { ...base, politique: { deputes, enquetes: [], rapports: [] } };
    const result = proposerPosteDepute(withPolicy, deputes[0].id);
    expect(result.ok).toBe(true);
    expect(result.etat.capitalPolitique).toBe(12);
    expect(result.etat.politique?.deputes[0].poste).toBe(true);
    expect(proposerPosteDepute(result.etat, deputes[0].id).raison).toBe('poste_deja_attribue');
  });

  it('produit le même vote pour la même graine et associe chaque nom à une voix', () => {
    const base = etatPour('MDG', { seed: 30 });
    const deputes = creerDeputes(base);
    const withPolicy = { ...base, politique: { deputes, enquetes: [], rapports: [] } };
    const a = voteNominatif(withPolicy, 'salaire_minimum', { IRMAR: 70, independants: 55, Firaisankina: 45, autres: 50 });
    const b = voteNominatif(withPolicy, 'salaire_minimum', { IRMAR: 70, independants: 55, Firaisankina: 45, autres: 50 });
    expect(a.pour).toEqual(b.pour);
    expect(a.contre).toEqual(b.contre);
    expect(a.pour.length + a.contre.length + a.absents.length).toBe(163);
    expect(a.etat.politique?.votesPublics?.[0].pour).toEqual(a.pour);
    expect(a.etat.politique?.deputes.filter((d) => d.vote).map((d) => d.id)).toEqual(a.pour);
  });
});
