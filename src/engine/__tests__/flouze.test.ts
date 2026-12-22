import { describe, expect, it } from 'vitest';
import {
  acheterBoutiqueFlouze,
  actualiserJourFlouze,
  creerEtatMissionsDuJour,
  reclamerConnexion,
  ameliorerAgentFlouze,
  creerCompteFlouze,
  gagnerFlouze,
  prixAmeliorationAgent,
  recompenseConnexion,
  recompenseGouverner,
  tirerMissionsDuJour,
  validerMissionDuJour,
  REGLAGES_FLOUZE,
} from '../flouze';

const dateLocale = (jour: number, heure: number, minute = 0) => new Date(2026, 0, jour, heure, minute).getTime();

describe('compte Flouze pur', () => {
  it('applique le plafond de chaque source et compte le surplus perdu', () => {
    const account = creerCompteFlouze(0, dateLocale(1, 9));
    const r1 = gagnerFlouze(account, 'connexion', 150, 'Connexion');
    expect(r1.accordeDirect).toBe(100);
    expect(r1.perdu).toBe(50);
    const r2 = gagnerFlouze(r1.compte, 'missions', 150, 'Missions');
    expect(r2.accordeDirect).toBe(130);
    expect(r2.perdu).toBe(20);
    expect(r2.compte.perteCumulee).toBe(70);
  });

  it('ne dépasse jamais 400 F après combinaison des six sources au maximum', () => {
    let account = creerCompteFlouze(0, dateLocale(1, 9));
    for (const [source, montant] of Object.entries(REGLAGES_FLOUZE.plafondParSource)) {
      account = gagnerFlouze(account, source as 'connexion', montant, `Test ${source}`).compte;
    }
    expect(account.gagneAujourdHui).toBe(400);
    expect(account.solde).toBe(400);
    expect(account.perduAujourdHui).toBeGreaterThan(0);
  });

  it('verse la réserve à 120 F par journée et conserve le reste pour les jours suivants', () => {
    let account = creerCompteFlouze(0, dateLocale(1, 9));
    const first = gagnerFlouze(account, 'succes', 500, 'Succès');
    account = first.compte;
    expect(first.verseReserve).toBe(120);
    expect(account.reserve).toBe(380);
    account = actualiserJourFlouze(account, dateLocale(2, 6));
    const second = gagnerFlouze(account, 'connexion', 0, 'Début de jour');
    expect(second.verseReserve).toBe(120);
    expect(second.compte.reserve).toBe(260);
    expect(second.compte.verseReserveAujourdHui).toBe(120);
  });

  it('change de journée à 06:00 locale, pas à 05:59', () => {
    const before = creerCompteFlouze(0, dateLocale(1, 5, 59));
    const stillBefore = actualiserJourFlouze(before, dateLocale(1, 5, 59));
    const after = actualiserJourFlouze(stillBefore, dateLocale(1, 6));
    expect(stillBefore.jourLocal).toBe('2025-12-31');
    expect(after.jourLocal).toBe('2026-01-01');
    expect(after.gagneAujourdHui).toBe(0);
  });

  it('garde les montants de série et les coefficients de difficulté documentés', () => {
    expect([1, 2, 3, 4, 5, 6, 7].map(recompenseConnexion)).toEqual([20, 25, 30, 35, 40, 45, 100]);
    expect(recompenseGouverner(20, 'realiste')).toBe(25);
    expect(recompenseGouverner(20, 'impitoyable')).toBe(30);
  });

  it('tire exactement trois missions distinctes parmi neuf et paie 30 chacune plus 40 au dernier objectif', () => {
    const missions = tirerMissionsDuJour((_min, max) => max);
    expect(missions).toHaveLength(3);
    expect(new Set(missions).size).toBe(3);
    let account = creerCompteFlouze(0, dateLocale(1, 9));
    let state = creerEtatMissionsDuJour((_min, max) => max);
    for (const mission of missions) {
      const done = validerMissionDuJour(account, state, mission);
      account = done.compte;
      state = done.etat;
    }
    expect(account.gainsParSource.missions).toBe(130);
    expect(account.solde).toBe(130);
    expect(state.bonusTroisMissionsReclame).toBe(true);
    expect(validerMissionDuJour(account, state, missions[0]).gains).toHaveLength(0);
  });

  it('accorde la connexion une seule fois par jour, y compris le 7e jour de série', () => {
    const account = creerCompteFlouze(0, dateLocale(1, 9));
    const claim = reclamerConnexion(account, 7);
    expect(claim.ok).toBe(true);
    expect(claim.gain?.accordeDirect).toBe(100);
    expect(reclamerConnexion(claim.compte, 7).ok).toBe(false);
  });

  it('refuse un niveau d’agent trop cher, verrouillé, ou au-delà du niveau 5', () => {
    expect(prixAmeliorationAgent(1)).toBe(130);
    const poor = ameliorerAgentFlouze(creerCompteFlouze(20, dateLocale(1, 9)), 'com', true);
    expect(poor.raison).toBe('flouze_insuffisant');
    expect(ameliorerAgentFlouze(creerCompteFlouze(1000, dateLocale(1, 9)), 'jur', false).raison).toBe('agent_non_debloque');
    expect(ameliorerAgentFlouze(creerCompteFlouze(1000, dateLocale(1, 9), { com: 5 }), 'com', true).raison).toBe('niveau_maximum');
  });

  it('applique les prix et limites de la boutique', () => {
    let account = creerCompteFlouze(1000, dateLocale(1, 9));
    const first = acheterBoutiqueFlouze(account, 'capital_10');
    expect(first.ok).toBe(true);
    expect(first.prix).toBe(60);
    account = first.compte;
    account = acheterBoutiqueFlouze(account, 'capital_25').compte;
    expect(account.solde).toBe(810);
    account = acheterBoutiqueFlouze(account, 'capital_25').compte;
    expect(acheterBoutiqueFlouze(account, 'capital_25').raison).toBe('limite_journaliere');
  });
});
