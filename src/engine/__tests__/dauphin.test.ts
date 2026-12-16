import { describe, expect, it } from "vitest";
import { etatPour } from "./helpers";
import { annonceDauphin, appliquerSuccessionForcee, creerVivier, REGLAGES_DAUPHIN, resoudreElectionDauphin, validerDauphin, continuerAvecDauphin, appliquerDauphinMensuel, type CandidatDauphin } from "../dauphin";
import { scoreDauphin } from "../elections";
import { nextTurn } from "../simulation";

const candidat = (overrides: Partial<CandidatDauphin> = {}): CandidatDauphin => ({
  id: "candidate-test", nom: "Candidate Test", origine: "chef_parti", age: 45,
  competence: 60, charisme: 60, popularite: 60, loyaute: 60, ambition: 50,
  reseau: 60, integrite: 70, ligne: "continuite", preparation: 0,
  loyauteConnue: false, integriteConnue: false, ...overrides,
});

describe("Étape 13B — succession", () => {
  it("crée un vivier déterministe sauvegardable de quatre candidats", () => {
    expect(etatPour("FRA").dauphinActif).toBe(false);
    const base = etatPour("FRA", { seed: 712, tour: 20, dauphinActif: true });
    expect(creerVivier(base)).toEqual(creerVivier(base));
    expect(creerVivier(base)).toHaveLength(REGLAGES_DAUPHIN.vivierDefaut);
  });

  it("annonce tôt avec canard boiteux et tard avec malus, sans consommer le flux global", () => {
    const d = candidat();
    const early = etatPour("FRA", { dauphinActif: true, dauphin: d, date: { mois: 1, annee: 2026 }, calendrierElections: [{ date: "2028-07", type: "dirigeant", periodiciteAns: 5, mode: "direct_2_tours" }] as never });
    const announcedEarly = annonceDauphin(early);
    expect(announcedEarly.etat.dauphinAnnonceMode).toBe("tot");
    expect(announcedEarly.etat.dauphinCanardBoiteux).toBe(true);
    const late = etatPour("FRA", { dauphinActif: true, dauphin: d, date: { mois: 1, annee: 2026 }, calendrierElections: [{ date: "2026-06", type: "dirigeant", periodiciteAns: 5, mode: "direct_2_tours" }] as never });
    const announcedLate = annonceDauphin(late);
    expect(announcedLate.etat.dauphinAnnonceMode).toBe("tard");
    expect(announcedLate.etat.dauphin?.bonusScore).toBe(REGLAGES_DAUPHIN.annonceTardiveMalus);
  });

  it("applique les validations distinctes (MAR, USA, CHN, SAU)", () => {
    expect(validerDauphin(etatPour("MAR", { dauphin: candidat({ origine: "heritier", age: 25 }) })).ok).toBe(true);
    expect(validerDauphin(etatPour("USA", { dauphin: candidat({ popularite: 49 }) })).ok).toBe(false);
    expect(validerDauphin(etatPour("USA", { dauphin: candidat({ popularite: 50 }) })).ok).toBe(true);
    const chn = candidat({ preparation: 70, preparationDepuisTour: 0 });
    expect(validerDauphin(etatPour("CHN", { tour: 59, dauphin: chn, piliers: { piliers: [{ id: "parti", satisfaction: 70 }] } as never })).ok).toBe(false);
    expect(validerDauphin(etatPour("CHN", { tour: 60, dauphin: chn, piliers: { piliers: [{ id: "parti", satisfaction: 70 }] } as never })).ok).toBe(true);
    expect(validerDauphin(etatPour("SAU", { dauphin: candidat({ reseau: 60 }) })).ok).toBe(true);
  });

  it("retient un score électoral borné et préserve les finances à la passation", () => {
    const candidate = candidat({ origine: "vice_president", charisme: 100, competence: 100 });
    const base = etatPour("USA", { dauphinActif: true, dauphin: candidate, dauphinTransitionChoix: "cooperer", statistiques: { ...etatPour("USA").statistiques, popularite: 100, dette: 987.25 }, campagne: { depensePctPib: 0.1, meetings: 4, debat: 3, promesses: 2 } });
    expect(scoreDauphin(base, 0)).toBeLessThanOrEqual(95);
    const next = continuerAvecDauphin(base);
    expect(next.president.nom).toBe(candidate.nom);
    expect(next.statistiques.dette).toBe(987.25);
    expect(next.bonusLuneDeMielMultiplicateur).toBe(0.5);
    expect(next.dauphinTransitionChoix).toBeUndefined();
    expect(next.parlement?.loisEnVigueur).toEqual(base.parlement?.loisEnVigueur);
    expect(next.ministres).toEqual(base.ministres);
  });

  it("la branche désactivée laisse l'état mensuel strictement inchangé", () => {
    const base = etatPour("FRA", { dauphinActif: false, dauphin: candidat() });
    expect(appliquerDauphinMensuel(base)).toEqual({ etat: base, changements: [] });
  });

  it("résout un scrutin éligible sans consommer un autre flux aléatoire", () => {
    const base = etatPour("FRA", {
      dauphinActif: true,
      dauphin: candidat({ reseau: 80, popularite: 90, competence: 90, charisme: 90, preparation: 70, preparationDepuisTour: 0 }),
      dauphinAnnoncee: true,
      date: { mois: 4, annee: 2032 },
      dauphinElectionDate: "2032-04",
      statistiques: { ...etatPour("FRA").statistiques, popularite: 95 },
      calendrierElections: [{ date: "2032-04", type: "dirigeant", periodiciteAns: 5, mode: "direct_2_tours", investiture: "2032-05" }] as never,
    });
    const result = resoudreElectionDauphin(base);
    expect(result.ok).toBe(true);
    expect(result.score).toBeGreaterThanOrEqual(5);
    expect(result.score).toBeLessThanOrEqual(95);
    expect(result.resultat?.gagne).toBe(true);
    expect(result.etat.dauphinPhase).toBe("transition");
    const detteAvantPassation = result.etat.statistiques.dette;
    const nouveauPresident = continuerAvecDauphin(result.etat);
    expect(nouveauPresident.president.nom).toBe(result.etat.dauphin?.nom);
    expect(nouveauPresident.statistiques.dette).toBe(detteAvantPassation);
    let poursuivie = nouveauPresident;
    for (let mois = 0; mois < 12; mois += 1) poursuivie = nextTurn(poursuivie).etat;
    expect(poursuivie.tour).toBe(nouveauPresident.tour + 12);
    expect(poursuivie.fin).toBeUndefined();
  });

  it("assure la succession forcée d'un vice-président américain légal", () => {
    const candidate = candidat({ origine: "vice_president", age: 46, preparation: 70 });
    const initial = etatPour("USA", { dauphinActif: true, dauphin: candidate });
    const forced = appliquerSuccessionForcee(initial);
    expect(forced?.president.nom).toBe(candidate.nom);
    expect(forced?.president.age).toBe(46);
    expect(forced?.statistiques.dette).toBe(initial.statistiques.dette);
    expect(forced?.fin).toBeUndefined();
    let poursuivie = forced!;
    for (let mois = 0; mois < 12; mois += 1) poursuivie = nextTurn(poursuivie).etat;
    expect(poursuivie.tour).toBe(forced!.tour + 12);
    expect(poursuivie.fin).toBeUndefined();
  });
});
