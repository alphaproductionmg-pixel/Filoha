import { describe, expect, it } from 'vitest';
import { etatPour } from './helpers';
import { creerDeputes } from '../deputes';
import { lancerEnquete, terminerEnquete, competenceEnqueteur, fiabiliteRapport, capaciteEnquetes } from '../renseignement';
import { creerEtatCabinet } from '../cabinet_catalogue';
import type { GameState } from '../types';

describe('renseignement parlementaire', () => {
  it('termine une enquête après trois jours, prélève au Trésor avec la cause demandée', () => {
    const base = etatPour('MDG', { seed: 17, tour: 2 });
    const depute = creerDeputes(base)[0];
    const debut = lancerEnquete(base, depute.id, 2, { jour: 10, heure: 9 });
    expect(debut.ok).toBe(true);
    expect(debut.echeance).toEqual({ tour: 2, jour: 13 });
    expect(debut.causeTresor).toBe('politique:fonds_speciaux');
    expect(debut.etat.statistiques.tresor).toBe(base.statistiques.tresor - debut.coutTresor);
    expect(terminerEnquete(debut.etat, depute.id, 2, { jour: 12, heure: 9 }, 0).rapport).toBeNull();
    expect(terminerEnquete(debut.etat, depute.id, 2, { jour: 13, heure: 9 }, 0).rapport).not.toBeNull();
  });

  it('refuse la sixième enquête simultanée', () => {
    let etat = etatPour('MDG', { seed: 27 });
    const deputes = creerDeputes(etat);
    for (let index = 0; index < 5; index++) {
      const result = lancerEnquete(etat, deputes[index].id, 0, { jour: 1, heure: 8 });
      expect(result.ok).toBe(true);
      etat = result.etat;
    }
    const sixth = lancerEnquete(etat, deputes[5].id, 0, { jour: 1, heure: 8 });
    expect(sixth.ok).toBe(false);
    expect(sixth.raison).toBe('limite_enquetes');
  });

  it('lit la compétence du Cabinet puis du ministre intérieur et borne la fiabilité à 95', () => {
    const base = etatPour('MDG');
    expect(competenceEnqueteur(base)).toBe(base.ministres!.interieur.competence);
    expect(fiabiliteRapport(1)).toBe(68);
    expect(fiabiliteRapport(5)).toBe(95);
    expect(fiabiliteRapport(10)).toBe(95);
    const cabinet = { agents: { enq: { niveau: 7, debloque: true } } } as NonNullable<typeof base.cabinet>;
    expect(competenceEnqueteur({ ...base, cabinet })).toBe(7);
  });

  it('adapte fiabilité et capacité au niveau Fidy (2 enquêtes et 76 %)', () => {
    const base = etatPour('MDG', { seed: 28 });
    const cabinet = creerEtatCabinet();
    cabinet.agents.enq = { niveau: 2, debloque: true };
    const avecFidy = { ...base, cabinet };
    const deputes = creerDeputes(avecFidy);
    let etat: GameState = { ...avecFidy, politique: { deputes, enquetes: [], rapports: [] } };
    expect(capaciteEnquetes(etat)).toBe(2);
    for (let index = 0; index < 2; index += 1) {
      const resultat = lancerEnquete(etat, deputes[index].id, 0, { jour: 1, heure: 8 });
      expect(resultat.ok).toBe(true);
      expect(resultat.etat.politique?.enquetes[index].fiabilite).toBe(76);
      etat = resultat.etat;
    }
    expect(lancerEnquete(etat, deputes[2].id, 0, { jour: 1, heure: 8 }).raison).toBe('limite_enquetes');
  });

  it('adapte fiabilité et capacité au ministre de l’Intérieur en l’absence de Fidy', () => {
    const base = etatPour('MDG', { seed: 29 });
    const ministres = { ...base.ministres!, interieur: { ...base.ministres!.interieur, competence: 3 } };
    const avecMinistre = { ...base, ministres };
    const deputes = creerDeputes(avecMinistre);
    let etat: GameState = { ...avecMinistre, politique: { deputes, enquetes: [], rapports: [] } };
    expect(capaciteEnquetes(etat)).toBe(3);
    for (let index = 0; index < 3; index += 1) {
      const resultat = lancerEnquete(etat, deputes[index].id, 0, { jour: 1, heure: 8 });
      expect(resultat.ok).toBe(true);
      expect(resultat.etat.politique?.enquetes[index].fiabilite).toBe(84);
      etat = resultat.etat;
    }
    expect(lancerEnquete(etat, deputes[3].id, 0, { jour: 1, heure: 8 }).raison).toBe('limite_enquetes');
  });

  it('marque le rapport faux au plus sur un élément, et conserve le vrai camp interne', () => {
    const base = etatPour('MDG', { seed: 31 });
    const depute = creerDeputes(base)[0];
    const start = lancerEnquete(base, depute.id, 0, { jour: 1, heure: 8 });
    const result = terminerEnquete(start.etat, depute.id, 0, { jour: 4, heure: 8 }, 0);
    expect(result.rapport?.champFaux === null).toBe(result.rapport?.faux === false);
    expect(result.etat.politique?.deputes.find((d) => d.id === depute.id)?.vraiCamp).toBe(depute.vraiCamp);
    expect(result.etat.politique?.deputes.find((d) => d.id === depute.id)?.connu).toBe(true);
  });
});
