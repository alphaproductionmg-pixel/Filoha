import { describe, it } from 'vitest';
import { nextTurn } from '../engine/simulation';
import { etatEvenementsVide } from '../engine/events';
import { CAPITAL_DEPART } from '../engine/constants';
import { paysParId } from '../data/countries';
import { budgetVide } from '../engine/budget';
import { initialiserPartie } from '../engine/simulation';

const PRESIDENT = { nom: 'Test', genre: 'masculin', avatar: 'couronne', parti: 'P', ideologie: 'centre' };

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

describe('Audit fréquence', () => {
  it('nombre d événements par pays sur 10 ans', () => {
    const paysIds = ['MDG','FRA','USA','CHN','RUS','BRA','NGA','IND','DEU','JPN','ZAF','MAR','EGY','SAU','ARG'];
    const totals: Record<string, number> = {};
    for (const id of paysIds) {
      let etat = etatInit(id) as any;
      let nb = 0; let prevHist = 0;
      for (let m = 0; m < 120; m++) {
        etat = nextTurn(etat, undefined, true).etat;
        const hist = etat.evenements?.historique ?? []; nb += hist.length - (prevHist ?? 0); prevHist = hist.length;
      }
      totals[id] = nb;
      console.log(`${id}: ${nb}`);
    }
    const vals = Object.values(totals);
    console.log(`\nMoyenne: ${(vals.reduce((a,b)=>a+b,0)/vals.length).toFixed(1)}`);
    console.log(`Min: ${Math.min(...vals)}, Max: ${Math.max(...vals)}`);
  }, 600000);
});
