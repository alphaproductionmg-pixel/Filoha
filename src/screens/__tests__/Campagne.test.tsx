import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import "@testing-library/jest-dom/vitest";
import "../../i18n/i18n";
import { i18n } from "../../i18n/i18n";
import { etatPour } from "../../engine/__tests__/helpers";
import Campagne from "../Campagne";
import { formaterMilliards, formaterMilliardsLocal } from "../../utils/format";
import { useJeuStore } from "../../store/gameStore";

afterEach(cleanup);

beforeEach(async () => {
  await i18n.changeLanguage("fr");
});

describe("Écran Campagne", () => {
  it("formate le coût en dollars et monnaie locale sans l'arrondir à zéro", () => {
    const partie = etatPour("MDG");
    const montant = partie.statistiques.pibNominal * 0.0005;
    const local = formaterMilliardsLocal(montant, "MDG", "fr");
    useJeuStore.setState({ partie });

    render(<Campagne onRetour={() => undefined} />);

    const affichageAttendu = `≈ ${formaterMilliards(montant, "fr")} ≈ ${local}`;
    const paragraphesCout = screen.getAllByText(/Coût :/);
    expect(paragraphesCout[0]).toHaveTextContent(affichageAttendu);
    expect(paragraphesCout[0]).toHaveTextContent(/43,\d Md MGA/);
    expect(paragraphesCout[0]).not.toHaveTextContent("Coût : 0 ·");
  });
});
