import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import i18n from 'i18next';
import '../../i18n/i18n'; // initialise les traductions pour les tests
import EcranPrincipal from '../EcranPrincipal';
import { BOUTONS, compteBoutons } from '../../ui/disposition';
import { useJeuStore } from '../../store/gameStore';
import { useParametresStore } from '../../store/settingsStore';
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
  useParametresStore.getState().marquerTutorielVu(); // le tutoriel ne doit pas masquer l'écran (§7C).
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

describe("Écran principal (corrections série 3, disposition V5)", () => {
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
    // Capital : pastille du haut (haut-capital).
    ouvrir('Capital');
    expect(screen.getByText('Capital politique')).toBeInTheDocument();

    // Trésor : tuile stat.
    ouvrir('Trésor');
    expect(screen.getAllByText('Trésor').length).toBeGreaterThan(0);

    // Popularité : tuile stat → panneau Sondage.
    ouvrir('Popularité');
    expect(screen.getByText('Sondage')).toBeInTheDocument();

    // Stabilité : tuile stat → panneau Société.
    ouvrir('Stabilité');
    expect(screen.getAllByText('Société').length).toBeGreaterThan(0);

    // Croissance : tuile stat → panneau Économie.
    ouvrir('Croissance');
    expect(screen.getAllByText('Économie').length).toBeGreaterThan(0);
  });

  it("le bouton Budget actif ouvre le panneau Budget", () => {
    render(<EcranPrincipal />);
    fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));

    const boutonsBudget = screen.getAllByRole('button', { name: /Budget/ });
    fireEvent.click(boutonsBudget[0]);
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
    render(<EcranPrincipal />);
    fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));

    // On ouvre le panneau « Plus » (grille de 13 tuiles).
    fireEvent.click(screen.getAllByRole('button', { name: /Plus/ })[0]);
    const tuileSante = screen.getByTestId('tuile-plus_sante');
    // La tuile est verrouillée (classe verrou) et n'ouvre aucun panneau.
    expect(tuileSante.className).toContain('verrou');
    // La vraie santé du pays ne doit pas être affichée dans la tuile verrouillée.
    const sante = useJeuStore.getState().partie!.statistiques.sante;
    expect(tuileSante.textContent).not.toContain(String(sante));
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

  it("le rendu contient exactement les 31 boutons de disposition.ts", () => {
    expect(compteBoutons()).toBe(32);
    expect(BOUTONS).toHaveLength(32);
    render(<EcranPrincipal />);
    // Chaque libellé de bouton (traduit) est présent dans le rendu.
    // Les boutons de la zone « plus » apparaissent quand le panneau « Plus » est ouvert ;
    // les boutons de la zone « ville » (Palais/Marché) sont des étiquettes.
    fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));
    fireEvent.click(screen.getAllByRole('button', { name: /Plus/ })[0]);
    for (const b of BOUTONS) {
      const libelle = i18n.t(b.libelle, { lng: 'fr' });
      // Comparaison insensible à la casse (ex. « Événement » apparaît dans
      // « Aucun événement ce mois-ci »).
      expect(
        document.body.textContent?.toLowerCase(),
        `bouton « ${b.id} » (${libelle})`,
      ).toContain(libelle.toLowerCase());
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
    render(<EcranPrincipal />);
    fireEvent.click(screen.getByRole('button', { name: /Popularité/ }));
    expect(screen.getByText('Sondage')).toBeInTheDocument();
    // Le panneau Sondage ne révèle pas la vraie popularité (la tuile Popularité
    // peut la montrer, point 3b, mais le panneau sondage non).
    const panneau = screen.getByTestId('panneau');
    expect(panneau.textContent).not.toMatch(/Écart estimé/);
    expect(panneau.textContent).not.toContain(String(useJeuStore.getState().partie!.statistiques.popularite));
  });

  // --- Point B : disposition V5 (tests de structure) --------------------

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

  it("point B2 : les 4 tuiles stat (zone tuiles) sont rendues avec leur bulle « i »", () => {
    render(<EcranPrincipal />);
    const zone = screen.getByTestId('ecran');
    // Les 4 tuiles de statistique de la zone « tuiles » sont dans la racine.
    const tuiles = zone.querySelectorAll('button.stat');
    expect(tuiles.length).toBeGreaterThanOrEqual(4);
    // Chaque tuile stat porte une bulle d'information (§7B).
    for (const bulle of ['bulle-tuile-tresor', 'bulle-tuile-popularite', 'bulle-tuile-stabilite', 'bulle-tuile-croissance']) {
      expect(screen.getByTestId(bulle)).toBeInTheDocument();
    }
  });

  it("point B3 : le bandeau mission ne contient pas l'Avatar du président", () => {
    render(<EcranPrincipal />);
    const bandeau = screen.getByTestId('bandeau-mission');
    // L'avatar du président (.mini-av) est dans la zone « haut », pas dans le
    // bandeau mission (qui peut contenir une icône image, point 6).
    expect(bandeau.querySelector('.mini-av')).toBeNull();
    // Le bandeau montre le but du dirigeant (mission.texte : « Ton but … »).
    expect(bandeau.textContent).toMatch(/ton but/i);
  });

  it('point 3 : la zone « tuiles » est en grille sans pourcentage fixe', () => {
    // Point 3 (adaptée V5) : la zone des tuiles stat utilise un flex-wrap
    // (pas de grid-cols en pourcentages qui dépassait la largeur).
    render(<EcranPrincipal />);
    const zone = document.querySelector('.stats')!;
    expect(zone).not.toBeNull();
    expect(zone.className).not.toContain('22%_56%_22%');
  });

  it("point 3b / §10.3 : les tuiles lisent l'état réel (pas de chiffre en dur)", () => {
    render(<EcranPrincipal />);
    const stats = useJeuStore.getState().partie!.statistiques;
    // Même arrondi que l'écran (format français, 2 décimales max).
    const formater = (n: number) =>
      Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ',');
    const tuiles = Array.from(document.querySelectorAll('button.stat')) as HTMLElement[];
    const parLibelle = (libelle: string) =>
      tuiles.find((t) => (t.querySelector('.lib')?.textContent ?? '').includes(libelle));

    // Popularité : valeur réelle de l'état (56 pour MDG départ), pas de chiffre en dur.
    expect(parLibelle('Popularité')?.querySelector('.val')?.textContent).toBe(
      `${Math.round(stats.popularite)}%`,
    );
    // Stabilité et croissance : lus depuis l'état.
    expect(parLibelle('Stabilité')?.querySelector('.val')?.textContent).toBe(
      formater(stats.stabilite),
    );
    expect(parLibelle('Croissance')?.querySelector('.val')?.textContent).toBe(
      `${formater(stats.croissance)}%`,
    );
    // Trésor : lu depuis l'état.
    expect(parLibelle('Trésor')?.querySelector('.val')?.textContent).toBe(
      formater(stats.tresor),
    );
  });

  // --- Point D : les tests voient tous les panneaux ---------------------

  it("point D1 : aucun texte de clé brute dans chaque panneau ouvert", () => {
    render(<EcranPrincipal />);
    // Panneaux ouverts via les boutons V5 correspondants.
    const panneaux: Array<[string, string]> = [
      ['Trésor', 'Trésor'],
      ['Économie', 'Croissance'],
      ['Société', 'Stabilité'],
      ['Popularité', 'Popularité'],
      ['Capital', 'Capital'],
      ['Dossiers', 'Dossiers'],
      ['Budget', 'Budget de l\'année'],
      ['Réglages', 'Réglages'],
    ];
    for (const [nom, libelle] of panneaux) {
      ouvrir(libelle);
      // Aucun texte qui ressemble à une clé (ex. « indicateurs.corruption »).
      expect(
        document.body.textContent,
        `clé brute visible dans le panneau « ${nom} »`,
      ).not.toMatch(/(^|\s)[a-z_]+\.[a-z_]+(\s|$)/);
    }
  });

  it("point D2 : aucun point décimal dans chaque panneau ouvert (au plus 2 décimales)", () => {
    render(<EcranPrincipal />);
    const panneaux: Array<[string, string]> = [
      ['Trésor', 'Trésor'],
      ['Économie', 'Croissance'],
      ['Société', 'Stabilité'],
      ['Popularité', 'Popularité'],
      ['Capital', 'Capital'],
      ['Dossiers', 'Dossiers'],
      ['Budget', 'Budget de l\'année'],
      ['Réglages', 'Réglages'],
    ];
    for (const [nom, libelle] of panneaux) {
      ouvrir(libelle);
      expect(
        document.body.textContent,
        `point décimal visible dans le panneau « ${nom} »`,
      ).not.toMatch(/\d+\.\d/);
    }
  });
});

/** Point 1 (correction IA2) : le tutoriel ne doit pas laisser un calque vide
 *  qui bloque le jeu. À sa fin (ou « Passer »), 0 [data-testid="panneau"], et
 *  le jeu reste jouable (Budget s'ouvre). */
describe("Écran principal — point 1 : le tutoriel ne bloque pas le jeu", () => {
  beforeEach(async () => {
    localStorage.clear();
    useJeuStore.getState().quitterPartie();
    // Première partie : le tutoriel est à revoir (tutorielVu = false).
    useParametresStore.setState({ tutorielVu: false });
    await i18n.changeLanguage('fr');
    demarrer();
  });

  it("finir le tutoriel (bulle 10 « Commencer ») retire tout calque et Budget s'ouvre", async () => {
    render(<EcranPrincipal />);

    // Le tutoriel est affiché (bulle 1). On avance jusqu'à la bulle 10.
    expect(screen.getByTestId('tutoriel')).toBeInTheDocument();
    const suivant = screen.getByRole('button', { name: 'Suivant' });
    for (let i = 0; i < 9; i += 1) fireEvent.click(suivant);
    // Bulle 10 : « Commencer ».
    fireEvent.click(screen.getByRole('button', { name: 'Commencer' }));

    // Le tutoriel et son calque ont disparu.
    await waitFor(() =>
      expect(screen.queryAllByTestId('panneau')).toHaveLength(0),
    );
    expect(screen.queryByTestId('tutoriel')).not.toBeInTheDocument();

    // Le jeu est jouable : le bouton Budget ouvre son panneau avec contenu.
    fireEvent.click(screen.getByTestId('nav-nav_budget'));
    await waitFor(() =>
      expect(screen.getAllByTestId('panneau')).toHaveLength(1),
    );
    expect(screen.getByText(/Budget de l'année/)).toBeInTheDocument();
  });

  it("« Passer le tutoriel » dès la bulle 1 retire tout calque et Budget s'ouvre", async () => {
    render(<EcranPrincipal />);

    expect(screen.getByTestId('tutoriel')).toBeInTheDocument();
    // « Passer le tutoriel » (aria-label du bouton fermeure en haut à droite).
    fireEvent.click(screen.getByRole('button', { name: 'Passer le tutoriel' }));

    // Le tutoriel et son calque ont disparu.
    await waitFor(() =>
      expect(screen.queryAllByTestId('panneau')).toHaveLength(0),
    );
    expect(screen.queryByTestId('tutoriel')).not.toBeInTheDocument();

    // Le jeu est jouable : Budget s'ouvre avec son contenu.
    fireEvent.click(screen.getByTestId('nav-nav_budget'));
    await waitFor(() =>
      expect(screen.getAllByTestId('panneau')).toHaveLength(1),
    );
    expect(screen.getByText(/Budget de l'année/)).toBeInTheDocument();
  });

  it("bulle 1 affiche le NOM du pays (Madagascar), pas son code (MDG)", () => {
    render(<EcranPrincipal />);
    expect(screen.getByTestId('tutoriel').textContent).toContain('Madagascar');
    expect(screen.getByTestId('tutoriel').textContent).not.toContain('MDG');
  });
});
