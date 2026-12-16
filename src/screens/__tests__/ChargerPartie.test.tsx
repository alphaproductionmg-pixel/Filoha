import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import i18n from 'i18next';
import '../../i18n/i18n';
import { etatPour } from '../../engine/__tests__/helpers';
import { VERSION_ETAT } from '../../engine/constants';
import { rapportDepart } from '../../engine/simulation';
import { sauvegarder } from '../../utils/storage';
import ChargerPartie from '../ChargerPartie';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

beforeEach(async () => {
  localStorage.clear();
  await i18n.changeLanguage('fr');
});

describe('Écran Charger une partie', () => {
  it('exporte le fichier avec le pays et le nom du slot', async () => {
    const etat = etatPour('MDG');
    etat.version = VERSION_ETAT;
    await sauvegarder('slot1', etat, [rapportDepart(etat)]);
    vi.stubGlobal('URL', {
      createObjectURL: vi.fn(() => 'blob:test'),
      revokeObjectURL: vi.fn(),
    });
    const clicLien = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.download).toBe('filoha_MDG_slot1.json');
    });

    render(<ChargerPartie onCharger={vi.fn()} onRetour={vi.fn()} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Exporter : Emplacement 1' }));

    await waitFor(() => expect(clicLien).toHaveBeenCalledTimes(1));
  });

  it('dispose les trois actions sur une grille de trois colonnes', async () => {
    render(<ChargerPartie onCharger={vi.fn()} onRetour={vi.fn()} />);

    const boutonCharger = await screen.findByRole('button', { name: 'Charger : Emplacement 1' });
    expect(boutonCharger.parentElement).toHaveClass('grid-cols-3');
  });
});
