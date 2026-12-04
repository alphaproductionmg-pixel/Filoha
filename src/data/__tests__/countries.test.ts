import { describe, expect, it } from 'vitest';
import type { Continent, Difficulte, Regime } from '../../engine/types';
import en from '../../i18n/en.json';
import fr from '../../i18n/fr.json';
import { PAYS, paysParId } from '../countries';

const CONTINENTS: Continent[] = [
  'afrique',
  'europe',
  'asie',
  'amerique_nord',
  'amerique_sud',
  'oceanie',
];
const REGIMES: Regime[] = [
  'republique_presidentielle',
  'republique_parlementaire',
  'republique_semi_presidentielle',
  'monarchie_parlementaire',
  'monarchie_constitutionnelle',
  'monarchie_absolue',
  'parti_unique',
];
const DIFFICULTES: Difficulte[] = ['facile', 'normal', 'difficile'];

/** Régimes sans élections présidentielles : durée de mandat nulle. */
const REGIMES_SANS_ELECTION: Regime[] = [
  'monarchie_parlementaire',
  'monarchie_constitutionnelle',
  'monarchie_absolue',
  'parti_unique',
];

const ids = PAYS.map((pays) => pays.id);

describe('Données des pays (countries.json, étape 02)', () => {
  it('contient exactement les 15 pays de l’étape 02', () => {
    expect(ids).toHaveLength(15);
    expect(ids).toEqual(
      expect.arrayContaining([
        'MDG',
        'FRA',
        'USA',
        'CHN',
        'RUS',
        'BRA',
        'NGA',
        'IND',
        'DEU',
        'JPN',
        'ZAF',
        'MAR',
        'EGY',
        'SAU',
        'ARG',
      ]),
    );
  });

  it('utilise des identifiants uniques', () => {
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('a des valeurs réalistes et bornées pour chaque pays', () => {
    for (const pays of PAYS) {
      expect(pays.population).toBeGreaterThan(0);
      expect(pays.pib_milliards).toBeGreaterThan(0);
      expect(pays.croissance).toBeGreaterThan(-100);
      expect(pays.croissance).toBeLessThan(100);
      expect(pays.dette_pourcent_pib).toBeGreaterThanOrEqual(0);
      expect(pays.inflation).toBeGreaterThanOrEqual(0);
      expect(pays.chomage).toBeGreaterThanOrEqual(0);
      expect(pays.corruption).toBeGreaterThanOrEqual(0);
      expect(pays.corruption).toBeLessThanOrEqual(100);
      expect(pays.puissance_militaire).toBeGreaterThanOrEqual(0);
      expect(pays.puissance_militaire).toBeLessThanOrEqual(100);
      expect(pays.ressources.length).toBeGreaterThan(0);
      expect(DIFFICULTES).toContain(pays.difficulte);
      expect(CONTINENTS).toContain(pays.continent);
      expect(REGIMES).toContain(pays.regime);
    }
  });

  it('a un nom traduit en français et en anglais pour chaque pays', () => {
    for (const pays of PAYS) {
      expect(pays.nom.fr.trim().length).toBeGreaterThan(0);
      expect(pays.nom.en.trim().length).toBeGreaterThan(0);
    }
  });

  it('a un drapeau local existant pour chaque pays', () => {
    // Même mécanisme que le composant Flag : Vite liste les drapeaux embarqués
    // dans le jeu. Chaque pays doit avoir son fichier présent (jeu hors-ligne).
    const drapeauxEmbarques = import.meta.glob('../../assets/flags/*.svg', {
      eager: true,
      query: '?url',
      import: 'default',
    }) as Record<string, string>;
    for (const pays of PAYS) {
      // Le champ du JSON pointe bien vers le fichier du pays.
      expect(pays.drapeau).toBe(`flags/${pays.id.toLowerCase()}.svg`);
      // Le fichier SVG est bien présent dans le jeu.
      expect(drapeauxEmbarques[`../../assets/flags/${pays.id.toLowerCase()}.svg`]).toBeTruthy();
    }
  });

  it('ne référence que des alliés existants', () => {
    for (const pays of PAYS) {
      for (const allie of pays.allies) {
        expect(ids).toContain(allie);
      }
    }
  });

  it('a une durée de mandat cohérente avec le régime', () => {
    for (const pays of PAYS) {
      if (REGIMES_SANS_ELECTION.includes(pays.regime)) {
        expect(pays.duree_mandat).toBe(0);
      } else {
        expect(pays.duree_mandat).toBeGreaterThanOrEqual(4);
        expect(pays.duree_mandat).toBeLessThanOrEqual(7);
      }
    }
  });

  it('propose un pays de chaque difficulté, dont Madagascar difficile', () => {
    for (const difficulte of DIFFICULTES) {
      expect(PAYS.some((pays) => pays.difficulte === difficulte)).toBe(true);
    }
    expect(paysParId('MDG')?.difficulte).toBe('difficile');
  });

  it('a des traductions pour tous les continents, régimes et difficultés utilisés', () => {
    for (const pays of PAYS) {
      expect(fr.continents).toHaveProperty(pays.continent);
      expect(en.continents).toHaveProperty(pays.continent);
      expect(fr.regimes).toHaveProperty(pays.regime);
      expect(en.regimes).toHaveProperty(pays.regime);
      expect(fr.difficultes).toHaveProperty(pays.difficulte);
      expect(en.difficultes).toHaveProperty(pays.difficulte);
    }
  });
});
