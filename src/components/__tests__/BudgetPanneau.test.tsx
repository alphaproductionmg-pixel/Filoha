/**
 * Etape 05 : ecran Budget (plan section 5). Montants reels, bornes -50/+50,
 * apercu du solde, Annuler, cout affiche, cibles tactiles >= 44 px.
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { i18n } from '../../i18n/i18n';
import BudgetPanneau from '../BudgetPanneau';
import { etatPour } from '../../engine/__tests__/helpers';

beforeAll(async () => {
  await i18n.changeLanguage('fr');
});
afterEach(cleanup);

/** Lit un nombre affiche en francais (ex. "2,14 Md $" ou "-1,4 %"). */
function nombre(texte: string): number {
  return Number(texte.replace(/\u2212/g, '-').replace(/[^0-9,.-]/g, '').replace(',', '.'));
}

function afficher(pays: string) {
  const etat = etatPour(pays);
  render(
    <BudgetPanneau etat={etat} langue="fr" onValider={() => undefined} onAnnuler={() => undefined} onFermer={() => undefined} />,
  );
  return etat;
}

describe('Etape 05 - ecran Budget', () => {
  it('MDG : recettes = recettesPourcent x PIB (environ 2 Md $), pas le PIB entier', () => {
    const etat = afficher('MDG');
    const attendu = (etat.reperes.recettesPourcent / 100) * etat.statistiques.pibNominal;
    const ligne = screen.getByText('Recettes', { selector: 'span' }).parentElement as HTMLElement;
    const affiche = nombre(ligne.querySelector('span.font-titre')!.firstChild!.textContent!);
    expect(Math.abs(affiche - attendu)).toBeLessThan(0.02);
    expect(ligne.parentElement?.parentElement).toHaveTextContent('≈');
    expect(affiche).toBeLessThan(0.2 * etat.statistiques.pibNominal);
  });

  it('les montants des 9 lignes de recettes font le total des recettes (+-1 %)', () => {
    const etat = afficher('FRA');
    const total = (etat.reperes.recettesPourcent / 100) * etat.statistiques.pibNominal;
    const lignes = screen.getAllByTestId('ligne-budget');
    expect(lignes).toHaveLength(9);
    const somme = lignes.reduce((s, l) => s + nombre(l.querySelector('.text-xs')!.textContent!.split('\u00b7')[0]), 0);
    expect(Math.abs(somme - total) / total).toBeLessThan(0.01);
  });

  it('+5 % s arrete a +50 % ; l apercu du solde apparait ; Annuler efface', () => {
    afficher('FRA');
    const plus = screen.getByRole('button', { name: /^TVA \+5/ });
    for (let i = 0; i < 15; i++) fireEvent.click(plus);
    expect(screen.getByTestId('variation-ligne').textContent).toMatch(/50/);
    expect(screen.getByTestId('apercu-solde')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(screen.queryByTestId('variation-ligne')).toBeNull();
    expect(screen.queryByTestId('apercu-solde')).toBeNull();
  });

  it('les lignes grisées expliquent leur statut sans l’ancienne info-bulle', () => {
    afficher('MDG');
    const lignes = screen.getAllByTestId('ligne-budget');
    expect(lignes.every((ligne) => !ligne.textContent?.includes('Pas encore disponible'))).toBe(true);
    expect(lignes.every((ligne) => !ligne.hasAttribute('title'))).toBe(true);
    expect(screen.getAllByText('Absent dans ce pays').length).toBeGreaterThan(0);
    expect(screen.getByText('Fixe')).toBeInTheDocument();
  });

  it('boutons -5/+5, Annuler et Valider : classes h-11 (44 px)', () => {
    afficher('FRA');
    expect(screen.getByRole('button', { name: /^TVA \+5/ }).className).toContain('h-11');
    expect(screen.getByRole('button', { name: 'Annuler' }).className).toContain('h-11');
    expect(screen.getByRole('button', { name: /Valider le budget/ }).className).toContain('h-11');
  });
});
