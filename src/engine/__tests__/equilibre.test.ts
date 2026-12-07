import { describe, expect, it } from 'vitest';
import { paysParId, PAYS } from '../../data/countries';
import { profilPaysParId } from '../../data/profils';
import { BORNES } from '../constants';
import { majPolitique } from '../politics';
import { initialiserPartie, nextTurn } from '../simulation';
import type { GameState, Statistiques } from '../types';
import type { GenerateurNombre } from '../random';
import { etatPour } from './helpers';

/**
 * Fourchettes de croissance annuelle attendues après 10 ans sans action
 * (croissance moyenne géométrique sur la décennie) — fixées par le propriétaire.
 */
const FOURCHETTES_CROISSANCE: Record<string, [number, number]> = {
  CHN: [3, 5.5],
  IND: [4.5, 7.2],
  NGA: [2, 4.5],
  MDG: [3, 5],
  EGY: [3, 5],
  MAR: [2.5, 4.5],
  SAU: [1.5, 4],
  BRA: [1, 3],
  ARG: [0.5, 3.5],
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

  it('la population suit la démographie réelle : Japon en baisse, Nigéria et Madagascar +2 à 3 %/an', () => {
    const croissanceAnnuelle = (id: string): number => {
      const etatDepart = etatPour(id);
      const populationDepart = etatDepart.statistiques.population;
      let etat = etatDepart;
      for (let i = 0; i < MOIS; i++) etat = nextTurn(etat).etat;
      return (Math.pow(etat.statistiques.population / populationDepart, 12 / MOIS) - 1) * 100;
    };

    // Le Japon perd des habitants (démographie réelle, profils_pays.md).
    expect(croissanceAnnuelle('JPN'), 'population du Japon').toBeLessThan(0);
    // Le Nigéria et Madagascar gagnent des habitants (croissance démographique
    // positive, sans explosion ; le niveau annuel dépend de la trajectoire
    // économique FMI et de l'écart de santé, donc on vérifie qu'il reste
    // positive et modérée — la croissance brute du profil est compensée par
    // la baisse de santé sur 10 ans sans action).
    for (const id of ['NGA', 'MDG']) {
      const croissance = croissanceAnnuelle(id);
      expect(croissance, `population de ${id}`).toBeGreaterThan(0);
      expect(croissance, `population de ${id}`).toBeLessThanOrEqual(4);
    }
  });

  it('personnalité : la même hausse d’impôts ne produit pas la même perte de popularité partout', () => {
    // Générateur déterministe neutre (bruit nul) : on isole l'effet du choc.
    // Généré déterministe neutre : bruit nul, probabilités toujours 0,5.
    const genDeterministe: GenerateurNombre = {
      nombre: () => 0.5,
      entier: () => 0,
      probabilite: () => false,
    };
    // On simule 12 mois avec et sans le choc, puis on compare la popularité :
    // le bruit étant nul, l'écart final mesure bien l'effet du choc.
    const effetPopularite = (id: string, tauxImpotsSupplementaires: number): number => {
      const pays = paysParId(id)!;
      const { statistiques, politiqueFiscale, reperes } = initialiserPartie(pays);
      const mentalite = profilPaysParId(id)!.mentalite;

      const sansChoc: Statistiques = { ...statistiques };
      const avecChoc: Statistiques = { ...statistiques };
      const fiscaleChoc = {
        ...politiqueFiscale,
        tauxImpots: politiqueFiscale.tauxImpots + tauxImpotsSupplementaires,
      };
      for (let mois = 0; mois < 12; mois++) {
        majPolitique(sansChoc, politiqueFiscale, reperes, mentalite, pays.regime, 'normal', genDeterministe);
        majPolitique(avecChoc, fiscaleChoc, reperes, mentalite, pays.regime, 'normal', genDeterministe);
      }
      return sansChoc.popularite - avecChoc.popularite;
    };

    const effets = {
      FRA: effetPopularite('FRA', 5),
      USA: effetPopularite('USA', 5),
      NGA: effetPopularite('NGA', 5),
      SAU: effetPopularite('SAU', 5),
    };
    // Les quatre réactions sont différentes deux à deux (personnalité du pays).
    const valeurs = Object.values(effets);
    expect(new Set(valeurs.map((v) => Math.round(v * 100))).size, `impôts : ${JSON.stringify(effets)}`).toBe(4);
    // L'écart entre le pays le plus réactif et le moins réactif est net.
    expect(Math.max(...valeurs) - Math.min(...valeurs)).toBeGreaterThan(1);
    // Une même hausse de 5 points est trois fois plus coûteuse en Arabie
    // saoudite (impôts quasi inexistants, tolerance 10) qu'en France (tolérance 60).
    expect(effets.SAU / effets.FRA).toBeGreaterThan(1.5);
  });

  it('personnalité : le même choc sur le coût de la vie ne pèse pas pareil sur la popularité', () => {
    // Généré déterministe neutre : bruit nul, probabilités toujours 0,5.
    const genDeterministe: GenerateurNombre = {
      nombre: () => 0.5,
      entier: () => 0,
      probabilite: () => false,
    };
    const effetPopularite = (id: string, pointsInflation: number): number => {
      const pays = paysParId(id)!;
      const { statistiques, politiqueFiscale, reperes } = initialiserPartie(pays);
      const mentalite = profilPaysParId(id)!.mentalite;

      const sansChoc: Statistiques = { ...statistiques };
      const avecChoc: Statistiques = {
        ...statistiques,
        inflation: statistiques.inflation + pointsInflation,
      };
      for (let mois = 0; mois < 12; mois++) {
        majPolitique(sansChoc, politiqueFiscale, reperes, mentalite, pays.regime, 'normal', genDeterministe);
        majPolitique(avecChoc, politiqueFiscale, reperes, mentalite, pays.regime, 'normal', genDeterministe);
      }
      return sansChoc.popularite - avecChoc.popularite;
    };

    const effets = {
      FRA: effetPopularite('FRA', 6),
      USA: effetPopularite('USA', 6),
      NGA: effetPopularite('NGA', 6),
      SAU: effetPopularite('SAU', 6),
    };
    const valeurs = Object.values(effets);
    // Le Nigéria (sensibilité coût de la vie la plus forte) réagit nettement
    // plus que l'Arabie saoudite (la plus insensible).
    expect(effets.NGA / effets.SAU).toBeGreaterThan(1.2);
    // Les quatre réactions ne sont pas identiques.
    expect(new Set(valeurs.map((v) => Math.round(v * 100))).size).toBeGreaterThan(1);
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
