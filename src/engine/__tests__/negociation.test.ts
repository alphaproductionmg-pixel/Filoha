import { describe, expect, it } from 'vitest';
import {
  affichageNegociation,
  chanceNegociation,
  etatNegociationInitiale,
  minimumNegociation,
  preReglageNegociation,
  reporterNegociation,
  resoudreEssaiNegociation,
  resumeNegociation,
  type CarteNegociation,
  type EtatNegociation,
  type StatutNegociation,
} from '../negociation';

const carte: CarteNegociation = {
  id: 'test', type: 'neg', min: 0, max: 10, pas: 1, depart: 5, unite: 'points',
  plancher: () => 5, echelle: 1, cout: () => 120,
  effetsOk: { popularite: 2 }, effetsKo: { popularite: -3 },
};
const etat = (overrides: Partial<EtatNegociation> = {}): EtatNegociation => ({ manches: 0, refusMois: 0, refusPersistants: 0, etalementMois: 0, option: false, terminee: false, ...overrides });
const statut = (overrides: Partial<StatutNegociation> = {}): StatutNegociation => ({ capital: 20, jour: 1, seed: 7, tirages: 0, refusPersistantsParCarte: {}, ...overrides });

describe('moteur pur de négociation', () => {
  it('initialise une manche neuve avec zéro tentative', () => {
    expect(etatNegociationInitiale(carte).manches).toBe(0);
  });

  it('calcule les trois préréglages au pas le plus proche', () => {
    expect(preReglageNegociation(carte, 0.25)).toBe(3);
    expect(preReglageNegociation(carte, 0.5)).toBe(5);
    expect(preReglageNegociation(carte, 0.8)).toBe(8);
  });

  it('augmente la chance d’accord quand une offre négociée se rapproche du minimum', () => {
    const low = chanceNegociation(carte, { valeur: 2 }, etat(), {});
    const high = chanceNegociation(carte, { valeur: 8 }, etat(), {});
    expect(high).toBeGreaterThan(low);
  });

  it('inverse le sens pour un type inv et plafonne le bonus diplomatique', () => {
    const inverse: CarteNegociation = { ...carte, type: 'inv', diplo: true, echelle: 1 };
    const bas = chanceNegociation(inverse, { valeur: 1 }, etat(), {}, 0);
    const haut = chanceNegociation(inverse, { valeur: 9 }, etat(), {}, 0);
    expect(bas).toBeGreaterThan(haut);
    expect(chanceNegociation(inverse, { valeur: 10 }, etat(), {}, 8)).toBeLessThanOrEqual(97);
  });

  it('borne une chance dose à 95 avant le bonus diplomatique', () => {
    const dose: CarteNegociation = { ...carte, type: 'dose', diplo: true, succes: () => 140 };
    expect(chanceNegociation(dose, { valeur: 1 }, etat(), {}, 0)).toBe(95);
    expect(chanceNegociation(dose, { valeur: 1 }, etat(), {}, 1)).toBe(97);
  });

  it('durcit le minimum d’un pas par refus et au report', () => {
    const first = etat({ refusMois: 1 });
    expect(minimumNegociation(carte, { valeur: 5 }, first, {})).toBe(6);
    const reported = reporterNegociation(carte, etat({ refusMois: 2 }), statut({ jour: 12 }));
    expect(reported.etat.prochaineEcheanceJour).toBe(42);
    expect(reported.etat.refusPersistants).toBe(3);
    expect(minimumNegociation(carte, { valeur: 5 }, reported.etat, {})).toBe(8);
  });

  it('refuse un essai sans 3 points de capital et ne consomme pas de manche', () => {
    const result = resoudreEssaiNegociation(carte, { valeur: 5 }, etat(), statut({ capital: 2 }), {}, 0);
    expect(result.raison).toBe('capital_insuffisant');
    expect(result.etat.manches).toBe(0);
    expect(result.statut.capital).toBe(2);
  });

  it('applique les effets ko au troisième refus et ne permet plus de nouvel essai', () => {
    const one = resoudreEssaiNegociation(carte, { valeur: 5 }, etat(), statut(), {}, 100);
    const two = resoudreEssaiNegociation(carte, { valeur: 5 }, one.etat, one.statut, {}, 100);
    const three = resoudreEssaiNegociation(carte, { valeur: 5 }, two.etat, two.statut, {}, 100);
    expect(three.etat.terminee).toBe(true);
    expect(three.suiteKo).toBe(true);
    expect(three.effetsAppliques).toEqual({ popularite: -3 });
    expect(resoudreEssaiNegociation(carte, { valeur: 5 }, three.etat, three.statut, {}, 0).raison).toBe('negociation_terminee');
  });

  it('étale un paiement sur douze mois et renvoie onze versements différés', () => {
    const c: CarteNegociation = { ...carte, effetsOk: { popularite: 1 } };
    const choix = { valeur: 6, etalementMois: 12 as const };
    const recap = resumeNegociation(c, choix, etat(), {});
    expect(minimumNegociation(c, choix, etat(), {})).toBe(8);
    expect(recap.paiementDansTousLesCas.tresorMaintenant).toBe(10);
    expect(recap.effetsDifferes.filter((e) => e.dansJours > 0)).toHaveLength(11);
    expect(recap.effetsDifferes[0].dansJours).toBe(30);
  });

  it('affiche les marges et catégories de difficulté sans tirer de hasard', () => {
    expect(affichageNegociation(63, 12, 'decouverte', 1)).toEqual({ minimum: { bas: 12, haut: 12 }, chance: 63 });
    expect(affichageNegociation(63, 12, 'realiste', 1)).toEqual({ minimum: { bas: 10, haut: 14 }, chance: 65 });
    expect(affichageNegociation(64, 12, 'impitoyable', 1)).toEqual({ minimum: null, chance: 'Moyenne' });
  });
});
