import { describe, expect, it } from "vitest";
import { etatPour } from "./helpers";
import type { GameState } from "../types";
import { appliquerAgenda, rythmeAutorise } from "../agenda";
import { appliquerHabitudesDuMois } from "../sante";
import { HABITUDES_PAR_DEFAUT, appliquerSanteMensuelle, esperanceAvecMultiplicateur, esperanceDirigeant, multHabitudes, multSante, multSoins, multTabac } from "../sante";
import { nextTurn } from "../simulation";
import { finNaturelleAffichee, risqueMortMensuel, tirageMort } from "../vie";
import { multVie } from "../sante";

describe("Étape 13B — santé et agenda, partie 1", () => {
  it("préserve strictement la simulation quand la vie détaillée est désactivée ou absente", () => {
    for (const pays of ["MDG", "FRA", "USA", "JPN", "NGA"]) {
      let sansChamp = etatPour(pays, { ageActif: false, electionsActives: false, evenementsActifs: false });
      let desactive = etatPour(pays, { ageActif: false, electionsActives: false, evenementsActifs: false, vieDetailleeActive: false });
      for (let i = 0; i < 24; i += 1) {
        sansChamp = nextTurn(sansChamp).etat;
        desactive = nextTurn(desactive).etat;
      }
      expect(desactive.statistiques).toEqual(sansChamp.statistiques);
      expect(desactive.capitalPolitique).toBe(sansChamp.capitalPolitique);
      expect(desactive.date).toEqual(sansChamp.date);
    }
  });
  it("ramène le risque tabac à la moyenne nationale (NGA et EGY)", () => {
    expect(multTabac("NGA", { ...HABITUDES_PAR_DEFAUT, fumeur: true })).toBeGreaterThan(2.5);
    expect(multTabac("NGA", { ...HABITUDES_PAR_DEFAUT, fumeur: true })).toBeLessThan(2.7);
    expect(multTabac("EGY", { ...HABITUDES_PAR_DEFAUT, fumeur: true })).toBeGreaterThan(1.45);
    expect(multTabac("EGY", { ...HABITUDES_PAR_DEFAUT, fumeur: true })).toBeLessThan(1.55);
  });
  it("applique exactement le rapport 0,728 pour quatre habitudes favorables", () => {
    const mauvaises = { ...HABITUDES_PAR_DEFAUT, poidsNormal: false, alimentationSaine: false };
    const bonnes = { ...mauvaises, poidsNormal: true, sportRegulier: true, alimentationSaine: true, alcoolModere: true };
    expect(multHabitudes(bonnes) / multHabitudes(mauvaises)).toBeCloseTo(0.728, 3);
  });
  it("borne l'espérance affichée entre +8 et −15 ans sur des états variés", () => {
    const base = etatPour("FRA", { vieDetailleeActive: true, age: 55 });
    for (let i = 0; i < 10_000; i += 1) {
      const etat = { ...base, santeDirigeant: i % 101, habitudes: { ...HABITUDES_PAR_DEFAUT, fumeur: i % 2 === 0, poidsNormal: i % 3 === 0, sportRegulier: i % 5 === 0, alimentationSaine: i % 7 === 0, alcoolModere: i % 11 === 0 } };
      const diff = esperanceDirigeant(etat) - finNaturelleAffichee("FRA", 55);
      expect(diff).toBeGreaterThanOrEqual(-15.000001);
      expect(diff).toBeLessThanOrEqual(8.000001);
    }
    expect(multSante(100)).toBe(0.5);
    expect(multSante(50)).toBe(1);
    expect(multSante(20)).toBe(3);
  });
  it("calcule une espérance mensuelle cohérente avec le risque et borne l'écart du multiplicateur", () => {
    const age = 50;
    const reference = finNaturelleAffichee("FRA", age);
    let survie = 1;
    let esperanceReference = age;
    for (let k = 0; k < (100 - age) * 12; k += 1) {
      survie *= 1 - Math.min(1, risqueMortMensuel("FRA", age + k / 12));
      esperanceReference += survie / 12;
    }
    expect(Math.abs(esperanceAvecMultiplicateur("FRA", age, 1) - esperanceReference)).toBeLessThanOrEqual(0.01);
    const habitudesM1 = HABITUDES_PAR_DEFAUT;
    const facteurSansSante = multTabac("FRA", habitudesM1) * multHabitudes(habitudesM1) * multSoins("FRA");
    const santeM1 = 50 - (1 / facteurSansSante - 1) * 15;
    const etatM1 = etatPour("FRA", { vieDetailleeActive: true, age, president: { ...etatPour("FRA").president, age }, habitudes: habitudesM1, santeDirigeant: santeM1 });
    expect(multVie(etatM1)).toBeCloseTo(1, 12);
    expect(Math.abs(esperanceDirigeant(etatM1) - reference)).toBeLessThanOrEqual(0.01);
    const fumeur = etatPour("FRA", { vieDetailleeActive: true, age, president: { ...etatPour("FRA").president, age }, habitudes: { ...HABITUDES_PAR_DEFAUT, fumeur: true }, santeDirigeant: 50 });
    const ecartFumeur = esperanceAvecMultiplicateur("FRA", age, multVie(fumeur)) - esperanceAvecMultiplicateur("FRA", age, 1);
    expect(ecartFumeur).toBeGreaterThanOrEqual(-4.3);
    expect(ecartFumeur).toBeLessThanOrEqual(-3.4);
    const base = etatPour("FRA", { vieDetailleeActive: true, age });
    for (let i = 0; i < 10_000; i += 1) {
      const etat = {
        ...base,
        santeDirigeant: i % 101,
        habitudes: {
          ...HABITUDES_PAR_DEFAUT,
          fumeur: i % 2 === 0,
          poidsNormal: i % 3 === 0,
          sportRegulier: i % 5 === 0,
          alimentationSaine: i % 7 === 0,
          alcoolModere: i % 11 === 0,
        },
        maladieGraveMoisRestants: i % 13 === 0 ? 6 : 0,
        soinsEtrangerCeMois: i % 17 === 0,
      };
      const m = multVie(etat);
      const ecart = esperanceAvecMultiplicateur("FRA", age, m) - esperanceAvecMultiplicateur("FRA", age, 1);
      expect(ecart).toBeGreaterThanOrEqual(-15.01);
      expect(ecart).toBeLessThanOrEqual(8.01);
    }
  });
  it("fait évoluer la santé vers sa référence d'âge et d'habitudes avec une cause explicite", () => {
    let etat = etatPour("FRA", {
      vieDetailleeActive: true,
      age: 50,
      president: { ...etatPour("FRA").president, age: 50 },
      habitudes: HABITUDES_PAR_DEFAUT,
      rythme: "equilibre",
      stress: 30,
      santeDirigeant: 95,
      seed: 42,
      statistiques: { ...etatPour("FRA").statistiques, tensions: 40 },
    });
    let rapportFinal: ReturnType<typeof appliquerSanteMensuelle>;
    for (let mois = 0; mois < 240; mois += 1) {
      rapportFinal = appliquerSanteMensuelle(etat);
      etat = { ...rapportFinal.etat, tour: etat.tour + 1 };
      if ((mois + 1) % 12 === 0) {
        etat = { ...etat, age: (etat.age ?? 50) + 1, president: { ...etat.president, age: (etat.president.age ?? 50) + 1 } };
      }
    }
    expect(etat.age).toBe(70);
    expect(etat.santeDirigeant).toBeGreaterThanOrEqual(68);
    expect(etat.santeDirigeant).toBeLessThanOrEqual(80);
    expect(rapportFinal!.changements.find((c) => c.cle === "santeDirigeant")?.causes.some((cause) => cause.cause === "Âge et hygiène de vie")).toBe(true);
  });
  it("attend douze mois pour changer une habitude et permet une rechute au stress élevé", () => {
    let etat = etatPour("FRA", { vieDetailleeActive: true, stress: 30, habitudes: { ...HABITUDES_PAR_DEFAUT, fumeur: true }, habitudesSouhaitees: { ...HABITUDES_PAR_DEFAUT, fumeur: false }, moisHabitudesEnAttente: 0 });
    for (let i = 0; i < 11; i += 1) etat = appliquerHabitudesDuMois(etat);
    expect(etat.habitudes?.fumeur).toBe(true);
    etat = appliquerHabitudesDuMois(etat);
    expect(etat.habitudes?.fumeur).toBe(false);
    expect(etat.habitudes?.etapeArretTabac).toBe(1);
    etat.stress = 71;
    etat = appliquerHabitudesDuMois(etat);
    expect(etat.habitudes?.fumeur).toBe(true);
    expect(etat.habitudes?.etapeArretTabac).toBe(0);
  });
  it("interdit le ressourcement en crise et nomme les effets de l'absence", () => {
    expect(rythmeAutorise("ressourcement", true)).toBe(false);
    expect(rythmeAutorise("ressourcement", false)).toBe(true);
    const base = etatPour("FRA", { vieDetailleeActive: true, rythme: "personnalise", travailPersonnalise: 2 });
    const resultat = appliquerAgenda(base);
    expect(resultat.etat.statistiques.popularite).toBe(base.statistiques.popularite - 2);
    expect(resultat.changements.find((c) => c.cle === "popularite")?.causes[0].cause).toBe("Président absent");
    const rapport = nextTurn(etatPour("FRA", { vieDetailleeActive: true, ageActif: false, electionsActives: false, evenementsActifs: false, rythme: "crise", stress: 30 })).rapport;
    expect(rapport.changements.find((c) => c.cle === "stress")?.causes.some((cause) => cause.cause === "Rythme Mode crise")).toBe(true);
    const vacances = appliquerAgenda(etatPour("MDG", { vieDetailleeActive: true, rythme: "equilibre", stress: 50, santeDirigeant: 70, vacancesEnCours: { moisRestants: 1, type: "longues", lieu: "luxueuse" } }));
    expect(vacances.etat.statistiques.popularite).toBeLessThan(etatPour("MDG").statistiques.popularite);
    expect(vacances.etat.stress).toBeLessThan(50);
    expect(vacances.etat.santeDirigeant).toBeGreaterThan(70);
  });
  it("garde une durée de vie moyenne plausible pour 10 000 dirigeants français de 60 ans", () => {
    const base = etatPour("FRA", { vieDetailleeActive: true, age: 60, santeDirigeant: 50, habitudes: { ...HABITUDES_PAR_DEFAUT, poidsNormal: true, sportRegulier: false, alimentationSaine: true, alcoolModere: false } });
    let total = 0;
    for (let i = 0; i < 10_000; i += 1) {
      const fumeur = i < 3_590;
      const dirigeant = { ...base, seed: i + 1, habitudes: { ...base.habitudes!, fumeur } };
      const multiplicateur = multVie(dirigeant);
      let ageMort = 60;
      for (let tour = 0; tour < 12 * 45; tour += 1) {
        ageMort = 60 + Math.floor(tour / 12);
        if (tirageMort(dirigeant.seed, tour, "FRA", ageMort, undefined, multiplicateur)) break;
      }
      total += ageMort;
    }
    const moyenne = total / 10_000;
    expect(moyenne).toBeGreaterThanOrEqual(82);
    expect(moyenne).toBeLessThanOrEqual(86);
  });
  it("sur 10 000 tirages Découverte, aucune mort programmée n'arrive sans deux alertes", () => {
    const base = etatPour("MDG", { vieDetailleeActive: false, ageActif: true, electionsActives: false, evenementsActifs: false, niveauDeJeu: "decouverte", age: 90, president: { ...etatPour("MDG").president, age: 90 } });
    let mortsTestees = 0;
    for (let graine = 1; graine <= 10_000; graine += 1) {
      if (!tirageMort(graine, 0, "MDG", 90)) continue;
      mortsTestees += 1;
      let courant: GameState = { ...base, seed: graine, vieEnCours: { mortAuTour: 13, alertesEmises: 0 } };
      let alertes = 0;
      for (let mois = 0; mois < 14 && !courant.fin; mois += 1) {
        const resultat = nextTurn(courant);
        alertes += resultat.rapport.messagesEtape13?.filter((m) => m.cle === "alerte_medicale").length ?? 0;
        courant = resultat.etat;
      }
      expect(courant.fin?.code).toBe("mort_au_pouvoir");
      expect(alertes).toBe(2);
    }
    expect(mortsTestees).toBeGreaterThan(0);
  });
});
