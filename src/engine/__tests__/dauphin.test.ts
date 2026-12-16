import { describe, expect, it } from "vitest";
import { etatPour } from "./helpers";
import { annonceDauphin, appliquerSuccessionForcee, creerVivier, REGLAGES_DAUPHIN, resoudreElectionDauphin, validerDauphin, continuerAvecDauphin, appliquerDauphinMensuel, compenserRival, prendreDistanceDauphin, type CandidatDauphin } from "../dauphin";
import { scoreDauphin } from "../elections";
import { genererExigence, rompreClause } from "../pacte";
import { bonusLuneDeMiel } from "../capital";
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

  it("annonce tôt même plus de 36 mois avant l'élection et utilise le seuil exact de popularité 40", () => {
    const d = candidat();
    const early = annonceDauphin(etatPour("FRA", { dauphinActif: true, dauphin: d, date: { mois: 1, annee: 2026 }, calendrierElections: [{ date: "2030-01", type: "dirigeant", periodiciteAns: 5, mode: "direct_2_tours" }] as never }));
    expect(early.etat.dauphinAnnonceMode).toBe("tot");
    const distance = (popularite: number) => prendreDistanceDauphin(etatPour("FRA", { dauphinActif: true, dauphin: d, statistiques: { ...etatPour("FRA").statistiques, popularite } }));
    expect(distance(39).ok).toBe(true);
    expect(distance(40).ok).toBe(false);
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
    const candidate = candidat({ origine: "vice_president", age: 46, preparation: 0 });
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

  it("accorde une succession légale sans préparation et termine si la validation échoue sans rival", () => {
    const vp = candidat({ origine: "vice_president", preparation: 0 });
    const usa = appliquerSuccessionForcee(etatPour("USA", { dauphinActif: true, dauphin: vp }));
    expect(usa?.president.nom).toBe(vp.nom);
    expect(usa?.dauphinForcee).toBe(true);
    const dead = etatPour("FRA", { dauphinActif: true, dauphin: candidat({ origine: "figure_nouvelle", reseau: 0 }), dauphinPhase: "interim" });
    const result = resoudreElectionDauphin(dead);
    expect(result.ok).toBe(true);
    expect(result.etat.fin?.code).toBe("mort_au_pouvoir");
    expect(result.etat.finMandatEnAttente).toBe(false);
  });

  it("tient automatiquement le scrutin après l'intérim puis fait jouer le successeur", () => {
    const d = candidat({ origine: "figure_nouvelle", reseau: 80, popularite: 100, competence: 100, charisme: 100 });
    const base = etatPour("FRA", { tour: 72, date: { mois: 1, annee: 2032 }, ageActif: false, dauphinActif: true, dauphin: d, statistiques: { ...etatPour("FRA").statistiques, popularite: 100 }, calendrierElections: [{ date: "2032-01", type: "dirigeant", periodiciteAns: 5, mode: "direct_2_tours" }] as never });
    const interim = appliquerSuccessionForcee(base)!;
    expect(interim.dauphinPhase).toBe("interim");
    const vote = nextTurn(interim).etat;
    expect(vote.tour).toBe(base.tour + 1);
    expect(vote.fin).toBeUndefined();
    expect(vote.president.nom).toBe(d.nom);
    expect(vote.anciensDirigeants ?? []).toHaveLength(0);
    const encore = nextTurn(vote).etat;
    expect(encore.tour).toBe(vote.tour + 1);
    expect(encore.fin).toBeUndefined();
  });

  it("utilise un rival de secours quand le dauphin échoue à la validation", () => {
    const bad = candidat({ id: "bad", origine: "figure_nouvelle", reseau: 0, popularite: 10 });
    const rival = candidat({ id: "rival", origine: "chef_parti", nom: "Rival", reseau: 0 });
    const state = etatPour("FRA", { dauphinActif: true, dauphin: bad, vivier: [bad, rival], dauphinAnnoncee: true, dauphinElectionDate: "2032-04", date: { mois: 4, annee: 2032 }, statistiques: { ...etatPour("FRA").statistiques, popularite: 100 } });
    const result = resoudreElectionDauphin(state);
    expect(result.ok).toBe(true);
    expect(result.etat.finMandatEnAttente).toBe(false);
    expect(result.etat.fin?.code).toBe(result.resultat?.gagne ? "depart_volontaire" : "defaite_electorale");
    expect(result.etat.dauphin?.nom).toBe("Rival");
    expect(result.etat.dauphin?.bonusScore).toBeUndefined();
  });


  it("applique le népotisme à l'annonce et compense réellement le malus d'un rival", () => {
    const famille = candidat({ origine: "famille", popularite: 60 });
    const stateFamille = etatPour("FRA", { dauphinActif: true, dauphin: famille, date: { mois: 1, annee: 2026 }, calendrierElections: [{ date: "2031-01", type: "dirigeant", periodiciteAns: 5, mode: "direct_2_tours" }] as never, statistiques: { ...etatPour("FRA").statistiques, liberte: 60, popularite: 70 } });
    const announce = annonceDauphin(stateFamille);
    expect(announce.etat.statistiques.popularite).toBe(60);
    expect(announce.etat.causesFinMandatPending?.some((cause) => cause.cause === "Népotisme")).toBe(true);

    const d = candidat({ id: "d", bonusScore: -6 });
    const rival = candidat({ id: "r", statutRival: "scission", malusScore: -6 });
    const base = etatPour("FRA", { dauphinActif: true, dauphin: d, vivier: [d, rival], capitalPolitique: 100 });
    const before = scoreDauphin(base);
    const compensated = compenserRival(base, rival.id, "poste");
    expect(compensated.ok).toBe(true);
    expect(compensated.etat.dauphin?.bonusScore).toBe(0);
    expect(compensated.etat.vivier?.find((c) => c.id === rival.id)?.malusScore).toBe(0);
    expect(scoreDauphin(compensated.etat)).toBeCloseTo(before + 6, 5);
  });


  it("un dauphin idéaliste ne demande que des réformes, y compris sur 100 tirages", () => {
    for (let n = 0; n < 100; n += 1) {
      const state = etatPour("FRA", { seed: 712 + n, tour: 10 + n, dauphinActif: true, dauphin: candidat({ integrite: 80, ambition: 40 }) });
      expect(genererExigence(state)?.type).toBe("reforme");
    }
  });


  it("applique le malus régional NGA avec bruit identique", () => {
    const proche = candidat({ groupe: "yoruba" });
    const memeRegion = etatPour("NGA", { dauphinActif: true, dauphin: proche, president: { ...etatPour("NGA").president, groupe: "igbo" } });
    const autreRegion = { ...memeRegion, dauphin: { ...proche, groupe: "haoussa" } };
    expect(scoreDauphin(memeRegion, 0)).toBe(scoreDauphin(autreRegion, 0) - 10);
  });

  it("applique les seuils de validation argentins de 2027 et 2031", () => {
    const candidatArg = candidat({ reseau: 39, popularite: 49 });
    const arg2027 = (reseau: number) => validerDauphin(etatPour("ARG", { dauphinElectionDate: "2027-10", dauphin: { ...candidatArg, reseau } }));
    const arg2031 = (popularite: number) => validerDauphin(etatPour("ARG", { dauphinElectionDate: "2031-10", dauphin: { ...candidatArg, popularite } }));
    expect(arg2027(39).ok).toBe(false);
    expect(arg2027(40).ok).toBe(true);
    expect(arg2031(49).ok).toBe(false);
    expect(arg2031(50).ok).toBe(true);
  });

  it("limite le vivier saoudien à trois et permet une origine militaire seulement selon le profil", () => {
    expect(creerVivier(etatPour("SAU"))).toHaveLength(3);
    const origines = (id: string) => Array.from({ length: 150 }, (_, seed) => creerVivier(etatPour(id, { seed: seed + 1 })).map((c) => c.origine)).flat();
    expect(origines("USA")).not.toContain("militaire");
    expect(origines("MDG")).toContain("militaire");
    expect(origines("EGY")).toContain("militaire");
  });

  it("garde le refus de transition distinct de la rupture de clause après passation", () => {
    const d = candidat({ loyaute: 60 });
    const clause = { id: "ancienne", type: "role" as const, texte: "Rôle", promesse: "role", accepteeAuTour: 0 };
    const base = etatPour("FRA", { dauphinActif: true, dauphin: d, statistiques: { ...etatPour("FRA").statistiques, popularite: 50 }, piliers: { piliers: [{ id: "parti", satisfaction: 70 }] } as never, pacte: [clause], demandeAncienEnCours: clause.id, demandeAncienPhase: "mandat" });
    const apresRupture = rompreClause(base, clause.id);
    expect(apresRupture.statistiques.popularite).toBe(55);
    expect(apresRupture.dauphin?.loyaute).toBe(60);
    expect(apresRupture.piliers?.piliers.find((p) => p.id === "parti")?.satisfaction).toBe(60);

    const demandeTransition = { ...base, demandeAncienPhase: "transition" as const };
    const refusee = rompreClause(demandeTransition, clause.id);
    expect(refusee.statistiques.popularite).toBe(50);
    expect(refusee.dauphin?.loyaute).toBe(50);
    expect(refusee.piliers?.piliers.find((p) => p.id === "parti")?.satisfaction).toBe(60);
  });

  it("fait réclamer une clause en attente par l'ancien dirigeant six mois après la passation", () => {
    const before = etatPour("FRA", { tour: 12, dauphinActif: true, dauphin: candidat(), dauphinTransitionChoix: "cooperer", pacte: [{ id: "clause_ancienne", type: "role", texte: "Rôle", promesse: "role", accepteeAuTour: 2 }] });
    const after = continuerAvecDauphin(before);
    const month = appliquerDauphinMensuel({ ...after, tour: after.tour + 6 }).etat;
    expect(month.demandeAncienEnCours).toBe("clause_ancienne");
    expect(month.dernierRappelAncienTour).toBe(after.tour + 6);
  });

  it("réduit de moitié les deux lunes de miel à la passation, quelle que soit la ligne", () => {
    const base = etatPour("FRA", { tour: 20, dauphinActif: true, dauphin: candidat({ origine: "chef_parti", ligne: "rupture" }), statistiques: { ...etatPour("FRA").statistiques, dette: 1000 } });
    const passation = continuerAvecDauphin(base);
    expect(passation.bonusLuneDeMielMultiplicateur).toBe(0.5);
    expect(bonusLuneDeMiel(0) * (passation.bonusLuneDeMielMultiplicateur ?? 1)).toBe(bonusLuneDeMiel(0) / 2);
  });

});
