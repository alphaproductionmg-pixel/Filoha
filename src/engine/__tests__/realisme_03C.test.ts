import { describe, expect, it } from 'vitest';
import { PAYS, paysParId } from '../../data/countries';
import { profilPaysParId } from '../../data/profils';
import { tauxEffectif, tauxInteretAnnuel } from '../economy';
import { majPolitique } from '../politics';
import { initialiserPartie, nextTurn, programmerEffet, appliquerEffetsDifferes } from '../simulation';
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

/** Simule `mois` mois sans aucune action (modifications appliquées à l'état initial). */
function simuler(id: string, mois = MOIS, modifications: Partial<GameState> = {}): GameState {
  let etat = etatPour(id, modifications);
  for (let i = 0; i < mois; i++) etat = nextTurn(etat).etat;
  return etat;
}

/** Applique une modification des dépenses publiques (en points de % du PIB). */
function avecDepenses(id: string, decalage: number): Partial<GameState> {
  const base = etatPour(id).politiqueFiscale;
  return {
    politiqueFiscale: { ...base, depensesPubliquesPourcentPib: base.depensesPubliquesPourcentPib + decalage },
  };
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

    it("sans action, la dette de l'Inde évolue et son ratio reste plausible sur 10 ans", () => {
      // Test demandé : l'Inde a une situation budgétaire ; avec la nouvelle
      // règle (déficit → dette, excédent → remboursement), la dette évolue et
      // le ratio dette / PIB nominal reste dans une fourchette plausible.
      // L'Inde a un solde budgétaire positif (excédent) : la dette baisse et
      // le ratio est « grignoté » par la croissance du PIB nominal au dénominateur.
      const depart = etatPour('IND').statistiques;
      const avant = (depart.dette / depart.pibNominal) * 100;
      const final = simuler('IND').statistiques;
      const apres = (final.dette / final.pibNominal) * 100;
      // La dette a évolué (pas figée) et reste dans une fourchette plausible.
      expect(final.dette, "dette de l'Inde après 10 ans").not.toBe(depart.dette);
      expect(apres, "dette de l'Inde en % du PIB nominal").toBeGreaterThan(5);
      expect(apres, "dette de l'Inde en % du PIB nominal").toBeLessThan(avant + 20);
      // L'excédent budgétaire de l'Inde réduit la dette : le ratio baisse.
      expect(apres, "dette de l'Inde en % du PIB nominal").toBeLessThan(avant);
    });

    it("+15 pts de dépenses pendant 10 ans, le ratio de l'Inde est nettement en hausse", () => {
      // Test demandé (b) : une hausse durable des dépenses creuse le déficit,
      // la dette s'accumule et le ratio dette / PIB nominal augmente nettement.
      const avant = (etatPour('IND').statistiques.dette / etatPour('IND').statistiques.pibNominal) * 100;
      const apres = simuler('IND', MOIS, avecDepenses('IND', 15)).statistiques;
      const ratioApres = (apres.dette / apres.pibNominal) * 100;
      expect(ratioApres, "ratio dette après +15 pts de dépenses").toBeGreaterThan(avant + 10);
    });

    it("un excédent budgétaire durable fait baisser le ratio de la dette", () => {
      // Test demandé (c) : un excédent budgétaire rembourse la dette, le ratio
      // dette / PIB nominal diminue.
      const avant = (etatPour('FRA').statistiques.dette / etatPour('FRA').statistiques.pibNominal) * 100;
      // Réduire les dépenses de 10 pts simule un excédent durable.
      const apres = simuler('FRA', MOIS, avecDepenses('FRA', -10)).statistiques;
      const ratioApres = (apres.dette / apres.pibNominal) * 100;
      expect(ratioApres, "ratio dette après excédent").toBeLessThan(avant);
    });

    it("pour les 15 pays sans action, la dette et son ratio restent dans des fourchettes plausibles", () => {
      // Test demandé (d) : la dette ne reste pas figée par un refinancement
      // artificiel ; le ratio dette / PIB nominal évolue et reste plausible.
      // (Certains pays à excédent constant gardent une dette brute stable, mais
      // le ratio est toujours « grignoté » par la croissance du PIB nominal.)
      for (const p of PAYS) {
        const depart = etatPour(p.id).statistiques;
        const final = simuler(p.id).statistiques;
        const avant = (depart.dette / depart.pibNominal) * 100;
        const apres = (final.dette / final.pibNominal) * 100;
        expect(final.dette, `dette ${p.id}`).toBeGreaterThanOrEqual(0);
        expect(apres, `ratio ${p.id}`).toBeGreaterThan(-5);
        expect(apres, `ratio ${p.id}`).toBeLessThan(300);
        // Le ratio reste dans une fourchette plausible : positif, pas de dette
        // explosive (le PIB nominal au dénominateur peut faire baisser le ratio
        // naturellement pour les pays à croissance nominale forte).
        expect(apres, `ratio ${p.id}`).toBeGreaterThan(0);
        expect(apres, `ratio ${p.id}`).toBeLessThan(avant + 100);
      }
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

    it("l'échéance d'un effet différé est absolue (tour courant + délai)", () => {
      // Bug corrigé : l'échéance est stockée comme tour actuel + délai, pas un
      // délai relatif comparé au tour absolu. Vérifions que l'échéance est bien
      // tour + délai.
      const etat = etatPour('FRA');
      const programme = programmerEffet(etat, 'sante', 10, 3);
      const effet = programme.effetsDifferes[0];
      // L'échéance absolue doit être le tour actuel (0) + le délai (3).
      expect(effet.echeanceMois, "échéance absolue du effet").toBe(etat.tour + 3);
    });

    it("appliquerEffetsDifferes ne modifie pas l'état fourni", () => {
      // Bug corrigé : appliquerEffetsDifferes doit créer de nouveaux objets et
      // ne pas muter l'état ni la liste passée en entrée.
      const etat = etatPour('FRA');
      const programme = programmerEffet(etat, 'sante', 10, 0); // délai 0 : applicable au tour suivant
      const statsAvant = programme.statistiques.sante;
      const effetsAvant = programme.effetsDifferes.length;
      // Appliquer sur une copie de l'état : l'état initial ne doit pas changer.
      const copie = { ...programme, statistiques: { ...programme.statistiques }, effetsDifferes: [...programme.effetsDifferes] };
      const { restants } = appliquerEffetsDifferes(copie.statistiques, copie.effetsDifferes, copie.tour + 1);
      // L'état original n'est pas modifié : santé identique, liste non vide.
      expect(programme.statistiques.sante, "santé de l'état original").toBe(statsAvant);
      expect(programme.effetsDifferes.length, "liste originale des effets").toBe(effetsAvant);
      // L'effet a été appliqué (liste des restants réduite) dans la copie.
      expect(restants.length, "effet appliqué dans la copie").toBeLessThan(effetsAvant);
    });

    it("les identifiants des effets différés sont déterministes (pas de Math.random)", () => {
      // Bug corrigé : l'id est tour + compteur, pas Math.random. Les ids d'une
      // même liste sont uniques et la reproductibilité est garantie.
      const etat = etatPour('FRA');
      const e1 = programmerEffet(etat, 'sante', 10, 1);
      const e2 = programmerEffet(e1, 'education', 5, 1);
      // Dans la liste cumulée de e2, les deux effets ont des ids distincts.
      const ids = e2.effetsDifferes.map((e) => e.id);
      expect(new Set(ids).size, "ids uniques").toBe(ids.length);
      // Déterminisme : refaire la même chose produit les mêmes ids.
      const ref = etatPour('FRA');
      const r1 = programmerEffet(ref, 'sante', 10, 1);
      expect(r1.effetsDifferes[0].id, "id reproductible").toBe(e1.effetsDifferes[0].id);
      const r2 = programmerEffet(r1, 'education', 5, 1);
      expect(r2.effetsDifferes[1].id, "id reproductible 2").toBe(e2.effetsDifferes[1].id);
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
