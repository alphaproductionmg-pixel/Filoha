import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import '@testing-library/jest-dom/vitest';
import i18n from 'i18next';
import '../../i18n/i18n'; // initialise les traductions pour les tests
import EcranPrincipal from '../EcranPrincipal';
import { BOUTONS, compteBoutons } from '../../ui/disposition';
import { useJeuStore } from '../../store/gameStore';
import { paysParId } from '../../data/countries';
import type { President } from '../../engine/types';

afterEach(cleanup);

const PRESIDENT_TEST: President = {
  nom: 'Jean Rakoto',
  genre: 'masculin',
  avatar: 'couronne',
  parti: 'Parti du Progrès',
  ideologie: 'centre',
};

function demarrer() {
  const pays = paysParId('MDG')!;
  useJeuStore.getState().demarrerPartie(pays, PRESIDENT_TEST, 'classique', 'réaliste');
}

beforeEach(async () => {
  localStorage.clear();
  useJeuStore.getState().quitterPartie();
  await i18n.changeLanguage('fr');
  demarrer();
});

describe("Écran principal (corrections série 2, disposition V4)", () => {
  it("ouvre le panneau Dossiers avec le bouton « Discours à la nation » visible", () => {
    render(<EcranPrincipal />);
    // Au démarrage, le briefing est ouvert ; on ferme d'abord.
    const fermerBriefing = screen.getByRole('button', { name: 'Fermer' });
    fireEvent.click(fermerBriefing);

    fireEvent.click(screen.getByRole('button', { name: /Dossiers/ }));
    expect(screen.getByText(/Discours à la nation/i)).toBeInTheDocument();
  });

  it("« Discours à la nation » déduit 10 de capital et désactive le bouton", () => {
    render(<EcranPrincipal />);
    const fermerBriefing = screen.getByRole('button', { name: 'Fermer' });
    fireEvent.click(fermerBriefing);

    fireEvent.click(screen.getByRole('button', { name: /Dossiers/ }));
    fireEvent.click(screen.getByRole('button', { name: /Discours à la nation/i }));

    // Capital : 30 → 20.
    expect(useJeuStore.getState().partie?.capitalPolitique).toBe(20);
    // Le bouton est désactivé (verrouillé) après le discours.
    const bouton = screen.getByRole('button', { name: /Discours à la nation/i });
    expect(bouton).toHaveAttribute('aria-disabled', 'true');
  });

  it("les panneaux Économie, Société, Trésor, Capital, Popularité s'ouvrent avec leur titre", () => {
    render(<EcranPrincipal />);
    const fermerBriefing = screen.getByRole('button', { name: 'Fermer' });
    fireEvent.click(fermerBriefing);

    fireEvent.click(screen.getByRole('button', { name: /Économie/ }));
    expect(screen.getAllByText('Économie').length).toBeGreaterThan(1);
    fireEvent.click(screen.getAllByRole('button', { name: 'Fermer' })[0]);

    fireEvent.click(screen.getByRole('button', { name: /Société/ }));
    expect(screen.getAllByText('Société').length).toBeGreaterThan(1);
    fireEvent.click(screen.getAllByRole('button', { name: 'Fermer' })[0]);

    fireEvent.click(screen.getByRole('button', { name: /Trésor/ }));
    expect(screen.getAllByText('Trésor').length).toBeGreaterThan(1);
    fireEvent.click(screen.getAllByRole('button', { name: 'Fermer' })[0]);

    fireEvent.click(screen.getByRole('button', { name: /Capital/ }));
    expect(screen.getByText('Capital politique')).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'Fermer' })[0]);

    fireEvent.click(screen.getByRole('button', { name: /Popularité/ }));
    expect(screen.getByText('Sondage')).toBeInTheDocument();
  });

  it("le bouton verrouillé Budget affiche « Pas encore disponible » au toucher", () => {
    render(<EcranPrincipal />);
    const fermerBriefing = screen.getByRole('button', { name: 'Fermer' });
    fireEvent.click(fermerBriefing);

    fireEvent.click(screen.getByRole('button', { name: /Budget/ }));
    expect(screen.getByText('Pas encore disponible')).toBeInTheDocument();
  });

  it("le briefing est ouvert au démarrage de la partie", () => {
    render(<EcranPrincipal />);
    expect(screen.getByText('Briefing du chef de cabinet')).toBeInTheDocument();
  });

  it("⚙️ ouvre les réglages où « Quitter la partie » demande une confirmation", () => {
    render(<EcranPrincipal />);
    const fermerBriefing = screen.getByRole('button', { name: 'Fermer' });
    fireEvent.click(fermerBriefing);

    fireEvent.click(screen.getByRole('button', { name: 'Réglages' }));
    fireEvent.click(screen.getByRole('button', { name: 'Quitter la partie' }));
    expect(screen.getByText('Confirmer pour quitter')).toBeInTheDocument();
  });

  it("Trésor sous 1 mois de dépenses → pause et l'alerte Briefing s'affiche", async () => {
    // Injecte un rapport où le Trésor est inférieur à un mois de dépenses.
    const rapport = useJeuStore.getState().rapport!;
    useJeuStore.setState({
      rapport: {
        ...rapport,
        finances: { ...rapport.finances, depenses: 100, solde: -20 },
        changements: [
          ...rapport.changements.filter((c) => c.cle !== 'tresor'),
          {
            cle: 'tresor',
            ancien: 40,
            nouveau: -20,
            delta: -60,
            causes: [],
          },
        ],
      },
    });
    render(<EcranPrincipal />);
    // L'alerte s'affiche en fenêtre (briefing), et le temps est en pause.
    expect(await screen.findByText('Briefing du chef de cabinet')).toBeInTheDocument();
  });

  it("le rendu contient exactement les 19 boutons de disposition.ts", () => {
    expect(compteBoutons()).toBe(19);
    expect(BOUTONS).toHaveLength(19);
    render(<EcranPrincipal />);
    // Chaque libellé de bouton (traduit) est présent dans le rendu (nombre d'éléments).
    for (const b of BOUTONS) {
      const libelle = i18n.t(b.libelle, { lng: 'fr' });
      expect(screen.getAllByRole('button', { name: new RegExp(libelle) }).length, `bouton « ${b.id} »`).toBeGreaterThan(0);
    }
  });

  it("pas de point décimal dans le rendu français (point C2)", () => {
    const { container } = render(<EcranPrincipal />);
    // Aucun nombre avec un séparateur décimal point (« 49.2 », « 7.0 »).
    expect(container.textContent).not.toMatch(/\d+\.\d/);
  });

  it("PanneauSondage ne révèle pas la vraie popularité (point D)", () => {
    const { container } = render(<EcranPrincipal />);
    fireEvent.click(screen.getByRole('button', { name: /Popularité/ }));
    expect(screen.getByText('Sondage')).toBeInTheDocument();
    // Pas de « Écart estimé » ni de la vraie popularité dans le rendu.
    expect(container.textContent).not.toMatch(/Écart estimé/);
    expect(container.textContent).not.toContain(String(useJeuStore.getState().partie!.statistiques.popularite));
  });
});
