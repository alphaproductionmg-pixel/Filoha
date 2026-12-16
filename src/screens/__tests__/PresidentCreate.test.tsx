import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import i18n from "i18next";
import "../../i18n/i18n"; // initialise les traductions pour les tests
import { paysParId } from "../../data/countries";
import type { ModeDepart, President } from "../../engine/types";
import PresidentCreate from "../PresidentCreate";

afterEach(cleanup);

beforeEach(async () => {
  localStorage.clear();
  await i18n.changeLanguage("fr");
});

const MADAGASCAR = paysParId("MDG")!;

describe("Écran Création du président (étape 02)", () => {
  it("désactive le bouton tant que le nom et le parti sont vides", () => {
    render(
      <PresidentCreate
        pays={MADAGASCAR}
        onCreer={() => {}}
        onRetour={() => {}}
      />,
    );

    expect(
      screen.getByRole("button", { name: "Commencer à gouverner" }),
    ).toBeDisabled();
    expect(
      screen.getByText("Donnez un nom au président et à son parti."),
    ).toBeInTheDocument();
  });

  it("crée le président avec toutes les valeurs choisies", () => {
    const gererCreation = vi.fn();
    render(
      <PresidentCreate
        pays={MADAGASCAR}
        onCreer={gererCreation}
        onRetour={() => {}}
      />,
    );

    fireEvent.change(screen.getByLabelText("Nom du président"), {
      target: { value: "Jean Rakoto" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Femme" }));
    fireEvent.click(screen.getByRole("button", { name: "Étoile" }));
    fireEvent.change(screen.getByLabelText("Nom de votre parti"), {
      target: { value: "Parti du Progrès" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Droite/ }));

    fireEvent.click(
      screen.getByRole("button", { name: "Commencer à gouverner" }),
    );

    expect(gererCreation).toHaveBeenCalledTimes(1);
    const president: President = gererCreation.mock.calls[0][0];
    expect(president).toEqual({
      nom: "Jean Rakoto",
      genre: "feminin",
      avatar: "etoile",
      parti: "Parti du Progrès",
      ideologie: "droite",
      age: 50,
      habitudesInitiales: {
        fumeur: false,
        poidsNormal: true,
        sportRegulier: false,
        alimentationSaine: true,
        alcoolModere: false,
        etapeArretTabac: 0,
      },
      familleInitiale: { conjoint: true, enfants: 2, trait: "soutien", soutenue: true },
    });
    // Sans choix explicite, le mode de départ est « Classique ».
    const modeDepart: ModeDepart = gererCreation.mock.calls[0][1];
    expect(modeDepart).toBe("classique");
  });

  it("propose le mode « Situation réelle 2026 » et le transmet à la création", () => {
    const gererCreation = vi.fn();
    render(
      <PresidentCreate
        pays={MADAGASCAR}
        onCreer={gererCreation}
        onRetour={() => {}}
      />,
    );

    // Les deux modes sont proposés, « Classique » présélectionné.
    expect(
      screen.getByRole("button", { name: /Situation réelle 2026/ }),
    ).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: /Classique/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    fireEvent.click(
      screen.getByRole("button", { name: /Situation réelle 2026/ }),
    );
    expect(
      screen.getByRole("button", { name: /Situation réelle 2026/ }),
    ).toHaveAttribute("aria-pressed", "true");

    fireEvent.change(screen.getByLabelText("Nom du président"), {
      target: { value: "Jean Rakoto" },
    });
    fireEvent.change(screen.getByLabelText("Nom de votre parti"), {
      target: { value: "Parti du Progrès" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Commencer à gouverner" }),
    );

    const modeDepart: ModeDepart = gererCreation.mock.calls[0][1];
    expect(modeDepart).toBe("reel_2026");
  });

  it("retire les espaces inutiles autour du nom et du parti", () => {
    const gererCreation = vi.fn();
    render(
      <PresidentCreate
        pays={MADAGASCAR}
        onCreer={gererCreation}
        onRetour={() => {}}
      />,
    );

    fireEvent.change(screen.getByLabelText("Nom du président"), {
      target: { value: "  Jean Rakoto  " },
    });
    fireEvent.change(screen.getByLabelText("Nom de votre parti"), {
      target: { value: "  Parti du Progrès  " },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Commencer à gouverner" }),
    );

    const president: President = gererCreation.mock.calls[0][0];
    expect(president.nom).toBe("Jean Rakoto");
    expect(president.parti).toBe("Parti du Progrès");
  });

  it("affiche le pays choisi et revient au choix du pays", () => {
    const gererRetour = vi.fn();
    render(
      <PresidentCreate
        pays={MADAGASCAR}
        onCreer={() => {}}
        onRetour={gererRetour}
      />,
    );

    expect(screen.getByText("Madagascar")).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Retour au choix du pays" }),
    );
    expect(gererRetour).toHaveBeenCalledTimes(1);
  });

  it("borne l’âge au seuil constitutionnel et accepte 75 ans au maximum", () => {
    const chine = paysParId("CHN")!;
    const gererCreation = vi.fn();
    render(
      <PresidentCreate
        pays={chine}
        onCreer={gererCreation}
        onRetour={() => {}}
      />,
    );
    const champAge = screen.getByLabelText("Âge au début du mandat");
    expect(champAge).toHaveAttribute("min", "45");
    expect(champAge).toHaveAttribute("max", "75");
    fireEvent.change(champAge, { target: { value: "44" } });
    expect(champAge).toHaveValue(45);
    fireEvent.change(screen.getByLabelText("Nom du président"), {
      target: { value: "Dirigeant" },
    });
    fireEvent.change(screen.getByLabelText("Nom de votre parti"), {
      target: { value: "Parti" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Commencer à gouverner" }),
    );
    expect(gererCreation.mock.calls[0][0].age).toBe(45);
  });

  it("verrouille à 62 ans l’âge royal du Maroc", () => {
    render(
      <PresidentCreate
        pays={paysParId("MAR")!}
        onCreer={() => {}}
        onRetour={() => {}}
      />,
    );
    expect(screen.getByLabelText("Âge au début du mandat")).toHaveValue(62);
    expect(screen.getByLabelText("Âge au début du mandat")).toBeDisabled();
  });

  it("affiche les idéologies dans la langue EN", async () => {
    await i18n.changeLanguage("en");
    render(
      <PresidentCreate
        pays={MADAGASCAR}
        onCreer={() => {}}
        onRetour={() => {}}
      />,
    );

    expect(screen.getByText("Ideology")).toBeInTheDocument();
    expect(screen.getByText("Authoritarian")).toBeInTheDocument();
    expect(screen.getByText("Start governing")).toBeInTheDocument();
  });
});
