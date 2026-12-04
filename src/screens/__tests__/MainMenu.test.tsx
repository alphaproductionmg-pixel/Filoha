import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import i18n from 'i18next';
import '../../i18n/i18n'; // initialise les traductions pour les tests
import MainMenu from '../MainMenu';

afterEach(cleanup);

beforeEach(async () => {
  localStorage.clear();
  await i18n.changeLanguage('fr');
});

describe('Écran Menu principal (étapes 01–02)', () => {
  it('affiche le logo FILOHA et les trois boutons du menu', () => {
    render(<MainMenu onNouvellePartie={() => {}} onOuvrirParametres={() => {}} />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('FILOHA');
    expect(screen.getByRole('button', { name: 'Nouvelle partie' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Paramètres' })).toBeInTheDocument();
  });

  it('grise le bouton « Continuer » tant qu’aucune sauvegarde n’existe', () => {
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

  it('ouvre le choix du pays au clic sur « Nouvelle partie »', () => {
    const gererNouvellePartie = vi.fn();
    render(
      <MainMenu onNouvellePartie={gererNouvellePartie} onOuvrirParametres={() => {}} />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }));
    expect(gererNouvellePartie).toHaveBeenCalledTimes(1);
  });

  it('ouvre les paramètres au clic sur le bouton Paramètres', () => {
    const gererParametres = vi.fn();
    render(<MainMenu onNouvellePartie={() => {}} onOuvrirParametres={gererParametres} />);

    fireEvent.click(screen.getByRole('button', { name: 'Paramètres' }));
    expect(gererParametres).toHaveBeenCalledTimes(1);
  });
});
