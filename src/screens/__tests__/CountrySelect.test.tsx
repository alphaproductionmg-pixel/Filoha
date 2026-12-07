import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import i18n from 'i18next';
import '../../i18n/i18n'; // initialise les traductions pour les tests
import type { Country } from '../../engine/types';
import { paysParId } from '../../data/countries';
import CountrySelect from '../CountrySelect';

afterEach(cleanup);

beforeEach(async () => {
  localStorage.clear();
  await i18n.changeLanguage('fr');
});

describe('Écran Choix du pays (étape 02)', () => {
  it('affiche les 15 pays avec leurs informations', () => {
    render(<CountrySelect onChoisir={() => {}} onRetour={() => {}} />);

    const cartes = screen.getAllByTestId('carte-pays');
    expect(cartes).toHaveLength(15);
    // Madagascar est bien affiché avec ses informations (FMI WEO 2026).
    // Note : le textContent concatène les spans voisins sans espace
    // (« 31,4 MPIB… »), donc on vérifie la valeur population et le PIB séparément.
    const madagascar = cartes.find((carte) => carte.textContent?.includes('Madagascar'))!;
    expect(madagascar.textContent).toContain('31,4');
    expect(madagascar.textContent).toContain('19 Md $');
    expect(madagascar.textContent).toContain('Difficile');
    expect(madagascar.textContent).toContain('République semi-présidentielle');
  });

  it('filtre les pays par recherche (sans tenir compte des accents)', () => {
    render(<CountrySelect onChoisir={() => {}} onRetour={() => {}} />);

    fireEvent.change(screen.getByLabelText('Rechercher un pays…'), {
      target: { value: 'madag' },
    });
    expect(screen.getAllByTestId('carte-pays')).toHaveLength(1);

    fireEvent.change(screen.getByLabelText('Rechercher un pays…'), {
      target: { value: 'etats' },
    });
    expect(screen.getAllByTestId('carte-pays')).toHaveLength(1);
    expect(screen.getByTestId('carte-pays').textContent).toContain('États-Unis');
  });

  it('filtre les pays par continent', () => {
    render(<CountrySelect onChoisir={() => {}} onRetour={() => {}} />);

    fireEvent.click(screen.getByRole('button', { name: 'Afrique' }));
    // 5 pays d'Afrique : Madagascar, Nigéria, Afrique du Sud, Maroc, Égypte.
    expect(screen.getAllByTestId('carte-pays')).toHaveLength(5);

    fireEvent.click(screen.getByRole('button', { name: 'Tous' }));
    expect(screen.getAllByTestId('carte-pays')).toHaveLength(15);
  });

  it('cumule la recherche et le filtre par continent', () => {
    render(<CountrySelect onChoisir={() => {}} onRetour={() => {}} />);

    fireEvent.click(screen.getByRole('button', { name: 'Europe' }));
    fireEvent.change(screen.getByLabelText('Rechercher un pays…'), {
      target: { value: 'e' },
    });
    // Europe : France, Russie, Allemagne — tous contiennent « e ».
    expect(screen.getAllByTestId('carte-pays')).toHaveLength(3);
  });

  it('transmet le pays choisi au clic sur sa carte', () => {
    const gererChoix = vi.fn();
    render(<CountrySelect onChoisir={gererChoix} onRetour={() => {}} />);

    const carte = screen
      .getAllByTestId('carte-pays')
      .find((element) => element.textContent?.includes('Madagascar'))!;
    fireEvent.click(carte);

    expect(gererChoix).toHaveBeenCalledTimes(1);
    const paysChoisi: Country = gererChoix.mock.calls[0][0];
    expect(paysChoisi.id).toBe('MDG');
  });

  it('affiche le nom du pays en anglais quand la langue est EN', async () => {
    await i18n.changeLanguage('en');
    render(<CountrySelect onChoisir={() => {}} onRetour={() => {}} />);

    expect(screen.getByText('Madagascar')).toBeInTheDocument();
    expect(screen.getByText('United States')).toBeInTheDocument();
    expect(screen.getByText('Choose your country')).toBeInTheDocument();
  });

  it('retrouve le pays par son identifiant', () => {
    expect(paysParId('MDG')?.nom.fr).toBe('Madagascar');
    expect(paysParId('XXX')).toBeUndefined();
  });
});
