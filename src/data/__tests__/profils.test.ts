import { describe, expect, it } from 'vitest';
import { AJUSTEMENTS_MODE_REEL } from '../../engine/constants';
import { PAYS } from '../countries';
import { PROFILS, profilPaysParId } from '../profils';
import { chargerScenario } from '../../engine/scenarios';
import type { EconomieStructurelle, Mentalite } from '../../engine/types';

/** Clés attendues de la mentalité (docs/profils_pays.md, section 2). */
const CLES_MENTALITE: (keyof Mentalite)[] = [
  'sensibilite_inflation',
  'sensibilite_chomage',
  'sensibilite_prix_alimentaires',
  'sensibilite_energie_services',
  'tolerance_impots',
  'tolerance_corruption',
  'attente_libertes',
  'tolerance_autoritarisme',
  'culture_contestation',
  'poids_religion',
  'nationalisme',
  'confiance_institutions',
  'role_politique_armee',
  'poids_jeunesse_connectee',
];

/** Clés attendues de l'économie structurelle (docs/profils_pays.md, section 2). */
const CLES_ECONOMIE: (keyof Pick<
  EconomieStructurelle,
  | 'croissance_potentielle'
  | 'chomage_structurel'
  | 'inflation_habituelle'
  | 'croissance_population'
  | 'part_informel'
  | 'tolerance_dette_marches'
>)[] = [
  'croissance_potentielle',
  'chomage_structurel',
  'inflation_habituelle',
  'croissance_population',
  'part_informel',
  'tolerance_dette_marches',
];

/**
 * Les profils de pays sont la référence de réalisme du jeu : chaque pays des
 * 15 doit exister, avoir une structure complète (section 2 du document de
 * référence) et des valeurs de coefficient plausibles (0 à 100, sauf taux).
 */
describe('profils_pays.json : les 15 profils sont complets et plausibles', () => {
  it('un profil par pays de countries.json, ni plus ni moins', () => {
    expect(PROFILS).toHaveLength(15);
    expect(PROFILS.map((profil) => profil.id).sort()).toEqual(PAYS.map((pays) => pays.id).sort());
  });

  it('structure complète pour chaque profil (section 2 du document de référence)', () => {
    for (const profil of PROFILS) {
      const contexte = `profil ${profil.id}`;
      // Système politique décrit (utilisé à l'étape 07).
      expect(profil.systeme_politique.type, contexte).toBeTruthy();
      expect(profil.systeme_politique, contexte).toBeTruthy();
      // Scénario (pays + époque, §2.7) : régime actuel + description.
      const scenario = chargerScenario(`${profil.id}_2026`);
      expect(scenario.regime_actuel, contexte).toBeTruthy();
      expect(scenario.description.fr, contexte).toBeTruthy();
      expect(scenario.description.en, contexte).toBeTruthy();
      // Économie structurelle : toutes les clés.
      for (const cle of CLES_ECONOMIE) {
        expect(profil.economie_structurelle[cle], `${contexte}.${cle}`).toBeDefined();
      }
      expect(profil.economie_structurelle.monnaie.nom, `${contexte}.monnaie.nom`).toBeTruthy();
      // Mentalité : les 14 coefficients.
      for (const cle of CLES_MENTALITE) {
        expect(profil.mentalite[cle], `${contexte}.${cle}`).toBeDefined();
      }
      // Clivages, mémoires historiques, géopolitique, événements récurrents.
      expect(profil.clivages.length, `${contexte}.clivages`).toBeGreaterThan(0);
      expect(profil.memoires_historiques.length, `${contexte}.memoires_historiques`).toBeGreaterThan(0);
      expect(profil.geopolitique, contexte).toBeDefined();
      expect(profil.evenements_recurrents.length, `${contexte}.evenements_recurrents`).toBeGreaterThan(0);
      // Sources officielles + date des données (exigence du propriétaire).
      expect(profil.sources.length, `${contexte}.sources`).toBeGreaterThan(0);
      expect(profil.date_donnees, contexte).toMatch(/^\d{4}-\d{2}$/);
    }
  });

  it('chaque mémoire historique a un déclencheur mesurable et des effets chiffrés', () => {
    for (const profil of PROFILS) {
      for (const memoire of profil.memoires_historiques) {
        const contexte = `${profil.id} — ${memoire.id}`;
        expect(memoire.id, contexte).toBeTruthy();
        expect(memoire.declencheur.variable, `${contexte}.variable`).toBeTruthy();
        const aSeuilHaut = memoire.declencheur.seuil_max !== undefined;
        const aSeuilBas = memoire.declencheur.seuil_min !== undefined;
        expect(aSeuilHaut || aSeuilBas, `${contexte}.seuil`).toBe(true);
        expect(Object.keys(memoire.effet).length, `${contexte}.effet`).toBeGreaterThan(0);
      }
    }
  });

  it('coefficients de mentalité entre 0 et 100 (50 = moyenne mondiale)', () => {
    for (const profil of PROFILS) {
      for (const cle of CLES_MENTALITE) {
        const valeur = profil.mentalite[cle];
        expect(valeur, `${profil.id}.${cle}`).toBeGreaterThanOrEqual(0);
        expect(valeur, `${profil.id}.${cle}`).toBeLessThanOrEqual(100);
      }
    }
  });

  it('économie structurelle plausible pour chaque pays', () => {
    for (const profil of PROFILS) {
      const eco = profil.economie_structurelle;
      const contexte = profil.id;
      expect(eco.croissance_potentielle, contexte).toBeGreaterThan(-2);
      expect(eco.croissance_potentielle, contexte).toBeLessThanOrEqual(8);
      expect(eco.chomage_structurel, contexte).toBeGreaterThanOrEqual(1.5);
      expect(eco.chomage_structurel, contexte).toBeLessThanOrEqual(35);
      expect(eco.inflation_habituelle, contexte).toBeGreaterThanOrEqual(-1);
      expect(eco.inflation_habituelle, contexte).toBeLessThanOrEqual(40);
      expect(eco.croissance_population, contexte).toBeGreaterThanOrEqual(-1.5);
      expect(eco.croissance_population, contexte).toBeLessThanOrEqual(4);
      expect(eco.part_informel, contexte).toBeGreaterThanOrEqual(0);
      expect(eco.part_informel, contexte).toBeLessThanOrEqual(90);
      // L'ancien plafond `recettes_fiscales_max_pib` (sans source) est supprimé :
      // le plafond des hausses se mesure à partir des recettes réelles de départ
      // (MARGE_HAUSSE_RECETTES_PIB, choix de jeu — audit 03C défaut 3).
      expect((eco as unknown as Record<string, unknown>).recettes_fiscales_max_pib, contexte).toBeUndefined();
      expect(eco.tolerance_dette_marches, contexte).toBeGreaterThan(0);
      expect(eco.tolerance_dette_marches, contexte).toBeLessThanOrEqual(300);
    }
  });

  it('identités économiques reconnaissables (réalisme exigé par le propriétaire)', () => {
    // Japon : croissance potentielle très faible, tolérance de dette énorme.
    const jpn = profilPaysParId('JPN')!;
    expect(jpn.economie_structurelle.croissance_potentielle).toBeLessThan(1.2);
    expect(jpn.economie_structurelle.tolerance_dette_marches).toBeGreaterThan(150);
    expect(jpn.economie_structurelle.croissance_population).toBeLessThan(0);
    // États-Unis : monnaie de réserve → les marchés tolèrent une dette élevée.
    const usa = profilPaysParId('USA')!;
    expect(usa.economie_structurelle.monnaie.reserve_mondiale).toBe(true);
    expect(usa.economie_structurelle.tolerance_dette_marches).toBeGreaterThan(110);
    // Argentine : tolérance de dette très faible, inflation habituelle forte.
    const arg = profilPaysParId('ARG')!;
    expect(arg.economie_structurelle.tolerance_dette_marches).toBeLessThan(20);
    expect(arg.economie_structurelle.inflation_habituelle).toBeGreaterThan(10);
    // Égypte / Madagascar : armée très présente en politique.
    expect(profilPaysParId('EGY')!.mentalite.role_politique_armee).toBeGreaterThan(80);
    expect(profilPaysParId('MDG')!.mentalite.role_politique_armee).toBeGreaterThan(70);
    // France / Allemagne / Japon : armée hors du jeu politique.
    for (const id of ['FRA', 'DEU', 'JPN']) {
      expect(profilPaysParId(id)!.mentalite.role_politique_armee).toBeLessThan(10);
    }
    // Nigéria et Madagascar : démographie forte.
    expect(profilPaysParId('NGA')!.economie_structurelle.croissance_population).toBeGreaterThan(1.8);
    expect(profilPaysParId('MDG')!.economie_structurelle.croissance_population).toBeGreaterThan(1.8);
  });

  it('chaque régime actuel a une entrée dans les ajustements du mode réel 2026', () => {
    for (const profil of PROFILS) {
      const regime = chargerScenario(`${profil.id}_2026`).regime_actuel;
      expect(AJUSTEMENTS_MODE_REEL[regime], `régime ${regime} (${profil.id})`).toBeDefined();
    }
  });

  it('profilPaysParId retrouve les profils et renvoie undefined sinon', () => {
    expect(profilPaysParId('MDG')?.id).toBe('MDG');
    expect(profilPaysParId('FRA')?.id).toBe('FRA');
    expect(profilPaysParId('XXX')).toBeUndefined();
  });
});
