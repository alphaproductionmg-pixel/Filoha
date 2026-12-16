/**
 * Test du registre d'icones (images du proprietaire).
 * Chaque bouton a une image qui existe dans src/assets/icones/.
 */
import { describe, expect, it } from 'vitest';
import { ICONES_BOUTONS, IMAGES_ICONES, iconeBouton, urlIcone } from '../icones';
import { BOUTONS } from '../disposition';

const ATTENDU: Record<string, string> = {
  // Barre du haut.
  barre_tresor: 'tresor',
  barre_sante: 'sante',
  barre_popularite: 'popularite',
  barre_capital: 'capital',
  // Bande.
  bande_regler: 'reglages',
  // Colonne gauche.
  gauche_age: 'age',
  gauche_parmois: 'parmois',
  // Controle du temps.
  temps_pause: 'pause',
  temps_jouer: 'lecture',
  temps_accelerer: 'avance',
  // Colonne droite.
  droite_presse: 'presse',
  droite_sondages: 'sondages',
  droite_parlement: 'parlement',
  // Bas : gros boutons.
  gros_dossiers: 'dossiers',
  gros_budget: 'budget',
  gros_lois: 'lois',
  gros_diplomatie: 'diplomatie',
  // Bas : petits boutons.
  petits_ministres: 'ministres',
  petits_armee: 'armee',
  petits_economie: 'economie',
  petits_societe: 'societe',
  petits_sante: 'santepub',
  petits_famille: 'famille',
  // Étape 09B — style V5 : nouvelles clés (réutilisent les images existantes).
  barre_stabilite: 'societe',
  barre_croissance: 'budget',
  bande_palais: 'parlement',
  bande_marche: 'budget',
  cote_succes: 'age',
  bande_evenement: 'dossiers',
  nav_accueil: 'parlement',
  plus_menu: 'dossiers',
  plus_sauvegarde: 'reglages',
};

describe('ICONES_BOUTONS (images)', () => {
  it('est egal a la liste exacte attendue', () => {
    expect(ICONES_BOUTONS).toEqual(ATTENDU);
  });

  it('toutes les images existent dans src/assets/icones/', () => {
    expect(Object.keys(IMAGES_ICONES).sort()).toEqual([...new Set(Object.values(ATTENDU))].sort());
    for (const nom of Object.values(ICONES_BOUTONS)) {
      expect(urlIcone(nom), nom).not.toBe('');
    }
  });

  it('les noms sont en lettres simples a-z (aucun emoji, aucun caractere special)', () => {
    for (const nom of Object.values(ICONES_BOUTONS)) {
      expect(nom).toMatch(/^[a-z]+$/);
    }
  });

  it('chaque bouton de la disposition a sa propre image (pas de repli)', () => {
    for (const b of BOUTONS) {
      expect(ICONES_BOUTONS[b.iconeCle], b.iconeCle).toBeDefined();
      expect(urlIcone(iconeBouton(b.iconeCle)), b.iconeCle).not.toBe('');
    }
  });
});
