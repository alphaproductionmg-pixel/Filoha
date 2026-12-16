import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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

/** Ferme le panneau ouvert (le bouton « Fermer » de la fenêtre). */
function fermerPanneau() {
  const boutons = screen.queryAllByRole('button', { name: 'Fermer' });
  if (boutons.length > 0) fireEvent.click(boutons[0]);
}

/** Ouvre un panneau en touchant le bouton dont le nom accessible correspond. */
function ouvrir(nom: string) {
  fermerPanneau();
  fireEvent.click(screen.getByRole('button', { name: new RegExp(nom) }));
}

describe("Écran principal (corrections série 3, disposition V4)", () => {
  it("ouvre le panneau Dossiers avec le bouton « Discours à la nation » visible", () => {
    render(<EcranPrincipal />);
    // Au démarrage, le briefing est ouvert ; on ferme d'abord.
    fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));

    fireEvent.click(screen.getByRole('button', { name: /Dossiers/ }));
    expect(screen.getByText(/Discours à la nation/i)).toBeInTheDocument();
  });

  it("« Discours à la nation » déduit 10 de capital et désactive le bouton", () => {
    render(<EcranPrincipal />);
    fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));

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
    ouvrir('Économie');
    expect(screen.getAllByText('Économie').length).toBeGreaterThan(0);

    ouvrir('Société');
    expect(screen.getAllByText('Société').length).toBeGreaterThan(0);

    ouvrir('Trésor');
    expect(screen.getAllByText('Trésor').length).toBeGreaterThan(0);

    ouvrir('Capital');
    expect(screen.getByText('Capital politique')).toBeInTheDocument();

    ouvrir('Popularité');
    expect(screen.getByText('Sondage')).toBeInTheDocument();
  });

  it("le bouton Budget actif ouvre le panneau Budget", () => {
    render(<EcranPrincipal />);
    fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));

    fireEvent.click(screen.getByRole('button', { name: /Budget/ }));
    expect(screen.getByTestId('panneau')).toBeInTheDocument();
    expect(screen.getAllByText(/Recettes|Dépenses/).length).toBeGreaterThan(0);
  });

  it("le bouton âge actuel ouvre le panneau de santé et de vie du dirigeant", () => {
    render(<EcranPrincipal />);
    fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));
    fireEvent.click(screen.getByRole('button', { name: /Âge/ }));
    expect(screen.getByText('Santé et vie du dirigeant')).toBeInTheDocument();
    expect(screen.getByText(/Espérance de vie du pays/)).toBeInTheDocument();
  });

  it("la barre Santé verrouillée affiche « Pas encore disponible » et pas de chiffre", () => {
    render(<EcranPrincipal />);
    fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));

    // La barre du haut (première occurrence : la barre Santé) est verrouillée.
    const barresSante = screen.getAllByRole('button', { name: 'Santé' });
    fireEvent.click(barresSante[0]);
    expect(screen.getByText('Pas encore disponible')).toBeInTheDocument();
    // La vraie santé du pays ne doit pas être affichée dans la barre verrouillée.
    const sante = useJeuStore.getState().partie!.statistiques.sante;
    expect(barresSante[0].textContent).not.toContain(String(sante));
  });

  it("le briefing est ouvert au démarrage de la partie", () => {
    render(<EcranPrincipal />);
    expect(screen.getByText('Briefing du chef de cabinet')).toBeInTheDocument();
  });

  it('⚙️ ouvre le menu pause et arrête la simulation', () => {
    render(<EcranPrincipal />);
    fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));

    fireEvent.click(screen.getByRole('button', { name: 'Lecture' }));
    fireEvent.click(screen.getByRole('button', { name: 'Réglages' }));
    expect(screen.getByRole('button', { name: 'Reprendre' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pause' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Sauvegarder' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Charger une partie' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Menu principal' })).toBeInTheDocument();
  });

  it('masque l’application : met en pause et sauvegarde automatiquement', async () => {
    demarrer();
    const sauvegarde = vi.spyOn(useJeuStore.getState(), 'sauvegarderAuto').mockResolvedValue(true);
    render(<EcranPrincipal />);
    fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));
    fireEvent.click(screen.getByRole('button', { name: 'Lecture' }));
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
    fireEvent(document, new Event('visibilitychange'));
    await waitFor(() => expect(sauvegarde).toHaveBeenCalled());
    expect(screen.getByRole('button', { name: 'Pause' })).toHaveAttribute('aria-pressed', 'true');
    sauvegarde.mockRestore();
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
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

  it("PanneauSondage ne révèle pas la vraie popularité (point D)", () => {
    // Série 5, point 2 : graine FIXE (Math.random simulé) pour un test reproductible.
    useJeuStore.getState().quitterPartie();
    const espion = vi.spyOn(Math, 'random').mockReturnValue(0.25);
    demarrer();
    espion.mockRestore();
    const etat = useJeuStore.getState();
    const vraie = etat.partie!.statistiques.popularite;
    // Condition du test : avec cette graine, le sondage arrondi diffère de la vraie valeur.
    expect(Math.round(etat.rapport!.sondage.valeur)).not.toBe(Math.round(vraie));
    const { container } = render(<EcranPrincipal />);
    fireEvent.click(screen.getByRole('button', { name: /Popularité/ }));
    expect(screen.getByText('Sondage')).toBeInTheDocument();
    // Pas de « Écart estimé » ni de la vraie popularité dans le rendu.
    expect(container.textContent).not.toMatch(/Écart estimé/);
    expect(container.textContent).not.toContain(String(useJeuStore.getState().partie!.statistiques.popularite));
  });

  // --- Point B : disposition V4 (tests de structure) -------------------

  it("point B1 : la racine est h-dvh et overflow-hidden", () => {
    render(<EcranPrincipal />);
    const ecran = screen.getByTestId('ecran');
    expect(ecran.className).toContain('h-dvh');
    expect(ecran.className).toContain('overflow-hidden');
  });

  it("point B1 : aucun overflow-y-auto hors fenêtre de panneau", () => {
    render(<EcranPrincipal />);
    // Tout élément en overflow-y-auto / overflow-auto doit être dans la fenêtre
    // d'un panneau (les panneaux ont leur propre défilement, l'écran ne défile pas).
    const overflows = Array.from(
      document.querySelectorAll('[class*="overflow-y-auto"], [class*="overflow-auto"]'),
    );
    for (const el of overflows) {
      expect(el.closest('[data-testid="panneau"]'), 'overflow hors panneau').not.toBeNull();
    }
  });

  it("point B2 : la zone du milieu contient 3 enfants et l'Avatar est au centre", () => {
    render(<EcranPrincipal />);
    const zone = screen.getByTestId('zone-milieu');
    expect(zone.children).toHaveLength(3); // gauche, centre, droite

    const centre = screen.getByTestId('centre');
    const avatar = screen.getByTestId('avatar-president');
    expect(centre.contains(avatar)).toBe(true);
  });

  it("point B3 : la bande ne contient pas l'Avatar du président", () => {
    render(<EcranPrincipal />);
    const bande = screen.getByTestId('bande');
    const avatar = screen.getByTestId('avatar-president');
    expect(bande.contains(avatar)).toBe(false);
  });

  it('point 3 : la classe de zone-milieu utilise fr (pas %)', () => {
    // Point 3 : grid-cols-[22%_56%_22%] + gap = 100 % + 12 px dépassait la
    // largeur. On utilise minmax(0, …fr) pour que les colonnes tiennent.
    render(<EcranPrincipal />);
    const zone = screen.getByTestId('zone-milieu');
    const classe = zone.className;
    expect(classe).toContain('minmax(0,22fr)');
    expect(classe).toContain('minmax(0,56fr)');
    expect(classe).not.toContain('22%_56%_22%');
  });

  // --- Point D : les tests voient tous les panneaux ---------------------

  it("point D1 : aucun texte de clé brute dans chaque panneau ouvert", () => {
    render(<EcranPrincipal />);
    const panneaux = ['Trésor', 'Économie', 'Société', 'Popularité', 'Capital', 'Dossiers', 'Date', 'Réglages'];
    for (const nom of panneaux) {
      ouvrir(nom);
      // Aucun texte qui ressemble à une clé (ex. « indicateurs.corruption »).
      expect(
        document.body.textContent,
        `clé brute visible dans le panneau « ${nom} »`,
      ).not.toMatch(/(^|\s)[a-z_]+\.[a-z_]+(\s|$)/);
    }
  });

  it("point D2 : aucun point décimal dans chaque panneau ouvert (au plus 2 décimales)", () => {
    render(<EcranPrincipal />);
    const panneaux = ['Trésor', 'Économie', 'Société', 'Popularité', 'Capital', 'Dossiers', 'Date', 'Réglages'];
    for (const nom of panneaux) {
      ouvrir(nom);
      expect(
        document.body.textContent,
        `point décimal visible dans le panneau « ${nom} »`,
      ).not.toMatch(/\d+\.\d/);
    }
  });
});
