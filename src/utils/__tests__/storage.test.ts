import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { etatPour } from '../../engine/__tests__/helpers';
import { nextTurn, rapportDepart } from '../../engine/simulation';
import { VERSION_ETAT } from '../../engine/constants';
import { creerParlementPays } from '../../engine/parlement';
import { migrerEtat } from '../../engine/migrations';
import {
  CLE_SAUVEGARDE_CORROMPUE,
  charger,
  definirSupport,
  exporterSauvegarde,
  lireFichierSauvegarde,
  listerSauvegardes,
  sauvegarder,
  supprimer,
} from '../storage';
import type { SupportStockage } from '../storage';

let memoire: Map<string, string>;
const supportMemoire = (): SupportStockage => ({
  lire: async (cle) => memoire.get(cle) ?? null,
  ecrire: async (cle, valeur) => { memoire.set(cle, valeur); },
  effacer: async (cle) => { memoire.delete(cle); },
});

beforeEach(() => {
  memoire = new Map();
  definirSupport(supportMemoire());
});
afterEach(() => { definirSupport(); });

describe('Sauvegardes (étape 06)', () => {
  it('retourne vide pour une clé absente et abimee pour du JSON invalide sans effacer l’original', async () => {
    expect(await charger('slot1')).toEqual({ ok: false, raison: 'vide' });
    memoire.set('filoha:sauvegarde:slot1', 'ceci n’est pas du JSON');
    expect(await charger('slot1')).toEqual({ ok: false, raison: 'abimee' });
    expect(memoire.get('filoha:sauvegarde:slot1')).toBe('ceci n’est pas du JSON');
    expect(memoire.get(CLE_SAUVEGARDE_CORROMPUE)).toBe('ceci n’est pas du JSON');
    expect((await listerSauvegardes()).find((resume) => resume.emplacement === 'slot1')?.erreur).toBe('abimee');
  });

  it('refuse une sauvegarde de version future et affiche le résultat lisible attendu', async () => {
    memoire.set('filoha:sauvegarde:auto', JSON.stringify({ format: 'filoha-sauvegarde', version: 999 }));
    expect(await charger('auto')).toEqual({ ok: false, raison: 'trop_recente' });
    expect(await lireFichierSauvegarde(memoire.get('filoha:sauvegarde:auto')!)).toEqual({ ok: false, raison: 'trop_recente' });
  });

  it('ne lève pas d’exception et renvoie false si le support refuse l’écriture', async () => {
    definirSupport({ lire: async () => null, ecrire: async () => { throw new Error('quota'); }, effacer: async () => undefined });
    const etat = etatPour('MDG');
    await expect(sauvegarder('auto', etat)).resolves.toBe(false);
  });

  it('sérialise synchroniquement avant le premier await et conserve les rapports', async () => {
    let texteStocke = '';
    let terminer!: () => void;
    definirSupport({
      lire: async () => null,
      ecrire: async (_cle, valeur) => { texteStocke = valeur; await new Promise<void>((resolve) => { terminer = resolve; }); },
      effacer: async () => undefined,
    });
    const etat = etatPour('MDG');
    const rapport = rapportDepart(etat);
    const promesse = sauvegarder('auto', etat, [rapport]);
    etat.tour = 42;
    await Promise.resolve();
    expect(JSON.parse(texteStocke).etat.tour).toBe(0);
    expect(JSON.parse(texteStocke).rapports).toEqual([rapport]);
    terminer();
    await expect(promesse).resolves.toBe(true);
  });

  it('stocke une reprise complète avec la version courante et la date structurée', async () => {
    let etat = etatPour('FRA');
    etat.version = VERSION_ETAT;
    const depart = rapportDepart(etat);
    const resultat = await sauvegarder('slot2', etat, [depart]);
    expect(resultat).toBe(true);
    const charge = await charger('slot2');
    expect(charge.ok).toBe(true);
    if (!charge.ok) return;
    const normalise = migrerEtat(etat);
    expect(normalise.ok).toBe(true);
    if (!normalise.ok) return;
    expect(charge.etat).toEqual(normalise.etat);
    expect(charge.rapports).toEqual([depart]);
    expect(charge.resume.dateJeu).toEqual({ mois: 1, annee: 2026 });
    expect(charge.resume.emplacement).toBe('slot2');
    expect(charge.etat.version).toBe(VERSION_ETAT);
  });

  it('sauve et recharge les sièges parlementaires et les lois en vigueur', async () => {
    const etat = etatPour('FRA');
    etat.version = VERSION_ETAT;
    etat.parlement = creerParlementPays('FRA');
    etat.parlement!.loisEnVigueur.push('sante_gratuite');
    const rapports = [rapportDepart(etat)];
    expect(await sauvegarder('slot1', etat, rapports)).toBe(true);
    const resultat = await charger('slot1');
    expect(resultat.ok).toBe(true);
    if (!resultat.ok) return;
    expect(resultat.etat.parlement?.chambres).toEqual(etat.parlement?.chambres);
    expect(resultat.etat.parlement?.loisEnVigueur).toEqual(['sante_gratuite']);
  });

  it('migration v10 → v11 : une sauvegarde v10 sans ministres obtient 16 ministres neutres et conserve les lois de l’étape 09', async () => {
    // Une sauvegarde v10 (étape 09) : parlement + lois, mais pas de ministres.
    const etat = etatPour('FRA');
    etat.version = 10;
    delete (etat as Partial<typeof etat>).ministres;
    delete (etat as Partial<typeof etat>).candidatsEnCours;
    etat.parlement = creerParlementPays('FRA');
    etat.parlement!.loisEnVigueur.push('sante_gratuite');
    const rapports = [rapportDepart(etat)];
    expect(await sauvegarder('slot1', etat, rapports)).toBe(true);
    const resultat = await charger('slot1');
    expect(resultat.ok).toBe(true);
    if (!resultat.ok) return;
    // Migré vers la version courante (11).
    expect(resultat.etat.version).toBe(VERSION_ETAT);
    // 16 ministres NEUTRES générés (rôle 'neutre', tourNomination = tour).
    const ministres = Object.values(resultat.etat.ministres ?? {});
    expect(ministres.length).toBe(16);
    expect(ministres.every((m) => m.role === 'neutre')).toBe(true);
    expect(resultat.etat.candidatsEnCours).toEqual({});
    // Les lois de l’étape 09 sont conservées.
    expect(resultat.etat.parlement?.loisEnVigueur).toEqual(['sante_gratuite']);
  });

  it('les imports corrompus ne lancent jamais d’exception', async () => {
    await expect(lireFichierSauvegarde('{invalide')).resolves.toEqual({ ok: false, raison: 'abimee' });
  });

  it('gère les quatre emplacements, exporte puis réimporte le même état, et supprime un slot', async () => {
    const etat = etatPour('FRA');
    etat.version = VERSION_ETAT;
    const rapports = [rapportDepart(etat)];
    for (const emplacement of ['auto', 'slot1', 'slot2', 'slot3'] as const) {
      expect(await sauvegarder(emplacement, etat, rapports)).toBe(true);
    }
    expect((await listerSauvegardes()).map((resume) => resume.emplacement)).toHaveLength(4);
    const exporte = await exporterSauvegarde('slot2');
    expect(exporte).not.toBeNull();
    const importe = await lireFichierSauvegarde(exporte!);
    expect(importe.ok).toBe(true);
    if (importe.ok) {
      const normalise = migrerEtat(etat);
      expect(normalise.ok).toBe(true);
      if (normalise.ok) expect(importe.etat).toEqual(normalise.etat);
      expect(importe.rapports).toEqual(rapports);
    }
    await supprimer('slot2');
    expect(await charger('slot2')).toEqual({ ok: false, raison: 'vide' });
  });

  it('reste sous 200 Ko après 120 mois avec les 12 rapports conservés', async () => {
    const depart = etatPour('MDG');
    depart.version = VERSION_ETAT;
    const progression = avancer(depart, [rapportDepart(depart)], 120);
    expect(await sauvegarder('auto', progression.etat, progression.rapports)).toBe(true);
    const texte = memoire.get('filoha:sauvegarde:auto')!;
    expect(new TextEncoder().encode(texte).length).toBeLessThan(200000);
    const contenu = JSON.parse(texte);
    expect(contenu.rapports).toHaveLength(12);
  });
});

const avancer = (etatInitial: ReturnType<typeof etatPour>, rapportsInitiaux: ReturnType<typeof rapportDepart>[], nombre: number) => {
  let etat = etatInitial;
  let rapports = rapportsInitiaux;
  for (let i = 0; i < nombre; i += 1) {
    const resultat = nextTurn(etat);
    etat = resultat.etat;
    rapports = [resultat.rapport, ...rapports].slice(0, 12);
  }
  return { etat, rapports };
};

describe('Reprise déterministe (étape 06)', () => {
  it('reprend exactement état et rapports après 37 + 83 mois sur les 15 pays', async () => {
    const { PAYS } = await import('../../data/countries');
    for (const pays of PAYS) {
      memoire.clear();
      let depart = etatPour(pays.id);
      depart.version = VERSION_ETAT;
      const rapportInitial = rapportDepart(depart);
      const sansInterruption = avancer(depart, [rapportInitial], 120);
      const premierSegment = avancer(depart, [rapportInitial], 37);
      expect(await sauvegarder('auto', premierSegment.etat, premierSegment.rapports)).toBe(true);
      const reprise = await charger('auto');
      expect(reprise.ok, pays.id).toBe(true);
      if (!reprise.ok) continue;
      const secondSegment = avancer(reprise.etat, reprise.rapports, 83);
      expect(secondSegment.etat, pays.id).toEqual(sansInterruption.etat);
      expect(secondSegment.rapports, pays.id).toEqual(sansInterruption.rapports);
    }
  });

  it('reprend exactement avec TVA +10 et santé +20 au tour 10 pour MDG, FRA et NGA', async () => {
    const { budgetVide } = await import('../../engine/budget');
    const { validerBudget } = await import('../../engine/simulation');
    for (const paysId of ['MDG', 'FRA', 'NGA']) {
      memoire.clear();
      const depart = etatPour(paysId);
      depart.version = VERSION_ETAT;
      const rapportInitial = rapportDepart(depart);
      const jouerJusqua10 = avancer(depart, [rapportInitial], 10);
      const budget = budgetVide();
      budget.variationsImpots.tva = 10;
      budget.variationsPostes.sante = 20;
      const decision = validerBudget(jouerJusqua10.etat, budget);
      expect(decision.accepte, paysId).toBe(true);
      const avantSauvegarde = avancer(decision.etat!, jouerJusqua10.rapports, 27);
      const sansInterruption = avancer(decision.etat!, jouerJusqua10.rapports, 110);
      expect(await sauvegarder('auto', avantSauvegarde.etat, avantSauvegarde.rapports)).toBe(true);
      const reprise = await charger('auto');
      expect(reprise.ok, paysId).toBe(true);
      if (!reprise.ok) continue;
      const finalReprise = avancer(reprise.etat, reprise.rapports, 83);
      expect(finalReprise.etat, paysId).toEqual(sansInterruption.etat);
      expect(finalReprise.rapports, paysId).toEqual(sansInterruption.rapports);
    }
  });
});
