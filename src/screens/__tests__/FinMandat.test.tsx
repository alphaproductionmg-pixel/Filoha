import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import "../../i18n/i18n";
import { i18n } from "../../i18n/i18n";
import { etatPour } from "../../engine/__tests__/helpers";
import type { Ministre } from "../../engine/types";
import { useJeuStore } from "../../store/gameStore";
import FinMandat from "../FinMandat";

afterEach(cleanup);

beforeEach(async () => {
  await i18n.changeLanguage("fr");
});

function ministre(nomComplet: string, competence: number): Ministre {
  return {
    idMinistere: `poste-${nomComplet}`,
    nomComplet,
    prenom: nomComplet.split(" ")[0],
    nomFamille: nomComplet.split(" ").slice(1).join(" "),
    genre: "masculin",
    competence,
    loyaute: 6,
    corruption: 2,
    parti: "Parti du Progrès",
    role: "neutre",
    tourNomination: 0,
  };
}

describe("Fin de mandat — succession par un ministre", () => {
  it("liste les vrais ministres par compétence et transmet le choix à l'action", () => {
    const partie = etatPour("FRA", {
      finMandatEnAttente: true,
      ministres: {
        sante: ministre("Aina Randria", 6),
        finances: ministre("Miora Rakoto", 9),
      },
    });
    const choisirFinMandat = vi.fn().mockReturnValue({
      ok: true,
      raison: "",
      gagne: true,
    });
    useJeuStore.setState({ partie, choisirFinMandat });

    render(<FinMandat onContinuer={() => undefined} />);

    const select = screen.getByRole("combobox");
    const options = within(select).getAllByRole("option");
    expect(options.map((option) => option.textContent)).toEqual([
      "Miora Rakoto · 9/10",
      "Aina Randria · 6/10",
    ]);

    fireEvent.change(select, { target: { value: "Aina Randria" } });
    fireEvent.click(screen.getAllByRole("button", { name: "Choisir" })[1]);

    expect(choisirFinMandat).toHaveBeenCalledWith("soutenir_dauphin", {
      competenceDauphin: 6,
      nomDauphin: "Aina Randria",
    });
  });

  it("utilise le dauphin générique uniquement quand aucun ministre n'existe", () => {
    const partie = etatPour("FRA", {
      finMandatEnAttente: true,
      ministres: {},
    });
    useJeuStore.setState({ partie });

    render(<FinMandat onContinuer={() => undefined} />);

    expect(screen.getByText(/Compétence 5\/10/)).toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });
});
