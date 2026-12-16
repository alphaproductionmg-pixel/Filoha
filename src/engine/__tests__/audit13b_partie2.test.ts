import { describe, expect, it, vi } from "vitest";
import { paysParId } from "../../data/countries";
import { useJeuStore } from "../../store/gameStore";
import type { President } from "../types";
import { annonceDauphin, changerDauphin, ouvrirVivier, preparerDauphin, creerVivier, appliquerSuccessionForcee, continuerAvecDauphin } from "../dauphin";
import { choisirFinMandat } from "../fin_mandat";
import { nextTurn } from "../simulation";
import { scoreDauphin } from "../elections";

const president: President = { nom: "Jean Audit", genre: "masculin", avatar: "couronne", parti: "Parti du Progrès", ideologie: "centre" };

describe("Audit partie 2 — parties réelles démarrées en 2026", () => {
  it("France : vivier, préparation mensuelle, annonce puis soutien en fin de mandat", () => {
    const random = vi.spyOn(Math, "random").mockReturnValue(0.25);
    useJeuStore.getState().demarrerPartie(paysParId("FRA")!, president, "classique", "réaliste");
    let state = useJeuStore.getState().partie!;
    state = { ...state, evenementsActifs: false };
    state = ouvrirVivier(state);
    const selected = [...(state.vivier ?? [])].filter((c) => c.reseau >= 30).sort((a, b) => scoreDauphin({ ...state, dauphin: b }, 0) - scoreDauphin({ ...state, dauphin: a }, 0))[0];
    state = changerDauphin(state, selected.id).etat;
    let annoncee = false;
    let toursPreparation = 0;
    for (let i = 0; i < 84 && !state.fin; i += 1) {
      if (state.tour < 48) {
        const res = preparerDauphin(state, state.dauphin!.popularite < 100 ? "mediatiser" : "poste_cle");
        if (res.ok) { state = res.etat; toursPreparation += 1; }
      }
      if (state.tour >= 48 && !annoncee) {
        const res = annonceDauphin(state);
        if (res.ok) { state = res.etat; annoncee = true; }
      }
      state = nextTurn(state).etat;
      if (state.finMandatEnAttente) break;
    }
    expect(toursPreparation).toBeGreaterThan(0);
    expect(annoncee).toBe(true);
    expect(state.date.annee).toBeGreaterThanOrEqual(2031);
    expect(state.finMandatEnAttente).toBe(true);
    const detteAvantPassation = state.statistiques.dette;
    const result = choisirFinMandat(state, "soutenir_dauphin");
    expect(result.ok).toBe(true);
    expect(result.etat.dauphinPhase).toBe("transition");
    expect(result.etat.statistiques.dette).toBe(detteAvantPassation);
    let apres = continuerAvecDauphin(result.etat, "retraite");
    for (let i = 0; i < 12; i += 1) apres = nextTurn(apres).etat;
    expect(apres.tour).toBe(result.etat.tour + 12);
    expect(apres.fin).toBeUndefined();
    random.mockRestore();
  });

  it("États-Unis : vice-président successeur après décès forcé et 12 mois joués", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.31);
    useJeuStore.getState().demarrerPartie(paysParId("USA")!, president, "classique", "réaliste");
    let state = useJeuStore.getState().partie!;
    state = { ...state, evenementsActifs: false };
    let pool = creerVivier(state);
    let tries = 0;
    while (!pool.some((c) => c.origine === "vice_president") && tries < 100) {
      state = { ...state, seed: state.seed + 1 };
      pool = creerVivier(state);
      tries += 1;
    }
    const candidate = pool.find((c) => c.origine === "vice_president")!;
    state = changerDauphin({ ...state, vivier: pool }, candidate.id).etat;
    for (let i = 0; i < 18; i += 1) state = nextTurn(state).etat;
    const dette = state.statistiques.dette;
    const scoreAvantSuccession = scoreDauphin(state);
    expect(scoreAvantSuccession).toBeGreaterThan(0);
    state = appliquerSuccessionForcee(state)!;
    expect(state.president.nom).toBe(candidate.nom);
    expect(state.statistiques.dette).toBe(dette);
    const detteApresPassation = state.statistiques.dette;
    for (let i = 0; i < 12; i += 1) state = nextTurn(state).etat;
    expect(state.tour).toBeGreaterThanOrEqual(30);
    expect(state.fin).toBeUndefined();
    expect(state.statistiques.dette).not.toBeNaN();
    expect(detteApresPassation).toBe(dette);
    vi.restoreAllMocks();
  });
});
