import { describe, it } from 'vitest';
import { nextTurn } from '../engine/simulation';
import { etatEvenementsVide } from '../engine/events';
import { CAPITAL_DEPART } from '../engine/constants';
import { paysParId } from '../data/countries';
import { budgetVide } from '../engine/budget';
import { initialiserPartie } from '../engine/simulation';
import universals from '../data/events_universels.json';
import paysMDG from '../data/events_pays/MDG.json';
import paysFRA from '../data/events_pays/FRA.json';
import paysUSA from '../data/events_pays/USA.json';
import paysCHN from '../data/events_pays/CHN.json';
import paysRUS from '../data/events_pays/RUS.json';
import paysBRA from '../data/events_pays/BRA.json';
import paysNGA from '../data/events_pays/NGA.json';
import paysIND from '../data/events_pays/IND.json';
import paysDEU from '../data/events_pays/DEU.json';
import paysJPN from '../data/events_pays/JPN.json';
import paysZAF from '../data/events_pays/ZAF.json';
import paysMAR from '../data/events_pays/MAR.json';
import paysEGY from '../data/events_pays/EGY.json';
import paysSAU from '../data/events_pays/SAU.json';
import paysARG from '../data/events_pays/ARG.json';

const PRESIDENT = { nom: 'Test', genre: 'masculin', avatar: 'couronne', parti: 'P', ideologie: 'centre' };

const PAYS_JSON: Record<string, any[]> = {
  MDG: paysMDG, FRA: paysFRA, USA: paysUSA, CHN: paysCHN, RUS: paysRUS,
  BRA: paysBRA, NGA: paysNGA, IND: paysIND, DEU: paysDEU, JPN: paysJPN,
  ZAF: paysZAF, MAR: paysMAR, EGY: paysEGY, SAU: paysSAU, ARG: paysARG,
};

function etatInit(paysId: string, seed = 42) {
  const pays = paysParId(paysId);
  if (!pays) throw new Error(`Pays inconnu : ${paysId}`);
  const init = initialiserPartie(pays, 'classique');
  return {
    version: 9, pays, president: PRESIDENT,
    date: { mois: 1, annee: 2026 }, difficulte: pays.difficulte,
    niveauDeJeu: 'réaliste' as const, seed, tour: 0, modeDepart: 'classique' as const,
    politiqueFiscale: init.politiqueFiscale, reperes: init.reperes,
    statistiques: init.statistiques, effetsDifferes: [],
    capitalPolitique: CAPITAL_DEPART, dernierDiscoursMois: -1,
    budget: budgetVide(), chocsPrix: [], chocPrixApplique: 0,
    evenements: etatEvenementsVide(), evenementsActifs: true,
  };
}

describe('Audit fréquence — jamais sortis', () => {
  it('ids sortis par pays + liste des jamais sortis', () => {
    const paysIds = Object.keys(PAYS_JSON);
    const sortis = new Set<string>();
    const totals: Record<string, number> = {};

    for (const id of paysIds) {
      let etat = etatInit(id) as any;
      let nb = 0;
      let prevHist = 0;
      for (let m = 0; m < 120; m++) {
        etat = nextTurn(etat, undefined, true).etat;
        const hist = etat.evenements?.historique ?? [];
        nb += hist.length - (prevHist ?? 0);
        prevHist = hist.length;
        for (let i = 0; i < hist.length; i++) {
          sortis.add(hist[i].id);
        }
      }
      totals[id] = nb;
    }

    console.log('=== événements sortis par pays sur 10 ans (seed 42) ===');
    for (const id of paysIds) console.log(`${id}: ${totals[id]}`);
    const vals = Object.values(totals);
    console.log(`Moyenne: ${(vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1)}`);
    console.log(`Min: ${Math.min(...vals)}, Max: ${Math.max(...vals)}`);

    // Liste complète des ids définis.
    const tousIds: { id: string; type: string; conditions: any; recurrentId?: string; mois?: number[]; proba?: number }[] = [];
    (universals as any[]).forEach(e => tousIds.push({ id: e.id, type: 'universel', conditions: e.conditions, mois: e.mois, proba: e.probabiliteMensuelle }));
    for (const [code, evs] of Object.entries(PAYS_JSON)) {
      (evs as any[]).forEach(e => tousIds.push({ id: e.id, type: `pays:${code}`, conditions: e.conditions, recurrentId: e.recurrentId, mois: e.mois, proba: e.probabiliteMensuelle }));
    }

    console.log('\n=== événements jamais sortis sur 10 ans (15 pays, seed 42) ===');
    let jamais = 0;
    for (const e of tousIds) {
      if (!sortis.has(e.id)) {
        jamais++;
        console.log(`${e.id} [${e.type}] conditions=${JSON.stringify(e.conditions)} recurrentId=${e.recurrentId ?? '-'} mois=${JSON.stringify(e.mois ?? null)} proba=${e.proba}`);
      }
    }
    console.log(`\nNombre jamais sortis: ${jamais} / ${tousIds.length}`);
  }, 600000);
});
