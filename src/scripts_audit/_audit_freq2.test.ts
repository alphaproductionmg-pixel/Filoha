import { describe, it } from 'vitest';
import { nextTurn } from '../engine/simulation';
import { etatEvenementsVide, recupererEvenement } from '../engine/events';
import { CAPITAL_DEPART } from '../engine/constants';
import { paysParId } from '../data/countries';
import { budgetVide } from '../engine/budget';
import { initialiserPartie } from '../engine/simulation';
import { profilPaysParId } from '../data/profils';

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

describe('Audit fréquence détaillé', () => {
  it('récurrents vs universels par pays', () => {
    const paysIds = ['MDG','FRA','USA','CHN','RUS','BRA','NGA','IND','DEU','JPN','ZAF','MAR','EGY','SAU','ARG'];
    for (const id of paysIds) {
      const profil = profilPaysParId(id)!;
      const recIds = new Set(profil.evenements_recurrents.map(r => r.id));
      let etat = etatInit(id) as any;
      let rec = 0, uni = 0;
      for (let m = 0; m < 120; m++) {
        const avant = (etat.evenements?.historique ?? []).length;
        etat = nextTurn(etat, undefined, true).etat;
        const hist = etat.evenements?.historique ?? [];
        for (let i = avant; i < hist.length; i++) {
          const ev = recupererEvenement(hist[i].id);
          if (ev && ev.recurrentId && recIds.has(ev.recurrentId)) rec++;
          else uni++;
        }
      }
      console.log(`${id}: total=${rec+uni} (récurrents=${rec}, universels=${uni})`);
    }
  }, 600000);
});
