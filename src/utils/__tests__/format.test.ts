import { describe, expect, it } from 'vitest';
import { paysParId, PAYS } from '../../data/countries';
import { TAUX_CHANGE_2025 } from '../../data/taux_change';
import { formaterMilliardsLocal, formaterPopulation, nomPays, normaliser } from '../format';

describe('Formatage et recherche (étape 02)', () => {
  it('formate les populations de façon compacte', () => {
    expect(formaterPopulation(30000000, 'fr')).toBe('30 M');
    expect(formaterPopulation(36000000, 'fr')).toBe('36 M');
    expect(formaterPopulation(1430000000, 'fr')).toBe('1,43 Md');
    expect(formaterPopulation(1430000000, 'en')).toBe('1.43 B');
    expect(formaterPopulation(335000000, 'en')).toBe('335 M');
  });

  it('retire les zéros inutiles', () => {
    expect(formaterPopulation(216000000, 'fr')).toBe('216 M');
    expect(formaterPopulation(2200000000, 'fr')).toBe('2,2 Md');
  });

  it('normalise les textes pour la recherche (accents, majuscules)', () => {
    expect(normaliser('États-Unis')).toBe('etats-unis');
    expect(normaliser('Madagascar')).toBe('madagascar');
    expect(normaliser('NIGÉRIA')).toBe('nigeria');
  });

  it('formate les conversions locales et laisse les États-Unis en dollars', () => {
    expect(formaterMilliardsLocal(0.21, 'MDG', 'fr')).toBe('951 Md MGA');
    expect(formaterMilliardsLocal(0.21, 'USA', 'fr')).toBe('');
  });

  it('fournit un taux positif pour chacun des 15 pays jouables', () => {
    for (const pays of PAYS) expect(TAUX_CHANGE_2025[pays.id]?.parDollar).toBeGreaterThan(0);
  });

  it('donne le nom du pays dans la langue demandée', () => {
    const etatsUnis = paysParId('USA');
    expect(nomPays(etatsUnis!, 'fr')).toBe('États-Unis');
    expect(nomPays(etatsUnis!, 'en')).toBe('United States');
  });
});
