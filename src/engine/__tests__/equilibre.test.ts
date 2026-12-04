import { describe, expect, it } from 'vitest';
import { PAYS } from '../../data/countries';
import { BORNES } from '../constants';
import { nextTurn } from '../simulation';
import type { GameState } from '../types';
import { etatPour } from './helpers';

/**
 * Tests d'équilibrage demandés pour l'étape 03 :
 * une partie simulée pendant 10 ans (120 mois) sans aucune action, avec
 * chacun des 15 pays, doit rester réaliste :
 * - aucune valeur absurde (NaN, bornes dépassées) ;
 * - pas de faillite immédiate (trésor jamais négatif, dette qui n'explose pas) ;
 * - pas de croissance infinie (PIB borné) ;
 * - popularité qui reste plausible.
 */
describe('Équilibrage : 10 ans sans aucune action (120 mois), les 15 pays', () => {
  for (const pays of PAYS) {
    it(`reste réaliste pendant 10 ans : ${pays.nom.fr}`, () => {
      let etat: GameState = etatPour(pays.id);
      const pibInitial = etat.statistiques.pib;

      for (let mois = 1; mois <= 120; mois++) {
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
    });
  }

  it('les 15 pays ont tous été simulés sur 120 mois', () => {
    expect(PAYS).toHaveLength(15);
  });
});
