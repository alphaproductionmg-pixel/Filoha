/**
 * Audit complet du moteur Filoha (outil du verificateur, regle AGENTS 21 et 23).
 * Lance par `npm run verifier` (ne pas lancer seul). Ne pas modifier sans demande.
 * Sortie entre les marqueurs DEBUT_AUDIT / FIN_AUDIT.
 */
import { it } from 'vitest';
import { PAYS } from '../../src/data/countries';
import { nextTurn } from '../../src/engine/simulation';
import { etatPour } from '../../src/engine/__tests__/helpers';
import { corruptionNeutre, type Ministre } from '../../src/engine/ministres';
import { budgetVide } from '../../src/engine/budget';
import { validerBudget } from '../../src/engine/simulation';
import type { GameState } from '../../src/engine/types';

const CLES = ['popularite','stabilite','tensions','croissance','inflation','chomage','tresor','corruption','criminalite','sante','education','infrastructures','environnement','puissanceMilitaire','liberte','soutienArmee','soutienParlement'];
const f = (x: number) => (Math.abs(x) >= 100 ? x.toFixed(0) : x.toFixed(1));
function run(e: GameState, mois: number, chaqueMois?: (e: GameState) => GameState) {
  const hist: GameState[] = [e];
  for (let m = 0; m < mois; m++) { if (chaqueMois) e = chaqueMois(e); e = nextTurn(e).etat; hist.push(e); }
  return hist;
}
const dettePct = (e: GameState) => (100 * e.statistiques.dette) / e.statistiques.pibNominal;
const tresorPct = (e: GameState) => (100 * e.statistiques.tresor) / e.statistiques.pibNominal;

/** Modifie tous les ministres selon une règle (étape 08, audit §11). */
function avecMinistres(e: GameState, fn: (m: Ministre) => Ministre): GameState {
  const ministres = { ...(e.ministres ?? {}) };
  for (const id of Object.keys(ministres)) ministres[id] = fn(ministres[id]);
  return { ...e, ministres };
}

it('audit complet', { timeout: 600000 }, () => {
  const out: string[] = [];
  out.push('=== A. SANS ACTION, 10 ANS (départ → 1 an → 5 ans → 10 ans) ===');
  const alertes: string[] = [];
  for (const p of PAYS) {
    const h = run(etatPour(p.id), 120);
    const pts = [0, 12, 60, 120].map((i) => h[i]);
    out.push(`--- ${p.id} ---`);
    out.push(`  dette%PIB ${pts.map((e) => f(dettePct(e))).join(' → ')} | trésor%PIB ${pts.map((e) => f(tresorPct(e))).join(' → ')} | taux ${pts.map((e) => f(e.statistiques.tauxInteretEfficace)).join(' → ')}`);
    for (const k of CLES) {
      const v = pts.map((e) => (e.statistiques as any)[k] as number);
      out.push(`  ${k.padEnd(18)} ${v.map(f).join(' → ')}`);
      const serie = h.map((e) => (e.statistiques as any)[k] as number);
      const bloque0 = serie.slice(24).every((x) => x <= 0.01);
      const bloque100 = k !== 'tresor' && serie.slice(24).every((x) => x >= 99.9);
      if (bloque0) alertes.push(`${p.id}: ${k} bloqué à 0 après 2 ans`);
      if (bloque100) alertes.push(`${p.id}: ${k} bloqué à 100 après 2 ans`);
      if (!['tresor','croissance','inflation','chomage'].includes(k) && Math.abs(v[3] - v[0]) > 25) alertes.push(`${p.id}: ${k} dérive de ${f(v[0])} à ${f(v[3])} en 10 ans sans action`);
      if (k === 'croissance' && (v[3] < -2 || v[3] > 10)) alertes.push(`${p.id}: croissance ${f(v[3])} après 10 ans`);
      if (k === 'inflation' && Math.abs(v[3] - v[0]) > 8) alertes.push(`${p.id}: inflation ${f(v[0])} → ${f(v[3])} sans action`);
      if (k === 'chomage' && Math.abs(v[3] - v[0]) > 5) alertes.push(`${p.id}: chômage ${f(v[0])} → ${f(v[3])} sans action`);
    }
  }
  out.push('=== ALERTES A ===', ...alertes);

  out.push('', '=== B. ACTIONS DU JOUEUR (écart après 2 ans vs sans action) ===');
  const scen: [string, (pf: any) => any][] = [
    ['impôts +5', (pf) => ({ ...pf, tauxImpots: pf.tauxImpots + 5 })],
    ['impôts -5', (pf) => ({ ...pf, tauxImpots: pf.tauxImpots - 5 })],
    ['dépenses +5', (pf) => ({ ...pf, depensesPubliquesPourcentPib: pf.depensesPubliquesPourcentPib + 5 })],
    ['dépenses -5', (pf) => ({ ...pf, depensesPubliquesPourcentPib: pf.depensesPubliquesPourcentPib - 5 })],
    ['impôts +20', (pf) => ({ ...pf, tauxImpots: pf.tauxImpots + 20 })],
    ['impôts 0', (pf) => ({ ...pf, tauxImpots: 0 })],
    ['dépenses x2', (pf) => ({ ...pf, depensesPubliquesPourcentPib: pf.depensesPubliquesPourcentPib * 2 })],
  ];
  const K2 = ['popularite','stabilite','tensions','croissance','inflation','chomage','sante','education','infrastructures','soutienArmee','soutienParlement'];
  for (const id of ['FRA','USA','MDG','NGA','CHN','SAU','ARG','EGY']) {
    const base = run(etatPour(id), 24)[24];
    out.push(`--- ${id} (sans action à 2 ans : dette ${f(dettePct(base))}, trésor ${f(tresorPct(base))}, pop ${f(base.statistiques.popularite)}) ---`);
    for (const [nom, fn] of scen) {
      const e0 = etatPour(id); const e1 = { ...e0, politiqueFiscale: fn(e0.politiqueFiscale) };
      const h = run(e1, 24); const fin = h[24]; const m3 = h[3];
      const d = K2.map((k) => `${k.slice(0, 6)} ${((fin.statistiques as any)[k] - (base.statistiques as any)[k] >= 0 ? '+' : '')}${f((fin.statistiques as any)[k] - (base.statistiques as any)[k])}`).join(', ');
      out.push(`  ${nom.padEnd(12)} dette ${f(dettePct(fin) - dettePct(base))} pts, trésor ${f(tresorPct(fin))}%, pop à 3 mois ${f(m3.statistiques.popularite - run(etatPour(id),3)[3].statistiques.popularite)} | ${d}`);
    }
  }
  // Étape 08 : audit des ministres (plan §11). Placé APRÈS la section B
  // pour ne pas être capturé comme « alertes » par le verificateur (qui
  // extrait les lignes entre ALERTES A et « === B. »).
  // (a) neutres = baseline, (b) 16 ministres compétence 9, (c) 16 ministres
  // corruption 9, (d) neutres + budget Santé/Éducation +20 %,
  // (e) compétence 9 + budget Santé/Éducation +20 %.
  out.push('', '=== C. MINISTRES (étape 08) — 10 ans × 15 pays ===');
  out.push('  (a) neutres | (b) compétence 9 | (c) corruption 9 | (d) neutres + Santé/Éducation +20% | (e) compétence 9 + Santé/Éducation +20%');
  for (const p of PAYS) {
    const corrNeutre = corruptionNeutre(etatPour(p.id).statistiques);
    const base = run(etatPour(p.id), 120)[120];
    const comp9 = run(avecMinistres(etatPour(p.id), (m) => ({ ...m, competence: 9, corruption: corrNeutre })), 120)[120];
    const corp9 = run(avecMinistres(etatPour(p.id), (m) => ({ ...m, corruption: 9, competence: 5.5 })), 120)[120];
    // Budget Santé/Éducation +20 % (validé au départ).
    const budgetSanté = { ...budgetVide(), variationsPostes: { ...budgetVide().variationsPostes, sante: 20, education: 20 } };
    // (d) : ministres NEUTRES + budget Santé/Éducation +20 %.
    const resD = validerBudget(etatPour(p.id), budgetSanté);
    const dN = run(resD.etat!, 120)[120];
    // (e) : ministres compétence 9 + budget Santé/Éducation +20 %.
    const resE = validerBudget(avecMinistres(etatPour(p.id), (m) => ({ ...m, competence: 9, corruption: corrNeutre })), budgetSanté);
    const e9 = run(resE.etat!, 120)[120];
    out.push(`--- ${p.id} ---`);
    out.push(`  pop ${f(base.statistiques.popularite)}/${f(comp9.statistiques.popularite)}/${f(corp9.statistiques.popularite)}/${f(dN.statistiques.popularite)}/${f(e9.statistiques.popularite)} | ` +
      `santé ${f(base.statistiques.sante)}/${f(comp9.statistiques.sante)}/${f(corp9.statistiques.sante)}/${f(dN.statistiques.sante)}/${f(e9.statistiques.sante)} | ` +
      `éducation ${f(base.statistiques.education)}/${f(comp9.statistiques.education)}/${f(corp9.statistiques.education)}/${f(dN.statistiques.education)}/${f(e9.statistiques.education)} | ` +
      `corrupt ${f(base.statistiques.corruption)}/${f(comp9.statistiques.corruption)}/${f(corp9.statistiques.corruption)} | ` +
      `dette%PIB ${f(dettePct(base))}/${f(dettePct(comp9))}/${f(dettePct(corp9))}/${f(dettePct(dN))}/${f(dettePct(e9))}`);
  }

  console.log(['DEBUT_AUDIT', ...out, 'FIN_AUDIT'].join('\n'));
});
