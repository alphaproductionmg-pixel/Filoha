import { describe, expect, it } from 'vitest';
import { bornesCarteNegociation, toutesCartesNegociation } from '../adaptateur_negociation';
import { CARTES_NEGOCIATION } from '../negociation_cartes';
import {
  affichageNegociation,
  chanceNegociation,
  etatNegociationInitiale,
  reporterNegociation,
  resoudreEssaiNegociation,
  tirageNegociation,
  type StatutNegociation,
} from '../../engine/negociation';

const stats = {
  popularite: 50, stabilite: 50, soutienParlement: 50, liberte: 50, inflation: 8,
  corruption: 20, tensions: 30, criminalite: 20, santePres: 70, tresor: 5,
  croissance: 4, chomage: 10, education: 50, sante: 50, infrastructures: 50,
};
const statut = (seed: number): StatutNegociation => ({
  capital: 100, jour: 1, seed, tirages: 0, refusPersistantsParCarte: {},
});

describe('adaptateur données du catalogue de négociation IA3', () => {
  it('adapte les 34 cartes et fournit des bornes min/milieu/max finies et ordonnées', () => {
    const cartes = toutesCartesNegociation(stats);
    expect(Object.keys(CARTES_NEGOCIATION)).toHaveLength(34);
    expect(Object.keys(cartes)).toHaveLength(34);
    for (const id of Object.keys(CARTES_NEGOCIATION)) {
      const b = bornesCarteNegociation(id, stats);
      expect([b.min, b.milieu, b.max, b.depart, b.pas].every(Number.isFinite), id).toBe(true);
      expect(b.min, id).toBeLessThanOrEqual(b.milieu);
      expect(b.milieu, id).toBeLessThanOrEqual(b.max);
      expect(b.pas, id).toBeGreaterThan(0);
    }
  });

  it('utilise min + 20 comme borne max quand la source ne précise pas max', () => {
    const b = bornesCarteNegociation('greve_enseignants', stats);
    expect(b.min).toBe(0);
    expect(b.max).toBe(20);
    expect(b.depart).toBe(8);
  });

  it('relie okV, attente, étalement, rupture et risqueSuite aux fonctions de moteur', () => {
    const catalogue = toutesCartesNegociation(stats);
    const enseignants = catalogue.greve_enseignants;
    expect(enseignants.etal).toBe(true);
    expect(enseignants.koSuite).toEqual(['greve_longue', 1]);
    expect(enseignants.risqueSuite).toBe('greve_medecins');
    expect(enseignants.effetsOkValeur?.(10, stats).education).toBe(1);
    const reporte = reporterNegociation(enseignants, etatNegociationInitiale(enseignants), statut(11));
    expect(reporte.effetsAppliques).toEqual({ education: -1, tensions: 2 });
    const reussite = resoudreEssaiNegociation(enseignants, { valeur: 10, etalementMois: 6 }, etatNegociationInitiale(enseignants), statut(11), stats, 0);
    expect(reussite.ok).toBe(true);
    expect(reussite.effetsAppliques.education).toBe(1);
    expect(reussite.effetsDifferes.some((e) => e.effets.tresor !== undefined)).toBe(true);
  });

  it('exécute deux parcours reproductibles en Réaliste : accord au deuxième essai et rupture au troisième', () => {
    const seed = 24681357;
    const carte = toutesCartesNegociation(stats).greve_enseignants;
    const chanceBasse = chanceNegociation(carte, { valeur: 0 }, etatNegociationInitiale(carte), stats);
    expect(affichageNegociation(chanceBasse, 8, 'realiste', 1).minimum).toEqual({ bas: 6, haut: 10 });
    const premierTirage = tirageNegociation(seed, 0);
    expect(tirageNegociation(seed, 0)).toBe(premierTirage);
    expect(premierTirage).toBeGreaterThan(chanceBasse);

    const run = (accord: boolean) => {
      let etat = etatNegociationInitiale(carte);
      let s = statut(seed);
      const essais = [];
      for (let i = 0; i < 3; i += 1) {
        const valeur = accord && i === 1 ? 20 : 0;
        const resultat = resoudreEssaiNegociation(carte, { valeur }, etat, s, stats, tirageNegociation(seed, i));
        essais.push(resultat);
        etat = resultat.etat;
        s = resultat.statut;
        if (resultat.ok || resultat.suiteKo) break;
      }
      return essais;
    };
    const accord = run(true);
    expect(accord.map((r) => r.ok)).toEqual([false, true]);
    const rupture = run(false);
    expect(rupture.map((r) => r.ok)).toEqual([false, false, false]);
    expect(rupture[2].effetsAppliques).toEqual({ education: -2, popularite: -2, tensions: 3 });
    expect(rupture[2].suiteKoCarte).toBe('greve_longue');
    expect(rupture[2].suiteKoChance).toBe(1);
  });
});
