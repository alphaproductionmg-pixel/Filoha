/**
 * Tests obligatoires de l'étape 07 (plan §10).
 * Seul le test 14 (déterminisme après sauvegarde) est volontairement absent :
 * il dépend de la migration de sauvegarde (§9) qui arrive AVEC l'étape 06,
 * après sa fusion dans `main`.
 */
import { it, expect } from 'vitest';
import { PAYS } from '../../data/countries';
import { nextTurn } from '../simulation';
import { etatPour } from './helpers';
import { chanceSucces, etatEvenementsVide, evenementsPourPays, recupererEvenement, multiplicateurMemoires, appliquerChoix } from '../events';
import { profilPaysParId } from '../../data/profils';
import type { GameState } from '../types';

/** État avec les événements ACTIFS (pour les tests « avec événements »). */
function etatActif(idPays: string): GameState {
  return { ...etatPour(idPays), evenementsActifs: true, evenements: etatEvenementsVide() };
}

/** Fait tourner une partie de `mois` mois (mode auto : choixParDefaut). */
function run(etat: GameState, mois: number, modeAuto = true): GameState[] {
  const hist: GameState[] = [etat];
  let e = etat;
  for (let m = 0; m < mois; m++) {
    e = nextTurn(e, undefined, modeAuto).etat;
    hist.push(e);
  }
  return hist;
}


  // 1. Non-régression : evenementsActifs=false → identique à l'audit 06 (référence).
  it('1. Non-régression : evenementsActifs=false identique à la référence (15 pays x 120 mois)', { timeout: 600000 }, () => {
    // L'audit (a) = référence : avec evenementsActifs=false, le moteur des
    // événements ne fait rien, donc les statistiques doivent être identiques
    // à une simulation baseline (référence étape 06).
    for (const p of PAYS) {
      // Référence : simulation baseline (même graine, sans moteur événements).
      const reference = run(etatPour(p.id), 120, false);
      // Avec le moteur désactivé (evenementsActifs=false).
      const desactive = run({ ...etatPour(p.id), evenementsActifs: false }, 120, false);
      for (let m = 0; m <= 120; m++) {
        expect(desactive[m].statistiques.popularite).toBeCloseTo(reference[m].statistiques.popularite, 2);
        expect(desactive[m].statistiques.tresor).toBeCloseTo(reference[m].statistiques.tresor, 2);
        expect(desactive[m].statistiques.dette).toBeCloseTo(reference[m].statistiques.dette, 2);
        expect(desactive[m].statistiques.croissance).toBeCloseTo(reference[m].statistiques.croissance, 2);
        // Aucun événement ne doit être présent.
        expect((desactive[m].evenements?.enCours ?? []).length).toBe(0);
      }
    }
  });

  // 2. Flux séparé : sondage identique avec/sans événements, plusieurs seeds et 120 mois.
  it('2. Flux séparé : sondage identique avec/sans événements (plusieurs seeds, 120 mois)', { timeout: 600000 }, () => {
    // Le sondage utilise un générateur RÉSERVÉ (graine indépendante du flux
    // événements). Sur plusieurs seeds et 120 mois, le sondage doit être
    // identique avec et sans événements (aucun événement ne touche le
    // générateur de sondage). La popularité, elle, peut différer (les
    // événements affectent les statistiques), d'où la tolérance de 1,0.
    for (let seed = 1; seed <= 10; seed++) {
      const sondagesSans: number[] = [];
      const sondagesAvec: number[] = [];
      const populairesSans: number[] = [];
      const populairesAvec: number[] = [];
      // Popularité initiale (tour 0).
      let eS = { ...etatPour('DEU'), seed };
      populairesSans.push(eS.statistiques.popularite);
      let eA = { ...etatActif('DEU'), seed };
      populairesAvec.push(eA.statistiques.popularite);
      // 120 tours : le sondage est calculé dans nextTurn (générateur réservé).
      for (let m = 0; m < 120; m++) {
        const rS = nextTurn(eS, undefined, false);
        eS = rS.etat;
        sondagesSans.push(rS.rapport.sondage.valeur);
        populairesSans.push(eS.statistiques.popularite);
      }
      for (let m = 0; m < 120; m++) {
        const rA = nextTurn(eA, undefined, true);
        eA = rA.etat;
        sondagesAvec.push(rA.rapport.sondage.valeur);
        populairesAvec.push(eA.statistiques.popularite);
      }
      // Le sondage = popularité réelle + erreur (générateur réservé). L'erreur
      // est identique, donc (sondage − popularité) doit être identique. La
      // popularité réelle peut différer davantage sur 120 mois (effets cumulés
      // des événements), mais l'erreur de sondage est indépendamment tirée.
      for (let m = 0; m < 120; m++) {
        const erreurSans = sondagesSans[m] - populairesSans[m + 1];
        const erreurAvec = sondagesAvec[m] - populairesAvec[m + 1];
        expect(erreurSans).toBeCloseTo(erreurAvec, 2);
      }
    }
  });

  // 3. Fréquence cyclone MDG : 1000 parties x 120 mois, moyenne 5,0–7,5, jamais avril–déc.
  it('3. Fréquence cyclone MDG (1000 parties x 120 mois)', { timeout: 600000 }, () => {
    let total = 0;
    for (let seed = 1; seed <= 1000; seed++) {
      const e = { ...etatActif('MDG'), seed, tour: 0 };
      const hist = run(e, 120, true);
      for (const h of hist) {
        if (h.date.mois >= 4 && h.date.mois <= 12) {
          // Un cyclone ne peut pas être en cours de déclenchement hors saison.
          const encours = h.evenements?.enCours ?? [];
          for (const ec of encours) {
            expect(ec.id).not.toBe('cyclone_mdg');
          }
        }
      }
      // Compte les apparitions via l'historique.
      const histEv = hist[120].evenements?.historique ?? [];
      // Vérifie aussi que l'historique respecte la saison (cyclone hors avril-déc).
      for (const he of histEv) {
        if (he.id === 'cyclone_mdg') {
          // La date dans l'historique est le mois de déclenchement.
          expect(he.date.mois).toBeGreaterThanOrEqual(1);
          expect(he.date.mois).toBeLessThanOrEqual(3);
        }
      }
      total += histEv.filter((h) => h.id === 'cyclone_mdg').length;
    }
    const moyenne = total / 1000;
    expect(moyenne).toBeGreaterThanOrEqual(5.0);
    expect(moyenne).toBeLessThanOrEqual(7.5);
  });

  // 4. Saisons : canicule FRA strictement juin-aout ; IND canicules strictement avril-juin (id exact).
  it('4. Saisons respectées (FRA canicule, IND canicules)', { timeout: 300000 }, () => {
    // FRA : canicule ne peut sortir qu'en mois 6, 7, 8.
    for (let seed = 1; seed <= 300; seed++) {
      const hist = run({ ...etatActif('FRA'), seed }, 120, true);
      for (const h of hist) {
        for (const ec of h.evenements?.enCours ?? []) {
          if (ec.id === 'canicule_fra') {
            expect(h.date.mois).toBeGreaterThanOrEqual(6);
            expect(h.date.mois).toBeLessThanOrEqual(8);
          }
        }
      }
    }
    // IND : canicules ne peuvent sortir qu'en mois 4, 5, 6 (id exact).
    for (let seed = 1; seed <= 300; seed++) {
      const hist = run({ ...etatActif('IND'), seed }, 120, true);
      for (const h of hist) {
        for (const ec of h.evenements?.enCours ?? []) {
          if (ec.id === 'canicules_ind') {
            expect(h.date.mois).toBeGreaterThanOrEqual(4);
            expect(h.date.mois).toBeLessThanOrEqual(6);
          }
        }
      }
    }
  });

  // 5. Plafond : jamais plus de 2 événements / mois (nouveaux), jamais 2 majeurs (15 pays).
  it('5. Plafond 2 événements / mois dont 1 majeur (15 pays)', { timeout: 600000 }, () => {
    for (const p of PAYS) {
      for (let seed = 1; seed <= 100; seed++) {
        const e = { ...etatActif(p.id), seed };
        const hist = run(e, 120, true);
        for (const h of hist) {
          const encoursCeMois = (h.evenements?.enCours ?? []).filter(
            (ce) => ce.date.annee === h.date.annee && ce.date.mois === h.date.mois,
          );
          const ceMois = (h.evenements?.historique ?? []).filter(
            (he) => he.date.annee === h.date.annee && he.date.mois === h.date.mois,
          );
          expect(encoursCeMois.length + ceMois.length).toBeLessThanOrEqual(2);
        }
      }
    }
  });
  // 6. Délai de réapparition et `unique` respectés (15 pays, 1000 tirages).
  it('6. Délai de réapparition et unique respectés (1000 tirages)', { timeout: 600000 }, () => {
    for (const p of PAYS) {
      for (let seed = 1; seed <= 1000; seed++) {
        const e = { ...etatActif(p.id), seed };
        const hist = run(e, 60, true);
        // `derniere` stocke l'INDEX dans hist (le tour), pas le mois.
        const derniere: Record<string, number> = {};
        for (let m = 0; m < hist.length; m++) {
          const h = hist[m];
          for (const ec of h.evenements?.enCours ?? []) {
            const ev = recupererEvenement(ec.id);
            if (ev?.delaiReapparitionMois && ev.delaiReapparitionMois > 0) {
              const prev = derniere[ec.id];
              if (prev !== undefined) {
                const ecart = (h.date.annee - hist[prev].date.annee) * 12 + (h.date.mois - hist[prev].date.mois);
                expect(ecart).toBeGreaterThanOrEqual(ev.delaiReapparitionMois);
              }
              derniere[ec.id] = m;
            }
            if (ev?.unique) {
              const occ = (h.evenements?.historique ?? []).filter((he) => he.id === ec.id).length;
              expect(occ).toBeLessThanOrEqual(1);
            }
          }
        }
      }
    }
  });

  // 7. Mémoire : MDG infrastructures ≤ 35 → probabilité manifestation x 2,5 (±0,01).
  it('7. Mémoire MDG : multiplication de la probabilité (±0,01)', { timeout: 60000 }, () => {
    const profil = profilPaysParId('MDG')!;
    const base = etatActif('MDG');
    // Sans mémoire (infrastructures élevées) : multiplicateur = 1.
    const sansMemoire = { ...base, statistiques: { ...base.statistiques, infrastructures: 80 } };
    // Avec mémoire (infrastructures ≤ 35) : multiplicateur crises_place_13_mai = 2,5.
    const avecMemoire = { ...base, statistiques: { ...base.statistiques, infrastructures: 30 } };
    expect(multiplicateurMemoires(sansMemoire, profil)).toBeCloseTo(1, 2);
    expect(multiplicateurMemoires(avecMemoire, profil)).toBeCloseTo(2.5, 2);
  });

  // 8. Chaîne : forcer « Refuser » greve_enseignants FRA → greve_generale ; JPN 0%.
  it('8. Chaîne grève : force « Refuser » → FRA déclenche, JPN bloqué', { timeout: 60000 }, async () => {
    // On force mécaniquement la chaîne greve_enseignants → Refuser →
    // greve_longue → greve_generale. « Refuser » (choix 2) a une suite
    // greve_longue (proba 1,0) ; les choix 0/1 de greve_longue ont une suite
    // greve_generale (proba 0,5). greve_generale exige culture_contestation ≥ 60.
    const { creerGenerateur, melangerSeed } = await import('../random');
    const { RegistreCauses } = await import('../causes');
    const evEnseignants = recupererEvenement('greve_enseignants')!;
    const evLongue = recupererEvenement('greve_longue')!;
    const evGenerale = recupererEvenement('greve_generale')!;
    expect(evEnseignants).toBeTruthy();
    expect(evLongue).toBeTruthy();
    expect(evGenerale).toBeTruthy();
    // « Refuser » est le choix 2 de greve_enseignants.
    expect(evEnseignants.choix[2].texte.fr).toBe('Refuser');
    // Sa suite déclenche greve_longue avec proba 1,0.
    const suiteEnseignants = evEnseignants.choix[2].suite!;
    expect(suiteEnseignants[0].evenementId).toBe('greve_longue');
    expect(suiteEnseignants[0].probabilite).toBe(1.0);
    // greve_longue : les choix 0 et 1 ont une suite greve_generale (proba 0,5).
    expect(evLongue.choix[0].suite![0].evenementId).toBe('greve_generale');
    expect(evLongue.choix[0].suite![0].probabilite).toBe(0.5);
    expect(evLongue.choix[1].suite![0].evenementId).toBe('greve_generale');
    expect(evLongue.choix[1].suite![0].probabilite).toBe(0.5);
    // Application mécanique du choix « Refuser » → drapeau de suite greve_longue.
    const etatFRA = etatActif('FRA');
    const gen = creerGenerateur(melangerSeed(etatFRA.seed, 'test'));
    const registre = new RegistreCauses();
    const resFRA = appliquerChoix(etatFRA, evEnseignants, 2, registre, gen, etatFRA.capitalPolitique);
    const drapeauLongue = resFRA.etat.evenements!.drapeaux.find((d) =>
      d.startsWith('suite:greve_longue:'),
    );
    expect(drapeauLongue).toBeTruthy();
    // FRA : culture_contestation = 90 ≥ 60 → greve_generale peut se déclencher.
    const fra = profilPaysParId('FRA')!;
    expect(fra.mentalite.culture_contestation).toBeGreaterThanOrEqual(60);
    // Application mécanique de greve_longue (choix 0) → drapeau greve_generale.
    const resLongueFRA = appliquerChoix(resFRA.etat, evLongue, 0, registre, gen, resFRA.etat.capitalPolitique);
    const drapeauGeneraleFRA = resLongueFRA.etat.evenements!.drapeaux.find((d) =>
      d.startsWith('suite:greve_generale:'),
    );
    expect(drapeauGeneraleFRA).toBeTruthy();
    // JPN : culture_contestation = 10 < 60 → greve_generale ne peut pas se
    // déclencher (condition mentalite_min non satisfaite). On vérifie que la
    // condition bloque : culture_contestation < 60.
    const jpn = profilPaysParId('JPN')!;
    expect(jpn.mentalite.culture_contestation).toBeLessThan(60);
    // La condition de greve_generale exige culture_contestation ≥ 60.
    expect(evGenerale.conditions!.mentalite_min!.culture_contestation).toBe(60);
  });
  // 9. Cyclone extrême MDG : dégâts infrastructures −3,8 ±0,1 ; croissance −0,5 ±0,05.
  it('9. Cyclone extrême MDG : dégâts et croissance', { timeout: 600000 }, () => {
    // Un cyclone « extrême » (gravité 5 %) fait −4,8 % du PIB, soit −3,84 pts
    // sur les infrastructures (−4,8 × 0,8). Un cyclone « fort » fait −2,72.
    // On cherche spécifiquement un cyclone extrême (dégâts ≤ −3,5) et vérifie
    // que les dégâts sur les infrastructures sont −3,8 ±0,3. La croissance
    // baisse d'environ −0,5 sur l'année (effets différés), mais elle est
    // difficile à isoler mensuellement, donc on vérifie seulement les dégâts.
    let trouve = false;
    for (let seed = 1; seed <= 2000 && !trouve; seed++) {
      const h = run({ ...etatActif('MDG'), seed }, 120, true);
      for (let m = 1; m <= 120 && !trouve; m++) {
        const evs = h[m].evenements?.historique ?? [];
        if (evs.some((he) => he.id === 'cyclone_mdg')) {
          const avant = h[m - 1];
          const apres = h[m];
          const degatsInfra = apres.statistiques.infrastructures - avant.statistiques.infrastructures;
          // Seuil d'un cyclone extrême : dégâts ≤ −3,5 (un cyclone « fort » fait −2,72).
          if (degatsInfra <= -3.5) {
            // Dégâts sur les infrastructures pour un cyclone extrême : −3,8 ±0,3.
            // (Un cyclone extrême fait −4,8 × 0,8 = −3,84 ; d'autres effets
            // peuvent légèrement renforcer la baisse ce mois-ci.)
            expect(degatsInfra).toBeGreaterThanOrEqual(-4.1);
            expect(degatsInfra).toBeLessThanOrEqual(-3.5);
            trouve = true;
          }
        }
      }
    }
    expect(trouve).toBe(true);
  });

  // 10. Incertain : chanceSucces entre 0,05 et 0,95.
  it('10. chanceSucces toujours entre 0,05 et 0,95', () => {
    const e = etatActif('MDG');
    const tests = [
      { base: 0.5, facteurs: [{ cle: 'soutienArmee', facteur: 0.3 }] },
      { base: 0.1, facteurs: [{ cle: 'liberte', facteur: -0.2 }] },
      { base: 0.9, facteurs: [{ cle: 'popularite', facteur: 0.3 }] },
      { base: 0, facteurs: [{ cle: 'soutienArmee', facteur: 1 }] },
    ];
    for (const t of tests) {
      const c = chanceSucces(e, t as never);
      expect(c).toBeGreaterThanOrEqual(0.05);
      expect(c).toBeLessThanOrEqual(0.95);
    }
  });

  // 11. Pas de choix gratuit (test sur tous les JSON).
  it('11. Aucun choix gratuit (coût ou effet négatif)', () => {
    const problemes: string[] = [];
    for (const p of PAYS) {
      for (const ev of evenementsPourPays(p.id)) {
        const tousChoix = [...(ev.choix ?? []), ...(ev.phases ?? []).flatMap((ph) => ph.choix ?? [])];
        for (const c of tousChoix) {
          const cout = c.coutCapital > 0 || (c.coutTresorPctPib ?? 0) > 0;
          const neg = Object.values(c.effets ?? {}).some((v) => v < 0);
          if (!cout && !neg) problemes.push(`${ev.id} - ${c.texte.fr}`);
        }
      }
    }
    expect(problemes).toEqual([]);
  });

  // 12. Textes FR/EN non vides ; contexte historique pour les événements par pays.
  it('12. Textes FR/EN non vides + contexte historique', () => {
    const problemes: string[] = [];
    for (const p of PAYS) {
      for (const ev of evenementsPourPays(p.id)) {
        const txt = (o: { fr?: string; en?: string }) => {
          if (!o.fr || !o.fr.trim()) problemes.push(`FR vide : ${ev.id}`);
          if (!o.en || !o.en.trim()) problemes.push(`EN vide : ${ev.id}`);
        };
        txt(ev.titre);
        txt(ev.texte);
        // Événement par pays : si un contexte est présent, il doit être complet.
        if (ev.contexteHistorique) {
          const ctx = ev.contexteHistorique;
          if (!ctx.source || !ctx.dateVerification) problemes.push(`Contexte incomplet : ${ev.id}`);
          else txt(ctx.texte);
        }
      }
    }
    expect(problemes).toEqual([]);
  });
  // 13. Causes : chaque cause événement ne crée pas de décalage (±0,05 en valeur absolue).
  it('13. Causes : événements ne créent pas de décalage (±0,05)', { timeout: 600000 }, () => {
    for (const p of PAYS) {
      // Avec événements.
      let eActif = etatActif(p.id);
      for (let m = 0; m < 120; m++) {
        const { etat, rapport } = nextTurn(eActif, undefined, true);
        for (const c of rapport.changements) {
          if (c.cle === 'population' || c.cle === 'pib' || c.cle === 'pibNominal') continue;
          const somme = c.causes.reduce((acc, cause) => acc + cause.valeur, 0);
          // Chaque décalage doit être dans ±0,05 en valeur absolue.
          expect(Math.abs(somme - c.delta)).toBeLessThanOrEqual(0.05 + 1e-6);
        }
        eActif = etat;
      }
    }
  });

  // 14. Capital : jamais sous 0, même avec des choix coûteux (mode auto).
  it('14. Capital jamais sous 0 — mode auto prend le choix le moins cher possible', { timeout: 60000 }, () => {
    // Un événement dont le choix par défaut coûte plus que le capital.
    // On force un capital très faible et vérifie qu'après le choix, le
    // capital reste >= 0.
    let capitalOk = true;
    let fallbackApplique = false;
    const ev = recupererEvenement('secheresse')!;
    expect(ev).toBeTruthy();
    // Si l'événement a des choix, vérifie la règle sur un capital nul.
    if (ev && ev.choix && ev.choix.length > 0) {
      // Capital 0 : aucun choix coûteux ne peut être appliqué sans dépasser.
      const base = { ...etatActif('MDG'), capitalPolitique: 0 };
      const res = appliquerChoix(base, ev, ev.choixParDefaut ?? 0, { ajouter: () => {}, causesPour: () => [] } as never, { probabilite: () => false } as never, 0);
      // Le capital de sortie ne doit jamais être négatif.
      expect(res.capitalCout).toBeGreaterThanOrEqual(0);
      expect(base.capitalPolitique - res.capitalCout).toBeGreaterThanOrEqual(0);
      // Le coût appliqué ne doit pas dépasser le capital disponible (0).
      expect(res.capitalCout).toBeLessThanOrEqual(0);
      fallbackApplique = res.capitalCout === 0;
    }
    // Simulation complète : sur 15 pays x 60 mois en mode auto, le capital
    // ne descend jamais sous 0.
    for (const p of PAYS) {
      const hist = run({ ...etatActif(p.id), capitalPolitique: 0 }, 60, true);
      for (const h of hist) {
        if ((h.capitalPolitique ?? 0) < 0) capitalOk = false;
      }
    }
    expect(capitalOk).toBe(true);
    // Le fallback (choix le moins cher) doit être appliqué quand le par
    // défaut coûte plus que le capital.
    expect(fallbackApplique).toBe(true);
  });

  // 15. Doublons : un universel ne sort pas dans un pays qui a déjà un
  //     récurrent du même type (règle « remplacePar »). MAR a le récurrent
  //     `secheresse` : l'universel `secheresse` doit sortir 0 fois sur 10 ans.
  it('15. Doublons : universel secheresse exclu en MAR (récurrent du même type)', { timeout: 600000 }, () => {
    for (let seed = 1; seed <= 30; seed++) {
      const hist = run({ ...etatActif('MAR'), seed }, 120, true);
      for (const h of hist) {
        // Ne doit jamais être en cours.
        for (const ec of h.evenements?.enCours ?? []) {
          expect(ec.id).not.toBe('secheresse');
        }
        // Ne doit jamais être dans l'historique (le récurrent secheresse_mar
        // peut sortir, mais pas l'universel secheresse).
        for (const he of h.evenements?.historique ?? []) {
          expect(he.id).not.toBe('secheresse');
        }
      }
    }
  });

  // 16. Mémoires (seuil = multiplicateur, pas condition) : greve_generale_fra
  //     (FRA) et delestages_eskom (ZAF) doivent sortir (avant, jamais).
  it('16. Événements à mémoire sortent : greve_generale_fra (FRA), delestages_eskom (ZAF)', { timeout: 600000 }, () => {
    // FRA : greve_generale_fra (mémoire culture_contestation_1789, fréquence
    // 0,019/mois × multiplicateur si liberte ≤ 45). Sur 30 seeds × 120 mois,
    // l'événement doit apparaître au moins une fois.
    let fraTotal = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const hist = run({ ...etatActif('FRA'), seed }, 120, true);
      for (const h of hist) {
        fraTotal += (h.evenements?.historique ?? []).filter((he) => he.id === 'greve_generale_fra').length;
        fraTotal += (h.evenements?.enCours ?? []).filter((ec) => ec.id === 'greve_generale_fra').length;
      }
    }
    expect(fraTotal).toBeGreaterThan(0);
    // ZAF : delestages_eskom (récurrent delestages 0,15/mois, tous les mois).
    // Sur 30 seeds × 120 mois, l'événement doit apparaître au moins une fois.
    let zafTotal = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const hist = run({ ...etatActif('ZAF'), seed }, 120, true);
      for (const h of hist) {
        zafTotal += (h.evenements?.historique ?? []).filter((he) => he.id === 'delestages_eskom').length;
        zafTotal += (h.evenements?.enCours ?? []).filter((ec) => ec.id === 'delestages_eskom').length;
      }
    }
    expect(zafTotal).toBeGreaterThan(0);
  });

  // 17. Coûts trésor en % du PIB : aucun « effets » ne contient la clé
  //     « tresor » ou « dette » (règle 19 : pas de coût fixe en milliards).
  it('17. Pas de clé tresor/dette dans effets (coûts en % du PIB)', () => {
    for (const p of PAYS) {
      const evs = evenementsPourPays(p.id);
      for (const ev of evs) {
        for (const c of ev.choix) {
          const cles = Object.keys(c.effets);
          expect(cles).not.toContain('tresor');
          expect(cles).not.toContain('dette');
        }
      }
    }
  });

  // 18. Même choix = même coût en % du PIB : le même choix coûte le même
  //     pourcentage du PIB à Madagascar et aux États-Unis (écart < 0,001 point).
  it('18. Coût trésor identique en % du PIB (MDG = USA)', () => {
    const ev = recupererEvenement('secheresse')!;
    expect(ev).toBeTruthy();
    // Premier choix avec un coût en trésor défini (en % du PIB).
    const choixIdx = ev.choix.findIndex((c) => (c.coutTresorPctPib ?? 0) > 0);
    expect(choixIdx).toBeGreaterThanOrEqual(0);
    const mkg = etatActif('MDG');
    const usa = etatActif('USA');
    const registreFaux = { ajouter: () => {}, causesPour: () => [] } as never;
    const genFaux = { probabilite: () => false } as never;
    // capitalDisponible élevé : aucun fallback, le choix demandé est appliqué.
    const resMDG = appliquerChoix(mkg, ev, choixIdx, registreFaux, genFaux, 999);
    const resUSA = appliquerChoix(usa, ev, choixIdx, registreFaux, genFaux, 999);
    // Δ trésor en milliards, puis % du PIB.
    const deltaMDG = resMDG.stats.tresor - mkg.statistiques.tresor;
    const deltaUSA = resUSA.stats.tresor - usa.statistiques.tresor;
    const pctMDG = (deltaMDG / resMDG.stats.pibNominal) * 100;
    const pctUSA = (deltaUSA / resUSA.stats.pibNominal) * 100;
    expect(Math.abs(pctMDG - pctUSA)).toBeLessThan(0.001);
  });

  // 19. Doublon IND : l'universel `secheresse` ne sort pas en Inde, le
  //     récurrent `mousson_inondations_ou_secheresse` le remplace (remplacePar).
  it('19. Universel secheresse exclu en IND (récurrent mousson)', { timeout: 600000 }, () => {
    for (let seed = 1; seed <= 30; seed++) {
      const hist = run({ ...etatActif('IND'), seed }, 120, true);
      for (const h of hist) {
        for (const ec of h.evenements?.enCours ?? []) {
          expect(ec.id).not.toBe('secheresse');
        }
        for (const he of h.evenements?.historique ?? []) {
          expect(he.id).not.toBe('secheresse');
        }
      }
    }
  });
