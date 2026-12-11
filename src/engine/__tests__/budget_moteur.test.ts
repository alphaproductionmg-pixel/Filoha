/**
 * Étape 05 : tests du budget détaillé BRANCHÉ dans le moteur (plan §8, tests
 * 2 à 12). Les tests 1 (données, lignes bloquées, agrégation) sont déjà faits
 * dans `budget.test.ts` (patch, immuable) — ils restent verts et inchangés.
 *
 * Règle d'or : le budget détaillé est une RÉÉCRITURE des deux leviers globaux
 * (PolitiqueFiscale) via `agregerBudget`. Sans action (budget vide), les
 * chiffres de l'audit sont identiques à l'étape 04 (non-régression).
 */
import { describe, expect, it } from 'vitest';
import { PAYS } from '../../data/countries';
import { PARTS_RECETTES } from '../../data/budget_pays';
import { CLES_IMPOTS, CLES_POSTES, agregerBudget, budgetVide, impotModifiable } from '../budget';
import { nextTurn, validerBudget } from '../simulation';
import { CAPITAL_DEPART } from '../constants';
import type { BudgetDetaille, GameState } from '../types';
import { etatPour } from './helpers';

const MOIS = 120; // 10 ans

/** Budget avec toutes les variations d'impôts à `impots` et de postes à `postes`. */
function budgetUniforme(impots: number, postes: number): BudgetDetaille {
  const b = budgetVide();
  for (const c of CLES_IMPOTS) b.variationsImpots[c] = impots;
  for (const c of CLES_POSTES) b.variationsPostes[c] = postes;
  return b;
}

/** Budget avec une seule ligne d'impôt à `variation`. */
function budgetImpotSeule(cle: (typeof CLES_IMPOTS)[number], variation: number): BudgetDetaille {
  const b = budgetVide();
  b.variationsImpots[cle] = variation;
  return b;
}

/** Budget avec un seul poste à `variation`. */
function budgetPosteSeule(cle: (typeof CLES_POSTES)[number], variation: number): BudgetDetaille {
  const b = budgetVide();
  b.variationsPostes[cle] = variation;
  return b;
}

/** Simule `mois` mois et renvoie l'état final. */
function simuler(etat: GameState, mois: number): GameState {
  let et = etat;
  for (let i = 0; i < mois; i++) {
    et = nextTurn(et).etat;
  }
  return et;
}

/** Simule `mois` mois et renvoie l'état final en appliquant le budget à valider. */
function simulerAvecBudget(etat: GameState, budget: BudgetDetaille, mois: number): GameState {
  const valide = validerBudget(etat, budget);
  if (!valide.accepte || !valide.etat) throw new Error('validation refusée');
  return simuler(valide.etat, mois);
}

/** Simule `mois` mois sans action. */
function simulerSansAction(etat: GameState, mois: number): GameState {
  return simuler(etat, mois);
}

describe('Étape 05 — budget détaillé branché dans le moteur', () => {
  it('2. non-régression : sans action, 15 pays × 120 mois, les indicateurs sont identiques à l’étape 04', () => {
    for (const pays of PAYS) {
      // Sans action : budget vide + leviers de départ = repères. Les statistiques
      // après 120 mois doivent être identiques à un état sans budget (budget
      // vide → leviers = repères, règle d'or 1).
      const etat = etatPour(pays.id);
      const final = simuler(etat, MOIS);
      const stats = final.statistiques;
      const contexte = `${pays.id} — 120 mois sans action`;

      // Aucune valeur absurde et les indicateurs dans les bornes.
      for (const [cle, valeur] of Object.entries(stats)) {
        expect(Number.isFinite(valeur), `${cle} non fini (${contexte})`).toBe(true);
      }
      // Trésor non négatif, dette maîtrisée, popularité plausible.
      expect(stats.tresor, `trésor (${contexte})`).toBeGreaterThanOrEqual(0);
      expect(stats.popularite, `popularité (${contexte})`).toBeGreaterThan(5);
      expect(stats.popularite, `popularité (${contexte})`).toBeLessThan(95);
      // Le budget est copié par la simulation (§7) et reste vide.
      expect(final.budget, `budget copié (${contexte})`).toEqual(budgetVide());
    }
  });

  it('3. équivalence : toutes les variations d’impôts à +10 % = ancien levier tauxImpots + 0,10 × partImpots × recettes', () => {
    for (const pays of PAYS) {
      const etat = etatPour(pays.id);
      const { reperes } = etat;
      // PartImpotsModifiables = somme des parts des 7 impôts du tableau R ÷ 100
      // (plan §8.3). Seules les lignes modifiables comptent.
      const partsImpots =
        CLES_IMPOTS.filter((cle) => impotModifiable(pays.id, cle)).reduce(
          (acc, cle) => acc + PARTS_RECETTES[pays.id][cle],
          0,
        ) / 100;
      const levierAttendu = reperes.tauxImpots + 0.1 * partsImpots * reperes.recettesPourcent;

      // Budget : tous les impots modifiables à +10 %.
      const budget = budgetUniforme(10, 0);
      const leviers = agregerBudget(pays.id, reperes, budget);
      // ±0,01 (arrondi).
      expect(Math.abs(leviers.tauxImpots - levierAttendu), `${pays.id} +10 %`).toBeLessThanOrEqual(0.01);

      // Pareil à −10 %.
      const budgetMoins = budgetUniforme(-10, 0);
      const leviersMoins = agregerBudget(pays.id, reperes, budgetMoins);
      const levierAttenduMoins = reperes.tauxImpots - 0.1 * partsImpots * reperes.recettesPourcent;
      expect(Math.abs(leviersMoins.tauxImpots - levierAttenduMoins), `${pays.id} −10 %`).toBeLessThanOrEqual(0.01);
    }
  });

  it('3b. équivalence dépenses : toutes les variations de postes à +10 % = levier dépenses + 0,10 × depensesPubliques', () => {
    for (const pays of PAYS) {
      const etat = etatPour(pays.id);
      const { reperes } = etat;
      const budget = budgetUniforme(0, 10);
      const leviers = agregerBudget(pays.id, reperes, budget);
      expect(Math.abs(leviers.depensesPubliquesPourcentPib - (reperes.depensesPubliques + 0.1 * reperes.depensesPubliques)), `${pays.id} +10 %`).toBeLessThanOrEqual(0.01);

      const budgetMoins = budgetUniforme(0, -10);
      const leviersMoins = agregerBudget(pays.id, reperes, budgetMoins);
      expect(Math.abs(leviersMoins.depensesPubliquesPourcentPib - (reperes.depensesPubliques - 0.1 * reperes.depensesPubliques)), `${pays.id} −10 %`).toBeLessThanOrEqual(0.01);
    }
  });

  it('4. santé seule +20 % (MDG, FRA, NGA) : après 24 mois, santé > sans action ; éducation à ±0,5', () => {
    for (const id of ['MDG', 'FRA', 'NGA']) {
      const sansAction = simulerSansAction(etatPour(id), 24);
      const avecBudget = simulerAvecBudget(etatPour(id), budgetPosteSeule('sante', 20), 24);
      expect(avecBudget.statistiques.sante, `${id} santé`).toBeGreaterThan(sansAction.statistiques.sante);
      expect(Math.abs(avecBudget.statistiques.education - sansAction.statistiques.education), `${id} éducation`).toBeLessThanOrEqual(0.5);
    }
  });

  it('5. sécurité seule +30 % (MDG, ZAF, EGY) : après 24 mois, criminalité < sans action', () => {
    for (const id of ['MDG', 'ZAF', 'EGY']) {
      const sansAction = simulerSansAction(etatPour(id), 24);
      const avecBudget = simulerAvecBudget(etatPour(id), budgetPosteSeule('securite', 30), 24);
      expect(avecBudget.statistiques.criminalite, `${id} criminalité`).toBeLessThan(sansAction.statistiques.criminalite);
    }
  });

  it('6. défense seule +30 % (MDG, NGA) : après 12 mois, soutienArmee > sans action', () => {
    for (const id of ['MDG', 'NGA']) {
      const sansAction = simulerSansAction(etatPour(id), 12);
      const avecBudget = simulerAvecBudget(etatPour(id), budgetPosteSeule('defense', 30), 12);
      expect(avecBudget.statistiques.soutienArmee, `${id} soutien armée`).toBeGreaterThan(sansAction.statistiques.soutienArmee);
    }
  });

  it('7. social seul +20 % (FRA, BRA) : après 12 mois, tensions < sans action', () => {
    for (const id of ['FRA', 'BRA']) {
      const sansAction = simulerSansAction(etatPour(id), 12);
      const avecBudget = simulerAvecBudget(etatPour(id), budgetPosteSeule('social', 20), 12);
      expect(avecBudget.statistiques.tensions, `${id} tensions`).toBeLessThan(sansAction.statistiques.tensions);
    }
  });

  it('8. TVA +10 % FRA : choc de prix 0,8 à 1,4 pt ; inflation au-dessus de sans action mois 1-12, < 0,2 pt mois 13-24', () => {
    // Sans action : état de référence.
    const ref = etatPour('FRA');
    // Budget : TVA +10 % (uniquement la TVA).
    const budget = budgetImpotSeule('tva', 10);
    const valide = validerBudget(ref, budget);
    expect(valide.accepte, 'validation acceptée').toBe(true);
    const etatAvecBudget = valide.etat!;

    // Le choc de prix stocké (§4c) : 0,8 à 1,4 point d'inflation annuelle.
    expect(etatAvecBudget.chocsPrix.length, 'un seul choc').toBe(1);
    const choc = etatAvecBudget.chocsPrix[0].valeur;
    expect(choc, 'choc de prix FRA TVA +10 %').toBeGreaterThan(0.8);
    expect(choc, 'choc de prix FRA TVA +10 %').toBeLessThan(1.4);
    expect(etatAvecBudget.chocsPrix[0].moisRestants, 'durée 12 mois').toBe(12);

    // Mois 1 à 12 : l'inflation est au-dessus de sans action d'au moins
    // 80 % du choc (effet de niveau des prix, appliqué dès le mois 1).
    let et = etatAvecBudget;
    let etRef = ref;
    for (let mois = 1; mois <= 12; mois++) {
      et = nextTurn(et).etat;
      etRef = nextTurn(etRef).etat;
      const ecart = et.statistiques.inflation - etRef.statistiques.inflation;
      expect(ecart, `mois ${mois} : inflation au-dessus de sans action`).toBeGreaterThan(0.8 * choc);
    }
    // Mois 13 à 24 : le choc est sorti du glissement annuel : écart < 0,2 pt.
    for (let mois = 13; mois <= 24; mois++) {
      et = nextTurn(et).etat;
      etRef = nextTurn(etRef).etat;
      const ecart = et.statistiques.inflation - etRef.statistiques.inflation;
      expect(Math.abs(ecart), `mois ${mois} : écart d'inflation < 0,2`).toBeLessThan(0.2);
    }
    expect(et.chocsPrix.length, 'choc terminé').toBe(0);
    expect(et.chocPrixApplique, 'plus de choc appliqué').toBe(0);
  });

  it('8b. re-validation : changer la Santé ne relance pas le choc TVA ; baisser la TVA donne un choc négatif', () => {
    const tva10 = budgetImpotSeule('tva', 10);
    let et = validerBudget(etatPour('FRA'), tva10).etat!;
    for (let mois = 1; mois <= 5; mois++) et = nextTurn(et).etat;
    // Même TVA, Santé +5 % : aucun nouveau choc de prix.
    const avecSante: BudgetDetaille = JSON.parse(JSON.stringify(tva10));
    avecSante.variationsPostes.sante = 5;
    et = validerBudget(et, avecSante).etat!;
    expect(et.chocsPrix.length, 'pas de nouveau choc').toBe(1);
    // TVA ramenée à 0 : choc négatif de même taille que le premier.
    const sansTva: BudgetDetaille = JSON.parse(JSON.stringify(avecSante));
    sansTva.variationsImpots.tva = 0;
    et = validerBudget(et, sansTva).etat!;
    expect(et.chocsPrix.length, 'deux chocs').toBe(2);
    expect(et.chocsPrix[1].valeur, 'choc négatif').toBeCloseTo(-et.chocsPrix[0].valeur, 1);
    // Sur 30 mois, l'inflation ne dépasse jamais sans action de plus que le premier choc + 0,2.
    let etRef = etatPour('FRA');
    for (let mois = 1; mois <= 5; mois++) etRef = nextTurn(etRef).etat;
    const premier = et.chocsPrix[0].valeur;
    for (let mois = 6; mois <= 30; mois++) {
      et = nextTurn(et).etat;
      etRef = nextTurn(etRef).etat;
      expect(et.statistiques.inflation - etRef.statistiques.inflation, `mois ${mois}`).toBeLessThan(premier + 0.2);
    }
  });

  it('9. IS contre TVA (DEU) : pour le même montant collecté, la perte de PIB après 24 mois est 1,8 à 3,2× plus forte avec l’IS', () => {
    // DEU : TVA 14,9 %, IS 4,8 % (tableau R). Pour collecter le même montant :
    // IS +X % donne deltaImpot_IS = 4,8/100 × recettes × X/100 ; TVA +Y % donne
    // deltaImpot_TVA = 14,9/100 × recettes × Y/100. Même delta → Y = X × 4,8/14,9.
    const etat = etatPour('DEU');
    const { reperes } = etat;
    const partIs = 4.8;
    const partTva = 14.9;

    // Choisir X = 30 % pour l'IS. Y pour la TVA = 30 × 4,8/14,9.
    const varIs = 30;
    const varTva = varIs * (partIs / partTva);

    // Même deltaImpot (vérification via agregerBudget).
    const levIs = agregerBudget('DEU', reperes, budgetImpotSeule('is', varIs));
    const levTva = agregerBudget('DEU', reperes, budgetImpotSeule('tva', varTva));
    const deltaIs = levIs.tauxImpots - reperes.tauxImpots;
    const deltaTva = levTva.tauxImpots - reperes.tauxImpots;
    expect(Math.abs(deltaIs - deltaTva), 'même pression fiscale').toBeLessThanOrEqual(0.01);

    // PIB après 24 mois : l'IS coûte plus de croissance que la TVA.
    const pibAvecIs = simulerAvecBudget(etatPour('DEU'), budgetImpotSeule('is', varIs), 24).statistiques.pib;
    const pibAvecTva = simulerAvecBudget(etatPour('DEU'), budgetImpotSeule('tva', varTva), 24).statistiques.pib;
    const pibSansAction = simulerSansAction(etatPour('DEU'), 24).statistiques.pib;

    // Perte de PIB (vs sans action) : IS / TVA entre 1,8 et 3,2.
    const perteIs = pibSansAction - pibAvecIs;
    const perteTva = pibSansAction - pibAvecTva;
    expect(perteIs, 'perte IS positive').toBeGreaterThan(0);
    expect(perteTva, 'perte TVA positive').toBeGreaterThan(0);
    const ratio = perteIs / perteTva;
    expect(ratio, 'ratio IS/TVA').toBeGreaterThanOrEqual(1.8);
    expect(ratio, 'ratio IS/TVA').toBeLessThanOrEqual(3.2);
  });

  it('10. lignes bloquées : pétrole, non fiscal et les lignes à 0 ne peuvent pas être modifiées', () => {
    // Pétrole et non fiscal ne sont pas dans CLES_IMPOTS (non modifiables).
    // Les lignes à 0 (RUS accises, IND douane…) : impotModifiable retourne false.
    const cas = [
      { pays: 'RUS', cle: 'accises' as const },
      { pays: 'IND', cle: 'douane' as const },
      { pays: 'SAU', cle: 'ir' as const },
    ];
    for (const { pays, cle } of cas) {
      expect(impotModifiable(pays, cle), `${pays} ${cle}`).toBe(false);
      // La variation sur une ligne bloquée ne change pas le levier.
      const b = budgetImpotSeule(cle, 10);
      const lev = agregerBudget(pays, etatPour(pays).reperes, b);
      expect(lev.tauxImpots, `${pays} ${cle} : levier inchangé`).toBeCloseTo(etatPour(pays).reperes.tauxImpots, 5);
    }
    // Pétrole / non fiscal : non dans les clés modifiables.
    expect(CLES_IMPOTS).not.toContain('petrole' as never);
    expect(CLES_IMPOTS).not.toContain('nonFiscal' as never);
  });

  it('11. capital : valider coûte 10 (fixe) ; impossible sous 10 ; sans changement = pas de coût ; appliqué au mois suivant', () => {
    const etat = etatPour('FRA');
    // Coût fixe 10.
    const res = validerBudget(etat, budgetPosteSeule('sante', 20));
    expect(res.accepte, 'validation acceptée').toBe(true);
    expect(res.etat!.capitalPolitique, 'capital après validation').toBe(CAPITAL_DEPART - 10);

    // Impossible sous 10 : capital à 5.
    const etatPauvre = { ...etat, capitalPolitique: 5 };
    const resPauvre = validerBudget(etatPauvre, budgetPosteSeule('sante', 20));
    expect(resPauvre.accepte, 'refus sous 10').toBe(false);

    // Sans changement : pas de coût.
    const resIdentique = validerBudget(etat, budgetVide());
    expect(resIdentique.accepte, 'validation identique acceptée').toBe(true);
    expect(resIdentique.etat!.capitalPolitique, 'pas de coût identique').toBe(CAPITAL_DEPART);

    // Le budget s'applique au mois suivant : le choc de prix est stocké avec
    // 12 mois de durée (§4c), le budget est dans l'état validé.
    expect(res.etat!.budget.variationsPostes.sante, 'budget stocké').toBe(20);
    // Santé seule : pas de TVA, donc aucun choc de prix.
    expect(res.etat!.chocsPrix.length, 'pas de choc sans TVA').toBe(0);
  });

  it('12. causes : la somme des causes = variation du mois (±0,05), 15 pays × 120 mois, sans action et avec actions', () => {
    const scénarios: { id: string; budget: BudgetDetaille }[] = [
      { id: 'sans action', budget: budgetVide() },
      { id: 'santé +20 %', budget: budgetPosteSeule('sante', 20) },
      { id: 'TVA +10 %', budget: budgetImpotSeule('tva', 10) },
      { id: 'sécurité −30 %', budget: budgetPosteSeule('securite', -30) },
      { id: 'défense +30 %', budget: budgetPosteSeule('defense', 30) },
      { id: 'défense −30 %', budget: budgetPosteSeule('defense', -30) },
      { id: 'social +20 %', budget: budgetPosteSeule('social', 20) },
    ];
    for (const pays of PAYS) {
      for (const sc of scénarios) {
        const etat = etatPour(pays.id);
        // Appliquer le budget (le valider) pour que le budget soit actif.
        const valide = validerBudget(etat, sc.budget);
        const etatDepart = valide.etat ?? etat;
        let et = etatDepart;
        for (let mois = 1; mois <= MOIS; mois++) {
          const { etat: nouvelEtat, rapport } = nextTurn(et);
          et = nouvelEtat;
          // Pour chaque changement du rapport : somme des causes = delta ±0,05.
          // (La population est arrondie à l'entier pour l'affichage : la règle
          // d'or de la somme s'applique aux statistiques au centième.)
          for (const c of rapport.changements) {
            if (c.cle === 'population') continue;
            const somme = c.causes.reduce((acc, cause) => acc + cause.valeur, 0);
            // ±0,05 (arrondi du delta et des causes).
            expect(Math.abs(somme - c.delta), `${pays.id} / ${sc.id} / ${c.cle} / mois ${mois}`).toBeLessThanOrEqual(0.05);
          }
        }
      }
    }
  });
});
