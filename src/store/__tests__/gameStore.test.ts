import { beforeEach, describe, expect, it } from "vitest";
import { waitFor } from "@testing-library/react";
import type { President } from "../../engine/types";
import { paysParId } from "../../data/countries";
import { VERSION_ETAT } from "../../engine/constants";
import { useJeuStore } from "../gameStore";

const PRESIDENT_TEST: President = {
  nom: "Jean Rakoto",
  genre: "masculin",
  avatar: "couronne",
  parti: "Parti du Progrès",
  ideologie: "centre",
  age: 50,
};

beforeEach(() => {
  localStorage.clear();
  useJeuStore.getState().quitterPartie();
});

describe("Store du jeu (GameState, étape 02)", () => {
  it("n’a aucune partie au départ", () => {
    expect(useJeuStore.getState().partie).toBeNull();
  });

  it("initialise le GameState avec le pays et le président choisis", () => {
    const madagascar = paysParId("MDG")!;
    useJeuStore.getState().demarrerPartie(madagascar, PRESIDENT_TEST);

    const partie = useJeuStore.getState().partie;
    expect(partie).not.toBeNull();
    expect(partie!.pays.id).toBe("MDG");
    expect(partie!.president).toEqual(PRESIDENT_TEST);
    expect(partie!.date).toEqual({ mois: 1, annee: 2026 });
    expect(partie!.version).toBe(VERSION_ETAT); // VERSION_ETAT passe à 14 avec l'étape 13B.

  });

  it("initialise le système social depuis le moteur sans duplications du store", () => {
    useJeuStore.getState().demarrerPartie(paysParId("FRA")!, PRESIDENT_TEST);
    const partie = useJeuStore.getState().partie!;
    expect(Object.keys(partie.groupes!.groupes)).toHaveLength(11);
    expect(partie.piliers!.piliers.length).toBeGreaterThan(0);
    expect(partie.promesses).toBeDefined();
    expect(partie.rue).toBeDefined();
  });

  it("remet l’état à zéro quand on quitte la partie", () => {
    const france = paysParId("FRA")!;
    useJeuStore.getState().demarrerPartie(france, PRESIDENT_TEST);
    expect(useJeuStore.getState().partie).not.toBeNull();

    useJeuStore.getState().quitterPartie();
    expect(useJeuStore.getState().partie).toBeNull();
  });
});

describe("Action de répression de l’étape 10", () => {
  it("dépense 20 points de capital par le store et reporte les effets nommés au tour suivant", () => {
    useJeuStore.getState().demarrerPartie(paysParId("FRA")!, PRESIDENT_TEST);
    useJeuStore.setState((etat) => ({
      partie: {
        ...etat.partie!,
        capitalPolitique: 75,
        rue: { ...etat.partie!.rue!, manifestationEnCours: true },
      },
    }));

    const liberteAvant = useJeuStore.getState().partie!.statistiques.liberte;
    const resultat = useJeuStore.getState().reprimer();
    expect(resultat.ok).toBe(true);
    expect(useJeuStore.getState().partie?.capitalPolitique).toBe(55);
    expect(
      useJeuStore
        .getState()
        .partie?.effetsDifferes.some(
          (effet) => effet.cause === "repression:liberte",
        ),
    ).toBe(true);
    expect(useJeuStore.getState().partie?.statistiques.liberte).toBe(
      liberteAvant,
    );

    useJeuStore.getState().avancerTour();
    const rapport = useJeuStore.getState().rapport!;
    expect(
      rapport.changements.find((changement) => changement.cle === "liberte")
        ?.causes,
    ).toContainEqual(
      expect.objectContaining({ cause: "repression:liberte", valeur: -3 }),
    );
    expect(
      rapport.changements.find((changement) => changement.cle === "credibilite")
        ?.causes,
    ).toContainEqual(
      expect.objectContaining({ cause: "repression:credibilite", valeur: -5 }),
    );
  });
});

describe("Interface des choix de fin de mandat (étape 13)", () => {
  it("inscrit les effets du choix au registre du rapport suivant avec une cause nommée", () => {
    useJeuStore.getState().demarrerPartie(paysParId("CHN")!, PRESIDENT_TEST);
    useJeuStore.setState((state) => ({
      partie: {
        ...state.partie!,
        finMandatEnAttente: true,
        electionsActives: false,
        ageActif: false,
        capitalPolitique: 100,
        statistiques: { ...state.partie!.statistiques, soutienParlement: 100 },
      },
    }));
    let choix;
    for (let seed = 1; seed < 20; seed += 1) {
      useJeuStore.setState((state) => ({ partie: { ...state.partie!, seed } }));
      choix = useJeuStore.getState().choisirFinMandat("changer_constitution");
      if (choix.gagne) break;
    }
    expect(choix?.gagne).toBe(true);
    expect(
      useJeuStore
        .getState()
        .rapport?.changements.every(
          (change) =>
            !change.causes.some((cause) =>
              cause.cause.startsWith("fin_mandat:"),
            ),
        ),
    ).toBe(true);
    useJeuStore.getState().avancerTour();
    const rapport = useJeuStore.getState().rapport!;
    expect(
      rapport.changements.find((change) => change.cle === "liberte")?.causes,
    ).toContainEqual(
      expect.objectContaining({
        cause: "fin_mandat:changer_constitution",
        valeur: -10,
      }),
    );
    expect(
      rapport.changements.find((change) => change.cle === "tensions")?.causes,
    ).toContainEqual(
      expect.objectContaining({
        cause: "fin_mandat:changer_constitution",
        valeur: 15,
      }),
    );
  });
});

describe("Habitudes différées et soins à l'étranger (étape 13B)", () => {
  it("applique l'arrêt du tabac seulement après douze tours complets", () => {
    useJeuStore.getState().demarrerPartie(paysParId("FRA")!, PRESIDENT_TEST);
    useJeuStore.setState((state) => ({ partie: { ...state.partie!, vieDetailleeActive: true, habitudes: { ...state.partie!.habitudes!, fumeur: true, etapeArretTabac: 0 } } }));
    useJeuStore.getState().configurerVie({ habitudes: { ...useJeuStore.getState().partie!.habitudes!, fumeur: false } });
    expect(useJeuStore.getState().partie?.habitudes?.fumeur).toBe(true);
    expect(useJeuStore.getState().partie?.moisHabitudesEnAttente).toBe(0);
    for (let i = 0; i < 12; i += 1) useJeuStore.getState().avancerTour();
    expect(useJeuStore.getState().partie?.habitudes?.fumeur).toBe(false);
    expect(useJeuStore.getState().partie?.habitudes?.etapeArretTabac).toBe(1);
  });

  it("refuse un second soin à l'étranger dans le même mois sans changer la santé", () => {
    useJeuStore.getState().demarrerPartie(paysParId("FRA")!, PRESIDENT_TEST);
    useJeuStore.setState((state) => ({ partie: { ...state.partie!, vieDetailleeActive: true, santeDirigeant: 50, soinsEtrangerCeMois: false } }));
    expect(useJeuStore.getState().soignerEtranger().ok).toBe(true);
    const santeApresPremierSoin = useJeuStore.getState().partie?.santeDirigeant;
    expect(useJeuStore.getState().soignerEtranger()).toEqual({ ok: false, raison: "deja_soigne_ce_mois" });
    expect(useJeuStore.getState().partie?.santeDirigeant).toBe(santeApresPremierSoin);
  });
});

describe("Sauvegarde automatique du store (étape 06)", () => {
  it("sauvegarde auto le nouvel état et le rapport après chaque mois", async () => {
    const madagascar = paysParId("MDG")!;
    useJeuStore.getState().demarrerPartie(madagascar, PRESIDENT_TEST);
    useJeuStore.getState().avancerTour();
    await waitFor(() => {
      const contenu = JSON.parse(
        localStorage.getItem("filoha:sauvegarde:auto") ?? "{}",
      );
      expect(contenu.etat?.tour).toBe(1);
    });
    const { charger } = await import("../../utils/storage");
    const sauvegarde = await charger("auto");
    expect(sauvegarde.ok).toBe(true);
    if (!sauvegarde.ok) return;
    expect(sauvegarde.etat.tour).toBe(1);
    expect(sauvegarde.rapports[0]).toEqual(useJeuStore.getState().rapport);
  });
});
