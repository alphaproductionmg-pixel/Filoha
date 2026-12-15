import { describe, expect, it } from "vitest";
import {
  CODES_FINS,
  detecterFin,
  terminerPartie,
  partieTerminee,
  scandaleActif,
} from "../fins";
import { nextTurn, initialiserPartie } from "../simulation";
import { PAYS } from "../../data/countries";
import { budgetVide } from "../budget";
import {
  choisirFinMandat,
  chanceChangementConstitution,
  risqueRefusDePartir,
} from "../fin_mandat";
import {
  calculerBilanStatistiques,
  calculerHeritage,
} from "../heritage";
import { etatPour as etatCompletPour } from "./helpers";
import type { GameState, RapportMensuel } from "../types";
const etatBase = (plus: Record<string, unknown> = {}) =>
  ({
    seed: 4,
    tour: 8,
    date: { mois: 4, annee: 2030 },
    pays: { id: "USA" },
    niveauDeJeu: "réaliste",
    age: 60,
    statistiques: {
      popularite: 30,
      stabilite: 20,
      soutienParlement: 20,
      tresor: -5,
      dette: 100,
      tauxInteretEfficace: 20,
      liberte: 50,
      tensions: 70,
    },
    piliers: {
      piliers: [{ id: "parti", satisfaction: 20, poids: 1 }],
      renverse: false,
    },
    ...plus,
  }) as unknown as GameState;
const rapport = (plus: Partial<RapportMensuel> = {}): RapportMensuel => ({
  date: { mois: 4, annee: 2030 },
  finances: {
    recettes: 10,
    depenses: 5,
    solde: 5,
    tauxInteret: 20,
    dettePourcentPib: 90,
    criseMarches: false,
  },
  changements: [],
  risques: {
    coupDetat: false,
    revolution: false,
    probaCoupDetat: 1,
    probaRevolution: 0,
  },
  sondage: { valeur: 40, marge: 3 },
  ...plus,
});
describe("Étape 13 — fins de partie et choix de mandat", () => {
  it("déclare les douze codes de fin uniques", () => {
    expect(new Set(CODES_FINS).size).toBe(12);
  });
  it("détecte chacun des douze codes du plan", () => {
    const cas: Array<
      [string, GameState, Parameters<typeof detecterFin>[1], string]
    > = [
      [
        "defaite_electorale",
        etatBase(),
        { electionPerdue: true },
        "defaite_electorale",
      ],
      [
        "renverse_parlement",
        etatBase(),
        { renverseParlement: true },
        "renverse_parlement",
      ],
      ["destitution", etatBase(), { destitution: true }, "destitution"],
      ["coup_etat", etatBase(), { rapport: rapport() }, "coup_etat"],
      [
        "revolution",
        etatBase({ piliers: { piliers: [], renverse: true } }),
        {},
        "revolution",
      ],
      [
        "ecarte_par_parti",
        etatBase({
          pays: { id: "CHN" },
          date: { mois: 10, annee: 2027 },
          calendrierElections: [{ date: "2027-10", type: "congres_parti" }],
          piliers: {
            piliers: [{ id: "parti", satisfaction: 20 }],
            renverse: false,
          },
        }),
        {},
        "ecarte_par_parti",
      ],
      ["faillite", etatBase({ failliteMois: 12 }), {}, "faillite"],
      [
        "defaite_militaire",
        etatBase(),
        { defaiteMilitaire: true },
        "defaite_militaire",
      ],
      [
        "mort_au_pouvoir",
        etatBase(),
        { mortNaturelle: true },
        "mort_au_pouvoir",
      ],
      [
        "mort_de_vieillesse",
        etatBase({ age: 100 }),
        { mortNaturelle: true },
        "mort_de_vieillesse",
      ],
    ];
    for (const [name, state, context, expected] of cas)
      expect(detecterFin(state, context)?.code, name).toBe(expected);
    const volontaire = choisirFinMandat(
      etatBase({ finMandatEnAttente: true }),
      "partir_dignement",
    );
    expect(volontaire.etat.fin?.code).toBe("depart_volontaire");
    const abdication = terminerPartie(etatBase(), {
      code: "abdication",
      date: { mois: 4, annee: 2030 },
      raison: "abdication",
    });
    expect(abdication.fin?.code).toBe("abdication");
  });
  it("une fin fige la partie sans avancer le temps", () => {
    const pays = PAYS.find((p) => p.id === "USA")!;
    const initial = initialiserPartie(pays);
    const state = {
      ...etatBase({
        fin: {
          code: "depart_volontaire",
          date: { mois: 4, annee: 2030 },
          raison: "depart_volontaire",
        },
      }),
      pays,
      statistiques: initial.statistiques,
      reperes: initial.reperes,
      politiqueFiscale: initial.politiqueFiscale,
      budget: budgetVide(),
      effetsDifferes: [],
      chocsPrix: [],
      chocPrixApplique: 0,
      dernierDiscoursMois: -1,
      capitalPolitique: 30,
      modeDepart: "classique",
      difficulte: pays.difficulte,
      evenementsActifs: false,
      seed: 42,
    } as unknown as GameState;
    expect(partieTerminee(state)).toBe(true);
    const result = nextTurn(state);
    expect(result.raison).toBe("partie_terminee");
    expect(result.etat).toBe(state);
    expect(result.etat.tour).toBe(state.tour);
  });
  it("scandale actif seulement dans les six derniers mois", () => {
    const state = etatBase({
      evenements: {
        historique: [
          { id: "scandale_ministre", date: { mois: 12, annee: 2029 } },
        ],
      },
    });
    expect(scandaleActif(state)).toBe(true);
    expect(
      scandaleActif(
        etatBase({
          evenements: {
            historique: [
              { id: "scandale_ministre", date: { mois: 1, annee: 2029 } },
            ],
          },
        }),
      ),
    ).toBe(false);
  });
  it("respecte les chances de changement constitutionnel USA et CHN", () => {
    const usa = etatBase({
      pays: { id: "USA" },
      finMandatEnAttente: true,
      capitalPolitique: 100,
    });
    expect(chanceChangementConstitution(usa)).toBe(0);
    expect(choisirFinMandat(usa, "changer_constitution").gagne).toBe(false);
    const chn = etatBase({
      pays: { id: "CHN" },
      finMandatEnAttente: true,
      capitalPolitique: 100,
      statistiques: { ...etatBase().statistiques, soutienParlement: 100 },
    });
    expect(chanceChangementConstitution(chn)).toBe(0.95);
    let succes = 0;
    for (let seed = 1; seed <= 1000; seed++) {
      const resultat = choisirFinMandat(
        { ...chn, seed },
        "changer_constitution",
      );
      if (resultat.gagne) succes++;
    }
    expect(succes).toBeGreaterThanOrEqual(900);
  });
  it("refuser de partir ajoute contestation et triple le risque mensuel", () => {
    const state = etatBase({ probaCoupDetat: 0.1, finMandatEnAttente: true });
    const result = choisirFinMandat(state, "refuser_de_partir");
    expect(result.chance).toBeCloseTo(0.3);
    expect(result.etat.statistiques.tensions).toBe(100);
    expect(result.etat.statistiques.liberte).toBe(40);
  });
  it("la faillite découverte ne termine pas la partie", () => {
    expect(
      detecterFin(etatBase({ niveauDeJeu: "decouverte", failliteMois: 20 }), {})
        ?.code,
    ).not.toBe("faillite");
  });
  it("calcule le risque de refus depuis l'attente de libertés du profil", () => {
    const france = etatBase({
      pays: { id: "FRA" },
      probaCoupDetat: 0,
      statistiques: { ...etatBase().statistiques, liberte: 100 },
    });
    expect(risqueRefusDePartir(france)).toBeCloseTo(0.255);

    const madagascar = etatBase({
      pays: { id: "MDG" },
      probaCoupDetat: 0.01,
      statistiques: { ...etatBase().statistiques, liberte: 0 },
    });
    expect(risqueRefusDePartir(madagascar)).toBeCloseTo(0.18);
    expect(
      risqueRefusDePartir({
        ...madagascar,
        statistiques: { ...madagascar.statistiques, liberte: 100 },
      }),
    ).toBeCloseTo(0.18);
  });
  it("refuser de partir en France présente un risque réel malgré proba coup nulle", () => {
    let fins = 0;
    for (let seed = 1; seed <= 100; seed += 1) {
      const resultat = choisirFinMandat(
        etatBase({
          seed,
          pays: { id: "FRA" },
          statistiques: { ...etatBase().statistiques, liberte: 50 },
          probaCoupDetat: 0,
          finMandatEnAttente: true,
        }),
        "refuser_de_partir",
      );
      if (resultat.etat.fin?.raison === "refus_de_partir") fins += 1;
    }
    expect(fins).toBeGreaterThanOrEqual(15);
  });
  it("classe le bilan sur les statistiques utiles et leur sens", () => {
    const depart = etatCompletPour("MDG").statistiques;
    const actuel = {
      ...depart,
      population: depart.population + 1_000_000,
      dette: depart.dette + 12,
    };
    const bilan = calculerBilanStatistiques(depart, actuel);

    expect(bilan.meilleure.cle).not.toBe("population");
    expect(bilan.pire.cle).toBe("dette");
    expect(bilan.pire.delta).toBeCloseTo(12);
    expect(bilan.pire.score).toBeLessThan(0);
  });
  it("applique −20 en Stabilité aux fins de coup, révolution et refus", () => {
    const depart = etatCompletPour("FRA");
    for (const code of ["coup_etat", "revolution"] as const) {
      const fin = etatCompletPour("FRA", {
        fin: { code, date: { mois: 1, annee: 2026 }, raison: code },
      });
      const axes = calculerHeritage(fin, depart, 1, [2026]);
      expect(axes.stabilite).toBe(30);
    }
    const refus = etatCompletPour("FRA", {
      fin: {
        code: "revolution",
        date: { mois: 1, annee: 2026 },
        raison: "refus_de_partir",
      },
    });
    expect(calculerHeritage(refus, depart, 1, [2026]).stabilite).toBe(30);
  });
});
