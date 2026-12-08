import { describe, expect, it } from 'vitest';
import { PAYS } from '../../data/countries';
import { CLES_RAPPORT } from '../constants';
import { RegistreCauses, enregistrerConvergence, CAUSE_LIMITE } from '../causes';
import { nextTurn } from '../simulation';
import { etatPour } from './helpers';

/**
 * Étape 04, point 4 : le rapport « pourquoi ».
 * Règle d'or (docs/gameplay_et_scenarios.md) : chaque mécanisme enregistre sa
 * part de la variation. La somme des causes d'une statistique doit égaler sa
 * variation du mois (règle 21 b : collecte passive, non-régression).
 */

const PAYS_IDS = PAYS.map((p) => p.id); // 15 pays
const MOIS = 120;
const tolerance = 0.05;

describe('Rapport « pourquoi » (étape 04, point 4)', () => {
  it('la somme des causes égale la variation (±0,05) sur 15 pays × 120 mois', () => {
    for (const idPays of PAYS_IDS) {
      let etat = etatPour(idPays);
      for (let m = 0; m < MOIS; m++) {
        const avant = { ...etat.statistiques };
        const direction = m % 2 === 0 ? 5 : -5;
        const politiqueFiscale = {
          tauxImpots: etat.politiqueFiscale.tauxImpots + direction,
          depensesPubliquesPourcentPib:
            etat.politiqueFiscale.depensesPubliquesPourcentPib + direction,
        };
        const { etat: prochain, rapport } = nextTurn(etat);
        prochain.politiqueFiscale = politiqueFiscale;

        for (const { cle, causes } of rapport.changements) {
          // La population est arrondie à l'entier (affichage en millions) :
          // l'écart entre la variation brute des causes et la variation
          // affichée est l'arrondi d'affichage, pas un trou dans le calcul.
          // La règle d'or de la somme s'applique aux statistiques au centième.
          if (cle === 'population') continue;
          const variationReelle = prochain.statistiques[cle as keyof typeof prochain.statistiques] as number -
            (avant[cle as keyof typeof avant] as number);
          const somme = causes.reduce((acc, c) => acc + c.valeur, 0);
          expect(
            Math.abs(somme - variationReelle),
            `Pays ${idPays}, mois ${m + 1}, statistique ${cle} : somme causes = ${somme}, variation = ${variationReelle}`,
          ).toBeLessThanOrEqual(tolerance);
        }
        etat = prochain;
      }
    }
  });

  it('un mécanisme enregistre au moins une cause pour une statistique modifiée', () => {
    // Sans action : la popularité change (lune de miel, usure, bruit) et doit
    // avoir des causes enregistrées.
    const { rapport } = nextTurn(etatPour('MDG'));
    const pop = rapport.changements.find((c) => c.cle === 'popularite');
    expect(pop).toBeDefined();
    expect(pop!.causes.length).toBeGreaterThan(0);
    expect(pop!.causes.some((c) => c.cause === 'lune_de_miel')).toBe(true);
  });

  it('le rapport contient les causes pour toutes les clés du rapport', () => {
    const { rapport } = nextTurn(etatPour('FRA'));
    const clesRapport = rapport.changements.map((c) => c.cle);
    expect(clesRapport).toEqual(CLES_RAPPORT);
    for (const changement of rapport.changements) {
      expect(Array.isArray(changement.causes)).toBe(true);
    }
  });

  it('est reproductible : même graine → mêmes causes', () => {
    const e1 = etatPour('USA');
    const e2 = etatPour('USA');
    const r1 = nextTurn(e1).rapport;
    const r2 = nextTurn(e2).rapport;
    for (let i = 0; i < CLES_RAPPORT.length; i++) {
      expect(r1.changements[i].causes).toEqual(r2.changements[i].causes);
      expect(r1.changements[i].delta).toBe(r2.changements[i].delta);
    }
  });

  it('aucune cause inventée : toutes les causes sont des mécanismes nommés', () => {
    // Les identifiants de cause doivent être des clés connues (pas de texte
    // libre, pas de « trou »). On vérifie qu'ils sont des identifiants stables.
    const { rapport } = nextTurn(etatPour('ARG'));
    const causesVues = new Set<string>();
    for (const changement of rapport.changements) {
      for (const cause of changement.causes) {
        causesVues.add(cause.cause);
      }
    }
    // Le « retour vers la normale » est le mécanisme de convergence (règle d'or).
    // Toutes les causes sont des identifiants courts (pas de phrase, pas de « trou »).
    for (const cause of causesVues) {
      expect(cause).toMatch(/^[a-z_]+$/);
    }
    expect(causesVues.has('retour_normale')).toBe(true);
  });

  // CORRECTIONS SÉRIE 2, POINT E : la cause « Limite de variation » n'est qu'un
  // reste déguisé. Elle ne doit apparaître que si la limite a VRAIMENT joué.
  it("point E : « Limite de variation » n'apparaît pas quand la limite n'a pas joué", () => {
    // |mouvement brut| ≤ limite et pas de borne atteinte : pas de limite.
    const registre = new RegistreCauses();
    // Variation appliquée égale au mouvement brut (pas de limitation) :
    // retour = 5 × (10 − 5) = 25, composantes = 0 → totalBrut = 25 = variation.
    enregistrerConvergence(registre, 'test', 25, 5, 10, 5, [], 100);
    const limite = registre.causesPour('test').find((c) => c.cause === CAUSE_LIMITE);
    expect(limite).toBeUndefined();
  });

  it('point E : « Limite de variation » est présente et de signe opposé au mouvement brut quand la limite joue', () => {
    // Cible très éloignée : le mouvement brut (retour) dépasse la limite, donc
    // la variation appliquée est plafonnée. La limite porte ce qui a été omis.
    const registre = new RegistreCauses();
    // retour brut = 5 × (100 − 0) = 500 ; limite = 10 → variation appliquée 10.
    // La limite omet 10 − 500 = −490 (signe opposé au mouvement brut).
    enregistrerConvergence(registre, 'test', 10, 5, 100, 0, [], 10);
    const limite = registre.causesPour('test').find((c) => c.cause === CAUSE_LIMITE);
    expect(limite).toBeDefined();
    expect(limite!.valeur).toBeLessThan(0);
  });

  it("point E : sur 15 pays × 120 mois sans action, « Limite de variation » n'apparaît jamais", () => {
    // Pour les statistiques de société (santé, éducation, infrastructures,
    // environnement), la limite ne doit jamais jouer sans action.
    const causesSociete = ['sante', 'education', 'infrastructures', 'environnement'];
    for (const idPays of PAYS_IDS) {
      let etat = etatPour(idPays);
      for (let m = 0; m < MOIS; m++) {
        const { etat: prochain, rapport } = nextTurn(etat);
        for (const { cle, causes } of rapport.changements) {
          if (causesSociete.includes(cle)) {
            expect(
              causes.some((c) => c.cause === CAUSE_LIMITE),
              `Pays ${idPays}, mois ${m + 1}, ${cle} : « Limite de variation » apparaît sans action`,
            ).toBe(false);
          }
        }
        etat = prochain;
      }
    }
  });

  it('point E : un écart > 0,001 sans limite jouée doit avoir sa cause (pas de trou)', () => {
    // La limite n'a pas joué (|mouvement brut| ≤ limite), mais un écart
    // > 0,001 reste entre la variation appliquée et le mouvement brut.
    // La cause « Limite de variation » doit l'enregistrer : sinon la somme
    // des causes ne serait pas égale à la variation et le test de somme
    // échouerait (pas de cause pour cacher le trou).
    const registre = new RegistreCauses();
    // retour brut = 1 × (10 − 10) = 0 ; variation appliquée = 5 ; limite = 100.
    enregistrerConvergence(registre, 'test', 5, 1, 10, 10, [], 100);
    const causes = registre.causesPour('test');
    const somme = causes.reduce((acc, c) => acc + c.valeur, 0);
    expect(causes.some((c) => c.cause === CAUSE_LIMITE)).toBe(true);
    expect(somme).toBeCloseTo(5, 5);
  });
});
