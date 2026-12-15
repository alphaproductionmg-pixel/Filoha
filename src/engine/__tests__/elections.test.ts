import { describe, expect, it } from "vitest";
import { ELECTIONS } from "../../data/elections";
import { PAYS } from "../../data/countries";
import { listeScenarios } from "../scenarios";
import { nextTurn, initialiserPartie } from "../simulation";
import {
  resoudreVote,
  partSiegesCube,
  genererResultatElection,
} from "../elections";
import { creerGenerateur } from "../random";
import {
  ageMinimum,
  ageValide,
  finNaturelleAffichee,
  risqueMortMensuel,
} from "../vie";
import { profilPaysParId } from "../../data/profils";
import { useJeuStore } from "../../store/gameStore";
import { appliquerEtape13 } from "../etape13";
import { tirageMort } from "../vie";
import { migrerEtat } from "../migrations";
import { calculerHeritage, croissanceFmiMoyenne } from "../heritage";
import { etatPour } from "./helpers";

describe("Étape 13 — calendrier, élections, âge et migration des règles", () => {
  it("désactivées, les options nouvelles n'affectent pas le tour legacy", () => {
    const pays = PAYS.find((p) => p.id === "FRA")!;
    const { statistiques, politiqueFiscale, reperes } = initialiserPartie(pays);
    const etat: any = {
      version: 11,
      pays,
      president: {
        nom: "Test",
        genre: "masculin",
        avatar: "",
        parti: "",
        ideologie: "centre",
      },
      date: { mois: 1, annee: 2026 },
      difficulte: pays.difficulte,
      niveauDeJeu: "réaliste",
      modeDepart: "classique",
      seed: 9821,
      tour: 0,
      politiqueFiscale,
      reperes,
      statistiques,
      effetsDifferes: [],
      capitalPolitique: 30,
      dernierDiscoursMois: -1,
      budget: { variationsImpots: {}, variationsPostes: {} },
      chocsPrix: [],
      chocPrixApplique: 0,
      evenementsActifs: false,
      evenements: {
        enCours: [],
        historique: [],
        derniereApparition: {},
        drapeaux: [],
      },
    };
    const legacy = nextTurn(etat);
    const togglesOff = nextTurn({
      ...etat,
      electionsActives: false,
      ageActif: false,
    });
    expect(togglesOff.etat.statistiques).toEqual(legacy.etat.statistiques);
    expect(togglesOff.rapport).toEqual(legacy.rapport);
  });
  it("calendriers du plan : scrutin brésilien, argentin, américain, russe et absences monarchiques", () => {
    expect(ELECTIONS.BRA.calendrier[0]).toMatchObject({
      date: "2026-10",
      investiture: "2027-01-05",
    });
    expect(ELECTIONS.ARG.calendrier[0]).toMatchObject({
      date: "2027-10",
      type: "dirigeant",
    });
    expect(ELECTIONS.USA.calendrier.map((e) => e.date)).toEqual([
      "2026-11",
      "2028-11",
    ]);
    expect(
      ELECTIONS.RUS.calendrier.find((e) => e.type === "dirigeant")?.date,
    ).toBe("2030-03");
    expect(ELECTIONS.MAR.calendrier.some((e) => e.type === "dirigeant")).toBe(
      false,
    );
    expect(ELECTIONS.SAU.calendrier.some((e) => e.type === "dirigeant")).toBe(
      false,
    );
    expect(ELECTIONS.NGA.calendrier[0].date).toBe("2027-01");
    const scenario = listeScenarios().find((s) => s.id === "NGA_2026")!;
    expect(scenario.evenements_programmes[0].date).toBe("2027-01");
    expect(scenario.sources.join(" ")).toContain(
      "inecnigeria.org/elections/calendar",
    );
  });
  it("limites de mandats corrigées dans les profils et paramètres", () => {
    for (const id of ["USA", "NGA", "ZAF", "MDG", "EGY", "RUS"]) {
      expect(ELECTIONS[id].limiteMandats).toBe("2_a_vie");
      expect(profilPaysParId(id)?.systeme_politique.limite_mandats).toBe(
        "2_a_vie",
      );
    }
    for (const id of ["FRA", "BRA", "ARG"])
      expect(ELECTIONS[id].limiteMandats).toBe("2_consecutifs");
  });
  it("résout les seuils argentins et la loi du cube indienne", () => {
    expect(resoudreVote("ARG", 41, { avanceSecond: 11 }).secondTour).toBe(
      false,
    );
    expect(resoudreVote("ARG", 41, { avanceSecond: 9 }).secondTour).toBe(true);
    expect(partSiegesCube(55)).toBeGreaterThan(64);
    expect(partSiegesCube(55)).toBeLessThan(66);
  });
  it("les élections contrôlées russes sont gagnées sans crise sur 1 000 tirages", () => {
    for (let i = 0; i < 1000; i++) {
      const result = genererResultatElection("RUS", "2030-03", {
        seed: i + 1,
        tour: 40,
        popularite: 2,
        crisePiliers: false,
      });
      expect(result.gagne).toBe(true);
      expect(result.scoreAffiche).toBeGreaterThanOrEqual(50);
      expect(result.scoreAffiche).toBeLessThanOrEqual(99);
    }
  });
  it("applique les seuils d'âge constitutionnels", () => {
    expect(ageMinimum("CHN")).toBe(45);
    expect(ageValide("CHN", 44)).toBe(false);
    expect(ageValide("CHN", 45)).toBe(true);
    expect(ageValide("ARG", 30)).toBe(true);
    expect(ageMinimum("USA")).toBe(35);
  });
  it("les risques mensuels et âges affichés concordent aux références du plan (15 pays)", () => {
    const refs: Record<string, [number, number, number]> = {
      MDG: [0.0020341, 72.8, 76.4],
      FRA: [0.000837, 81.5, 83.4],
      USA: [0.0010662, 79.6, 82.1],
      CHN: [0.0011909, 77.3, 79.5],
      RUS: [0.0022421, 72.5, 77.3],
      BRA: [0.0011909, 77.6, 80.4],
      NGA: [0.001736, 74.1, 77.1],
      IND: [0.0016991, 74.3, 77.8],
      DEU: [0.0009424, 80.2, 81.9],
      JPN: [0.0006455, 82.4, 83.8],
      ZAF: [0.0026269, 70.9, 76.1],
      MAR: [0.0010839, 78.1, 80.1],
      EGY: [0.001959, 73.1, 75.4],
      SAU: [0.0007671, 80.4, 81.9],
      ARG: [0.0012446, 77.4, 79.7],
    };
    for (const [id, [risk, age45, age60]] of Object.entries(refs)) {
      expect(risqueMortMensuel(id, 62)).toBeCloseTo(risk, 4);
      expect(finNaturelleAffichee(id, 45)).toBeCloseTo(age45, 1);
      expect(finNaturelleAffichee(id, 60)).toBeCloseTo(age60, 1);
    }
  });
  it("calcule la prospérité à 50 quand la croissance du joueur égale la prévision FMI", () => {
    const debut = etatPour("FRA");
    const actuel = { ...debut, statistiques: { ...debut.statistiques } };
    const annees = [2026, 2027, 2028, 2029, 2030, 2031];
    const moyenne = croissanceFmiMoyenne("FRA", annees);
    expect(calculerHeritage(actuel, debut, moyenne, annees).prosperite).toBe(
      50,
    );
  });
  it("simule une mortalité française plausible et reproductible", () => {
    const ages: number[] = [];
    for (let n = 0; n < 10000; n++) {
      const gen = creerGenerateur(n + 1);
      let age = 60;
      let tours = 0;
      while (age < 100 && tours < 480) {
        if (gen.probabilite(risqueMortMensuel("FRA", age))) break;
        tours++;
        if (tours % 12 === 0) age++;
      }
      ages.push(age);
    }
    const moyenne = ages.reduce((s, a) => s + a, 0) / ages.length;
    expect(moyenne).toBeGreaterThan(82);
    expect(moyenne).toBeLessThan(85);
    expect(Math.max(...ages)).toBeLessThanOrEqual(100);
  });
  it("le store démarre avec élections et âge désactivés", () => {
    useJeuStore
      .getState()
      .demarrerPartie(PAYS.find((p) => p.id === "MDG")!, {
        nom: "Test",
        genre: "masculin",
        avatar: "",
        parti: "",
        ideologie: "centre",
      });
    const partie = useJeuStore.getState().partie!;
    expect(partie.electionsActives).toBe(false);
    expect(partie.ageActif).toBe(false);
    useJeuStore.getState().quitterPartie();
  });
  it("Découverte diffère une mort aléatoire de 12 mois et émet deux alertes", () => {
    let seed = 1;
    while (!tirageMort(seed, 1, "FRA", 60)) seed++;
    const stats: any = {
      dette: 100,
      tauxInteretEfficace: 2,
      tresor: 10,
      popularite: 50,
      stabilite: 50,
      soutienParlement: 50,
      liberte: 50,
      tensions: 20,
    };
    const make = (tour: number, vieEnCours?: any) =>
      ({
        seed,
        tour,
        date: { mois: 1 + (tour % 12), annee: 2026 + Math.floor(tour / 12) },
        pays: { id: "FRA" },
        president: { nom: "Test", age: 60 },
        age: 60,
        ageActif: true,
        electionsActives: false,
        niveauDeJeu: "decouverte",
        statistiques: stats,
        vieEnCours,
        failliteMois: 0,
      }) as any;
    const report = (date: any) =>
      ({
        date,
        finances: {
          recettes: 10,
          depenses: 9,
          solde: 1,
          tauxInteret: 2,
          dettePourcentPib: 50,
          criseMarches: false,
        },
        changements: [],
        risques: {
          coupDetat: false,
          revolution: false,
          probaCoupDetat: 0,
          probaRevolution: 0,
        },
        sondage: { valeur: 50, marge: 3 },
      }) as any;
    const first = appliquerEtape13(
      make(1),
      make(1),
      report({ mois: 2, annee: 2026 }),
    );
    expect(first.etat.vieEnCours?.mortAuTour).toBe(13);
    expect(first.rapport.messagesEtape13).toHaveLength(1);
    const second = appliquerEtape13(
      make(6, first.etat.vieEnCours),
      make(7, first.etat.vieEnCours),
      report({ mois: 8, annee: 2026 }),
    );
    expect(second.rapport.messagesEtape13).toHaveLength(1);
    expect(second.etat.vieEnCours?.alertesEmises).toBe(2);
    const death = appliquerEtape13(
      make(12, second.etat.vieEnCours),
      make(13, second.etat.vieEnCours),
      report({ mois: 2, annee: 2027 }),
    );
    expect(death.etat.fin?.code).toBe("mort_au_pouvoir");
  });
  it("à la mort d'un roi marocain, l'héritier de 22 ans poursuit la partie", () => {
    const state: any = {
      seed: 2,
      tour: 1,
      date: { mois: 2, annee: 2026 },
      pays: { id: "MAR" },
      president: { nom: "Roi", age: 100 },
      age: 100,
      ageActif: true,
      electionsActives: false,
      niveauDeJeu: "réaliste",
      statistiques: {
        dette: 1,
        tauxInteretEfficace: 2,
        tresor: 10,
        popularite: 50,
        stabilite: 50,
        soutienParlement: 50,
        liberte: 50,
        tensions: 20,
      },
      failliteMois: 0,
    };
    const r: any = {
      date: { mois: 2, annee: 2026 },
      finances: {
        recettes: 10,
        depenses: 9,
        solde: 1,
        tauxInteret: 2,
        dettePourcentPib: 50,
        criseMarches: false,
      },
      changements: [],
      risques: {
        coupDetat: false,
        revolution: false,
        probaCoupDetat: 0,
        probaRevolution: 0,
      },
      sondage: { valeur: 50, marge: 3 },
    };
    const res = appliquerEtape13(state, state, r);
    expect(res.etat.president.age).toBe(22);
    expect(res.etat.fin).toBeUndefined();
  });
  it("migre une sauvegarde et restaure des options nouvelles sans divergence", () => {
    const pays = PAYS.find((p) => p.id === "MDG")!;
    const initial = initialiserPartie(pays);
    const sauvegarde: any = {
      version: 11,
      pays,
      president: {
        nom: "Test",
        genre: "masculin",
        avatar: "",
        parti: "",
        ideologie: "centre",
        age: 42,
      },
      date: { mois: 5, annee: 2028 },
      difficulte: pays.difficulte,
      niveauDeJeu: "réaliste",
      modeDepart: "classique",
      seed: 7788,
      tour: 28,
      statistiques: initial.statistiques,
      reperes: initial.reperes,
      politiqueFiscale: initial.politiqueFiscale,
    };
    const a = migrerEtat(sauvegarde);
    const b = migrerEtat(sauvegarde);
    expect(a.ok).toBe(true);
    expect(b.ok).toBe(true);
    if (a.ok && b.ok) {
      expect(a.etat.version).toBe(12);
      expect(a.etat.electionsActives).toBe(false);
      expect(a.etat.ageActif).toBe(false);
      expect(a.etat.age).toBe(42);
      expect(nextTurn(a.etat)).toEqual(nextTurn(b.etat));
    }
  });
});
