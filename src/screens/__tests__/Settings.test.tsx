import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import '@testing-library/jest-dom/vitest';
import i18n from 'i18next';
import '../../i18n/i18n'; // initialise les traductions pour les tests
import { useParametresStore } from '../../store/settingsStore';
import Settings from '../Settings';

afterEach(cleanup);

beforeEach(async () => {
  localStorage.clear();
  await i18n.changeLanguage('fr');
  // Remet le store des paramètres à son état de départ entre les tests.
  useParametresStore.setState({ langue: 'fr' });
});

describe('Écran Paramètres minimal (étape 01)', () => {
  it('permet de passer en anglais et enregistre le choix', () => {
    render(<Settings onRetour={() => {}} />);

    fireEvent.click(screen.getByRole('button', { name: 'English' }));

    expect(i18n.language).toBe('en');
    expect(localStorage.getItem('filoha:langue')).toBe('en');
    expect(localStorage.getItem('filoha:parametres')).toContain('"langue":"en"');
    expect(screen.getByRole('button', { name: 'English' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('permet de revenir au français après un passage en anglais', () => {
    render(<Settings onRetour={() => {}} />);

    fireEvent.click(screen.getByRole('button', { name: 'English' }));
    fireEvent.click(screen.getByRole('button', { name: 'Français' }));

    expect(i18n.language).toBe('fr');
    expect(localStorage.getItem('filoha:langue')).toBe('fr');
  });

  it('revient au menu principal quand on clique sur Retour', () => {
    let retourAppele = false;
    render(
      <Settings
        onRetour={() => {
          retourAppele = true;
        }}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Retour au menu' }));
    expect(retourAppele).toBe(true);
  });
});
