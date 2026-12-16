import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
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
  it("conserve les quatre choix de fin de mandat et ouvre Succession uniquement via le soutien", () => {
    const partie = etatPour("FRA", {
      finMandatEnAttente: true,
      dauphinActif: true,
      ministres: { sante: ministre("Aina Randria", 6) },
    });
    useJeuStore.setState({ partie });
    render(<FinMandat onContinuer={() => undefined} />);
    expect(screen.getByText("Partir dignement")).toBeInTheDocument();
    expect(screen.getByText("Soutenir un dauphin")).toBeInTheDocument();
    expect(screen.getByText("Changer la Constitution")).toBeInTheDocument();
    expect(screen.getByText("Refuser de partir")).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "Choisir" })[1]);
    expect(screen.getByText("Vivier, préparation, validation et pacte de transition")).toBeInTheDocument();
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
