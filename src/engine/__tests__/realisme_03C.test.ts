import { describe, expect, it } from 'vitest';
import { PAYS, paysParId } from '../../data/countries';
import { profilPaysParId } from '../../data/profils';
import { tauxEffectif, tauxInteretAnnuel } from '../economy';
import { majPolitique } from '../politics';
import { initialiserPartie, nextTurn, programmerEffet } from '../simulation';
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
      const avant = etatPour('ARG').statistiques.dette / etatPour('ARG').statistiques.pibNominal;
      const apres = simuler('ARG').statistiques;
      // Avant : 85 → 108. Désormais stable (excédent réel de départ, ratio
      // dette/PIB NOMINAL maintenu stable par le refinancement indexé).
      expect(apres.dette / apres.pibNominal).toBeLessThanOrEqual(avant + 0.1);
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
          majPolitique(sansChoc, politiqueFiscale, reperes, mentalite, pays.regime, 'normal', genDeterministe, mois, profilPaysParId(id)!.systeme_politique.type);
          majPolitique(avecChoc, fiscaleChoc, reperes, mentalite, pays.regime, 'normal', genDeterministe, mois, profilPaysParId(id)!.systeme_politique.type);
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

  describe('5. PIB nominal : dette, recettes et ratios (étape 03C)', () => {
      it("le PIB nominal est supérieur au PIB réel quand l'inflation est positive", () => {
      const { statistiques } = initialiserPartie(paysParId('FRA')!);
      expect(statistiques.pibNominal).toBeGreaterThanOrEqual(statistiques.pib);
    });

    it("avec ses déficits réels, la dette de l'Inde reste à peu près stable sur 10 ans", () => {
      // Test demandé : l'Inde a un déficit réel ; avec le PIB nominal (croissance
      // réelle + inflation), la dette en % du PIB reste stable, comme dans les
      // projections du FMI (pas de chute irréaliste).
      const depart = etatPour('IND').statistiques;
      const avant = (depart.dette / depart.pibNominal) * 100;
      const final = simuler('IND').statistiques;
      const apres = (final.dette / final.pibNominal) * 100;
      // Le ratio de la dette reste stable (variation limitée, pas de chute).
      expect(Math.abs(apres - avant), `dette de l'Inde en % du PIB nominal`).toBeLessThanOrEqual(8);
      expect(apres, "dette de l'Inde après 10 ans").toBeGreaterThanOrEqual(avant - 8);
    });
  });

  describe('6. Usure progressive du pouvoir (Afrique du Sud)', () => {
    it("la popularité de l'Afrique du Sud ne chute pas brutalement (56 → 45 en 6 mois)", () => {
      // Test demandé : avant, la popularité ZAF chutait de 56 à 45 en 6 mois
      // (−11 points) sans action. L'usure doit rester progressive.
      const depart = etatPour('ZAF').statistiques.popularite;
      let etat = etatPour('ZAF');
      for (let i = 0; i < 6; i++) {
        const avant = etat.statistiques.popularite;
        etat = nextTurn(etat).etat;
        // Variation mensuelle limitée : pas de chute brutale.
        expect(Math.abs(etat.statistiques.popularite - avant), 'variation mensuelle ZAF').toBeLessThanOrEqual(1.5);
      }
      // En 6 mois sans action, la chute reste modérée (pas −11 points).
      expect(etat.statistiques.popularite, 'popularité ZAF après 6 mois').toBeGreaterThan(depart - 8);
    });
  });

  describe("7. Capacité de l'État et effets différés", () => {
    it("la capacité faible de l'État réduit l'efficacité des dépenses", () => {
      // Un pays à capacité faible (MDG, 25) voit l'effet des dépenses atténué
      // par rapport à un pays à capacité forte (DEU, 90) pour une même hausse.
      const effet = (id: string, hausseDepenses: number): number => {
        const etat = etatPour(id);
        const avec = nextTurn({ ...etat, politiqueFiscale: { ...etat.politiqueFiscale, depensesPubliquesPourcentPib: etat.politiqueFiscale.depensesPubliquesPourcentPib + hausseDepenses } });
        return avec.etat.statistiques.sante - etat.statistiques.sante;
      };
      // La capacité faible ne doit pas amplifier l'effet des dépenses.
      expect(effet('MDG', 5)).toBeLessThan(effet('DEU', 5));
    });

    it('un effet différé ne se produit que lorsque son délai est écoulé', () => {
      const etat = etatPour('FRA');
      // Un effet à 12 mois ne doit pas être appliqué au tour 0 : la santé ne
      // saute pas de +10 (la convergence normale est tiny).
      const programme = programmerEffet(etat, 'sante', 10, 12);
      let courant = programme;
      courant = nextTurn(courant).etat;
      expect(courant.statistiques.sante, 'sante au tour 0').toBeLessThan(etat.statistiques.sante + 2);
      // Après 12 tours : l'effet se produit (sante +10).
      for (let i = 0; i < 11; i++) courant = nextTurn(courant).etat;
      const apres = nextTurn(courant).etat;
      expect(apres.statistiques.sante).toBeGreaterThan(etat.statistiques.sante + 5);
    });
  });

  describe('8. Séparation difficulté du pays et niveau de jeu', () => {
    it("le niveau de jeu aide ou durcit les variations sans changer la difficulté", () => {
      const id = 'FRA';
      // Différence de difficulté est fixe : le pays garde sa difficulté.
      expect(etatPour(id).difficulte).toBe(paysParId(id)!.difficulte);
      // Le niveau de jeu aide (découverte) ou durcit (impitoyable) la variation.
      let aide = etatPour(id, { niveauDeJeu: 'decouverte' });
      let durci = etatPour(id, { niveauDeJeu: 'impitoyable' });
      // Après un tour de chute, le niveau « découverte » chute moins que « impitoyable ».
      const aideFin = nextTurn(aide).etat.statistiques.popularite;
      const durciFin = nextTurn(durci).etat.statistiques.popularite;
      expect(aideFin, 'popularité avec niveau découverte').toBeGreaterThan(durciFin);
      // La difficulté reste celle du pays.
      expect(etatPour(id).difficulte).toBe(paysParId(id)!.difficulte);
    });
  });
});
