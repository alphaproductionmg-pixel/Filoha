import { describe, expect, it } from 'vitest';
import en from '../en.json';
import fr from '../fr.json';
import { CLE_LANGUE, detecterLangue } from '../../i18n/i18n';

/** Liste toutes les clés d'un objet de traduction, y compris les clés imbriquées. */
function cles(objet: unknown, prefixe = ''): string[] {
  return Object.entries(objet as Record<string, unknown>).flatMap(([cle, valeur]) => {
    const chemin = prefixe ? `${prefixe}.${cle}` : cle;
    return valeur && typeof valeur === 'object' ? cles(valeur, chemin) : [chemin];
  });
}

describe('Configuration i18n (FR / EN)', () => {
  it('fournit des traductions non vides en français et en anglais', () => {
    expect(cles(fr).length).toBeGreaterThan(0);
    expect(cles(en).length).toBeGreaterThan(0);
  });

  it('FR et EN ont exactement les mêmes clés (aucun texte non traduit)', () => {
    expect(cles(en).sort()).toEqual(cles(fr).sort());
  });

  it('utilise le choix enregistré par le joueur en priorité', () => {
    const fauxStockage = (cle: string) => (cle === CLE_LANGUE ? 'en' : null);
    expect(detecterLangue(fauxStockage, 'fr-FR')).toBe('en');
  });

  it('utilise la langue du navigateur si aucun choix n\'est enregistré', () => {
    expect(detecterLangue(() => null, 'fr-FR')).toBe('fr');
    expect(detecterLangue(() => null, 'fr')).toBe('fr');
  });

  it('revient à une langue connue dans les autres cas', () => {
    expect(detecterLangue(() => null, 'en-US')).toBe('en');
    expect(detecterLangue(() => null, 'mg-MG')).toBe('en');
    expect(detecterLangue(() => 'italien', 'it-IT')).toBe('en');
  });
});
