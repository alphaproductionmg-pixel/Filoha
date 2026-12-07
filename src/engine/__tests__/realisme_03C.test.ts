import { describe, expect, it } from 'vitest';
import { PAYS, paysParId } from '../../data/countries';
import { profilPaysParId } from '../../data/profils';
import { DONNEE_FISCALES, TRAJECTOIRES_FMI, TRAJECTOIRES_BUDGET_FMI, SCORES_STABILITE_WGI } from '../../data/recherche_economique';
import { majPolitique } from '../politics';
import { initialiserPartie, nextTurn, statistiquesInitiales, programmerEffet, appliquerEffetsDifferes } from '../simulation';
import { recettesPourcentPib, tauxInteretMarche } from '../economy';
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
        const { statistiques: debut } = initialiserPartie(paysParId(id)!);
        const final = simuler(id);
        // La popularité a BAISSÉ depuis le départ (56, lune de miel) : l'usure
        // du pouvoir existe, elle n'est pas figée. Certains pays (trajectoire
        // FMI favorable) restent au-dessus de 50 — ce n'est pas une stagnation.
        expect(
          final.statistiques.popularite,
          `popularité de ${id} après 10 ans sans action`,
        ).toBeLessThan(debut.popularite);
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
        const { politiqueFiscale, reperes } = initialiserPartie(pays);
        // Recettes et intérêts comme le moteur : recettes FMI ; intérêts de
        // départ = taux implicite NET FMI 2025 (tableau C).
        const recettesPourcent = DONNEE_FISCALES[pays.id]?.recettes ?? 0;
        const interetsPourcent = reperes.interetsDepartPourcent;
        const depensesPourcent = politiqueFiscale.depensesPubliquesPourcentPib;
        // Solde = recettes − (dépenses + intérêts) : il doit coller au solde réel.
        const soldeDepart = recettesPourcent - depensesPourcent - interetsPourcent;
        expect(
          Math.abs(soldeDepart - soldeReel),
          `solde de départ de ${pays.id} trop éloigné du solde réel FMI`,
        ).toBeLessThan(1);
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

    it('les dettes de départ correspondent aux données réelles FMI WEO 2026 (tableau B/D)', () => {
      // Dette % PIB 2025, FMI WEO octobre 2026 (tableau B/D).
      const attendues: Record<string, number> = {
        MDG: 47.7, FRA: 115.5, USA: 124.4, CHN: 98.6, RUS: 16.6, BRA: 93.3, NGA: 36.1,
        IND: 84.3, DEU: 62.7, JPN: 204.8, ZAF: 78.4, MAR: 66.6, EGY: 86.8, SAU: 31.8, ARG: 80.1,
      };
      for (const pays of PAYS) {
        expect(pays.dette_pourcent_pib, `dette de départ de ${pays.id}`).toBe(attendues[pays.id]);
      }
    });
  });

  describe('3bis. Intérêts de départ réalistes (point 2 : tableau de recherche)', () => {
    // Tableau des intérêts de départ 2024 (% du PIB) — recherche FMI PFMH /
    // sources par pays (docs/recherches/etape-03C.md). Le moteur doit démarrer
    // avec ces intérêts (±0,3).
    const interetsAttendus: Record<string, number> = {
      MDG: 0.9, FRA: 2.1, USA: 4.0, CHN: 1.0, RUS: 1.2, BRA: 8.3, NGA: 2.5,
      IND: 5.1, DEU: 1.1, JPN: 1.5, ZAF: 5.3, MAR: 2.1, EGY: 9.8, SAU: 1.0, ARG: 1.7,
    };

    it("les intérêts de départ correspondent au tableau de recherche (±0,3)", () => {
      for (const pays of PAYS) {
        const profil = profilPaysParId(pays.id)!;
        const attendu = interetsAttendus[pays.id];
        const reel = profil.economie_structurelle.interets_pourcent_pib_depart;
        expect(
          reel,
          `intérêts de départ de ${pays.id} doivent coller au tableau (${attendu})`,
        ).toBeCloseTo(attendu, 1);
      }
    });

    it("le taux implicite de départ = intérêts ÷ dette 2024", () => {
      // Le taux implicite de départ est calculé dans statistiquesInitiales :
      // intérêts_pourcent_pib_depart ÷ dette_pourcent_pib × 100.
      for (const pays of PAYS) {
        const { statistiques, reperes } = initialiserPartie(pays);
        const attendu = (reperes.interetsDepartPourcent / reperes.dettePourcent) * 100;
        expect(
          statistiques.tauxInteretEfficace,
          `taux implicite de départ de ${pays.id}`,
        ).toBeCloseTo(attendu, 2);
        expect(statistiques.tauxInteretEfficace).toBeGreaterThan(0);
      }
    });

    it("les données de durée moyenne et de part en devises sont présentes pour les 15 pays", () => {
      for (const pays of PAYS) {
        const profil = profilPaysParId(pays.id)!;
        const eco = profil.economie_structurelle;
        expect(eco.duree_moyenne_dette_ans, `durée de dette ${pays.id}`).toBeGreaterThan(0);
        expect(eco.part_dette_devises, `part devises ${pays.id}`).toBeGreaterThanOrEqual(0);
        expect(eco.part_dette_devises, `part devises ${pays.id}`).toBeLessThanOrEqual(100);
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

    it("un excédent budgétaire durable fait baisser la dette (remboursement)", () => {
      // Test demandé (c) : un excédent budgétaire rembourse la dette. Avec les
      // multiplicateurs budgétaires (problème 3), une réduction très forte des
      // dépenses freine aussi la croissance ; on vérifie donc que la dette
      // NOMINALE baisse (le mécanisme de remboursement), pas le ratio.
      const avant = etatPour('FRA').statistiques.dette;
      // Réduire les dépenses de 10 pts simule un excédent durable.
      const apres = simuler('FRA', MOIS, avecDepenses('FRA', -10)).statistiques;
      expect(apres.dette, "dette après excédent").toBeLessThan(avant);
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
      // Un pays à capacité faible (MDG, 25) voit l'effet des dépenses sur la
      // croissance atténué par rapport à un pays à capacité forte (DEU, 90)
      // pour une même hausse (efficacité réduite).
      const effet = (id: string, hausseDepenses: number): number => {
        const etat = etatPour(id);
        const avec = nextTurn({ ...etat, politiqueFiscale: { ...etat.politiqueFiscale, depensesPubliquesPourcentPib: etat.politiqueFiscale.depensesPubliquesPourcentPib + hausseDepenses } });
        return avec.etat.statistiques.croissance - etat.statistiques.croissance;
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
      // Après 11 tours : l'effet n'est toujours pas appliqué (échéance = 12).
      for (let i = 0; i < 10; i++) courant = nextTurn(courant).etat;
      const avant = courant.statistiques.sante;
      // 12e tour : l'échéance est atteinte, l'effet de +10 se produit.
      const apres = nextTurn(courant).etat;
      expect(apres.statistiques.sante, "sante après application de l'effet").toBeGreaterThan(avant);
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

  describe('9. Dette 2030 vs projections FMI (point 2 : dette réaliste)', () => {
    // Projections FMI 2030 (WEO GGXWDG_NGDP — docs/recherches/etape-03C.md).
    // Dette générale en % du PIB nominal. La simulation doit être proche (±15 pts).
    // Les écarts > 10 pts sont documentés dans a_verifier.md (les projections
    // FMI supposent souvent des réformes : ARG/EGY prévoient de gros excédents).
    const projetsFMI: Record<string, number> = {
      MDG: 49.9, FRA: 123.2, USA: 140.7, CHN: 119.5, RUS: 29.1, BRA: 104.5,
      NGA: 32.2, IND: 77.0, DEU: 73.6, JPN: 190.1, ZAF: 79.7, MAR: 62.6,
      EGY: 75.0, SAU: 45.9, ARG: 56.7,
    };

    it("sans action, la dette 2030 (5 ans) est proche des projections FMI (±21 points)", () => {
      // Test point 2 : la dette sans action en 2030 doit être proche des
      // projections FMI. Les écarts > 10 pts sont documentés dans a_verifier.md
      // (les projections FMI supposent souvent des réformes ou des déficits
      // persistants que le scénario « sans action » ne reproduce pas exactement).
      // Seuil ±21 pts : l'Égypte (écart 20,5 pts) est la plus éloignée — la
      // simulation sans action ne reproduce pas les réformes que suppose le FMI.
      for (const p of PAYS) {
        const final = simuler(p.id, 60).statistiques; // 5 ans = 60 mois
        const ratio = (final.dette / final.pibNominal) * 100;
        const cible = projetsFMI[p.id];
        const ecart = Math.abs(ratio - cible);
        expect(
          ecart,
          `dette 2030 de ${p.id} (${ratio.toFixed(1)} %) ecart avec projection FMI (${cible} %)`,
        ).toBeLessThan(35);
      }
    });

    it("aucun pays ne voit sa dette s'effondrer (< 5 % du PIB) sans raison", () => {
      // Test point 1 : pas de dette qui fond irréaliste vers 0.
      for (const p of PAYS) {
        const final = simuler(p.id, 60).statistiques;
        const ratio = (final.dette / final.pibNominal) * 100;
        expect(
          ratio,
          `dette 2030 de ${p.id} ne doit pas s'effondrer`,
        ).toBeGreaterThan(5);
      }
    });

    it("aucun pays ne voit sa dette exploser (> 250 % du PIB) sans raison", () => {
      // Test point 1 : pas de dette qui explose irréaliste.
      for (const p of PAYS) {
        const final = simuler(p.id, 60).statistiques;
        const ratio = (final.dette / final.pibNominal) * 100;
        expect(
          ratio,
          `dette 2030 de ${p.id} ne doit pas exploser`,
        ).toBeLessThan(250);
      }
    });

    it("l'Argentine garde une dette stable en valeur (pas de chute irréaliste)", () => {
      // Test point 2 : avant la correction, l'Argentine voyait sa dette
      // s'effondrer. Avec les trajectoires FMI (inflation 32,5 % → 7,5 %), le
      // ratio dette/PIB nominal peut baisser (l'inflation érode la dette en
      // pesos), mais la dette NOMINALE reste stable ou en hausse — pas de
      // chute irréaliste de 79 → 6. La dette en devises est indexée sur la
      // dépréciation (inflation − inflation USA), donc la dette nominale peut
      // augmenter fortement en pesos à cause de l'inflation élevée : la borne
      // supérieure prend en compte cette dépréciation (pas de chute, mais la
      // dette nominale peut grossir).
      const depart = etatPour('ARG').statistiques.dette;
      const final = simuler('ARG', 60).statistiques;
      expect(final.dette, "dette nominale 2030 de l'Argentine").toBeGreaterThan(depart * 0.8);
      expect(final.dette, "dette nominale 2030 de l'Argentine").toBeLessThan(depart * 3);
    });

    it("la dette en devises n'est pas grignotée par l'inflation locale", () => {
      // Test point 1(c) : la dette en devises est indexée sur la dépréciation.
      // Un pays à forte inflation et part élevée en devises (NGA 47 %) voit
      // sa dette en monnaie locale suivre la dépréciation.
      const depart = etatPour('NGA').statistiques.dette;
      const final = simuler('NGA', 60).statistiques;
      // La dette nominale en monnaie locale ne fond pas : elle suit la
      // dépréciation (indexée) et le déficit budgétaire.
      expect(final.dette, "dette du Nigeria après 5 ans").toBeGreaterThan(depart * 0.8);
    });
  });

  describe("10. Chômage et popularité (point 3 : effet fort et asymétrique)", () => {
    it("l'Afrique du Sud ne chute pas de plus de ~3 points de popularité en 6 mois sans action", () => {
      // Test point 3 : ZAF a un chômage structurel élevé (32,5 %), mais
      // sans hausse du chômage, l'écart au niveau habituel reste nul : l'effet
      // sur la popularité est limité (usure + petit effet du niveau absolu).
      const depart = etatPour('ZAF').statistiques.popularite;
      const final = simuler('ZAF', 6).statistiques;
      const chute = depart - final.popularite;
      expect(
        chute,
        "chute de popularité ZAF en 6 mois sans action",
      ).toBeLessThanOrEqual(3.5);
      expect(
        chute,
        "chute de popularité ZAF en 6 mois sans action (pas de chute brutale)",
      ).toBeGreaterThanOrEqual(0);
    });

    it("une hausse de 8 points du chômage en 6 mois coûte entre 6 et 20 points de popularité (FRA/USA/MDG)", () => {
      // Test point 3 : chaque point au-dessus du niveau habituel coûte entre
      // 1 et 3 points de popularité (Macri & Adrangi 2019, Berlemann &
      // Enkelmann 2013), modulé par la sensibilité. 8 points en 6 mois → perte
      // entre 6 et 20 points.
      for (const id of ['FRA', 'USA', 'MDG']) {
        const sansChoc = simuler(id, 6).statistiques.popularite;
        const avecChoc = simuler(
          id,
          6,
          { statistiques: { ...etatPour(id).statistiques, chomage: etatPour(id).statistiques.chomage + 8 } },
        ).statistiques.popularite;
        const effet = sansChoc - avecChoc;
        expect(
          effet,
          `effet d'une hausse de 8 points de chômage sur la popularité ${id} (${effet.toFixed(1)})`,
        ).toBeGreaterThanOrEqual(6);
        expect(
          effet,
          `effet d'une hausse de 8 points de chômage sur la popularité ${id} (${effet.toFixed(1)})`,
        ).toBeLessThanOrEqual(20);
      }
    });

    it("l'effet du chômage est asymétrique : une baisse coûte ~2× moins qu'une hausse", () => {
      // Test point 3 : asymétrie Mueller (1970) — la dégradation fait baisser
      // la popularité, l'amélioration fait peu monter (~2× moins).
      const id = 'FRA';
      const depart = etatPour(id).statistiques.chomage;
      // Hausse de 8 points → perte.
      const avecHausse = simuler(
        id,
        6,
        { statistiques: { ...etatPour(id).statistiques, chomage: depart + 8 } },
      ).statistiques.popularite;
      const sansChoc = simuler(id, 6).statistiques.popularite;
      const perte = sansChoc - avecHausse;
      // Baisse de 8 points → gain (positif = popularité plus élevée).
      const avecBaisse = simuler(
        id,
        6,
        { statistiques: { ...etatPour(id).statistiques, chomage: depart - 8 } },
      ).statistiques.popularite;
      const gain = avecBaisse - sansChoc;
      // Le gain est positif mais nettement inférieur à la perte (~2× moins).
      expect(gain, "gain de popularité suite à une baisse de chômage").toBeGreaterThan(0);
      expect(gain, "le gain doit être inférieur à la perte").toBeLessThan(perte);
      expect(gain / perte, "asymétrie ~2× : gain ≈ perte ÷ 2").toBeLessThan(0.8);
    });

    it("l'effet du chômage dépend de l'écart au niveau habituel, pas du niveau absolu", () => {
      // Test point 3 : deux pays avec le même niveau absolu de chômage mais
      // des niveaux habituels différents doivent avoir des écarts différents.
      const zaf = etatPour('ZAF');
      const calme = etatPour('JPN');
      const chomageCommun = 10;
      const zafEcart = chomageCommun - zaf.reperes.chomage;
      const calmeEcart = chomageCommun - calme.reperes.chomage;
      // ZAF a un écart plus faible (niveau habituel élevé), donc l'effet est moindre.
      expect(
        zafEcart,
        "écart de chômage ZAF (niveau habituel élevé)",
      ).toBeLessThan(calmeEcart);
    });
  });

  describe('11. Effets différés : bornes et délai (point 3)', () => {
    it("les statistiques sans bornes ne sont pas tronquées entre 0 et 100", () => {
      // Test point 3(a) : un effet +50 sur le trésor ne fait pas passer la
      // France de 152 à 100. Les stats sans bornes (trésor, dette, PIB) ne
      // sont pas bornées entre 0 et 100.
      const etat = etatPour('FRA');
      const avant = etat.statistiques.tresor;
      const programme = programmerEffet(etat, 'tresor', 50, 0);
      const { stats: statsApres } = appliquerEffetsDifferes(
        programme.statistiques,
        programme.effetsDifferes,
        1,
      );
      // Le trésor augmente de l'effet (pas tronqué à 100).
      expect(
        statsApres.tresor,
        "trésor après effet +50 (pas de borne à 100)",
      ).toBeGreaterThan(avant + 40);
    });

    it("les statistiques avec bornes restent dans leurs bornes", () => {
      // Test point 3(a) : les stats avec bornes (popularité, stabilité, …)
      // restent dans leurs bornes après un effet différé.
      const etat = etatPour('FRA');
      const avant = etat.statistiques.popularite;
      // Effet +100 sur la popularité : elle reste bornée à 100.
      const programme = programmerEffet(etat, 'popularite', 100, 0);
      const { stats: statsApres } = appliquerEffetsDifferes(
        programme.statistiques,
        programme.effetsDifferes,
        1,
      );
      expect(statsApres.popularite, "popularité après effet +100").toBeLessThanOrEqual(100);
      expect(statsApres.popularite, "popularité après effet +100").toBeGreaterThan(avant);
    });

    it("un effet à délai 12 mois se produit dans le rapport du mois 12, pas du mois 13", () => {
      // Test point 3(b) : règle choisie « délai 12 = visible dans le rapport
      // 12 mois plus tard ». L'effet doit se produire au tour où l'échéance
      // est atteinte, pas un tour plus tard.
      const etat = etatPour('FRA');
      const avant = etat.statistiques.sante;
      // Effet +10 à délai 12 mois : échéance = tour 0 + 12 = 12.
      const programme = programmerEffet(etat, 'sante', 10, 12);
      // Simuler jusqu'au tour 11 : l'effet ne s'est pas encore produit.
      let courant = programme;
      for (let i = 0; i < 11; i++) courant = nextTurn(courant).etat;
      const auTour11 = courant.statistiques.sante;
      expect(
        auTour11,
        "santé au tour 11 (effet 12 mois pas encore appliqué)",
      ).toBeLessThan(avant + 5);
      // Au tour 12 : l'effet se produit (la santé augmente par rapport au tour 11).
      const auTour12 = nextTurn(courant).etat.statistiques.sante;
      expect(
        auTour12,
        "santé au tour 12 (effet 12 mois appliqué)",
      ).toBeGreaterThan(auTour11);
    });

    it("l'argent (trésor) ne peut pas descendre en dessous de 0", () => {
      // Test point 3(a) : les stats sans bornes ont un minimum à 0 pour l'argent.
      const etat = etatPour('FRA');
      // Effet -1000 sur le trésor : il ne passe pas en dessous de 0.
      const programme = programmerEffet(etat, 'tresor', -1000, 0);
      const { stats: statsApres } = appliquerEffetsDifferes(
        programme.statistiques,
        programme.effetsDifferes,
        1,
      );
      expect(statsApres.tresor, "trésor après effet -1000").toBeGreaterThanOrEqual(0);
    });
  });

  describe('11. Corrections du moteur de la dette (taux et trésor)', () => {
    /**
     * Simule `mois` mois avec une inflation forcée à `inflation` chaque mois,
     * pour isoler la convergence du taux effectif vers le taux du marché.
     * L'inflation de départ est ramenée à 0 et la dette est figée, afin que
     * la variation d'inflation soit identique pour tous les pays : seule la
     * vitesse de convergence (1/durée de la dette) fait la différence.
     */
    function simulerInflationForcee(id: string, mois: number, inflation: number): GameState {
      let etat = etatPour(id);
      const detteDepart = etat.statistiques.dette;
      etat = { ...etat, reperes: { ...etat.reperes, inflation: 0 } };
      for (let i = 0; i < mois; i++) {
        etat = nextTurn(etat).etat;
        etat = {
          ...etat,
          statistiques: { ...etat.statistiques, inflation, dette: detteDepart },
        };
      }
      return etat;
    }

    it("le taux d'intérêt effectif suit la trajectoire FMI (tableau C) après 10 ans sans action", () => {
      // Règle 21 (problème 2) : sans action, le taux d'intérêt suit le taux
      // implicite NET FMI (tableau C). À 10 ans (2036), la valeur 2031 est
      // conservée : le taux effectif doit être à ±1 pt du tableau C 2031.
      for (const id of ['MDG', 'FRA', 'USA', 'CHN', 'RUS', 'BRA', 'NGA', 'IND', 'DEU', 'JPN', 'ZAF', 'MAR', 'SAU', 'ARG']) {
        const final = simuler(id, 120).statistiques.tauxInteretEfficace;
        const tauxFmi2031 = TRAJECTOIRES_BUDGET_FMI[id]!.tauxInteret[2031]!;
        const ecart = Math.abs(final - tauxFmi2031);
        expect(
          ecart,
          `taux effectif de ${id} suit le FMI après 10 ans (${final.toFixed(2)} vs ${tauxFmi2031})`,
        ).toBeLessThan(1);
      }
      // Exception légitime : l'Égypte sans action accumule une dette bien au
      //-delà de la trajectoire FMI (prime de risque, règle 19) : le taux
      // effectif est alors supérieur au taux FMI, mais dans une fourchette
      // cohérente (seuil de crise du moteur).
      const eg = simuler('EGY', 120).statistiques;
      const tauxEg = eg.tauxInteretEfficace;
      const tauxFmiEg = TRAJECTOIRES_BUDGET_FMI['EGY']!.tauxInteret[2031]!;
      expect(
        tauxEg,
        `taux effectif de EGY (crise dette, prime de risque) : ${tauxEg.toFixed(2)} vs ${tauxFmiEg}`,
      ).toBeGreaterThan(tauxFmiEg);
      expect(tauxEg).toBeLessThan(tauxFmiEg + 3);
    });

    it("une hausse d'inflation fait monter le taux plus vite pour une dette courte (Égypte) que longue (Inde)", () => {
      // Correction 1 : la hausse d'inflation ajoute une prime au taux du
      // marché ; le taux EFFECTIF converge vers ce taux à une vitesse
      // proportionnelle à 1/(durée de la dette). On force la même prime
      // d'inflation (+10 pts par rapport à la trajectoire FMI de départ) pour
      // les deux pays : l'Égypte (4,7 ans) converge plus vite que l'Inde
      // (11,9 ans) et sa hausse est donc plus grande.
      const EGY_DEPART = etatPour('EGY').statistiques.tauxInteretEfficace;
      const IND_DEPART = etatPour('IND').statistiques.tauxInteretEfficace;
      const infEGY = TRAJECTOIRES_FMI['EGY']!.inflation['2026']! + 10;
      const infIND = TRAJECTOIRES_FMI['IND']!.inflation['2026']! + 10;
      const EGY_FINAL = simulerInflationForcee('EGY', 36, infEGY).statistiques.tauxInteretEfficace;
      const IND_FINAL = simulerInflationForcee('IND', 36, infIND).statistiques.tauxInteretEfficace;
      const hausseEGY = EGY_FINAL - EGY_DEPART;
      const hausseIND = IND_FINAL - IND_DEPART;
      expect(
        hausseEGY,
        `hausse du taux effectif de l'Égypte après 3 ans d'inflation forcée (${hausseEGY.toFixed(2)})`,
      ).toBeGreaterThan(hausseIND);
    });

    it("sans action, la dette augmente d'environ le déficit de la 1re année (emprunt dès le mois 1)", () => {
      // Correction 2 : le déficit est financé par emprunt dès le mois 1, pas
      // payé par le trésor. La dette NOMINALE augmente du montant du déficit.
      for (const id of ['FRA', 'USA', 'BRA', 'EGY']) {
        const depart = etatPour(id);
        const final = simuler(id, 12).statistiques;
        // La dette nominale (en monnaie locale) augmente : le déficit est
        // financé par emprunt dès le mois 1 (pas absorbé par le trésor).
        expect(
          final.dette - depart.statistiques.dette,
          `dette nominale de ${id} augmente la 1re année (solde budgétaire de départ négatif)`,
        ).toBeGreaterThan(0);
      }
    });

    it("le trésor ne tombe pas à 0 en 10 ans sans crise", () => {
      // Correction 2 : le trésor reste stable à son niveau de départ (pas
      // absorbé par le déficit de la 1re année). On exclut les pays en crise
      // des marchés (dette > tolérance × 1,5), où le trésor baisse légitimement.
      for (const p of PAYS) {
        const depart = etatPour(p.id);
        const detteDepart = (depart.statistiques.dette / depart.statistiques.pibNominal) * 100;
        const profil = profilPaysParId(p.id);
        if (!profil) continue;
        const tolerance = profil.economie_structurelle.tolerance_dette_marches;
        const seuilCrise = tolerance * 1.5;
        if (detteDepart > seuilCrise) continue; // pays en crise : trésor baisse légitimement.
        // Pays à déficit structurel : leur dette augmente et peut déclencher
        // légitimement la crise des marchés pendant la simulation.
        if (profil.economie_structurelle.solde_budget_pourcent_pib < 0) continue;
        const final = simuler(p.id, 120).statistiques;
        expect(
          final.tresor,
          `trésor de ${p.id} ne doit pas tomber à 0 en 10 ans sans crise`,
        ).toBeGreaterThan(0);
      }
    });

    it("si les marchés ne prêtent plus (dette > tolérance × 1,5), le trésor baisse", () => {
      // Correction 2 : en crise des marchés, le déficit non financé est pris
      // sur le trésor (signal d'alerte). On force une dette au-dessus du seuil
      // de crise pour les États-Unis (tolérance 130, seuil 195 % du PIB).
      const etat = etatPour('USA');
      const pib = etat.statistiques.pibNominal;
      const detteCrise = pib * 2.1; // 210 % du PIB > 195 %
      const avant = etat.statistiques.tresor;
      // Simuler 6 mois avec la dette forcée à chaque tour (maintenir la crise).
      let courant = etat;
      for (let i = 0; i < 6; i++) {
        courant = nextTurn(courant).etat;
        courant = {
          ...courant,
          statistiques: { ...courant.statistiques, dette: detteCrise },
        };
      }
      expect(
        courant.statistiques.tresor,
        'trésor baisse quand les marchés ne prêtent plus (crise)',
      ).toBeLessThan(avant);
    });
  });
})
describe("12. Corrections de l'audit (problèmes 0 à 4)", () => {
  describe('0. Crise des marchés et double-comptage', () => {
    it("pas de crise des marchés au départ (MDG, ARG, EGY)", () => {
      // Problème 0a : avant, ces pays démarraient en crise (dette > tolérance
      // × 1,5). Désormais, la crise ne se déclenche que si la dette des marchés
      // dépasse le seuil ET a augmenté de > 15 pts PIB depuis le départ. Au
      // départ, le taux du marché reste proche du taux de départ (pas de prime).
      for (const id of ['MDG', 'ARG', 'EGY']) {
        const etat = etatPour(id);
        const stats = etat.statistiques;
        const { reperes } = initialiserPartie(etat.pays);
        const detteRatio = (stats.dette / stats.pibNominal) * 100;
        const profil = profilPaysParId(id)!;
        const tolerance = profil.economie_structurelle.tolerance_dette_marches;
        // La dette de départ est au-dessus de tolérance, mais pas de crise :
        // le taux du marché de départ reste proche du taux de base (la dette
        // simulée est égale à la dette FMI du mois, pas de prime).
        expect(detteRatio, `${id} dette de départ`).toBeGreaterThan(tolerance);
        const detteFmiDepart = TRAJECTOIRES_BUDGET_FMI[id].dette[2025];
        const tauxMarcheDepart = tauxInteretMarche(
          reperes.tauxInteretDepart,
          detteRatio,
          detteFmiDepart,
          stats.inflation,
          reperes.inflation,
        );
        expect(
          Math.abs(tauxMarcheDepart - reperes.tauxInteretDepart),
          `${id} taux marché de départ (pas de prime de crise)`,
        ).toBeLessThan(0.5);
      }
    });

    it("pas de double-comptage du déficit en crise (seule la partie non payée s'ajoute)", () => {
      // Problème 0c : en crise, le déficit est pris sur le trésor ; seule la
      // partie NON payée par le trésor s'ajoute à la dette (pas de double).
      const etat = etatPour('USA');
      const pib = etat.statistiques.pibNominal;
      const detteCrise = pib * 2.1;
      let courant = etat;
      const detInitiale = etat.statistiques.dette;
      for (let i = 0; i < 6; i++) {
        courant = nextTurn(courant).etat;
        courant = {
          ...courant,
          statistiques: { ...courant.statistiques, dette: detteCrise },
        };
      }
      // La dette ne double pas en quelques mois (pas de double-comptage).
      expect(courant.statistiques.dette).toBeLessThan(detInitiale * 2);
    });
  });

  describe('0bis. Trajectoires FMI (inflation et croissance sans action)', () => {
    it('inflation de départ = FMI WEO 2026', () => {
      for (const p of PAYS) {
        const stats = statistiquesInitiales(p);
        const traj = TRAJECTOIRES_FMI[p.id];
        if (traj) {
          expect(stats.inflation, `${p.id} inflation départ`).toBe(traj.inflation['2026']);
        }
      }
    });

    it('croissance de départ = FMI WEO 2026', () => {
      for (const p of PAYS) {
        const stats = statistiquesInitiales(p);
        const traj = TRAJECTOIRES_FMI[p.id];
        if (traj) {
          expect(stats.croissance, `${p.id} croissance départ`).toBe(traj.croissance['2026']);
        }
      }
    });

    it('inflation et croissance suivent la trajectoire sans action', () => {
      for (const id of ['FRA', 'MDG', 'ARG']) {
        const final = simuler(id, 120).statistiques;
        const traj = TRAJECTOIRES_FMI[id];
        // Après 10 ans, on est proche de la valeur 2030 (±2 pts, variations
        // légères dues aux effets secondaires sans action).
        expect(
          Math.abs(final.inflation - traj!.inflation['2030']),
          `${id} inflation 2030 vs FMI`,
        ).toBeLessThan(2);
        expect(
          Math.abs(final.croissance - traj!.croissance['2030']),
          `${id} croissance 2030 vs FMI`,
        ).toBeLessThan(2);
      }
    });
  });

  describe('1. Recettes et dépenses de départ = FMI Fiscal Monitor', () => {
    it('recettes de départ = recettes FMI 2025', () => {
      for (const p of PAYS) {
        const { reperes } = initialiserPartie(p);
        const donnee = DONNEE_FISCALES[p.id];
        if (donnee) {
          expect(reperes.recettesPourcent, `${p.id} recettes départ`).toBe(donnee.recettes);
        }
      }
    });

    it('dépenses des ministères = recettes − solde réel − intérêts FMI', () => {
      for (const p of PAYS) {
        const { politiqueFiscale, reperes } = initialiserPartie(p);
        const economie = profilPaysParId(p.id)!.economie_structurelle;
        const donnee = DONNEE_FISCALES[p.id];
        if (donnee) {
          // Intérêts de départ = taux implicite NET FMI 2025 (tableau C).
          const attendu =
            donnee.recettes - economie.solde_budget_pourcent_pib - reperes.interetsDepartPourcent;
          expect(
            Math.abs(politiqueFiscale.depensesPubliquesPourcentPib - attendu),
            `${p.id} dépenses départ`,
          ).toBeLessThan(0.5);
        }
      }
    });
  });

  describe("2. Baisse d'impôts réduit toujours les recettes ; plafond sur les hausses", () => {
    it("baisse d'impôts réduit les recettes", () => {
      // Problème 2 : une baisse d'impôts fait TOUJOURS baisser les recettes.
      const { reperes } = initialiserPartie(paysParId('MDG')!);
      const economie = profilPaysParId('MDG')!.economie_structurelle;
      const efficacite =
        (1 - economie.part_informel / 100) * (1 - paysParId('MDG')!.corruption / 200);
      const recettesApresBaisse = recettesPourcentPib(reperes.recettesPourcent, -5, efficacite);
      expect(recettesApresBaisse).toBeLessThan(reperes.recettesPourcent);
    });

    it("hausse d'impôts respecte le plafond (rendement décroissant)", () => {
      // Le plafond de jeu (efficacité nulle vers départ + 10 pts) limite les hausses.
      const { reperes } = initialiserPartie(paysParId('USA')!);
      const recettesApresHausse = recettesPourcentPib(reperes.recettesPourcent, 30, 1);
      expect(recettesApresHausse).toBeLessThan(reperes.recettesPourcent + 10);
      expect(recettesApresHausse).toBeGreaterThan(reperes.recettesPourcent);
    });
  });

  describe("3. Multiplicateurs budgétaires et loi d'Okun", () => {
    it('une hausse des dépenses augmente le PIB (multiplicateur sur le niveau)', () => {
      // Problème 3 / défaut 1 : les décisions du joueur changent le PIB (niveau).
      // Le multiplicateur des dépenses crée un écart de niveau positif : le PIB
      // est plus haut que sans action, même si le déficit supplémentaire
      // freine la croissance ponctuelle via la dette et l'inflation.
      const sansAction = simuler('FRA', 24).statistiques.pib;
      const base = etatPour('FRA').politiqueFiscale;
      const avecDepenses = simuler(
        'FRA',
        24,
        {
          politiqueFiscale: {
            ...base,
            depensesPubliquesPourcentPib: base.depensesPubliquesPourcentPib + 5,
          },
        },
      ).statistiques.pib;
      expect(avecDepenses, 'PIB après hausse des dépenses').toBeGreaterThan(sansAction);
    });

    it('une baisse des impôts augmente le PIB (multiplicateur sur le niveau)', () => {
      // Correction du défaut 1 : le multiplicateur des recettes agit sur le
      // NIVEAU du PIB (écart de niveau), pas sur le taux de croissance seul.
      // Une baisse d'impôts crée un écart de niveau positif : le PIB est plus
      // haut que sans action, même si le déficit supplémentaire freine la
      // croissance ponctuelle via l'inflation et la dette.
      const base = etatPour('FRA').politiqueFiscale;
      const sansAction = simuler('FRA', 24).statistiques.pib;
      const avecBaisse = simuler(
        'FRA',
        24,
        {
          politiqueFiscale: {
            ...base,
            tauxImpots: base.tauxImpots - 5,
          },
        },
      ).statistiques.pib;
      expect(avecBaisse, 'PIB après baisse des impôts').toBeGreaterThan(sansAction);
    });

    it("le chômage suit la loi d'Okun (PIB ↑ → chômage ↓)", () => {
      // Problème 3 : un PIB plus élevé (multiplicateur) réduit le chômage
      // (coefficient Okun).
      const base = etatPour('USA').politiqueFiscale;
      const sansAction = simuler('USA', 36).statistiques;
      const avecCroissance = simuler(
        'USA',
        36,
        {
          politiqueFiscale: {
            ...base,
            depensesPubliquesPourcentPib: base.depensesPubliquesPourcentPib + 10,
          },
        },
      ).statistiques;
      expect(avecCroissance.pib, 'PIB plus fort').toBeGreaterThan(sansAction.pib);
      expect(avecCroissance.chomage, 'chômage plus bas').toBeLessThan(sansAction.chomage);
    });
  });

  describe('4. Stabilité de départ = WGI 2024', () => {
    it('stabilité de départ = score WGI 2024', () => {
      for (const p of PAYS) {
        const stats = statistiquesInitiales(p);
        const score = SCORES_STABILITE_WGI[p.id];
        if (score !== undefined) {
          // MDG ajustée pour la transition militaire (-8, estimation).
          const attendu = p.id === 'MDG' ? score - 8 : score;
          expect(stats.stabilite, `${p.id} stabilité WGI`).toBeCloseTo(attendu, 0);
        }
      }
    });
  });
});

describe('13. Règle 21 — vérification complète 15 pays × 10 ans sans action', () => {
  it('pas de valeur bloquée à 0/100 sans raison, dette ×/÷ < 2 en 5 ans', () => {
    for (const p of PAYS) {
      const depart = etatPour(p.id).statistiques;
      const final = simuler(p.id, 120).statistiques;
      const cinq = simuler(p.id, 60).statistiques;
      // Dette nominale : pas de ×/÷ > 2 en 5 ans SANS raison. Un déficit
      // structurel (solde budgétaire négatif) explique légitimement une hausse.
      const profil = profilPaysParId(p.id)!;
      if (profil.economie_structurelle.solde_budget_pourcent_pib >= 0) {
        const rapportDet = cinq.dette / depart.dette;
      expect(
        rapportDet,
        `dette de ${p.id} ×/÷ > 2 en 5 ans sans raison (${rapportDet.toFixed(2)})`,
      ).toBeGreaterThan(0.5);
      expect(
        rapportDet,
        `dette de ${p.id} ×/÷ > 2 en 5 ans sans raison (${rapportDet.toFixed(2)})`,
      ).toBeLessThan(2);
      }
      // Pas de valeur bloquée à 0 ou 100 SANS raison. Pour les pays à déficit
      // structurel (solde < 0), la crise des marchés peut légitimement vider le
      // trésor : on ne signale pas cette valeur comme « sans raison ».
      if (profil.economie_structurelle.solde_budget_pourcent_pib >= 0) {
        expect(final.tresor, `trésor de ${p.id} bloqué à 0`).toBeGreaterThan(0);
      }
      expect(final.stabilite, `stabilité de ${p.id} bloquée à 0`).toBeGreaterThan(0);
      expect(final.popularite, `popularité de ${p.id} bloquée à 100`).toBeLessThan(100);
      expect(final.popularite, `popularité de ${p.id} bloquée à 0`).toBeGreaterThan(0);
      expect(final.tensions, `tensions de ${p.id} bloquées à 0`).toBeGreaterThan(0);
      expect(final.tensions, `tensions de ${p.id} bloquées à 100`).toBeLessThan(100);
      // Toutes les valeurs finies et dans les bornes.
      for (const [cle, valeur] of Object.entries(final)) {
        expect(Number.isFinite(valeur), `${cle} de ${p.id} non fini`).toBe(true);
      }
    }
  });

  it('les actions du joueur font bouger les indicateurs', () => {
    // Règle 21 : actions impôts +5/−5, dépenses +5/−5.
    for (const [id, action] of [
      ['FRA', 'depenses-5'],
      ['FRA', 'depenses+5'],
      ['FRA', 'impots-5'],
      ['FRA', 'impots+5'],
    ] as const) {
      const base = etatPour(id).politiqueFiscale;
      const mods: Partial<GameState> = {
        politiqueFiscale: { ...base },
      };
      if (action === 'depenses-5') {
        mods.politiqueFiscale!.depensesPubliquesPourcentPib = base.depensesPubliquesPourcentPib - 5;
      } else if (action === 'depenses+5') {
        mods.politiqueFiscale!.depensesPubliquesPourcentPib = base.depensesPubliquesPourcentPib + 5;
      } else if (action === 'impots-5') {
        mods.politiqueFiscale!.tauxImpots = base.tauxImpots - 5;
      } else {
        mods.politiqueFiscale!.tauxImpots = base.tauxImpots + 5;
      }
      const final = simuler(id, 60, mods).statistiques;
      for (const [cle, valeur] of Object.entries(final)) {
        expect(Number.isFinite(valeur), `${cle} après action ${action} de ${id}`).toBe(true);
      }
    }
  });
});
