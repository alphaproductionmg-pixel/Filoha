import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import '@testing-library/jest-dom/vitest';
import i18n from 'i18next';
import './i18n/i18n'; // initialise les traductions pour les tests
import App from './App';
import { useJeuStore } from './store/gameStore';

afterEach(cleanup);

beforeEach(async () => {
  localStorage.clear();
  useJeuStore.getState().quitterPartie();
  await i18n.changeLanguage('fr');
});

describe('Parcours complet : nouvelle partie jusqu’à la création du président (étape 02)', () => {
  it('choisit un pays, crée le président et initialise la partie', () => {
    render(<App />);

    // 1. Depuis le menu, « Nouvelle partie » ouvre le choix du pays.
    fireEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }));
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

    // 4. La partie est créée : le récapitulatif montre l'état initialisé.
    expect(screen.getByText('Votre partie est prête !')).toBeInTheDocument();
    expect(screen.getByText('Jean Rakoto')).toBeInTheDocument();
    expect(screen.getByText('Parti du Progrès')).toBeInTheDocument();
    expect(screen.getByText('01/2026')).toBeInTheDocument();

    const partie = useJeuStore.getState().partie;
    expect(partie?.pays.id).toBe('MDG');
    expect(partie?.president.nom).toBe('Jean Rakoto');

    // 5. Retour au menu : la partie est remise à zéro.
    fireEvent.click(screen.getByRole('button', { name: 'Retour au menu' }));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('FILOHA');
    expect(useJeuStore.getState().partie).toBeNull();
  });

  it('permet de revenir en arrière depuis le choix du pays', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }));
    fireEvent.click(screen.getByRole('button', { name: 'Retour au menu' }));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('FILOHA');
  });
});
