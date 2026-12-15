import { describe, expect, it } from 'vitest';
import { PAYS } from '../../data/countries';
import { profilPaysParId } from '../../data/profils';
import { chargerScenario, listeScenarios } from '../scenarios';

/**
 * Moteur générique de scénarios (feuille de route §2.7) et indicateurs de
 * réalisme (§2.4) : format des données avec sources (valeur + source +
 * date_verification + statut).
 */
describe('Étape 03C — Scénarios et indicateurs de réalisme', () => {
  describe('1. Moteur générique de scénarios (src/data/scenarios/)', () => {
    it('un scénario est disponible pour chaque pays (pays + époque)', () => {
      const scenarios = listeScenarios();
      const idsPays = new Set(scenarios.map((s) => s.pays));
      for (const pays of PAYS) {
        expect(idsPays.has(pays.id), `scénaario pour ${pays.id}`).toBe(true);
      }
    });

    it('chaque scénario a une identifiant, un régime, des événements et des sources', () => {
      for (const scenario of listeScenarios()) {
        const contexte = `scénario ${scenario.id}`;
        expect(scenario.id, contexte).toBeTruthy();
        expect(scenario.id, contexte).toContain('_');
        expect(scenario.pays, contexte).toBeTruthy();
        expect(scenario.annee, contexte).toBe(2026);
        expect(scenario.regime_actuel, contexte).toBeTruthy();
        expect(scenario.description.fr, contexte).toBeTruthy();
        expect(scenario.description.en, contexte).toBeTruthy();
        expect(Array.isArray(scenario.evenements_programmes), contexte).toBe(true);
        expect(Array.isArray(scenario.sources), contexte).toBe(true);
        expect(scenario.sources.length, contexte).toBeGreaterThan(0);
        expect(scenario.date_verification, contexte).toBeTruthy();
      }
    });

    it('chargerScenario retrouve un scénario par identifiant et échappe une erreur sur un identifiant invalide', () => {
      const scenario = chargerScenario('MDG_2026');
      expect(scenario.id).toBe('MDG_2026');
      expect(scenario.pays).toBe('MDG');
      expect(() => chargerScenario('INVALIDE_2026')).toThrow();
    });

    it('le scénario de Madagascar mentionne la transition et les délais électoraux', () => {
      const scenario = chargerScenario('MDG_2026');
      expect(scenario.regime_actuel).toContain('transition');
      const types = scenario.evenements_programmes.map((e) => e.type);
      expect(types.some((t) => t.includes('referendum') || t.includes('election'))).toBe(true);
    });
  });

  describe('2. Indicateurs de réalisme (feuille de route §2.4)', () => {
    it('chaque profil a tous les indicateurs de réalisme', () => {
      for (const pays of PAYS) {
        const profil = profilPaysParId(pays.id)!;
        const contexte = `profil ${pays.id}`;
        const ind = profil.indicateurs_realisme;
        // Indicateurs numériques obligatoires.
        for (const cle of [
          'accès_électricité',
          'accès_eau',
          'prix_carburant',
          'pauvreté',
          'confiance_justice',
          'loyaute_police',
          'liberte_presse',
          'capacite_etat',
        ] as const) {
          expect(ind[cle], `${contexte}.${cle}`).toBeDefined();
          expect(ind[cle].valeur, `${contexte}.${cle}.valeur`).toBeDefined();
          expect(ind[cle].source, `${contexte}.${cle}.source`).toBeTruthy();
          expect(ind[cle].date_verification, `${contexte}.${cle}.date_verification`).toBeTruthy();
          expect(['verifie', 'estimation', 'a_verifier'], `${contexte}.${cle}.statut`).toContain(
            ind[cle].statut,
          );
        }
        // Secteurs clés et relations avec les bailleurs.
        expect(Array.isArray(ind.secteurs_cles), `${contexte}.secteurs_cles`).toBe(true);
        expect(ind.secteurs_cles.length, `${contexte}.secteurs_cles`).toBeGreaterThan(0);
        expect(Array.isArray(ind.relations_bailleurs), `${contexte}.relations_bailleurs`).toBe(true);
      }
    });

    it("l'accès à l'électricité de Madagascar est bien très faible (42,5 %)", () => {
      const mdag = profilPaysParId('MDG')!.indicateurs_realisme.accès_électricité;
      expect(mdag.valeur).toBeLessThan(50);
      const deu = profilPaysParId('DEU')!.indicateurs_realisme.accès_électricité;
      expect(deu.valeur).toBe(100);
    });

    it("la pauvreté est très élevée au Madagascar et au Nigéria", () => {
      const mdag = profilPaysParId('MDG')!.indicateurs_realisme.pauvreté.valeur as number;
      const nga = profilPaysParId('NGA')!.indicateurs_realisme.pauvreté.valeur as number;
      expect(mdag).toBeGreaterThan(70);
      expect(nga).toBeGreaterThan(50);
    });
  });

  describe('3. Système politique complet (feuille de route §2.3)', () => {
    it("chaque profil décrit le système politique complet", () => {
      for (const pays of PAYS) {
        const profil = profilPaysParId(pays.id)!;
        const sp = profil.systeme_politique;
        const contexte = `profil ${pays.id}`;
        expect(sp.type, contexte).toBeTruthy();
        expect(sp.titre_dirigeant, contexte).toBeTruthy();
        expect(sp.mode_scrutin, contexte).toBeTruthy();
        expect(sp.limite_mandats, contexte).toBeTruthy();
        expect(Array.isArray(sp.pouvoirs_dirigeant), `${contexte}.pouvoirs_dirigeant`).toBe(true);
        expect(sp.pouvoirs_dirigeant.length, `${contexte}.pouvoirs_dirigeant`).toBeGreaterThan(0);
        expect(Array.isArray(sp.delais_institutionnels), `${contexte}.delais_institutionnels`).toBe(true);
        expect(Array.isArray(sp.contre_pouvoirs), `${contexte}.contre_pouvoirs`).toBe(true);
        expect(sp.contre_pouvoirs.length, `${contexte}.contre_pouvoirs`).toBeGreaterThan(0);
      }
    });

    it("l'Arabie saoudite est une monarchie absolue sans élection", () => {
      const sp = profilPaysParId('SAU')!.systeme_politique;
      expect(sp.type).toBe('monarchie_absolue');
      expect(sp.mode_scrutin).toBe('aucune_election');
    });

    it("la France a un président au suffrage direct, limite 2 mandats", () => {
      const sp = profilPaysParId('FRA')!.systeme_politique;
      expect(sp.type).toBe('semi_presidentiel');
      expect(sp.mode_scrutin).toBe('direct_2_tours');
      expect(sp.limite_mandats).toBe('2_consecutifs');
    });

    it("l'Afrique du Sud est un système parlementaire (président élu par le parlement)", () => {
      const sp = profilPaysParId('ZAF')!.systeme_politique;
      expect(sp.type).toBe('parlementaire');
      expect(sp.mode_scrutin).toBe('elu_par_parlement');
    });
  });
});
