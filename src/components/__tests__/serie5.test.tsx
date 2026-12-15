/**
 * Corrections série 5 : boutons du bas et bande.
 */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import '@testing-library/jest-dom/vitest';
import '../../i18n/i18n';
import { i18n } from '../../i18n/i18n';
import BoutonV4 from '../BoutonV4';
import Bandeau from '../Bandeau';
import PanneauDate from '../PanneauDate';
import { paysParId } from '../../data/countries';
import { ICONES_BOUTONS } from '../../ui/icones';

afterEach(cleanup);
beforeEach(async () => {
  await i18n.changeLanguage('fr');
});

describe('Série 5 — BoutonV4', () => {
  it("l'enveloppe du bouton prend la hauteur de sa case (h-full min-h-0)", () => {
    const { container } = render(<BoutonV4 icone="dossiers" libelle="Dossiers" />);
    const enveloppe = container.firstElementChild as HTMLElement;
    expect(enveloppe.className).toContain('h-full');
    expect(enveloppe.className).toContain('min-h-0');
    expect(enveloppe.className).not.toContain('gap-1');
    const bouton = screen.getByRole('button', { name: 'Dossiers' });
    expect(bouton.className).toContain('py-1');
    expect(bouton.className).not.toContain('py-3');
  });

  it('le cadenas est dans le coin (absolute), il ne prend pas de ligne', () => {
    render(<BoutonV4 icone="armee" libelle="Armée" verrouille majuscules />);
    const cadenas = screen.getByTestId('cadenas');
    expect(cadenas.getAttribute('class')).toContain('absolute');
  });

  it("petits boutons (majuscules) : image de 28 px", () => {
    const { container } = render(<BoutonV4 icone="armee" libelle="Armée" majuscules />);
    const img = container.querySelector('img[data-icone="armee"]') as HTMLImageElement;
    expect(img).not.toBeNull();
    expect(img.getAttribute('width')).toBe('28');
  });

  it("Capital = image 'capital'", () => {
    expect(ICONES_BOUTONS.barre_capital).toBe('capital');
  });
});

describe('Série 5 — Bande', () => {
  it("n'affiche plus le nom du pays en texte (le drapeau a l'aria-label)", () => {
    const pays = paysParId('MDG')!;
    render(
      <Bandeau
        partie={{
          president: { nom: 'Jean Rakoto', genre: 'masculin', avatar: 'couronne', parti: 'P', ideologie: 'centre' },
          pays,
          date: { mois: 1, annee: 2026 },
        }}
        dureeMandat={pays.duree_mandat}
        regime={pays.regime}
        onOuvrirDate={() => {}}
        onOuvrirReglages={() => {}}
      />,
    );
    const bande = screen.getByTestId('bande');
    expect(bande.textContent).not.toContain('Madagascar');
    expect(screen.getByRole('img', { name: 'Madagascar' })).toBeInTheDocument();
  });

  it('affiche le numéro et le mois du mandat courant après investiture', () => {
    const pays = paysParId('MDG')!;
    const partieBase = {
      president: { nom: 'Jean Rakoto', genre: 'masculin' as const, avatar: 'couronne', parti: 'P', ideologie: 'centre' as const },
      pays,
      dureeMandat: pays.duree_mandat,
      regime: pays.regime,
      onOuvrirDate: () => {},
      onOuvrirReglages: () => {},
    };
    const { rerender } = render(
      <Bandeau
        {...partieBase}
        partie={{
          president: partieBase.president,
          pays,
          date: { mois: 1, annee: 2026 },
          tour: 0,
        }}
      />,
    );
    expect(screen.getByTestId('mois-mandat')).toHaveTextContent(
      'Mandat 1 · Mois 1 / 60',
    );

    rerender(
      <Bandeau
        {...partieBase}
        partie={{
          president: partieBase.president,
          pays,
          date: { mois: 11, annee: 2027 },
          tour: 22,
          mandatsEffectues: 2,
          resultatsElections: [
            {
              date: '2027-09',
              mode: 'direct_2_tours',
              scoreCamp: 60,
              scoreAffiche: 60,
              partSieges: 60,
              gagne: true,
              secondTour: false,
              type: 'dirigeant',
            },
          ],
        }}
      />,
    );
    expect(screen.getByTestId('mois-mandat')).toHaveTextContent(
      'Mandat 2 · Mois 2 / 60',
    );
  });

  it('le panneau Date utilise le mois courant calculé du mandat', () => {
    render(
      <PanneauDate
        date={{ mois: 11, annee: 2027 }}
        dureeMandat={5}
        tour={22}
        moisMandat={2}
        onFermer={() => {}}
      />,
    );
    expect(screen.getByText('Mois 2')).toBeInTheDocument();
  });
});
