/**
 * Etape 05 : tests du budget detaille (ecrits par le verificateur).
 * Ne pas modifier les valeurs attendues.
 */
import { describe, expect, it } from 'vitest';
import { CONSO_MENAGES, PARTS_DEPENSES, PARTS_RECETTES } from '../../data/budget_pays';
import { PAYS } from '../../data/countries';
import {
  agregerBudget,
  budgetVide,
  chocPrixTvaAccises,
  CLES_IMPOTS,
  CLES_POSTES,
  deltaImpot,
  deltaPoste,
  ecartEquivalentPoste,
  facteurCroissanceImpots,
  impotModifiable,
  POIDS_CROISSANCE_IMPOTS,
  posteModifiable,
  variationValide,
} from '../budget';
import { initialiserPartie } from '../simulation';
import type { BudgetDetaille, ReperesPays } from '../types';

const IDS = ['MDG', 'FRA', 'USA', 'CHN', 'RUS', 'BRA', 'NGA', 'IND', 'DEU', 'JPN', 'ZAF', 'MAR', 'EGY', 'SAU', 'ARG'];

function reperesDe(id: string): ReperesPays {
  const pays = PAYS.find((p) => p.id === id);
  if (!pays) throw new Error(`pays ${id} absent`);
  return initialiserPartie(pays, 'classique').reperes;
}

function budgetUniforme(impots: number, postes: number): BudgetDetaille {
  const b = budgetVide();
  for (const c of CLES_IMPOTS) b.variationsImpots[c] = impots;
  for (const c of CLES_POSTES) b.variationsPostes[c] = postes;
  return b;
}

describe('Etape 05 - donnees budget_pays', () => {
  it('les 15 pays du jeu sont presents dans les 3 tableaux', () => {
    expect(PAYS.map((p) => p.id).sort()).toEqual([...IDS].sort());
    for (const id of IDS) {
      expect(PARTS_RECETTES[id], id).toBeDefined();
      expect(PARTS_DEPENSES[id], id).toBeDefined();
      expect(CONSO_MENAGES[id], id).toBeDefined();
    }
  });

  it('tableau R = 100 +/- 0,1 ; tableau D = 100 +/- 0,1 ; aucune valeur negative ; C entre 30 et 100', () => {
    for (const id of IDS) {
      const r = Object.values(PARTS_RECETTES[id]);
      const d = Object.values(PARTS_DEPENSES[id]);
      expect(r).toHaveLength(9);
      expect(d).toHaveLength(7);
      expect(Math.abs(r.reduce((a, b) => a + b, 0) - 100), id).toBeLessThanOrEqual(0.1);
      expect(Math.abs(d.reduce((a, b) => a + b, 0) - 100), id).toBeLessThanOrEqual(0.1);
      for (const v of [...r, ...d]) expect(v, id).toBeGreaterThanOrEqual(0);
      expect(CONSO_MENAGES[id], id).toBeGreaterThanOrEqual(30);
      expect(CONSO_MENAGES[id], id).toBeLessThanOrEqual(100);
    }
  });

  it('quelques valeurs sourcees exactes (anti-recopie)', () => {
    expect(PARTS_RECETTES.MDG.tva).toBe(35.3);
    expect(PARTS_RECETTES.NGA.petrole).toBe(37.8);
    expect(PARTS_RECETTES.SAU.ir).toBe(0);
    expect(PARTS_RECETTES.FRA.cotisations).toBe(32.6);
    expect(PARTS_DEPENSES.FRA.sante).toBeGreaterThan(0);
    expect(CONSO_MENAGES.EGY).toBe(93.4);
    expect(CONSO_MENAGES.CHN).toBe(40);
  });
});

describe('Etape 05 - variations et lignes bloquees', () => {
  it('variations autorisees : -50 a +50 par pas de 5', () => {
    for (const v of [-50, -45, -5, 0, 5, 25, 50]) expect(variationValide(v), String(v)).toBe(true);
    for (const v of [-55, 55, 3, 7.5, -1, 51, Number.NaN]) expect(variationValide(v), String(v)).toBe(false);
  });

  it('lignes a 0 bloquees : RUS accises/douane/autres, IND douane/accises/cotisations, SAU ir', () => {
    expect(impotModifiable('RUS', 'accises')).toBe(false);
    expect(impotModifiable('RUS', 'douane')).toBe(false);
    expect(impotModifiable('RUS', 'autresImpots')).toBe(false);
    expect(impotModifiable('IND', 'douane')).toBe(false);
    expect(impotModifiable('IND', 'accises')).toBe(false);
    expect(impotModifiable('IND', 'cotisations')).toBe(false);
    expect(impotModifiable('SAU', 'ir')).toBe(false);
    expect(impotModifiable('FRA', 'tva')).toBe(true);
    expect(impotModifiable('XXX', 'tva')).toBe(false);
    const rep = reperesDe('RUS');
    expect(deltaImpot('RUS', rep, 'accises', 50)).toBe(0);
  });

  it('tous les postes de depenses sont modifiables dans les 15 pays', () => {
    for (const id of IDS) for (const c of CLES_POSTES) expect(posteModifiable(id, c), `${id} ${c}`).toBe(true);
  });
});

describe('Etape 05 - agregation vers les 2 leviers du moteur', () => {
  it('sans action : leviers = politique fiscale de depart (15 pays, a 1e-9 pres)', () => {
    for (const id of IDS) {
      const pays = PAYS.find((p) => p.id === id)!;
      const init = initialiserPartie(pays, 'classique');
      const pf = agregerBudget(id, init.reperes, budgetVide());
      expect(Math.abs(pf.tauxImpots - init.politiqueFiscale.tauxImpots), id).toBeLessThan(1e-9);
      expect(
        Math.abs(pf.depensesPubliquesPourcentPib - init.politiqueFiscale.depensesPubliquesPourcentPib),
        id,
      ).toBeLessThan(1e-9);
      expect(pf.facteurCroissanceImpots).toBe(1);
    }
  });

  it('equivalence : tout a +10 % ou -10 % = ancien levier (part des lignes modifiables)', () => {
    for (const id of IDS) {
      const rep = reperesDe(id);
      const partImpots = CLES_IMPOTS.reduce((s, c) => s + PARTS_RECETTES[id][c], 0) / 100;
      for (const v of [10, -10]) {
        const pf = agregerBudget(id, rep, budgetUniforme(v, v));
        const attenduImpots = rep.tauxImpots + partImpots * rep.recettesPourcent * (v / 100);
        const attenduDepenses = rep.depensesPubliques + rep.depensesPubliques * (v / 100);
        expect(Math.abs(pf.tauxImpots - attenduImpots), `${id} ${v}`).toBeLessThan(1e-9);
        expect(Math.abs(pf.depensesPubliquesPourcentPib - attenduDepenses), `${id} ${v}`).toBeLessThan(1e-9);
        expect(Math.abs(pf.facteurCroissanceImpots - 1), `${id} ${v}`).toBeLessThan(1e-9);
      }
    }
  });

  it('exemples chiffres FRA : TVA +10 % = +0,73 point ; sante +20 % = +1,77 point', () => {
    const rep = reperesDe('FRA');
    expect(deltaImpot('FRA', rep, 'tva', 10)).toBeCloseTo((13.9 / 100) * rep.recettesPourcent * 0.1, 9);
    expect(deltaImpot('FRA', rep, 'tva', 10)).toBeGreaterThan(0.7);
    expect(deltaImpot('FRA', rep, 'tva', 10)).toBeLessThan(0.76);
    expect(deltaPoste('FRA', rep, 'sante', 20)).toBeCloseTo((PARTS_DEPENSES.FRA.sante / 100) * rep.depensesPubliques * 0.2, 9);
  });
});

describe('Etape 05 - effets differents selon la ligne', () => {
  it('ecartEquivalent : sante seule +20 % FRA = 0,20 x depenses ; autres postes = 0', () => {
    const rep = reperesDe('FRA');
    const b = budgetVide();
    b.variationsPostes.sante = 20;
    expect(ecartEquivalentPoste('FRA', rep, b, 'sante')).toBeCloseTo(Math.min(10, 0.2 * rep.depensesPubliques), 9);
    expect(ecartEquivalentPoste('FRA', rep, b, 'education')).toBe(0);
  });

  it('ecartEquivalent borne a +/- 10 points', () => {
    for (const id of IDS) {
      const rep = reperesDe(id);
      for (const v of [50, -50]) {
        const b = budgetUniforme(0, v);
        for (const c of CLES_POSTES) {
          const e = ecartEquivalentPoste(id, rep, b, c);
          expect(e, `${id} ${c}`).toBeLessThanOrEqual(10);
          expect(e, `${id} ${c}`).toBeGreaterThanOrEqual(-10);
        }
      }
    }
  });

  it('ecartEquivalent uniforme = ancien ecart total (borne)', () => {
    const rep = reperesDe('MDG');
    const b = budgetUniforme(0, 20);
    for (const c of CLES_POSTES) {
      expect(ecartEquivalentPoste('MDG', rep, b, c)).toBeCloseTo(Math.min(10, 0.2 * rep.depensesPubliques), 9);
    }
  });

  it('facteur croissance : IS pese 2,5 fois la TVA (DEU), moyenne ponderee = 1', () => {
    const rep = reperesDe('DEU');
    const bIs = budgetVide();
    bIs.variationsImpots.is = 20;
    const bTva = budgetVide();
    bTva.variationsImpots.tva = 20;
    const fIs = facteurCroissanceImpots('DEU', rep, bIs);
    const fTva = facteurCroissanceImpots('DEU', rep, bTva);
    expect(fIs / fTva).toBeCloseTo(POIDS_CROISSANCE_IMPOTS.is / POIDS_CROISSANCE_IMPOTS.tva, 9);
    expect(fIs).toBeGreaterThan(1.5);
    expect(fIs).toBeLessThan(1.8);
    expect(fTva).toBeGreaterThan(0.6);
    expect(fTva).toBeLessThan(0.75);
  });

  it('choc de prix FRA TVA +10 % (efficacite 0,78) entre 0,8 et 1,4 point', () => {
    const rep = reperesDe('FRA');
    const b = budgetVide();
    b.variationsImpots.tva = 10;
    const choc = chocPrixTvaAccises('FRA', rep, b, 0.78);
    expect(choc).toBeGreaterThanOrEqual(0.8);
    expect(choc).toBeLessThanOrEqual(1.4);
    expect(chocPrixTvaAccises('FRA', rep, budgetVide(), 0.78)).toBe(0);
    const bIr = budgetVide();
    bIr.variationsImpots.ir = 10;
    expect(chocPrixTvaAccises('FRA', rep, bIr, 0.78)).toBe(0);
  });
});
