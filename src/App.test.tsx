import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import '@testing-library/jest-dom/vitest';
import i18n from 'i18next';
import './i18n/i18n'; // initialise les traductions pour les tests
import App from './App';
import { useJeuStore } from './store/gameStore';
import { useParametresStore } from './store/settingsStore';

afterEach(cleanup);

beforeEach(async () => {
  localStorage.clear();
  useJeuStore.getState().quitterPartie();
  useParametresStore.getState().marquerTutorielVu(); // le tutoriel ne doit pas masquer l'écran (§7C).
  await i18n.changeLanguage('fr');
});

/** Attends que l'écran de chargement passe au menu principal. */
async function attendreMenu() {
  return screen.findByRole('button', { name: 'Nouvelle partie' }, { timeout: 4000 });
}

/** Parcourt le flux de création complet (style V5, étape 09B) jusqu'à
 *  l'écran de jeu : choix pays → président → conseiller → décor. */
async function creerPartie() {
  render(<App />);

  // 1. Depuis le menu (après l'écran de chargement), « Nouvelle partie » ouvre le choix du pays.
  const boutonNouvelle = await attendreMenu();
  fireEvent.click(boutonNouvelle);
  expect(screen.getByText('Choisissez votre pays')).toBeInTheDocument();

  // 2. On choisit Madagascar.
  const carte = screen
    .getAllByTestId('carte-pays')
    .find((element) => element.textContent?.includes('Madagascar'))!;
  fireEvent.click(carte);

  // 3. On crée le président.
  expect(screen.getByText('Créez votre président')).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Nom du président'), {
    target: { value: 'Jean Rakoto' },
  });
  fireEvent.change(screen.getByLabelText('Nom de votre parti'), {
    target: { value: 'Parti du Progrès' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Commencer à gouverner' }));

  // 4. Choix du conseiller (§4.5) : on prend le premier.
  expect(screen.getByText('Choisir votre conseiller')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Suivant' }));

  // 5. Choix du décor (§4.6) : on lance la partie (passe directement au jeu).
  expect(screen.getByText('Choisir la capitale')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Lancer la partie' }));
  await screen.findByTestId('ecran');

  // 6. La partie est créée et l'état initialisé est dans le store.
  expect(screen.getByText((content) => content.includes('Jean Rakoto'))).toBeInTheDocument();

  const partie = useJeuStore.getState().partie;
  expect(partie?.pays.id).toBe('MDG');
  expect(partie?.president.nom).toBe('Jean Rakoto');
}

describe('Parcours complet : nouvelle partie jusqu’à la création du président (étape 02)', () => {
  it('choisit un pays, crée le président et initialise la partie', async () => {
    await creerPartie();

    // Retour au menu via les réglages : la partie est remise à zéro.
    fireEvent.click(screen.getByRole('button', { name: 'Réglages' }));
    fireEvent.click(screen.getByRole('button', { name: 'Menu principal' }));
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('FILOHA');
    expect(useJeuStore.getState().partie).toBeNull();
  });

  it('permet de revenir en arrière depuis le choix du pays', async () => {
    render(<App />);
    const boutonNouvelle = await attendreMenu();

    fireEvent.click(boutonNouvelle);
    fireEvent.click(screen.getByRole('button', { name: 'Retour au menu' }));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('FILOHA');
  });
});

describe('Écran principal (corrections série 4, point 1)', () => {
  it("sur l'écran de jeu, <main> n'a ni padding py-8 ni px-4", async () => {
    render(<App />);
    const boutonNouvelle = await attendreMenu();

    // Parcours jusqu'à l'écran « jouer » (EcranPrincipal) — flux V5.
    fireEvent.click(boutonNouvelle);
    const carte = screen
      .getAllByTestId('carte-pays')
      .find((element) => element.textContent?.includes('Madagascar'))!;
    fireEvent.click(carte);
    fireEvent.change(screen.getByLabelText('Nom du président'), {
      target: { value: 'Jean Rakoto' },
    });
    fireEvent.change(screen.getByLabelText('Nom de votre parti'), {
      target: { value: 'Parti du Progrès' },
    });
    // « Commencer à gouverner » : création de la partie puis conseiller → décor.
    fireEvent.click(screen.getByRole('button', { name: 'Commencer à gouverner' }));
    fireEvent.click(screen.getByRole('button', { name: 'Suivant' }));
    fireEvent.click(screen.getByRole('button', { name: 'Lancer la partie' }));
    await screen.findByTestId('ecran');

    const main = document.querySelector('main')!;
    expect(main).toBeInTheDocument();
    const classe = main.className;
    // Point 1 : l'écran de jeu est fixe (h-dvh, overflow-hidden) : le <main>
    // n'a AUCUN padding (py-8 / px-4) qui ferait dépasser la page de 64 px.
    expect(classe).not.toContain('py-8');
    expect(classe).not.toContain('px-4');
  });
});

describe('Étape 13 partie 2 — parcours électoral et fin de partie', () => {
  it('une victoire MDG affiche Résultats puis une défaite affiche la fin avec trois paragraphes', async () => {
    render(<App />);
    const boutonNouvelle = await attendreMenu();
    fireEvent.click(boutonNouvelle);
    const carte = screen
      .getAllByTestId('carte-pays')
      .find((element) => element.textContent?.includes('Madagascar'))!;
    fireEvent.click(carte);
    fireEvent.change(screen.getByLabelText('Nom du président'), {
      target: { value: 'Dirigeant' },
    });
    fireEvent.change(screen.getByLabelText('Nom de votre parti'), {
      target: { value: 'Parti' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'Commencer à gouverner' }),
    );
    // Parcours V5 : conseiller puis décor avant l'écran de jeu.
    fireEvent.click(screen.getByRole('button', { name: 'Suivant' }));
    fireEvent.click(screen.getByRole('button', { name: 'Lancer la partie' }));
    act(() => {
      useJeuStore.setState((state) => ({
        partie: {
          ...state.partie!,
          date: { mois: 8, annee: 2027 },
          tour: 19,
          electionsActives: true,
          ageActif: false,
          mandatsConsecutifs: 1,
          statistiques: { ...state.partie!.statistiques, popularite: 100 },
          campagne: { depensePctPib: 0, meetings: 0, debat: 0, promesses: 0 },
        },
      }));
    });
    act(() => useJeuStore.getState().avancerTour());
    expect(
      await screen.findByRole('heading', { name: 'Résultats électoraux' }),
    ).toBeInTheDocument();
    expect(useJeuStore.getState().partie?.resultatsElections?.[0]?.date).toBe(
      '2027-09',
    );
    await new Promise((resolve) => window.setTimeout(resolve, 2100));
    fireEvent.click(await screen.findByRole('button', { name: 'Continuer' }));
    act(() => {
      useJeuStore.setState((state) => ({
        partie: {
          ...state.partie!,
          date: { mois: 8, annee: 2027 },
          tour: 19,
          fin: undefined,
          finMandatEnAttente: false,
          mandatsEffectues: 1,
          electionsActives: true,
          ageActif: false,
          calendrierElections: state.partie!.calendrierElections!.map(
            (election) =>
              election.type === 'dirigeant'
                ? { ...election, date: '2027-09' }
                : election,
          ),
          statistiques: { ...state.partie!.statistiques, popularite: 0 },
          campagne: { depensePctPib: 0, meetings: 0, debat: -2, promesses: 0 },
        },
      }));
      useJeuStore.getState().avancerTour();
    });
    expect(
      await screen.findByRole('heading', { name: 'Défaite électorale' }),
    ).toBeInTheDocument();
    expect(useJeuStore.getState().partie?.fin?.code).toBe('defaite_electorale');
    const paragraphes = document.querySelectorAll('section p.leading-relaxed');
    expect(paragraphes).toHaveLength(3);
    expect(document.querySelector('section')?.textContent).not.toMatch(
      /\{(?:pays|duree)\}/,
    );
  });
});

describe('Sauvegarde et reprise du menu (étape 06)', () => {
  it('joue 2 mois, revient au menu puis Continuer restaure le même tour et la même graine', async () => {
    render(<App />);
    const boutonNouvelle = await attendreMenu();
    fireEvent.click(boutonNouvelle);
    const carte = screen.getAllByTestId('carte-pays').find((element) => element.textContent?.includes('Madagascar'))!;
    fireEvent.click(carte);
    fireEvent.change(screen.getByLabelText('Nom du président'), { target: { value: 'Jean Rakoto' } });
    fireEvent.change(screen.getByLabelText('Nom de votre parti'), { target: { value: 'Parti du Progrès' } });
    fireEvent.click(screen.getByRole('button', { name: 'Commencer à gouverner' }));
    fireEvent.click(screen.getByRole('button', { name: 'Suivant' }));
    fireEvent.click(screen.getByRole('button', { name: 'Lancer la partie' }));
    await screen.findByTestId('ecran');

    act(() => {
      useJeuStore.getState().avancerTour();
      useJeuStore.getState().avancerTour();
    });
    await act(async () => { await useJeuStore.getState().sauvegarderAuto(); });
    const partieAvant = structuredClone(useJeuStore.getState().partie);
    expect(partieAvant?.tour).toBe(2);
    expect(partieAvant?.seed).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Réglages' }));
    fireEvent.click(screen.getByRole('button', { name: 'Menu principal' }));
    await screen.findByRole('button', { name: 'Continuer' });
    fireEvent.click(screen.getByRole('button', { name: 'Continuer' }));
    await screen.findByTestId('ecran');

    expect(useJeuStore.getState().partie?.tour).toBe(2);
    expect(useJeuStore.getState().partie?.seed).toBe(partieAvant?.seed);
    expect(useJeuStore.getState().partie).toEqual(partieAvant);
    // La date du écran (style V5) : année + « Mois n » (pas de format 03/2026).
    expect(screen.getByText('2026')).toBeInTheDocument();
    expect(screen.getByText('Mois 3')).toBeInTheDocument();
  });
});
