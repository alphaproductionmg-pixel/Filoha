import { describe, expect, it } from 'vitest';
import { PAYS } from '../../data/countries';
import { BORNES } from '../constants';
import { nextTurn } from '../simulation';
import type { GameState } from '../types';
import { etatPour } from './helpers';

/**
 * Fourchettes de croissance annuelle attendues après 10 ans sans action
 * (croissance moyenne géométrique sur la décennie) — fixées par le propriétaire.
 */
const FOURCHETTES_CROISSANCE: Record<string, [number, number]> = {
  CHN: [3, 5.5],
  IND: [4.5, 7],
  NGA: [2, 4.5],
  MDG: [3, 5],
  EGY: [3, 5],
  MAR: [2.5, 4.5],
  SAU: [1.5, 4],
  BRA: [1, 3],
  ARG: [0.5, 3],
  ZAF: [0.5, 2.5],
  RUS: [0.5, 2.5],
  USA: [1.5, 2.5],
  FRA: [0.8, 1.8],
  DEU: [0.5, 1.8],
  JPN: [0.2, 1.2],
};

const MOIS = 120; // 10 ans

/**
 * Tests d'équilibrage de l'étape 03 : une partie simulée pendant 10 ans
 * (120 mois) sans aucune action, avec chacun des 15 pays, doit rester
 * réaliste ET garder l'identité du pays :
 * - aucune valeur absurde (NaN, bornes dépassées) ;
 * - pas de faillite immédiate (trésor jamais négatif, dette qui n'explose pas) ;
 * - pas de croissance infinie (PIB borné) ;
 * - popularité et stabilité plausibles ;
 * - croissance dans la fourchette réaliste du pays ;
 * - chômage proche de sa valeur de départ (±3 points).
 */
describe('Équilibrage : 10 ans sans aucune action (120 mois), les 15 pays', () => {
  for (const pays of PAYS) {
    it(`reste réaliste et garde son identité : ${pays.nom.fr}`, () => {
      let etat: GameState = etatPour(pays.id);
      const pibInitial = etat.statistiques.pib;
      const chomageInitial = etat.statistiques.chomage;

      for (let mois = 1; mois <= MOIS; mois++) {
        const resultat = nextTurn(etat);
        etat = resultat.etat;
        const stats = etat.statistiques;
        const contexte = `${pays.id} — mois ${mois}`;

        // 1. Aucune valeur absurde : tout est fini et dans les bornes du jeu.
        for (const [cle, valeur] of Object.entries(stats)) {
          expect(Number.isFinite(valeur), `${cle} n’est pas un nombre (${contexte})`).toBe(true);
        }
        for (const [cle, limites] of Object.entries(BORNES)) {
          const valeur = stats[cle as keyof typeof stats];
          expect(valeur, `${cle} trop bas (${contexte})`).toBeGreaterThanOrEqual(limites.min);
          expect(valeur, `${cle} trop haut (${contexte})`).toBeLessThanOrEqual(limites.max);
        }

        // 2. Pas de faillite immédiate : trésor jamais négatif, dette maîtrisée.
        expect(stats.tresor, `trésor (${contexte})`).toBeGreaterThanOrEqual(0);
        expect(stats.dette, `dette (${contexte})`).toBeGreaterThanOrEqual(0);
        expect(
          resultat.rapport.finances.dettePourcentPib,
          `dette en % du PIB (${contexte})`,
        ).toBeLessThanOrEqual(320);

        // 3. Pas de croissance infinie ni d'effondrement du PIB.
        expect(stats.pib, `PIB trop bas (${contexte})`).toBeGreaterThanOrEqual(pibInitial * 0.4);
        expect(stats.pib, `PIB trop haut (${contexte})`).toBeLessThanOrEqual(pibInitial * 3);

        // 4. Popularité et stabilité plausibles sans aucune action.
        expect(stats.popularite, `popularité (${contexte})`).toBeGreaterThanOrEqual(5);
        expect(stats.popularite, `popularité (${contexte})`).toBeLessThanOrEqual(95);
        expect(stats.stabilite, `stabilité (${contexte})`).toBeGreaterThanOrEqual(15);

        // 5. Aucun risque de renversement dans une partie sans action.
        expect(resultat.rapport.risques.coupDetat, `coup d'État (${contexte})`).toBe(false);
        expect(resultat.rapport.risques.revolution, `révolution (${contexte})`).toBe(false);
      }

      // 6. Croissance annuelle moyenne sur 10 ans dans la fourchette du pays.
      const [minimum, maximum] = FOURCHETTES_CROISSANCE[pays.id];
      const croissanceMoyenne =
        Math.pow(etat.statistiques.pib / pibInitial, 1 / (MOIS / 12)) - 1;
      expect(
        croissanceMoyenne * 100,
        `croissance moyenne sur 10 ans de ${pays.nom.fr} hors fourchette`,
      ).toBeGreaterThanOrEqual(minimum);
      expect(
        croissanceMoyenne * 100,
        `croissance moyenne sur 10 ans de ${pays.nom.fr} hors fourchette`,
      ).toBeLessThanOrEqual(maximum);

      // 7. La croissance finale ne dévie pas de la moyenne (pas de dérive).
      expect(etat.statistiques.croissance, `croissance finale de ${pays.nom.fr}`).toBeGreaterThan(
        croissanceMoyenne * 100 - 1.5,
      );
      expect(etat.statistiques.croissance, `croissance finale de ${pays.nom.fr}`).toBeLessThan(
        croissanceMoyenne * 100 + 1.5,
      );

      // 8. Le chômage reste proche de sa valeur de départ (±3 points).
      expect(
        etat.statistiques.chomage,
        `chômage final de ${pays.nom.fr} trop loin du départ`,
      ).toBeGreaterThanOrEqual(chomageInitial - 3);
      expect(
        etat.statistiques.chomage,
        `chômage final de ${pays.nom.fr} trop loin du départ`,
      ).toBeLessThanOrEqual(chomageInitial + 3);
    });
  }

  it('les 15 pays ont tous été simulés sur 120 mois', () => {
    expect(PAYS).toHaveLength(15);
    expect(Object.keys(FOURCHETTES_CROISSANCE).sort()).toEqual(
      PAYS.map((pays) => pays.id).sort(),
    );
  });

  it('les pays gardent leur diversité (stabilité et soutiens différents)', () => {
    // Simulation rapide (5 ans) de tous les pays : les valeurs d'équilibre
    // doivent rester différentes d'un pays à l'autre, pas converger vers une moyenne.
    const etatsFinaux = PAYS.map((pays) => {
      let etat = etatPour(pays.id);
      for (let i = 0; i < 60; i++) etat = nextTurn(etat).etat;
      return etat;
    });

    const stabilites = etatsFinaux.map((etat) => etat.statistiques.stabilite);
    const armees = etatsFinaux.map((etat) => etat.statistiques.soutienArmee);
    const parlements = etatsFinaux.map((etat) => etat.statistiques.soutienParlement);

    // Écart-type non nul et étendue réaliste : les pays ne sont pas identiques.
    const etendue = (valeurs: number[]): number => Math.max(...valeurs) - Math.min(...valeurs);
    expect(etendue(stabilites), 'stabilités trop identiques').toBeGreaterThan(10);
    expect(etendue(armees), 'soutiens de l’armée trop identiques').toBeGreaterThan(10);
    expect(etendue(parlements), 'soutiens du parlement trop identiques').toBeGreaterThan(5);
  });
});
