/**
 * Corrections série 5 : boutons du bas et bande.
 */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import '@testing-library/jest-dom/vitest';
import '../../i18n/i18n';
import BoutonV4 from '../BoutonV4';
import Bandeau from '../Bandeau';
import { paysParId } from '../../data/countries';
import { ICONES_BOUTONS } from '../../ui/icones';

afterEach(cleanup);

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
});
