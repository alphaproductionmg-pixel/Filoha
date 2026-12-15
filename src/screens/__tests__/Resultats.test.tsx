import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import "../../i18n/i18n";
import { i18n } from "../../i18n/i18n";
import { etatPour } from "../../engine/__tests__/helpers";
import type { ResultatElection } from "../../engine/elections";
import { useJeuStore } from "../../store/gameStore";
import Resultats from "../Resultats";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

beforeEach(async () => {
  await i18n.changeLanguage("fr");
  vi.useFakeTimers();
});

function resultatElection(
  type: string,
  changements: Partial<ResultatElection> = {},
): ResultatElection {
  return {
    date: "2027-09",
    mode: "direct_2_tours",
    scoreCamp: 60,
    scoreAffiche: 60,
    partSieges: 60,
    gagne: true,
    secondTour: false,
    type,
    ...changements,
  };
}

async function rendreResultats(resultat: ResultatElection) {
  useJeuStore.setState({
    partie: etatPour("MDG", { resultatsElections: [resultat] }),
  });
  render(<Resultats onContinuer={() => undefined} />);
  await act(async () => {
    vi.advanceTimersByTime(2000);
  });
}

describe("Résultats électoraux — détails selon le type de scrutin", () => {
  it("cache les sièges au scrutin du dirigeant et annonce la victoire au second tour", async () => {
    await rendreResultats(
      resultatElection("dirigeant", { secondTour: true, gagne: true }),
    );

    expect(screen.getByText("Élu au second tour")).toBeInTheDocument();
    expect(screen.queryByText(/Sièges du camp/)).not.toBeInTheDocument();
    expect(
      screen.queryByText("Un second tour est nécessaire"),
    ).not.toBeInTheDocument();
  });

  it("affiche les sièges pour une élection législative", async () => {
    await rendreResultats(resultatElection("legislative"));

    expect(screen.getByText(/Sièges du camp/)).toBeInTheDocument();
    expect(screen.getByText("Élu")).toBeInTheDocument();
  });
});
