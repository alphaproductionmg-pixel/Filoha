/**
 * Test du registre d'icônes des boutons (série 4, point 4).
 *
 * `ICONES_BOUTONS` doit être égale, clé à clé, à la liste exacte attendue
 * dans le document `ETAPE_04_CORRECTIONS_4.md` (les 19 boutons +
 * `gauche_parmois` et `gauche_temps`).
 */
import { describe, expect, it } from 'vitest';
import { ICONES_BOUTONS } from '../icones';

const ATTENDU: Record<string, string> = {
  barre_tresor: '💵',
  barre_sante: '❤️',
  barre_popularite: '😊',
  barre_capital: '\\u{1F9E0}',
  bande_regler: '⚙️',
  gauche_age: '⏳',
  gauche_parmois: '📊',
  gauche_temps: '⏯️',
  droite_presse: '📰',
  droite_sondages: '📋',
  droite_parlement: '🏛️',
  gros_dossiers: '📁',
  gros_budget: '💰',
  gros_lois: '⚖️',
  gros_diplomatie: '🤝',
  petits_ministres: '👔',
  petits_armee: '🪖',
  petits_economie: '📈',
  petits_societe: '👥',
  petits_sante: '🩺',
  petits_famille: '👨‍👩‍👧',
};

describe('ICONES_BOUTONS', () => {
  it('est égale à la liste exacte attendue (série 4)', () => {
    expect(ICONES_BOUTONS).toEqual(ATTENDU);
  });
});
