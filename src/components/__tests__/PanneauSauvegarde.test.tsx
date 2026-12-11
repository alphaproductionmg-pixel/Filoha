import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import i18n from 'i18next';
import '../../i18n/i18n';
import { paysParId } from '../../data/countries';
import { etatPour } from '../../engine/__tests__/helpers';
import { VERSION_ETAT } from '../../engine/constants';
import { rapportDepart } from '../../engine/simulation';
import { sauvegarder } from '../../utils/storage';
import { useJeuStore } from '../../store/gameStore';
import type { President } from '../../engine/types';
import PanneauSauvegarde from '../PanneauSauvegarde';

const president: President = { nom: 'Jean Test', genre: 'masculin', avatar: 'couronne', parti: 'Parti Test', ideologie: 'centre' };

afterEach(cleanup);
beforeEach(async () => {
  localStorage.clear();
  await i18n.changeLanguage('fr');
  useJeuStore.getState().quitterPartie();
  useJeuStore.getState().demarrerPartie(paysParId('MDG')!, president);
});

describe('Choix des emplacements manuels', () => {
  it('demande confirmation uniquement pour un slot déjà occupé', async () => {
    const ancien = etatPour('MDG');
    ancien.version = VERSION_ETAT;
    await sauvegarder('slot1', ancien, [rapportDepart(ancien)]);
    const fermer = vi.fn();
    render(<PanneauSauvegarde onFermer={fermer} />);

    await waitFor(() => expect(screen.getByRole('button', { name: /Emplacement 1/ })).toHaveTextContent('Madagascar'));
    fireEvent.click(screen.getByRole('button', { name: /Emplacement 1/ }));
    expect(screen.getByRole('dialog')).toHaveTextContent('Remplacer la sauvegarde de Madagascar, 01/2026 ?');
    fireEvent.click(screen.getByRole('button', { name: 'Non' }));
    expect(fermer).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /Emplacement 2/ }));
    expect(await screen.findByRole('status')).toHaveTextContent('Partie sauvegardée.');
    expect(fermer).not.toHaveBeenCalled();
    expect(localStorage.getItem('filoha:sauvegarde:slot2')).not.toBeNull();
  });
});
