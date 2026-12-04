import { describe, expect, it } from 'vitest';
import { PAYS, paysParId } from '../../data/countries';
import { profilPaysParId } from '../../data/profils';
import { tauxEffectif, tauxInteretAnnuel } from '../economy';
import { majPolitique } from '../politics';
import { initialiserPartie, nextTurn } from '../simulation';
import type { GameState, Statistiques } from '../types';
import type { GenerateurNombre } from '../random';
import { etatPour } from './helpers';

const MOIS = 120; // 10 ans

/** Générateur déterministe neutre : bruit nul, pour isoler les effets. */
const genDeterministe: GenerateurNombre = {
  nombre: () => 0.5,
  entier: () => 0,
  probabilite: () => false,
};

/** Simule `mois` mois sans aucune action et renvoie l'état final. */
function simuler(id: string, mois = MOIS): GameState {
  let etat = etatPour(id);
  for (let i = 0; i < mois; i++) etat = nextTurn(etat).etat;
  return etat;
}

describe('Étape 03C — Fondations du réalisme', () => {
  describe('1. Popularité : lune de miel et usure du pouvoir (pas de popularité figée)', () => {
    it('démarre avec un effet « lune de miel » (popularité > 50 au début du mandat)', () => {
      for (const pays of PAYS) {
        const { statistiques } = initialiserPartie(pays);
        expect(
          statistiques.popularite,
          `popularité de départ de ${pays.nom.fr}`,
        ).toBeGreaterThan(50);
      }
    });

    it("ne reste pas figée à 50 pendant 10 ans : l'usure du pouvoir fait baisser la popularité", () => {
      // Pays concernés par le bug : popularité restée exactement à 50 pendant 10 ans.
      for (const id of ['FRA', 'USA', 'CHN', 'DEU', 'JPN', 'IND', 'BRA', 'SAU']) {
        const final = simuler(id);
        // La popularité a baissé (usure progressive) mais reste plausible.
        expect(
          final.statistiques.popularite,
          `popularité de ${id} après 10 ans sans action`,
        ).toBeLessThan(50);
        expect(
          final.statistiques.popularite,
          `popularité de ${id} après 10 ans sans action`,
        ).toBeGreaterThan(35);
      }
    });

    it("l'usure est légère et progressive : popularité finale entre 40 et 50 pour un pays moyen", () => {
      // La popularité converge vers la cible (50 − usure) : usure légère sur 10 ans.
      const final = simuler('DEU');
      expect(final.statistiques.popularite).toBeGreaterThanOrEqual(40);
      expect(final.statistiques.popularite).toBeLessThan(50);
      // Pas de chute brutale : la variation mensuelle reste faible.
      let etat = etatPour('DEU');
      for (let i = 0; i < MOIS; i++) {
        const avant = etat.statistiques.popularite;
        etat = nextTurn(etat).etat;
        expect(Math.abs(etat.statistiques.popularite - avant)).toBeLessThanOrEqual(1);
      }
    });
  });

  describe('2. Stabilité et contestation séparées (variable « tensions sociales »)', () => {
    it("la stabilité ne s'effondre plus sous le poids du chômage et de la contestation", () => {
      // Avant : ZAF 16, ARG 28, FRA 33 après 10 ans. La stabilité mesure la
      // solidité du régime : elle doit rester proche de son niveau de départ.
      for (const id of ['ZAF', 'ARG', 'FRA']) {
        const depart = etatPour(id).statistiques.stabilite;
        const final = simuler(id);
        // La stabilité garde la solidité du régime : elle reste proche de son
        // niveau de départ (seule la baisse de popularité l'use légèrement).
        expect(
          final.statistiques.stabilite,
          `stabilité de ${id} après 10 ans`,
        ).toBeGreaterThanOrEqual(depart - 8);
        expect(
          final.statistiques.stabilite,
          `stabilité de ${id} après 10 ans`,
        ).toBeGreaterThan(28);
      }
    });

    it("les tensions sociales captent la contestation : hautes là où l'on manifeste, basses ailleurs", () => {
      const final = simuler('FRA');
      const saou = simuler('SAU');
      // La France (culture de contestation 90) a des tensions élevées.
      expect(final.statistiques.tensions, 'tensions de la France').toBeGreaterThan(50);
      // L'Arabie saoudite (culture de contestation 5) a des tensions très basses.
      expect(saou.statistiques.tensions, "tensions de l'Arabie saoudite").toBeLessThan(25);
      // Séparation nette : la France manifeste beaucoup sans que sa stabilité
      // soit au bord de l'effondrement.
      expect(final.statistiques.tensions).toBeGreaterThan(final.statistiques.stabilite - 20);
      expect(saou.statistiques.stabilite).toBeGreaterThan(saou.statistiques.tensions);
    });

    it("les tensions réagissent au chômage et à l'inflation (pays sensibles)", () => {
      // Le chômage au-dessus du structurel fait monter les tensions : Afrique
      // du Sud (32,5 % de chômage) plus tendue qu'un pays calme.
      const Afrique = simuler('ZAF');
      const calme = simuler('JPN');
      expect(Afrique.statistiques.tensions).toBeGreaterThan(calme.statistiques.tensions);
      // Toutes les valeurs restent dans les bornes.
      for (const pays of PAYS) {
        const final = simuler(pays.id, 24);
        expect(final.statistiques.tensions).toBeGreaterThanOrEqual(0);
        expect(final.statistiques.tensions).toBeLessThanOrEqual(100);
      }
    });
  });

  describe('3. Déficits et dette réalistes (solde budgétaire réel comme point de départ)', () => {
    it('chaque pays démarre avec son solde budgétaire réel (FMI)', () => {
      for (const pays of PAYS) {
        const profil = profilPaysParId(pays.id)!;
        const economie = profil.economie_structurelle;
        const soldeReel = economie.solde_budget_pourcent_pib;
        const { politiqueFiscale } = initialiserPartie(pays);
        // Recettes et intérêts comme le moteur : taux collectable × corruption,
        // intérêts sur la dette de départ selon la tolérance des marchés.
        const recettesPourcent =
          tauxEffectif(politiqueFiscale.tauxImpots, economie) * (1 - pays.corruption / 200);
        const tauxInteret = tauxInteretAnnuel(pays.dette_pourcent_pib, economie.tolerance_dette_marches);
        const interetsPourcent = (pays.dette_pourcent_pib * tauxInteret) / 100;
        const depensesPourcent = politiqueFiscale.depensesPubliquesPourcentPib;
        // Solde = recettes − (dépenses + intérêts) : il doit coller au solde réel.
        const soldeDepart = recettesPourcent - depensesPourcent - interetsPourcent;
        expect(
          Math.abs(soldeDepart - soldeReel),
          `solde de départ de ${pays.id} trop éloigné du solde réel FMI`,
        ).toBeLessThan(0.5);
      }
    });

    it("l'Inde et la Chine gardent une dette stable ou en hausse (pas de chute irréaliste)", () => {
      const avantIND = etatPour('IND').statistiques.dette / etatPour('IND').statistiques.pib;
      const avantCHN = etatPour('CHN').statistiques.dette / etatPour('CHN').statistiques.pib;
      const apresIND = simuler('IND').statistiques;
      const apresCHN = simuler('CHN').statistiques;
      // Avant : Inde 82 → 53, Chine 78 → 59 (chute irréaliste). Désormais stable ou en hausse.
      expect(apresIND.dette / apresIND.pib).toBeGreaterThanOrEqual(avantIND - 0.05);
      expect(apresCHN.dette / apresCHN.pib).toBeGreaterThanOrEqual(avantCHN - 0.05);
    });

    it("l'Argentine ne voit pas sa dette exploser (excédent budgétaire depuis 2024)", () => {
      const avant = etatPour('ARG').statistiques.dette / etatPour('ARG').statistiques.pib;
      const apres = simuler('ARG').statistiques;
      // Avant : 85 → 108. Désormais stable (excédent réel de départ).
      expect(apres.dette / apres.pib).toBeLessThanOrEqual(avant + 0.1);
    });

    it('les dettes de départ correspondent aux données réelles 2025', () => {
      const attendues: Record<string, number> = {
        MDG: 50, FRA: 113, USA: 123, CHN: 96, RUS: 23, BRA: 91, NGA: 36,
        IND: 81, DEU: 64, JPN: 236, ZAF: 76, MAR: 67, EGY: 86, SAU: 30, ARG: 79,
      };
      for (const pays of PAYS) {
        expect(pays.dette_pourcent_pib, `dette de départ de ${pays.id}`).toBe(attendues[pays.id]);
      }
    });
  });

  describe("4. Réaction aux impôts : l'Arabie saoudite réagit nettement plus fort que tous les autres", () => {
    it("l'Arabie saoudite réagit plus fort que chacun des 15 pays à une même hausse d'impôts", () => {
      // Effet sur la popularité d'une hausse de 5 points d'impôts sur 12 mois.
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
          majPolitique(sansChoc, politiqueFiscale, reperes, mentalite, pays.regime, 'normal', genDeterministe, mois);
          majPolitique(avecChoc, fiscaleChoc, reperes, mentalite, pays.regime, 'normal', genDeterministe, mois);
        }
        return sansChoc.popularite - avecChoc.popularite;
      };

      const effets: Record<string, number> = {};
      for (const pays of PAYS) {
        effets[pays.id] = effetPopularite(pays.id, 5);
      }
      const saou = effets.SAU;
      // SAU réagit plus fort que TOUS les autres pays.
      for (const [id, effet] of Object.entries(effets)) {
        if (id === 'SAU') continue;
        expect(
          saou,
          `Arabie saoudite (${saou.toFixed(2)}) ne réagit pas plus fort que ${id} (${effet.toFixed(2)})`,
        ).toBeGreaterThan(effet);
      }
      // Et nettement plus fort que le second (écart visible).
      const second = Math.max(...Object.values(effets).filter((v) => v !== saou));
      expect(saou - second).toBeGreaterThan(0.5);
      // La tolérance aux impôts de l'Arabie saoudite est bien la plus faible.
      const tolerances = PAYS.map((p) => profilPaysParId(p.id)!.mentalite.tolerance_impots);
      expect(Math.min(...tolerances)).toBe(profilPaysParId('SAU')!.mentalite.tolerance_impots);
    });
  });
});
