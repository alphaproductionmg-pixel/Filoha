import { describe, expect, it } from 'vitest';
import { paysParId } from '../../data/countries';
import { formaterPopulation, nomPays, normaliser } from '../format';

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

  it('donne le nom du pays dans la langue demandée', () => {
    const etatsUnis = paysParId('USA');
    expect(nomPays(etatsUnis!, 'fr')).toBe('États-Unis');
    expect(nomPays(etatsUnis!, 'en')).toBe('United States');
  });
});
