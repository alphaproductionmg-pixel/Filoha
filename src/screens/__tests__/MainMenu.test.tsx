import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import '@testing-library/jest-dom/vitest';
import i18n from 'i18next';
import '../../i18n/i18n'; // initialise les traductions pour les tests
import MainMenu from '../MainMenu';

afterEach(cleanup);

beforeEach(async () => {
  localStorage.clear();
  await i18n.changeLanguage('fr');
});

describe('Écran Menu principal (étape 01)', () => {
  it('affiche le logo FILOHA et les trois boutons du menu', () => {
    render(<MainMenu onNouvellePartie={() => {}} onOuvrirParametres={() => {}} />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('FILOHA');
    expect(screen.getByRole('button', { name: 'Nouvelle partie' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Paramètres' })).toBeInTheDocument();
  });

  it('grise le bouton « Continuer » tant qu\'aucune sauvegarde n\'existe', () => {
    render(<MainMenu onNouvellePartie={() => {}} onOuvrirParametres={() => {}} />);

    const boutonContinuer = screen.getByRole('button', { name: 'Continuer' });
    expect(boutonContinuer).toBeDisabled();
    expect(screen.getByText('Aucune sauvegarde pour le moment')).toBeInTheDocument();
  });

  it('active « Continuer » si une sauvegarde existe dans le stockage local', () => {
    // La vraie sauvegarde sera créée à l'étape 06 ; ici on simule sa clé.
    localStorage.setItem('filoha:sauvegarde:auto', '{}');
    render(<MainMenu onNouvellePartie={() => {}} onOuvrirParametres={() => {}} />);

    expect(screen.getByRole('button', { name: 'Continuer' })).toBeEnabled();
  });

  it('affiche le message « bientôt disponible » au clic sur Nouvelle partie', () => {
    render(<MainMenu onNouvellePartie={() => {}} onOuvrirParametres={() => {}} />);

    fireEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }));
    expect(screen.getByRole('status')).toHaveTextContent('étape suivante');
  });

  it('ouvre les paramètres au clic sur le bouton Paramètres', () => {
    let parametresOuverts = false;
    render(
      <MainMenu
        onNouvellePartie={() => {}}
        onOuvrirParametres={() => {
          parametresOuverts = true;
        }}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Paramètres' }));
    expect(parametresOuverts).toBe(true);
  });
});
