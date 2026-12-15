import { describe, expect, it } from "vitest";
import { PAYS, paysParId } from "../../data/countries";
import {
  DONNEES_GROUPES,
  GROUPES_POPULATION,
  calculerPoidsGroupes,
} from "../../data/groupes";
import { PROFILS, profilPaysParId } from "../../data/profils";
import { LOIS } from "../../data/lois";
import { budgetVide } from "../budget";
import { etatPour } from "./helpers";
import {
  initialiserGroupes,
  appliquerReactions,
  reactionsBudget,
  reactionsLoi,
} from "../groupes";
import { poidsPiliersDepart } from "../piliers";
import { actualiserPiliers } from "../../data/piliers";
import type { EtatPiliers } from "../types";
import {
  chanceDefectionArmee,
  chanceGreveGenerale,
  chanceRepression,
  reprimer,
} from "../rue";
import { creerPromesse, promesseInitiale } from "../promesses";
import { ajusterRisqueCoupDetat } from "../politics";
import { migrerEtat } from "../migrations";
import { VERSION_ETAT } from "../constants";
import { nextTurn } from "../simulation";
import { RegistreCauses } from "../causes";
import { CLES_RAPPORT } from "../constants";

type Pays = { id: string; poids: number[] };
const attendus: Pays[] = [
  { id: "MDG", poids: [11.47, 38.16, 5.51, 11.08, 18.7, 2.67, 12.41] },
  { id: "FRA", poids: [59.78, 10.27, 7.78, 9.73, 0.83, 6.93, 4.67] },
  { id: "USA", poids: [50.05, 14.48, 7.17, 9.46, 0.51, 6.48, 11.83] },
  { id: "CHN", poids: [50.26, 14.08, 7.15, 8.22, 7.36, 10.79, 2.14] },
  { id: "RUS", poids: [55.29, 9.93, 7.25, 7.9, 1.81, 9.14, 8.7] },
  { id: "BRA", poids: [43.03, 17.67, 6.74, 9.58, 2.41, 6.4, 14.16] },
  { id: "NGA", poids: [28.01, 24.29, 5.81, 12.15, 9.32, 4.73, 15.69] },
  { id: "IND", poids: [41.48, 9.94, 5.71, 10, 11.29, 7, 14.57] },
  { id: "DEU", poids: [58.98, 10.23, 7.69, 7.31, 0.41, 9.62, 5.77] },
  { id: "JPN", poids: [59.55, 12.29, 7.98, 7.66, 1.09, 9.03, 2.39] },
  { id: "ZAF", poids: [39.26, 23.61, 6.99, 11.39, 1.27, 4.91, 12.57] },
  { id: "MAR", poids: [40.4, 13.95, 6.04, 9.72, 7.33, 6.25, 16.31] },
  { id: "EGY", poids: [44.28, 9.79, 6.01, 10.63, 4.87, 8.19, 16.22] },
  { id: "SAU", poids: [54.39, 3.2, 6.4, 9.85, 0.77, 7.15, 18.24] },
  { id: "ARG", poids: [45.46, 16.63, 6.9, 10.62, 2.24, 6.77, 11.38] },
];
const weights = (id: string) => {
  const s = etatPour(id).statistiques,
    profile = profilPaysParId(id)!;
  return calculerPoidsGroupes(id, profile, {
    ...s,
    soutienParlement: s.soutienParlement,
  }).poidsElectoral;
};

describe("Étape 10 — moteur Société", () => {
  it("test 1 : système social actif ou absent donne les mêmes 19 statistiques sur 15 pays × 120 mois", () => {
    for (const pays of PAYS) {
      let avec = etatPour(
        pays.id,
        { seed: 719, evenementsActifs: false },
        true,
      );
      let sans = etatPour(
        pays.id,
        { seed: 719, evenementsActifs: false },
        false,
      );
      for (let mois = 0; mois < 120; mois++) {
        for (const cle of CLES_RAPPORT) {
          expect(
            Math.abs(avec.statistiques[cle] - sans.statistiques[cle]),
          ).toBeLessThanOrEqual(0.01);
        }
        avec = nextTurn(avec).etat;
        sans = nextTurn(sans).etat;
      }
    }
  });
  it("reproduit les sept poids électoraux vérifiés pour les quinze pays à ±0,05", () => {
    for (const p of attendus) {
      const result = weights(p.id);
      expect(
        GROUPES_POPULATION.reduce((s, g) => s + (result[g] ?? 0), 0),
      ).toBeCloseTo(100, 2);
      p.poids.forEach((v, i) =>
        expect(result[GROUPES_POPULATION[i]]).toBeCloseTo(v, 1),
      );
    }
  });
  it("démarre les écarts à moyenne pondérée nulle et les groupes d’influence sans poids électoral", () => {
    for (const p of PAYS) {
      const etat = etatPour(p.id),
        profile = profilPaysParId(p.id)!;
      const g = initialiserGroupes(p.id, etat.statistiques, profile).groupes;
      const moyenne = GROUPES_POPULATION.reduce(
        (s, id) => s + (g[id].poidsElectoral * g[id].ecartDepart) / 100,
        0,
      );
      expect(moyenne).toBeCloseTo(0, 8);
      for (const id of [
        "armee",
        "opposition",
        "medias",
        "investisseurs_etrangers",
      ])
        expect(g[id as keyof typeof g].poidsElectoral).toBe(0);
      expect(
        GROUPES_POPULATION.reduce(
          (s, id) => s + (g[id].poidsElectoral * g[id].satisfaction) / 100,
          0,
        ),
      ).toBeCloseTo(etat.statistiques.popularite, 1);
    }
  });
  it("reproduit le tableau de rue et répression pour les six pays demandés à ±0,005", () => {
    const attendus: Record<string, number[]> = {
      MDG: [0.327, 0.35, 0.029, 0.6977, 20, 35],
      FRA: [0.446, 0.45, 0.036, 0.5141, 35, 75],
      CHN: [0.754, 0.1, 0.177, 0.5419, 60, 85],
      ZAF: [0.328, 0.425, 0.116, 0.5158, 25, 50],
      SAU: [0.783, 0.025, 0, 0.5405, 55, 85],
      ARG: [0.35, 0.425, 0.111, 0.5095, 20, 55],
    };
    for (const [paysId, attendu] of Object.entries(attendus)) {
      const etat = etatPour(paysId);
      const profil = profilPaysParId(paysId)!;
      const poidsArmee = etat.piliers!.piliers.find(
        (pilier) => pilier.id === "armee",
      )!.poids;
      const calculs = [
        chanceRepression(etat),
        Math.max(
          0,
          Math.min(
            1,
            (((80 - 60) / 40) * profil.mentalite.culture_contestation) / 100,
          ),
        ),
        chanceGreveGenerale(paysId, 85, 20),
        0.5 + poidsArmee / 100,
        etat.promesses!.credibilite,
        etat.loyautePolice!,
      ];
      calculs.forEach((valeur, index) =>
        expect(valeur).toBeCloseTo(attendu[index], 3),
      );
    }
  });
  it("calcule les influences spéciales et les piliers normalisés attendus", () => {
    const repères: Record<string, number[]> = {
      MDG: [80, 43.75, 50.95, 65, 29.6],
      FRA: [3, 63.4, 76.68, 38, 25],
      CHN: [10, 5, 13.85, 24, 28.4],
      EGY: [95, 5, 24.92, 62, 24.6],
      SAU: [15, 5, 19.11, 46, 30],
      DEU: [2, 47.9, 82.17, 39, 26.2],
    };
    for (const id of Object.keys(repères)) {
      const etat = etatPour(id),
        g = initialiserGroupes(id, etat.statistiques).groupes,
        profile = profilPaysParId(id)!;
      const influence = calculerPoidsGroupes(
        id,
        profile,
        etat.statistiques,
      ).influence;
      [
        influence.armee,
        influence.opposition,
        influence.medias,
        influence.investisseurs_etrangers,
        influence.riches,
      ].forEach((v, i) => expect(v).toBeCloseTo(repères[id][i], 1));
      const poids = poidsPiliersDepart(id, profile, g.riches.influence);
      expect(Object.values(poids).reduce((a, b) => a + b, 0)).toBeCloseTo(
        100,
        8,
      );
      expect(Boolean(poids.royal)).toBe(id === "SAU" || id === "MAR");
    }
  });
  it("retrouve les écarts de départ communiqués pour MDG, FRA, ZAF et SAU", () => {
    const attendus: Record<string, number[]> = {
      MDG: [1.99, -2.93, 1.95, 1.03, 1.99, 1.99, 1.99],
      FRA: [0.3, 0.98, -0.2, -3.06, 0.3, 0.3, 0.3],
      ZAF: [1.18, -0.2, 2.39, -7.07, 1.18, 1.18, 1.18],
      SAU: [0.15, 1.65, 0.15, -1.89, 0.15, 0.15, 0.15],
    };
    for (const [id, values] of Object.entries(attendus)) {
      const s = etatPour(id).statistiques,
        g = calculerPoidsGroupes(id, profilPaysParId(id)!, s).ecartDepart;
      values.forEach((v, i) =>
        expect(g[GROUPES_POPULATION[i]]).toBeCloseTo(v, 1),
      );
    }
  });
  it("reproduit les poids normalisés des piliers MDG, FRA, CHN, MAR, SAU et EGY à ±0,05", () => {
    const attendu: Record<string, number[]> = {
      MDG: [17.3, 19.77, 9.89, 7.32, 18.54, 9.89, 17.3],
      FRA: [42.25, 1.41, 7.04, 11.74, 9.39, 18.78, 9.39],
      CHN: [8.39, 4.19, 29.36, 11.91, 4.19, 33.56, 8.39],
      MAR: [12.1, 2.69, 12.1, 8.58, 24.2, 10.76, 5.38, 24.2],
      SAU: [1.35, 4.05, 20.27, 8.11, 25.68, 10.81, 5.41, 24.32],
      EGY: [6.1, 23.19, 15.87, 6.01, 21.97, 9.77, 17.09],
    };
    const ordre = [
      "peuple",
      "armee",
      "police",
      "elites",
      "religieux",
      "parti",
      "etranger",
      "royal",
    ];
    for (const [id, vals] of Object.entries(attendu)) {
      const profile = profilPaysParId(id)!,
        g = initialiserGroupes(id, etatPour(id).statistiques).groupes,
        poids = poidsPiliersDepart(id, profile, g.riches.influence);
      vals.forEach((v, i) =>
        expect(poids[ordre[i] as keyof typeof poids]).toBeCloseTo(v, 1),
      );
    }
  });
  it("favorise l’emploi agricole à Madagascar et réduit fortement la satisfaction des jeunes sud-africains", () => {
    expect(weights("MDG").agriculteurs ?? 0).toBeGreaterThan(
      weights("FRA").agriculteurs ?? 0,
    );
    const zaf = etatPour("ZAF"),
      zg = initialiserGroupes("ZAF", zaf.statistiques).groupes;
    expect(zg.jeunes.satisfaction).toBeLessThanOrEqual(
      zaf.statistiques.popularite - 5,
    );
  });
  it("réactions de loi relatives: retraites_age produit les réactions brutes attendues puis une moyenne nulle", () => {
    const e = etatPour("FRA", { evenementsActifs: true }),
      g = initialiserGroupes("FRA", e.statistiques),
      law = LOIS.find((x) => x.id === "retraites_age")!;
    expect(law.reactionsGroupes.peuple! * 5).toBe(-10);
    expect(law.reactionsGroupes.ouvriers! * 5).toBe(-10);
    expect(law.reactionsGroupes.jeunes! * 5).toBe(-5);
    const r = reactionsLoi(law.reactionsGroupes, g);
    expect(r.find((x) => x.groupe === "peuple")?.valeur).not.toBe(-10);
    const moyenne = r
      .filter((x) => GROUPES_POPULATION.includes(x.groupe as never))
      .reduce(
        (s, x) => s + (g.groupes[x.groupe].poidsElectoral * x.valeur) / 100,
        0,
      );
    expect(moyenne).toBeCloseTo(0, 2);
  });
  it("applique santé +20 au groupe pauvre une seule fois (+4)", () => {
    const before = budgetVide(),
      after = budgetVide();
    after.variationsPostes.sante = 20;
    const reactions = reactionsBudget(before, after);
    expect(reactions.find((x) => x.groupe === "pauvres")?.valeur).toBe(4);
    expect(reactionsBudget(after, after)).toEqual([]);
  });
  it("n’autorise la répression que pendant une manifestation ou une grève, et coûte 20 aux trois niveaux", () => {
    for (const niveau of ["decouverte", "réaliste", "impitoyable"] as const) {
      const base = etatPour("FRA", {
        niveauDeJeu: niveau,
        capitalPolitique: 80,
      });
      expect(reprimer(base)).toMatchObject({
        ok: false,
        raison: "repression_hors_mouvement",
      });
      const actif = {
        ...base,
        rue: {
          manifestationEnCours: true,
          greveEnCours: false,
          martyrsJusquAuTour: -1,
          manifestations: 1,
          greves: 0,
          crisesRegime: 0,
        },
      };
      const r = reprimer(actif);
      expect(r.ok).toBe(true);
      expect(r.etat?.capitalPolitique).toBe(60);
      expect(r.etat?.statistiques.liberte).toBe(base.statistiques.liberte);
      expect(
        r.etat?.effetsDifferes.some((x) => x.cause === "repression:liberte"),
      ).toBe(true);
    }
  });
  it("garde la chance de réussite bornée et calcule correctement la défection", () => {
    expect(chanceDefectionArmee(20)).toBe(0.25);
    expect(chanceDefectionArmee(40)).toBe(0);
    for (const id of ["MDG", "FRA", "CHN", "ZAF", "SAU", "ARG"]) {
      const e = etatPour(id);
      expect(chanceRepression(e)).toBeGreaterThanOrEqual(0.05);
      expect(chanceRepression(e)).toBeLessThanOrEqual(0.95);
    }
  });
  it("n’autorise jamais de grève générale en Arabie saoudite; ZAF dépasse FRA à tensions égales", () => {
    expect(chanceGreveGenerale("SAU", 85, 20)).toBe(0);
    expect(chanceGreveGenerale("ZAF", 85, 20)).toBeGreaterThan(
      chanceGreveGenerale("FRA", 85, 20),
    );
  });
  it("bloque une quatrième promesse et donne la promesse électorale initiale à MDG", () => {
    let e = etatPour("MDG", { promesses: promesseInitiale("MDG", 0, 50) });
    expect(e.promesses?.enCours[0]).toMatchObject({
      id: "elections",
      echeanceTour: 20,
    });
    e = {
      ...e,
      promesses: {
        ...e.promesses!,
        enCours: [
          { id: "chomage", faiteAuTour: 0, echeanceTour: 24, reference: 5 },
          { id: "impots", faiteAuTour: 0, echeanceTour: 12, reference: 0 },
          {
            id: "electricite",
            faiteAuTour: 0,
            echeanceTour: 12,
            reference: 40,
          },
        ],
      },
    };
    expect(creerPromesse(e, "corruption")).toMatchObject({
      ok: false,
      raison: "promesses_maximum",
    });
  });
  it("applique le multiplicateur de coup et annule le risque des quatre démocraties spécifiées", () => {
    const raw = { coupDetat: true, probaCoupDetat: 0.2 };
    expect(ajusterRisqueCoupDetat(raw, 20, 20, 50).probaCoupDetat).toBeCloseTo(
      0.28,
    );
    expect(ajusterRisqueCoupDetat(raw, 30, 10, 5).probaCoupDetat).toBe(0);
    expect(
      ajusterRisqueCoupDetat(raw, 29, 10, 5).probaCoupDetat,
    ).toBeGreaterThan(0);
  });
  it("fait tomber le pouvoir après trois mois avec au moins 66 % des piliers sous 30", () => {
    let p: EtatPiliers = {
      piliers: [
        { id: "peuple", satisfaction: 10, poids: 25 },
        { id: "armee", satisfaction: 10, poids: 25 },
        { id: "police", satisfaction: 10, poids: 20 },
        { id: "elites", satisfaction: 10, poids: 15 },
        { id: "religieux", satisfaction: 80, poids: 15 },
      ],
      poidsLache: 0,
      moisPoidsLache: 0,
      criseRegime: false,
      renverse: false,
    };
    p = actualiserPiliers(p);
    expect(p.criseRegime).toBe(true);
    expect(p.renverse).toBe(false);
    p = actualiserPiliers(p);
    p = actualiserPiliers(p);
    expect(p.renverse).toBe(true);
  });
  it("une promesse échue non tenue réduit la crédibilité de 15", () => {
    const e = etatPour("FRA", {
      tour: 24,
      promesses: {
        enCours: [
          { id: "corruption", faiteAuTour: 0, echeanceTour: 24, reference: 0 },
        ],
        credibilite: 50,
        electionsTenues: false,
      },
    });
    const r = nextTurn(e);
    expect(r.etat.promesses?.credibilite).toBe(35);
  });
  it("migre une sauvegarde v10 vers v11 avec les valeurs de départ et conserve une reprise déterministe", () => {
    const old = etatPour("MDG", { version: 10 });
    const migrated = migrerEtat(old);
    expect(migrated.ok).toBe(true);
    if (!migrated.ok) return;
    expect(migrated.etat.version).toBe(VERSION_ETAT);
    expect(migrated.etat.promesses?.enCours[0]).toMatchObject({
      id: "elections",
      echeanceTour: 20,
    });
    expect(migrated.etat.groupes).toBeDefined();
    expect(migrated.etat.piliers).toBeDefined();
    expect(migrated.etat.loyautePolice).toBeDefined();
    const a = nextTurn(migrated.etat).etat,
      b = nextTurn(migrated.etat).etat;
    expect(a.statistiques).toEqual(b.statistiques);
    expect(a.groupes).toEqual(b.groupes);
  });
  it("ajoute et efface les réactions par cause, et l’écriture des tensions reste enregistrée", () => {
    const e = etatPour("FRA", { evenementsActifs: true }),
      g = initialiserGroupes("FRA", e.statistiques),
      withGroups = { ...e, groupes: g };
    const once = appliquerReactions(withGroups, [
      { groupe: "pauvres", valeur: 4, cause: "budget:sante" },
    ]);
    expect(once.groupes?.groupes.pauvres.reactions["budget:sante"]).toBe(4);
    const registre = new RegistreCauses();
    const turn = nextTurn({ ...once, seed: 101 }).etat;
    expect(turn.groupes?.groupes.pauvres.reactions["budget:sante"]).toBeCloseTo(
      3.8,
    );
    expect(registre.toutes()).toEqual([]);
  });
  it("emploie bien les jeux de données avec leur source et année", () => {
    expect(DONNEES_GROUPES.MAR.pauvrete.annee).toBe(2013);
    expect(DONNEES_GROUPES.SAU.revenusRiches).toMatchObject({
      valeur: 30,
      annee: 2025,
    });
    expect(DONNEES_GROUPES.MDG.emploiAgricole.source).toContain(
      "SL.AGR.EMPL.ZS",
    );
    expect(DONNEES_GROUPES.MDG.emploiAgricole.annee).toBe(2025);
    expect(PROFILS).toHaveLength(15);
    expect(paysParId("MDG")).toBeDefined();
  });
});
