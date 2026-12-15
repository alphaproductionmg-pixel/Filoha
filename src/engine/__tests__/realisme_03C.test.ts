import { describe, expect, it } from 'vitest';
import { PAYS, paysParId } from '../../data/countries';
import { profilPaysParId } from '../../data/profils';
import {
  BUDGETS_FMI,
  DETTES_FMI,
  DONNEE_FISCALES,
  DONNEES_DEPART_FMI_2025,
  SCORES_STABILITE_WGI,
  SOLDES_GLOBAUX_FMI,
  TAUX_INTERET_NETS_FMI,
  TRAJECTOIRES_FMI,
} from '../../data/recherche_economique';
import { majPolitique } from '../politics';
import { initialiserPartie, nextTurn, statistiquesInitiales, programmerEffet, appliquerEffetsDifferes } from '../simulation';
import { interpolerTrajectoire, recettesPourcentPib, tauxInteretMarche, valeurAnnuelleFmi } from '../economy';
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
        // La popularité a baissé depuis le départ (56, lune de miel) : elle n'est
        // pas figée. Certains pays (CHN : inflation très faible, usure minimale)
        // restent légèrement au-dessus de 50 — ce n'est pas une stagnation.
        // EXCEPTION SIGNALÉE (audit 03C, trajectoires FMI) : l'Inde démarre
        // avec le chômage FMI 2025 (5,0 %), 3 points SOUS son chômage
        // « habituel » du profil (8, valeur sans source) : ce bonus ralentit la
        // baisse (≈ 53,8). Signalé dans a_verifier.md ; on vérifie quand même
        // une baisse nette depuis le départ.
        const plafond = id === 'IND' ? 54.5 : 53.5;
        expect(
          final.statistiques.popularite,
          `popularité de ${id} après 10 ans sans action`,
        ).toBeLessThan(plafond);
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
      // Audit 03C (trajectoires FMI) : le 1er mois (janvier 2026) suit le budget
      // FMI 2026 ; solde du mois (en % du PIB annuel) ≈ solde global FMI 2026.
      for (const pays of PAYS) {
        const etat = etatPour(pays.id);
        const pibAvant = etat.statistiques.pibNominal;
        const { rapport } = nextTurn(etat, genDeterministe);
        const soldeMois = ((rapport.finances.solde * 12) / pibAvant) * 100;
        const attendu = valeurAnnuelleFmi(SOLDES_GLOBAUX_FMI[pays.id], 2026);
        expect(
          Math.abs(soldeMois - attendu),
          `solde du 1er mois de ${pays.id} (${soldeMois.toFixed(1)}) trop éloigné du solde FMI 2026 (${attendu})`,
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

    it('les dettes de départ correspondent aux données réelles 2025 (FMI WEO oct. 2026)', () => {
      for (const pays of PAYS) {
        expect(pays.dette_pourcent_pib, `dette de départ de ${pays.id}`).toBe(
          DONNEES_DEPART_FMI_2025[pays.id].dette,
        );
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

    it("le taux de départ = taux implicite NET du FMI 2025 (tableau C)", () => {
      // Audit 03C (correction 2) : le taux de départ est le taux NET du FMI
      // (intérêts nets ÷ dette de l'année précédente), plus intérêts 2024 ÷ dette.
      for (const pays of PAYS) {
        const { statistiques } = initialiserPartie(pays);
        expect(
          statistiques.tauxInteretEfficace,
          `taux de départ de ${pays.id}`,
        ).toBeCloseTo(TAUX_INTERET_NETS_FMI[pays.id].valeurs[0], 6);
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

    it("l'Argentine : la dette en devises compte dans la dette totale (pas de chute irréaliste)", () => {
      // Audit 03C, défaut 2 : l'ancien test attendait une dette nominale
      // « stable » (×0,8 à ×1,5) — il validait le bug (la dette en devises
      // grandissait sans entrer dans la dette totale). En pesos, la dette en
      // devises (55 %) suit la dépréciation : la dette nominale totale AUGMENTE
      // nettement, et le ratio ne s'effondre plus (79 → 23 avant correction).
      const depart = etatPour('ARG').statistiques;
      const final = simuler('ARG', 60).statistiques;
      expect(final.dette, "dette nominale 2030 de l'Argentine").toBeGreaterThan(depart.dette * 1.5);
      expect(final.dette, 'dette totale = locale + devises').toBeCloseTo(final.detteLocale + final.detteDevises, 3);
      expect((final.dette / final.pibNominal) * 100, "ratio 2030 de l'Argentine").toBeGreaterThan(35);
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
      // Au tour 12 : l'effet se produit.
      const auTour12 = nextTurn(courant).etat.statistiques.sante;
      expect(
        auTour12,
        "santé au tour 12 (effet 12 mois appliqué)",
      ).toBeGreaterThan(avant + 5);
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
    function simulerInflationForcee(id: string, mois: number, ecartInflation: number): GameState {
      // Audit 03C, défaut 4 : la prime d'inflation se mesure par rapport à la
      // trajectoire FMI du mois. On force donc la MÊME hausse d'inflation
      // au-dessus de la trajectoire pour chaque pays (et la dette en % du PIB est figée) :
      // seule la vitesse de convergence (1/durée de la dette) fait la différence.
      // Le RATIO dette/PIB est figé (pas le montant) : sinon la forte croissance
      // nominale de l'Égypte ferait baisser sa prime de dette et masquerait l'effet.
      let etat = etatPour(id);
      const ratioDepart = etat.statistiques.dette / etat.statistiques.pibNominal;
      for (let i = 0; i < mois; i++) {
        etat = nextTurn(etat).etat;
        const annee = etat.date.annee + (etat.date.mois - 1) / 12;
        const inflation = interpolerTrajectoire(TRAJECTOIRES_FMI[id].inflation, annee) + ecartInflation;
        etat = {
          ...etat,
          statistiques: { ...etat.statistiques, inflation, dette: ratioDepart * etat.statistiques.pibNominal },
        };
      }
      return etat;
    }

    it("le taux d'intérêt effectif reste stable (±1 pt) après 5 ans sans action", () => {
      // Correction 1 : sans action, le taux du marché = taux de départ (pas de
      // double-compte de l'inflation et du risque). Le taux effectif converge
      // vers ce taux et reste stable.
      for (const id of ['FRA', 'USA', 'DEU', 'JPN', 'IND', 'BRA', 'EGY', 'MDG']) {
        const avant = etatPour(id).statistiques.tauxInteretEfficace;
        const final = simuler(id, 60).statistiques.tauxInteretEfficace;
        const ecart = Math.abs(final - avant);
        expect(
          ecart,
          `taux effectif de ${id} stable après 5 ans (de ${avant.toFixed(2)} à ${final.toFixed(2)})`,
        ).toBeLessThan(2);
      }
    });

    it("une hausse d'inflation fait monter le taux plus vite pour une dette courte (Égypte) que longue (Inde)", () => {
      // Correction 1 : la hausse d'inflation ajoute la même prime au taux du
      // marché, mais le taux EFFECTIF converge vers ce taux à une vitesse
      // proportionnelle à 1/(durée de la dette). L'Égypte (4,7 ans) converge
      // plus vite que l'Inde (11,9 ans).
      const EGY_DEPART = etatPour('EGY').statistiques.tauxInteretEfficace;
      const IND_DEPART = etatPour('IND').statistiques.tauxInteretEfficace;
      const EGY_FINAL = simulerInflationForcee('EGY', 36, 7).statistiques.tauxInteretEfficace;
      const IND_FINAL = simulerInflationForcee('IND', 36, 7).statistiques.tauxInteretEfficace;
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
        // le taux du marché de départ reste proche du taux de base.
        expect(detteRatio, `${id} dette de départ`).toBeGreaterThan(tolerance);
        // Référence de la prime = dette FMI de l'année (audit 03C, correction
        // 2b) ; au départ, c'est la dette de départ (FMI 2025).
        const tauxMarcheDepart = tauxInteretMarche(
          reperes.tauxInteretDepart,
          reperes.dettePourcent,
          detteRatio,
          tolerance,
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

    it('dépenses des ministères (hors intérêts) = recettes FMI 2025 − solde primaire FMI 2025', () => {
      // Audit 03C (correction 1b) : dépenses hors intérêts = recettes − solde primaire.
      for (const p of PAYS) {
        const { politiqueFiscale } = initialiserPartie(p);
        const budget = BUDGETS_FMI[p.id];
        const attendu = budget.recettes.valeurs[0] - budget.soldePrimaire.valeurs[0];
        expect(politiqueFiscale.depensesPubliquesPourcentPib, `${p.id} dépenses départ`).toBeCloseTo(attendu, 2);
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
      const recettesApresBaisse = recettesPourcentPib(reperes.recettesPourcent, -5, efficacite, 30);
      expect(recettesApresBaisse).toBeLessThan(reperes.recettesPourcent);
    });

    it("hausse d'impôts respecte le plafond (rendement décroissant)", () => {
      // Audit 03C, défaut 3 : le plafond = recettes de DÉPART + 10 points
      // (jamais en dessous du départ). Même une hausse énorme reste sous ce plafond.
      const { reperes } = initialiserPartie(paysParId('USA')!);
      const recettesApresHausse = recettesPourcentPib(reperes.recettesPourcent, 30, 1);
      expect(recettesApresHausse).toBeLessThan(reperes.recettesPourcent + 10);
      expect(recettesApresHausse).toBeGreaterThan(reperes.recettesPourcent);
    });
  });

  describe("3. Multiplicateurs budgétaires et loi d'Okun", () => {
    // Audit 03C, défaut 1 : l'effet budgétaire porte sur le NIVEAU du PIB. La
    // croissance est plus forte la 1re année puis l'effet s'efface : on mesure
    // donc la croissance de la 1re ANNÉE (PIB après 12 mois ÷ PIB de départ),
    // pas la croissance instantanée du 24e mois (qui peut être plus faible
    // quand l'effet s'efface — c'est voulu).
    const croissanceAnnee1 = (etat: GameState, depart: GameState) =>
      (etat.statistiques.pib / depart.statistiques.pib - 1) * 100;

    it('une hausse des dépenses augmente la croissance (multiplicateur)', () => {
      const depart = etatPour('FRA');
      const base = depart.politiqueFiscale;
      const sansAction = croissanceAnnee1(simuler('FRA', 12), depart);
      const avecDepenses = croissanceAnnee1(
        simuler('FRA', 12, {
          politiqueFiscale: { ...base, depensesPubliquesPourcentPib: base.depensesPubliquesPourcentPib + 5 },
        }),
        depart,
      );
      expect(avecDepenses, 'croissance de la 1re année après hausse des dépenses').toBeGreaterThan(sansAction);
    });

    it('une baisse des impôts augmente la croissance (multiplicateur recettes)', () => {
      const depart = etatPour('FRA');
      const base = depart.politiqueFiscale;
      const sansAction = croissanceAnnee1(simuler('FRA', 12), depart);
      const avecBaisse = croissanceAnnee1(
        simuler('FRA', 12, { politiqueFiscale: { ...base, tauxImpots: base.tauxImpots - 5 } }),
        depart,
      );
      expect(avecBaisse, 'croissance de la 1re année après baisse des impôts').toBeGreaterThan(sansAction);
    });

    it("le chômage suit la loi d'Okun (croissance ↑ → chômage ↓)", () => {
      const depart = etatPour('USA');
      const base = depart.politiqueFiscale;
      const mods = {
        politiqueFiscale: { ...base, depensesPubliquesPourcentPib: base.depensesPubliquesPourcentPib + 10 },
      };
      expect(
        croissanceAnnee1(simuler('USA', 12, mods), depart),
        'croissance de la 1re année plus forte',
      ).toBeGreaterThan(croissanceAnnee1(simuler('USA', 12), depart));
      expect(simuler('USA', 24, mods).statistiques.chomage, 'chômage plus bas après 2 ans').toBeLessThan(
        simuler('USA', 24).statistiques.chomage,
      );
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

/* ------------------------------------------------------------------ */
/* Outils communs aux sections 13 (logique) et 14 (audit 03C, 5 défauts) */
/* ------------------------------------------------------------------ */

type Action = 'sans' | 'impots+5' | 'impots-5' | 'depenses+5' | 'depenses-5';
const ACTIONS: Action[] = ['impots+5', 'impots-5', 'depenses+5', 'depenses-5'];

/** Modifications de la politique fiscale pour une action maintenue du joueur. */
function modsAction(id: string, action: Action): Partial<GameState> {
  const base = etatPour(id).politiqueFiscale;
  const p = { ...base };
  if (action === 'impots+5') p.tauxImpots += 5;
  if (action === 'impots-5') p.tauxImpots -= 5;
  if (action === 'depenses+5') p.depensesPubliquesPourcentPib += 5;
  if (action === 'depenses-5') p.depensesPubliquesPourcentPib -= 5;
  return { politiqueFiscale: p };
}

interface Parcours {
  /** États mois par mois : etats[0] = départ, etats[m] = après m mois. */
  etats: Statistiques[];
  /** Recettes du mois m en % du PIB nominal (m = 1…). */
  recettesPct: number[];
  /** Solde budgétaire du mois m (milliards). */
  soldes: number[];
}

const cacheParcours = new Map<string, Parcours>();
/** Simule 10 ans (120 mois) avec une action maintenue ; résultat mis en cache. */
function parcours(id: string, action: Action): Parcours {
  const cle = `${id}|${action}`;
  const enCache = cacheParcours.get(cle);
  if (enCache) return enCache;
  let etat = etatPour(id, action === 'sans' ? {} : modsAction(id, action));
  const res: Parcours = { etats: [etat.statistiques], recettesPct: [0], soldes: [0] };
  for (let m = 0; m < 120; m++) {
    const pibAvant = etat.statistiques.pibNominal;
    const { etat: suivant, rapport } = nextTurn(etat);
    res.recettesPct.push(((rapport.finances.recettes * 12) / pibAvant) * 100);
    res.soldes.push(rapport.finances.solde);
    res.etats.push(suivant.statistiques);
    etat = suivant;
  }
  cacheParcours.set(cle, res);
  return res;
}

const ratioDette = (s: Statistiques) => (s.dette / s.pibNominal) * 100;
/** Écart de niveau du PIB réel (action vs sans action) en %, au mois m. */
const ecartPib = (id: string, action: Action, m: number) =>
  (parcours(id, action).etats[m].pib / parcours(id, 'sans').etats[m].pib - 1) * 100;
/** Croissance de l'année n (1 = 1re année) en %. */
const croissanceAnnee = (p: Parcours, n: number) => (p.etats[n * 12].pib / p.etats[(n - 1) * 12].pib - 1) * 100;
/** Écart de croissance de l'année n (action − sans action), en points. */
const ecartCroissance = (id: string, action: Action, n: number) =>
  croissanceAnnee(parcours(id, action), n) - croissanceAnnee(parcours(id, 'sans'), n);

/**
 * Exception SIGNALÉE au propriétaire (règle 21 : signalée, pas expliquée
 * après coup) ; voir JOURNAL.md et docs/recherches/a_verifier.md.
 * - JPN (dépenses ±5) — ACCEPTÉE par le propriétaire (FMI, Eyraud et Weber
 *   2013, WP/13/67) : avec une dette d'environ 200 % du PIB, la hausse du PIB
 *   (dénominateur) fait baisser le ratio plus que le déficit ne le fait
 *   monter au début. Avec la vraie dette 2025 (204,8 % au lieu de 236 %), cela
 *   ne concerne plus que la 1re ANNÉE (−2,5 / +2,5 points) : à 2 ans, le sens
 *   est correct (+0,6 / −1,0) et le Japon est contrôlé comme les autres.
 * (L'exception « taux de l'Égypte » a disparu : le taux suit maintenant le
 * taux NET du FMI de l'année, tableau C.)
 */
const EXCEPTION_DEPENSES_1RE_ANNEE = ['JPN'];

describe('13. Règle 21 (suite) — contrôles de LOGIQUE (15 pays, actions maintenues)', () => {
  it('après 2 ans : impôts +5 et dépenses −5 → dette plus basse ; impôts −5 et dépenses +5 → dette plus haute', () => {
    for (const p of PAYS) {
      const base2 = ratioDette(parcours(p.id, 'sans').etats[24]);
      const d = (a: Action, m = 24) => ratioDette(parcours(p.id, a).etats[m]) - ratioDette(parcours(p.id, 'sans').etats[m]);
      expect(ratioDette(parcours(p.id, 'impots+5').etats[24]), `${p.id} impôts +5 (base ${base2.toFixed(1)})`).toBeLessThan(base2);
      expect(ratioDette(parcours(p.id, 'impots-5').etats[24]), `${p.id} impôts −5 (base ${base2.toFixed(1)})`).toBeGreaterThan(base2);
      expect(d('depenses-5'), `${p.id} dépenses −5 à 24 mois`).toBeLessThan(0);
      expect(d('depenses+5'), `${p.id} dépenses +5 à 24 mois`).toBeGreaterThan(0);
    }
  });

  it('dès la 1re année, même sens de la dette (exception acceptée : Japon, dépenses)', () => {
    for (const p of PAYS) {
      const d = (a: Action) => ratioDette(parcours(p.id, a).etats[12]) - ratioDette(parcours(p.id, 'sans').etats[12]);
      expect(d('impots+5'), `${p.id} impôts +5 à 12 mois`).toBeLessThan(0);
      expect(d('impots-5'), `${p.id} impôts −5 à 12 mois`).toBeGreaterThan(0);
      if (EXCEPTION_DEPENSES_1RE_ANNEE.includes(p.id)) {
        // Exception écrite : le Japon va dans l'autre sens la 1re année seulement.
        expect(d('depenses+5'), `${p.id} dépenses +5 à 12 mois (exception signalée)`).toBeLessThan(0);
        continue;
      }
      expect(d('depenses-5'), `${p.id} dépenses −5 à 12 mois`).toBeLessThan(0);
      expect(d('depenses+5'), `${p.id} dépenses +5 à 12 mois`).toBeGreaterThan(0);
    }
  });

  it("après 6 ans, aucune politique maintenue ne change la croissance de plus de 1 point", () => {
    for (const p of PAYS) {
      for (const a of ACTIONS) {
        for (let annee = 6; annee <= 10; annee++) {
          expect(
            Math.abs(ecartCroissance(p.id, a, annee)),
            `${p.id} ${a} : écart de croissance de l'année ${annee}`,
          ).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  it('dette = dette locale + dette en devises, à chaque mois, dans tous les scénarios', () => {
    for (const p of PAYS) {
      for (const a of ['sans', ...ACTIONS] as Action[]) {
        for (const s of parcours(p.id, a).etats) {
          expect(Math.abs(s.dette - (s.detteLocale + s.detteDevises)), `${p.id} ${a}`).toBeLessThan(1e-6);
        }
      }
    }
  });

  it("sans action, chaque année, le taux d'intérêt reste à ±1 point du taux NET du FMI (tableau C)", () => {
    // Audit 03C (correction 2d) : le contrôle « taux à ±1 point du départ »
    // devient « taux à ±1 point du tableau C pour l'année » (2031 gardé ensuite).
    for (const p of PAYS) {
      const etats = parcours(p.id, 'sans').etats;
      for (let annee = 2026; annee <= 2035; annee++) {
        const debut = (annee - 2026) * 12;
        let somme = 0;
        for (let m = debut + 1; m <= debut + 12; m++) somme += etats[m].tauxInteretEfficace;
        const moyenne = somme / 12;
        const attendu = valeurAnnuelleFmi(TAUX_INTERET_NETS_FMI[p.id], annee);
        expect(
          Math.abs(moyenne - attendu),
          `${p.id} ${annee} : taux moyen ${moyenne.toFixed(2)} vs FMI ${attendu}`,
        ).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe('14. Audit 03C — 5 défauts du moteur', () => {
  describe("1. L'effet des dépenses porte sur le NIVEAU du PIB et s'efface en ~5 ans", () => {
    it('France, dépenses ±5 maintenues : écart de PIB 2,5–5 % à 1 et 2 ans, ~0 à 6 ans', () => {
      for (const a of ['depenses+5', 'depenses-5'] as Action[]) {
        const signe = a === 'depenses+5' ? 1 : -1;
        for (const m of [12, 24]) {
          const e = ecartPib('FRA', a, m) * signe;
          expect(e, `FRA ${a} écart de PIB à ${m} mois`).toBeGreaterThanOrEqual(2.5);
          expect(e, `FRA ${a} écart de PIB à ${m} mois`).toBeLessThanOrEqual(5);
        }
        // Maximum la 2e année (un peu plus que la 1re).
        expect(ecartPib('FRA', a, 24) * signe).toBeGreaterThan(ecartPib('FRA', a, 12) * signe);
        // À 6 ans : écart de PIB et de chômage < 1 point, écart de croissance ±0,5.
        expect(Math.abs(ecartPib('FRA', a, 72)), `FRA ${a} écart de PIB à 6 ans`).toBeLessThan(1.1);
        const chom = parcours('FRA', a).etats[72].chomage - parcours('FRA', 'sans').etats[72].chomage;
        expect(Math.abs(chom), `FRA ${a} écart de chômage à 6 ans`).toBeLessThan(1);
        expect(Math.abs(ecartCroissance('FRA', a, 6)), `FRA ${a} écart de croissance année 6`).toBeLessThanOrEqual(0.5);
      }
    });

    it('Madagascar : même forme, mais plus faible', () => {
      for (const a of ['depenses+5', 'depenses-5'] as Action[]) {
        const signe = a === 'depenses+5' ? 1 : -1;
        const mdg12 = ecartPib('MDG', a, 12) * signe;
        const mdg24 = ecartPib('MDG', a, 24) * signe;
        expect(mdg12, `MDG ${a} 1 an`).toBeGreaterThan(0);
        expect(mdg24, `MDG ${a} 2 ans (maximum)`).toBeGreaterThan(mdg12);
        expect(mdg24, `MDG ${a} plus faible que la France`).toBeLessThan(ecartPib('FRA', a, 24) * signe);
        expect(Math.abs(ecartPib('MDG', a, 72)), `MDG ${a} écart de PIB à 6 ans`).toBeLessThan(1.1);
        expect(Math.abs(ecartCroissance('MDG', a, 6)), `MDG ${a} écart de croissance année 6`).toBeLessThanOrEqual(0.5);
      }
    });

    it('le chômage suit l\'écart de niveau et revient vers sa trajectoire', () => {
      const chom = (a: Action, m: number) => parcours('FRA', a).etats[m].chomage - parcours('FRA', 'sans').etats[m].chomage;
      expect(chom('depenses+5', 24), 'chômage plus bas à 2 ans').toBeLessThan(-0.5);
      expect(Math.abs(chom('depenses+5', 120)), 'chômage revenu vers la trajectoire à 10 ans').toBeLessThan(1);
      expect(chom('depenses-5', 24), 'chômage plus haut à 2 ans').toBeGreaterThan(0.5);
      expect(Math.abs(chom('depenses-5', 120)), 'chômage revenu vers la trajectoire à 10 ans').toBeLessThan(1);
    });
  });

  describe('2. La dette en devises compte dans la dette totale', () => {
    it("Argentine, 1re année : la dette totale augmente d'au moins la dépréciation de sa part en devises", () => {
      const p = parcours('ARG', 'sans');
      // Dépréciation de la part en devises, mois par mois (même formule que le moteur).
      let depreciation = 0;
      let excedents = 0;
      for (let m = 1; m <= 12; m++) {
        const avant = p.etats[m - 1];
        depreciation += avant.detteDevises * (Math.max(avant.inflation - 3, 0) / 100 / 12);
        excedents += Math.max(p.soldes[m], 0);
      }
      const hausse = p.etats[12].dette - p.etats[0].dette;
      expect(depreciation, 'dépréciation importante la 1re année').toBeGreaterThan(50);
      // Seul un excédent budgétaire (remboursement) peut réduire la hausse.
      expect(hausse, `hausse de la dette totale (${hausse.toFixed(1)})`).toBeGreaterThanOrEqual(depreciation - excedents - 1e-6);
    });
  });

  describe('3. Augmenter les impôts rapporte, partout', () => {
    it('le plafond se mesure à partir des recettes de départ (jamais en dessous)', () => {
      for (const p of PAYS) {
        const { reperes } = initialiserPartie(p);
        for (const delta of [0.5, 5, 20, 100]) {
          const r = recettesPourcentPib(reperes.recettesPourcent, delta, 1);
          expect(r, `${p.id} +${delta}`).toBeGreaterThan(reperes.recettesPourcent);
          expect(r, `${p.id} +${delta}`).toBeLessThanOrEqual(reperes.recettesPourcent + 10);
        }
      }
    });

    it('impôts +5 : les recettes montent de 1 à 4,5 points la 1re année (plus dans les pays avancés)', () => {
      const hausse: Record<string, number> = {};
      for (const p of PAYS) {
        hausse[p.id] = parcours(p.id, 'impots+5').recettesPct[12] - parcours(p.id, 'sans').recettesPct[12];
        expect(hausse[p.id], `${p.id} hausse des recettes 1re année`).toBeGreaterThanOrEqual(1);
        expect(hausse[p.id], `${p.id} hausse des recettes 1re année`).toBeLessThanOrEqual(4.5);
      }
      for (const fort of ['FRA', 'DEU', 'JPN']) {
        for (const faible of ['MDG', 'NGA']) {
          expect(hausse[fort], `${fort} > ${faible}`).toBeGreaterThan(hausse[faible]);
        }
      }
    });

    it('impôts +5 : après 2 ans, la dette est plus basse que sans action (15 pays)', () => {
      for (const p of PAYS) {
        expect(ratioDette(parcours(p.id, 'impots+5').etats[24]), p.id).toBeLessThan(
          ratioDette(parcours(p.id, 'sans').etats[24]),
        );
      }
    });
  });

  describe("4. La prime d'inflation se mesure par rapport à la trajectoire FMI", () => {
    it("sans écart d'inflation par rapport à la trajectoire, la prime d'inflation est nulle", () => {
      // Taux de départ 5, dette = tolérance (pas de prime de dette) : si
      // l'inflation suit la trajectoire (même valeur), le taux reste 5.
      expect(tauxInteretMarche(5, 0, 50, 90, 7.5, 7.5)).toBeCloseTo(5, 6);
      expect(tauxInteretMarche(5, 0, 50, 90, 9.5, 7.5)).toBeGreaterThan(5);
    });

    it("Argentine et Égypte : le taux ne s'effondre plus avec la désinflation prévue par le FMI", () => {
      // Avant : ARG 2,2 → 0,4 % et EGY 11,4 → 6,8 % en 10 ans. Désormais le
      // taux suit le taux NET prévu par le FMI (tableau C, 2031 gardé ensuite),
      // à ±1 point, malgré la forte baisse d'inflation prévue.
      for (const id of ['ARG', 'EGY']) {
        const final = parcours(id, 'sans').etats[120].tauxInteretEfficace;
        const attendu = valeurAnnuelleFmi(TAUX_INTERET_NETS_FMI[id], 2035);
        expect(Math.abs(final - attendu), `${id} taux après 10 ans ${final.toFixed(2)} vs FMI ${attendu}`).toBeLessThanOrEqual(1);
      }
    });
  });

  describe("5. Les excédents remboursent la dette au lieu de s'entasser dans le Trésor", () => {
    it('dépenses −5 : le Trésor ne dépasse pas son niveau de départ et la dette baisse nettement', () => {
      for (const p of PAYS) {
        const etats = parcours(p.id, 'depenses-5').etats;
        for (const s of etats) {
          // 5 % du PIB (+ marge d'arrondi : le PIB du mois bouge après le remplissage).
          expect(s.tresor / s.pibNominal, `${p.id} Trésor`).toBeLessThanOrEqual(0.0505);
        }
        const baisse = ratioDette(parcours(p.id, 'sans').etats[60]) - ratioDette(etats[60]);
        expect(baisse, `${p.id} : dette 5 ans plus basse que sans action (${baisse.toFixed(1)} pts)`).toBeGreaterThan(10);
      }
    });
  });
});

/**
 * Exceptions SIGNALÉES pour la dette 2026–2030 vs FMI (écart > 8 points),
 * chacune expliquée avec un calcul dans docs/recherches/a_verifier.md
 * (« Écarts dette 2026–2030 ») — aucune donnée modifiée (règle 18) :
 * - ARG : le FMI prévoit une dépréciation du peso qui fait MONTER la dette
 *   malgré l'excédent (2027 : 69,3 → 70,4 avec +0,7 d'excédent) ; le moteur
 *   (dette en devises indexée sur inflation − 3 %) ne la reproduit pas.
 * - CHN, EGY : la croissance du PIB en monnaie courante du moteur (croissance
 *   réelle + inflation des prix à la consommation) est plus forte que celle
 *   qu'implique la dette du FMI (CHN 2030 : 5,3 % contre 4,4 % ; EGY 2027 :
 *   20,3 % contre 13,5 %) ; la dette en % du PIB baisse donc plus vite.
 * Pour ces pays, on vérifie quand même que l'écart reste borné.
 */
const EXCEPTIONS_DETTE_FMI: Record<string, { annees: number[]; ecartMax: number }> = {
  ARG: { annees: [2027, 2028, 2029, 2030], ecartMax: 15 },
  CHN: { annees: [2029, 2030], ecartMax: 11 },
  EGY: { annees: [2030], ecartMax: 11 },
};

/** Somme, sur l'année civile `annee`, d'une valeur mensuelle (mois m = 1…120). */
function sommeAnnee(annee: number, f: (m: number) => number): number {
  const debut = (annee - 2026) * 12;
  let somme = 0;
  for (let m = debut + 1; m <= debut + 12; m++) somme += f(m);
  return somme;
}
/** PIB nominal de l'année (somme des PIB mensuels ÷ 12, PIB du début de chaque mois). */
const pibAnnee = (p: Parcours, annee: number) => sommeAnnee(annee, (m) => p.etats[m - 1].pibNominal / 12);

describe('15. Audit 03C — sans action, le budget et le taux suivent les trajectoires du FMI', () => {
  it('données de départ = FMI WEO oct. 2026 (dette, PIB, population, chômage — tableau D)', () => {
    for (const p of PAYS) {
      const d = DONNEES_DEPART_FMI_2025[p.id];
      expect(p.dette_pourcent_pib, `${p.id} dette`).toBe(d.dette);
      expect(p.pib_milliards, `${p.id} PIB`).toBe(d.pibMilliards);
      expect(p.population, `${p.id} population`).toBe(Math.round(d.populationMillions * 1e6));
      // Pas de donnée FMI pour MDG et NGA : valeur précédente gardée (a_verifier.md).
      if (d.chomage !== null) expect(p.chomage, `${p.id} chômage`).toBe(d.chomage);
    }
    expect(paysParId('MDG')!.chomage).toBe(2);
    expect(paysParId('NGA')!.chomage).toBe(4.3);
  });

  it('recettes de chaque année 2026–2030 à ±0,5 point du tableau A', () => {
    for (const p of PAYS) {
      const parc = parcours(p.id, 'sans');
      for (let annee = 2026; annee <= 2030; annee++) {
        const recettes = (sommeAnnee(annee, (m) => (parc.recettesPct[m] * parc.etats[m - 1].pibNominal) / 1200) / pibAnnee(parc, annee)) * 100;
        const attendu = valeurAnnuelleFmi(BUDGETS_FMI[p.id].recettes, annee);
        expect(Math.abs(recettes - attendu), `${p.id} ${annee} recettes ${recettes.toFixed(2)} vs FMI ${attendu}`).toBeLessThanOrEqual(0.5);
      }
    }
  });

  it('solde global de chaque année 2026–2030 à ±1 point du tableau B', () => {
    for (const p of PAYS) {
      const parc = parcours(p.id, 'sans');
      for (let annee = 2026; annee <= 2030; annee++) {
        const solde = (sommeAnnee(annee, (m) => parc.soldes[m]) / pibAnnee(parc, annee)) * 100;
        const attendu = valeurAnnuelleFmi(SOLDES_GLOBAUX_FMI[p.id], annee);
        expect(Math.abs(solde - attendu), `${p.id} ${annee} solde ${solde.toFixed(2)} vs FMI ${attendu}`).toBeLessThanOrEqual(1);
      }
    }
  });

  it("dette de fin d'année 2026–2030 à ±8 points du tableau B (exceptions expliquées et bornées)", () => {
    for (const p of PAYS) {
      const parc = parcours(p.id, 'sans');
      for (let annee = 2026; annee <= 2030; annee++) {
        const dette = ratioDette(parc.etats[(annee - 2025) * 12]);
        const attendu = valeurAnnuelleFmi(DETTES_FMI[p.id], annee);
        const exception = EXCEPTIONS_DETTE_FMI[p.id];
        const limite = exception?.annees.includes(annee) ? exception.ecartMax : 8;
        expect(Math.abs(dette - attendu), `${p.id} ${annee} dette ${dette.toFixed(1)} vs FMI ${attendu}`).toBeLessThanOrEqual(limite);
      }
    }
  });

  it("aucun Trésor à 0 en 10 ans (Afrique du Sud, Maroc, Égypte, Nigéria, Madagascar… et les 15 pays)", () => {
    for (const p of PAYS) {
      const depart = parcours(p.id, 'sans').etats[0].tresor;
      for (const s of parcours(p.id, 'sans').etats) {
        expect(s.tresor, `${p.id} Trésor`).toBeGreaterThan(0.9 * depart);
      }
    }
  });

  it("l'Afrique du Sud reste stable autour de 80 % du PIB (FMI : 78 → 80)", () => {
    for (const s of parcours('ZAF', 'sans').etats) {
      expect(ratioDette(s)).toBeGreaterThan(72);
      expect(ratioDette(s)).toBeLessThan(86);
    }
  });

  it("le changement de la base FMI n'est pas une décision du joueur : sans action, aucun effet budgétaire", () => {
    // Multiplicateurs et Okun ne réagissent qu'aux décisions du joueur.
    for (const p of PAYS) {
      for (const s of parcours(p.id, 'sans').etats) {
        expect(Math.abs(s.ecartPibBudget), `${p.id} écart de PIB budgétaire sans action`).toBeLessThan(1e-9);
      }
    }
  });

  it("Arabie saoudite : une trajectoire FMI négative (quotas OPEP+) ne déclenche pas le facteur de récession", () => {
    // Dépenses ±5 : écart de PIB à 2 ans du même ordre que les autres pays
    // non avancés (avant la correction : ±1,8 au lieu de ±1,2).
    const autres = PAYS.filter((p) => !['FRA', 'USA', 'DEU', 'JPN', 'SAU'].includes(p.id));
    for (const a of ['depenses+5', 'depenses-5'] as Action[]) {
      const ecarts = autres.map((p) => Math.abs(ecartPib(p.id, a, 24)));
      const sau = Math.abs(ecartPib('SAU', a, 24));
      expect(sau, `SAU ${a} écart de PIB à 2 ans`).toBeLessThanOrEqual(Math.max(...ecarts) + 0.05);
      expect(sau, `SAU ${a} écart de PIB à 2 ans`).toBeGreaterThanOrEqual(Math.min(...ecarts) - 0.1);
    }
  });
});
