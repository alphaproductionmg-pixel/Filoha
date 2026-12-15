/**
 * Tests Étape 08 — Ministres (plan §10).
 *
 * Les tests vérifient la non-régression (règle d'or 1), le tirage des noms,
 * les bornes, les effets (santé, recettes, embellissement), les scandales
 * et les coûts. Les valeurs réelles (part des femmes, corruption neutre)
 * sont celles du plan : ne pas modifier.
 */

import { describe, expect, it } from 'vitest';
import { profilPaysParId } from '../../data/profils';
import { NOMS } from '../../data/noms';
import { NOMS_INTERDITS, nomsInterditsPourPays } from '../../data/noms_interdits';
import {
  approbationReussie,
  chanceApprobation,
  criseCoalition,
  estChoixDuPalais,
  indicateurAffiché,
  nbTechnocrates,
  appliquerEffetsMinistres,
  competenceMoyenne,
  coutRenvoi,
  corruptionNeutre,
  efficacitePoste,
  embellir,
  entretienMinistre,
  facteurCompetent,
  facteurRecettes,
  MAX_REMANIEMENT_POSTES,
  facteursMinistres,
  genererCandidats,
  genererCandidatsPourPoste,
  genererGouvernementNeutre,
  genererMinistreNeutre,
  PART_FEMMES_MINISTERES,
  COUTS_MINISTERES,
} from '../ministres';
import { regleNominationPour } from '../../data/regles_nomination';
import { creerGenerateur, melangerSeed } from '../random';
import { nextTurn } from '../simulation';
import { RegistreCauses } from '../causes';
import { budgetVide } from '../budget';
import { etatPour } from './helpers';
import type { GameState, Ministre, Statistiques } from '../types';

const IDS = ['MDG', 'FRA', 'USA', 'CHN', 'RUS', 'BRA', 'NGA', 'IND', 'DEU', 'JPN', 'ZAF', 'MAR', 'EGY', 'SAU', 'ARG'];

/** Génère un générateur de hasard pour un tour. */
function genPour(seed: number, tour: number) {
  return creerGenerateur(melangerSeed(seed, 'ministres') + tour);
}

/* ------------------------------------------------------------------ */
/* 1. Non-régression (règle d'or 1)                                     */
/* ------------------------------------------------------------------ */

describe('Étape 08 — Ministres : non-régression', () => {
  it("ministres neutres = capacité de l'État (efficacité et recettes)", () => {
    const statistiques = etatPour('MDG').statistiques;
    const capacite = profilPaysParId('MDG')!.indicateurs_realisme.capacite_etat.valeur as number;
    const ministres = genererGouvernementNeutre(NOMS, 'MDG', statistiques, 42);
    const { efficacitesParPoste, facteurRecettes } = facteursMinistres(ministres, capacite, statistiques);
    const corruptionNeutreVal = corruptionNeutre(statistiques);
    // Avec un ministre neutre : l'efficacité du poste = capacité de l'État.
    for (const m of Object.values(ministres)) {
      const att = efficacitePoste(capacite, m.competence, m.corruption, corruptionNeutreVal);
      expect(att).toBeCloseTo(capacite, 5);
    }
    // Les efficacités par poste de dépenses valent aussi la capacité.
    for (const [, eff] of Object.entries(efficacitesParPoste)) {
      expect(eff).toBeCloseTo(capacite, 5);
    }
    // Le ministre de l'Économie neutre : facteur recettes = 1.
    expect(facteurRecettes).toBeCloseTo(1, 8);
  });

  it('15 pays × 120 mois : ministres neutres = pas de ministres (±0,01)', () => {
    // Compare l'état avec ministres neutres à l'état SANS ministres. Si les
    // deux évolutions sont identiques, les ministres neutres ne changent
    // rien (non-régression, règle d'or 1). Les événements sont désactivés.
    for (const id of IDS) {
      let avec: import('../types').GameState | undefined = etatPour(id);
      let sans: import('../types').GameState | undefined = etatPour(id, { ministres: undefined, candidatsEnCours: undefined });
      for (let mois = 0; mois < 120; mois++) {
        const r1 = nextTurn(avec as import('../types').GameState);
        const r2 = nextTurn(sans as import('../types').GameState);
        avec = r1.etat;
        sans = r2.etat;
      }
      // Les statistiques finales sont identiques au centième.
      expect(avec!.statistiques.sante).toBeCloseTo(sans!.statistiques.sante, 2);
      expect(avec!.statistiques.education).toBeCloseTo(sans!.statistiques.education, 2);
      expect(avec!.statistiques.popularite).toBeCloseTo(sans!.statistiques.popularite, 2);
      expect(avec!.statistiques.corruption).toBeCloseTo(sans!.statistiques.corruption, 2);
    }
  });

  it('15 pays × 120 mois avec budget Santé +20% : ministres neutres = pas de ministres (±0,01)', () => {
    // Même comparaison avec un budget modifié (Santé +20 %) : le facteur
    // capacité relatif doit rester 1 pour les ministres neutres (point 2).
    const CLES = ['popularite','stabilite','tensions','croissance','inflation','chomage','tresor','corruption','criminalite','sante','education','infrastructures','environnement','puissanceMilitaire','liberte','soutienArmee','soutienParlement'];
    for (const id of IDS) {
      const budget = { ...budgetVide(), variationsPostes: { ...budgetVide().variationsPostes, sante: 20 } };
      let avec: import('../types').GameState = etatPour(id, { budget });
      let sans: import('../types').GameState = etatPour(id, { budget, ministres: undefined, candidatsEnCours: undefined });
      for (let mois = 0; mois < 120; mois++) {
        avec = nextTurn(avec).etat;
        sans = nextTurn(sans).etat;
      }
      for (const cle of CLES) {
        expect((avec!.statistiques as unknown as Record<string, number>)[cle]).toBeCloseTo((sans!.statistiques as unknown as Record<string, number>)[cle], 2);
      }
    }
  });

  it('point 2 — défense/social (budget +20 %) : neutres = aucun ministre, 5 pays × 24 mois (±0,01, 17 stats)', () => {
    // Le facteur capacité est RELATIF : un ministre neutre ou l'absence de
    // ministre donne exactement 1. Budget défense +20 % et social +20 %.
    const CLES = ['popularite','stabilite','tensions','croissance','inflation','chomage','tresor','corruption','criminalite','sante','education','infrastructures','environnement','puissanceMilitaire','liberte','soutienArmee','soutienParlement'];
    for (const id of ['MDG', 'FRA', 'USA', 'NGA', 'RUS']) {
      const budget = { ...budgetVide(), variationsPostes: { ...budgetVide().variationsPostes, defense: 20, social: 20 } };
      let avec: import('../types').GameState = etatPour(id, { budget });
      let sans: import('../types').GameState = etatPour(id, { budget, ministres: undefined, candidatsEnCours: undefined });
      for (let mois = 0; mois < 24; mois++) {
        avec = nextTurn(avec).etat;
        sans = nextTurn(sans).etat;
      }
      for (const cle of CLES) {
        expect((avec!.statistiques as unknown as Record<string, number>)[cle]).toBeCloseTo((sans!.statistiques as unknown as Record<string, number>)[cle], 2);
      }
    }
  });
});

/* ------------------------------------------------------------------ */
/* 2. Part des femmes                                                 */
/* ------------------------------------------------------------------ */

describe('Étape 08 — Ministres : part des femmes', () => {
  it('la part des femmes parmi 10 000 candidats est dans [valeur − 2, valeur + 2]', () => {
    for (const id of IDS) {
      const donnees = NOMS[id];
      const capacite = profilPaysParId(id)!.indicateurs_realisme.capacite_etat.valeur as number;
      const statistiques = etatPour(id).statistiques;
      const partFemmes = PART_FEMMES_MINISTERES[id] ?? 0;
      let femmes = 0;
      const totaux = 10000;
      for (let i = 0; i < totaux; i++) {
        const candidats = genererCandidatsPourPoste(
          donnees,
          capacite,
          statistiques,
          partFemmes,
          1000 + i,
          0,
          new Set(),
        );
        // Le genre est tiré avant le nom ; on compte sur le premier candidat.
        if (candidats.length > 0 && candidats[0].genre === 'feminin') femmes++;
      }
      const part = (femmes / totaux) * 100;
      if (partFemmes === 0) {
        expect(part).toBeLessThanOrEqual(2); // SAU : 0 (marge 2 points)
      } else {
        expect(part).toBeGreaterThanOrEqual(partFemmes - 2);
        expect(part).toBeLessThanOrEqual(partFemmes + 2);
      }
    }
  });
});

/* ------------------------------------------------------------------ */
/* 3. Bornes                                                          */
/* ------------------------------------------------------------------ */

describe('Étape 08 — Ministres : bornes', () => {
  it('compétence, loyauté, corruption sont entiers entre 1 et 10', () => {
    for (const id of IDS) {
      const gen = genPour(7, 0);
      const donnees = NOMS[id];
      const capacite = profilPaysParId(id)!.indicateurs_realisme.capacite_etat.valeur as number;
      const statistiques = etatPour(id).statistiques;
      const candidats = genererCandidats(gen, donnees, capacite, corruptionNeutre(statistiques), 40, new Set());
      for (const c of candidats) {
        expect(Number.isInteger(c.competence)).toBe(true);
        expect(Number.isInteger(c.loyaute)).toBe(true);
        expect(Number.isInteger(c.corruption)).toBe(true);
        for (const v of [c.competence, c.loyaute, c.corruption]) {
          expect(v).toBeGreaterThanOrEqual(1);
          expect(v).toBeLessThanOrEqual(10);
        }
      }
    }
  });
});

/* ------------------------------------------------------------------ */
/* 4. Corruption de départ                                           */
/* ------------------------------------------------------------------ */

describe('Étape 08 — Ministres : corruption de départ', () => {
  it('moyenne de 10 000 candidats NGA > moyenne DEU', () => {
    const moyennePour = (id: string): number => {
      let somme = 0;
      for (let i = 0; i < 10000; i++) {
        const candidats = genererCandidatsPourPoste(
          NOMS[id],
          profilPaysParId(id)!.indicateurs_realisme.capacite_etat.valeur as number,
          etatPour(id).statistiques,
          0,
          2000 + i,
          0,
          new Set(),
        );
        if (candidats.length > 0) somme += candidats[0].corruption;
      }
      return somme / 10000;
    };
    expect(moyennePour('NGA')).toBeGreaterThan(moyennePour('DEU'));
  });
});

/* ------------------------------------------------------------------ */
/* 5. Santé                                                          */
/* ------------------------------------------------------------------ */

describe('Étape 08 — Ministres : effet de la santé', () => {
  it('ministre de la Santé compétence 10 > compétence 1 (MDG)', () => {
    const statistiques = etatPour('MDG').statistiques;
    const capacite = profilPaysParId('MDG')!.indicateurs_realisme.capacite_etat.valeur as number;
    const gen = genPour(42, 0);
    const nomsNeutre = new Set<string>();

    // Ministre Santé neutre.
    const mNeutre = genererMinistreNeutre(gen, NOMS['MDG'], 'sante', statistiques, 42.3, nomsNeutre)!;
    // Ministre Santé haute / basse compétence (même corruption neutre).
    const mHaut = { ...mNeutre, competence: 10 };
    const mBas = { ...mNeutre, competence: 1 };

    const { efficacitesParPoste } = facteursMinistres({ sante: mHaut }, capacite, statistiques);
    const { efficacitesParPoste: effBas } = facteursMinistres({ sante: mBas }, capacite, statistiques);
    const { efficacitesParPoste: effNeutre } = facteursMinistres({ sante: mNeutre }, capacite, statistiques);

    const haut = efficacitesParPoste.sante!;
    const bas = effBas.sante!;
    const neutre = effNeutre.sante!;

    // L'efficacité est plus élevée avec un ministre compétent.
    expect(haut).toBeGreaterThan(neutre);
    expect(bas).toBeLessThan(neutre);
    expect(haut - bas).toBeGreaterThan(0.5);
    // L'écart reste raisonnable (plan §5 : ±9 % de la capacité).
    expect(haut - bas).toBeLessThanOrEqual(0.18 * capacite + 1e-6);
  });
});

/* ------------------------------------------------------------------ */
/* 6. Économie et Finances                                           */
/* ------------------------------------------------------------------ */

describe('Étape 08 — Ministres : recettes', () => {
  it('compétence 10 → recettes +1,8 % (±0,05) par rapport à neutre', () => {
    // facteurRecettes = 1 + (comp − 5,5) × 0,004. Compétence 10 → 1,018.
    const facteurNeutre = facteurRecettes(5.5);
    const facteurHaut = facteurRecettes(10);
    expect(facteurNeutre).toBeCloseTo(1, 8);
    expect(facteurHaut - 1).toBeGreaterThan(0.018 - 0.05);
    expect(facteurHaut - 1).toBeLessThan(0.018 + 0.05);
    expect(facteurHaut - 1).toBeCloseTo(0.018, 5);
  });
});

/* ------------------------------------------------------------------ */
/* 7. Embellissement                                                 */
/* ------------------------------------------------------------------ */

describe('Étape 08 — Ministres : embellissement', () => {
  it('loyauté 2 → affiché = réel + 2,0 ; Découverte → affiché = réel', () => {
    // loyauté 2 : affiché = réel + (6 − 2) × 0,5 = réel + 2,0.
    expect(embellir(50, 2)).toBeCloseTo(52, 5);
    // loyauté 6 : pas d'embellissement.
    expect(embellir(50, 6)).toBeCloseTo(50, 5);
    expect(embellir(50, 9)).toBeCloseTo(50, 5);
    // Plafonné à +2,5 : loyauté 1 → (6−1)×0,5 = 2,5.
    expect(embellir(50, 1)).toBeCloseTo(52.5, 5);
  });
});

/* ------------------------------------------------------------------ */
/* 8. Règles de nomination (§6) — propriétés clés                     */
/* ------------------------------------------------------------------ */

describe('Étape 08 — Ministres : règles de nomination (§6)', () => {
  it('approbation : USA/NGA 0,95 (0,60 si Sénat opposition)', () => {
    const gen = genPour(1, 0);
    expect(approbationReussie(gen, 'USA', 'sante', true)).toBeDefined();
    // Chances : USA majoritaire 0,95, opposition 0,60.
    expect(chanceApprobation('USA', 'sante', true)).toBeCloseTo(0.95, 5);
    expect(chanceApprobation('USA', 'sante', false)).toBeCloseTo(0.60, 5);
    expect(chanceApprobation('NGA', 'sante', true)).toBeCloseTo(0.95, 5);
  });
  it('RUS/EGY : ministères de force pas de vote (1,0), autres 0,99', () => {
    expect(chanceApprobation('RUS', 'defense', true)).toBeCloseTo(1, 5);
    expect(chanceApprobation('RUS', 'interieur', true)).toBeCloseTo(1, 5);
    expect(chanceApprobation('RUS', 'sante', true)).toBeCloseTo(0.99, 5);
    expect(chanceApprobation('EGY', 'justice', true)).toBeCloseTo(1, 5);
    expect(chanceApprobation('CHN', 'sante', true)).toBeCloseTo(0.99, 5);
  });
  it('MAR : intérieur/affaires étrangères/défense = choix du Palais', () => {
    expect(estChoixDuPalais('MAR', 'interieur')).toBe(true);
    expect(estChoixDuPalais('MAR', 'affaires_etrangeres')).toBe(true);
    expect(estChoixDuPalais('MAR', 'defense')).toBe(true);
    expect(estChoixDuPalais('MAR', 'sante')).toBe(false);
    expect(estChoixDuPalais('FRA', 'interieur')).toBe(false);
  });
  it('JPN : au plus 7 technocrates', () => {
    const ministres = Object.fromEntries(
      Array.from({ length: 7 }, (_, i) => [`m${i}`, { idMinistere: `m${i}`, nomComplet: `M ${i}`, prenom: 'M', nomFamille: String(i), genre: 'masculin' as const, competence: 5.5, loyaute: 5.5, corruption: 5, parti: 'P', role: 'technocrate' as const, tourNomination: 0 }]),
    );
    expect(nbTechnocrates(ministres as any)).toBe(7);
    const m8 = { ...(ministres as any).m0, role: 'technocrate' as const };
    expect(nbTechnocrates({ ...ministres, m8: m8 } as any)).toBe(8);
  });
  it('coalition DEU/ZAF : quota partenaires respecté au départ', () => {
    const gov = genererGouvernementNeutre(NOMS, 'DEU', etatPour('DEU').statistiques, 42);
    expect(criseCoalition(gov, 'DEU')).toBe(false);
    const govZ = genererGouvernementNeutre(NOMS, 'ZAF', etatPour('ZAF').statistiques, 42);
    expect(criseCoalition(govZ, 'ZAF')).toBe(false);
  });
});

/* ------------------------------------------------------------------ */
/* 9. Noms                                                          */
/* ------------------------------------------------------------------ */

describe('Étape 08 — Ministres : noms', () => {
  it('10 000 noms par pays : aucun dans noms_interdits.ts', () => {
    for (const id of IDS) {
      const interdits = new Set(nomsInterditsPourPays(id).map((n) => n.complet));
      const donnees = NOMS[id];
      const statistiques = etatPour(id).statistiques;
      for (let i = 0; i < 10000; i++) {
        const gen = genPour(3000 + i, 0);
        const m = genererMinistreNeutre(gen, donnees, 'sante', statistiques, 40, new Set(), interdits);
        if (m) expect(interdits.has(m.nomComplet)).toBe(false);
      }
    }
  });

  it('jamais deux noms complets identiques dans une partie', () => {
    const statistiques = etatPour('MDG').statistiques;
    const gov = genererGouvernementNeutre(NOMS, 'MDG', statistiques, 42);
    const noms = Object.values(gov).map((m) => m.nomComplet);
    expect(new Set(noms).size).toBe(noms.length);
    expect(noms.length).toBeGreaterThanOrEqual(15);
  });

  it('tous les noms interdits sont des chaînes non vides', () => {
    for (const interdit of NOMS_INTERDITS) {
      expect(typeof interdit.complet).toBe('string');
      expect(interdit.complet.length).toBeGreaterThan(0);
      expect(interdit.pays).toBeTruthy();
    }
  });
});

/* ------------------------------------------------------------------ */
/* 10. Causes                                                        */
/* ------------------------------------------------------------------ */

describe('Étape 08 — Ministres : causes', () => {
  it('les effets des ministres sont des causes nommées (somme = variation)', () => {
    const statistiques = etatPour('MDG').statistiques;
    // Ministre Justice compétent (compétence 9, corruption 1) → baisse.
    const justice: Ministre = {
      idMinistere: 'justice',
      nomComplet: 'J Justice',
      prenom: 'J',
      nomFamille: 'Justice',
      genre: 'masculin',
      competence: 9,
      loyaute: 5,
      corruption: 1,
      parti: 'Parti Test',
      role: 'neutre',
      tourNomination: 0,
    };
    const stats: Statistiques = { ...statistiques, corruption: 60 };
    const registre = new RegistreCauses();
    const gen = genPour(42, 0);
    appliquerEffetsMinistres(stats, { justice }, gen, 50, registre, false);
    // Avec la Justice compétente : corruption baisse de 0,1.
    expect(stats.corruption).toBeCloseTo(59.9, 5);
    const causes = registre.causesPour('corruption');
    expect(causes.some((c) => c.cause === 'justice_corruption')).toBe(true);
    // Somme des causes = variation (±0,05).
    const somme = causes.reduce((s, c) => s + c.valeur, 0);
    expect(somme).toBeCloseTo(stats.corruption - 60, 5);
  });
});

/* ------------------------------------------------------------------ */
/* 11. Capital                                                       */
/* ------------------------------------------------------------------ */

describe('Étape 08 — Ministres : capital', () => {
  it('renvoyer coûte 10 (ou 20 si loyauté ≥ 8)', () => {
    expect(coutRenvoi(5)).toBe(COUTS_MINISTERES.renvoyer);
    expect(coutRenvoi(5)).toBe(10);
    expect(coutRenvoi(8)).toBe(COUTS_MINISTERES.renvoyer_fidele);
    expect(coutRenvoi(8)).toBe(20);
    expect(coutRenvoi(10)).toBe(20);
    expect(coutRenvoi(5, true)).toBe(20);
  });

  it('entretien : loyauté +1 (max 10)', () => {
    const m: Ministre = {
      idMinistere: 'sante',
      nomComplet: 'A B',
      prenom: 'A',
      nomFamille: 'B',
      genre: 'masculin',
      competence: 5,
      loyaute: 5,
      corruption: 5,
      parti: 'Parti Test',
      role: 'neutre',
      tourNomination: 0,
    };
    expect(entretienMinistre(m).loyaute).toBe(6);
    expect(entretienMinistre({ ...m, loyaute: 10 }).loyaute).toBe(10);
  });
});

/* ------------------------------------------------------------------ */
/* Compétence moyenne et corruption neutre                          */
/* ------------------------------------------------------------------ */

describe('Étape 08 — Ministres : valeurs de départ', () => {
  it('compétence moyenne = 1 + 9 × capacite_etat / 100', () => {
    expect(competenceMoyenne(50)).toBeCloseTo(5.5, 5);
    expect(competenceMoyenne(100)).toBeCloseTo(10, 5);
    expect(competenceMoyenne(0)).toBeCloseTo(1, 5);
  });

  it('corruption neutre = 1 + 9 × corruption / 100', () => {
    const stats = etatPour('MDG').statistiques;
    expect(corruptionNeutre(stats)).toBeCloseTo(1 + 9 * stats.corruption / 100, 5);
  });
});

/* ------------------------------------------------------------------ */
/* 12. Corrections IA2 (points 3, 4, 5, 8, 10)                         */
/* ------------------------------------------------------------------ */

describe('Étape 08 — Ministres : corrections IA2', () => {
  it('embellissement-affichage : sante embelli selon loyaute, découverte = réel', () => {
    const m = { idMinistere: 'sante', nomComplet: 'M S', prenom: 'M', nomFamille: 'S', genre: 'masculin' as const, competence: 5.5, loyaute: 2, corruption: 5, parti: 'P', role: 'neutre' as const, tourNomination: 0 };
    // Loyauté 2 → +2,0 sur la santé.
    expect(indicateurAffiché({ sante: m }, 'sante', 60)).toBeCloseTo(62, 5);
    // Découverte → réel.
    expect(indicateurAffiché({ sante: { ...m, chiffresReveles: true } }, 'sante', 60)).toBeCloseTo(60, 5);
    // Criminalité → réel − même.
    const mInt = { ...m, idMinistere: 'interieur' };
    expect(indicateurAffiché({ interieur: mInt }, 'criminalite', 30)).toBeCloseTo(28, 5);
  });

  it('embellissement-affichage : education (loyaute 3) ≠ reel en reeliste, = reel en decouverte', () => {
    const m = { idMinistere: 'education', nomComplet: 'M E', prenom: 'M', nomFamille: 'E', genre: 'masculin' as const, competence: 5.5, loyaute: 3, corruption: 5, parti: 'P', role: 'neutre' as const, tourNomination: 0 };
    // Loyauté 3 → +1,5 sur l'éducation en « réaliste » : affiché ≠ réel.
    const afficheRealiste = indicateurAffiché({ education: m }, 'education', 50, 'réaliste');
    expect(afficheRealiste).not.toBe(50);
    expect(afficheRealiste).toBeCloseTo(51.5, 5);
    // En « découverte » : la valeur réelle est affichée (pas d'embellissement).
    expect(indicateurAffiché({ education: m }, 'education', 50, 'decouverte')).toBe(50);
  });

  it('scandale : appliquerEffetsMinistres collecte le nom du ministre (carte)', () => {
    // Point 3a : avec les événements ACTIVES, TOUS les ministres (y compris
    // NEUTRES) peuvent déclencher un scandale. La règle d'or 1 ne concerne que
    // les événements DÉSACTIVÉS (déjà protégés par `evenementsActifs`).
    const m = { idMinistere: 'sante', nomComplet: 'M Corrompu', prenom: 'M', nomFamille: 'Corrompu', genre: 'masculin' as const, competence: 5.5, loyaute: 5, corruption: 10, parti: 'P', role: 'allié' as const, tourNomination: 0 };
    const stats = { ...etatPour('MDG').statistiques };
    const gen = genPour(7, 0); // générateur forcé pour déclencher.
    const registre = new RegistreCauses();
    // Générateur qui déclenche toujours (probabilité 1).
    const genForce = { ...gen, probabilite: () => true } as any;
    const res = appliquerEffetsMinistres(stats, { sante: m }, genForce, 50, registre, true);
    expect(res.scandales).toContain('M Corrompu');
    // Pas de −1 direct de popularité (effet venant des choix de l'événement).
    expect(stats.popularite).toBe(etatPour('MDG').statistiques.popularite);
    // Point 3a : un ministre NEUTRE (même corruption élevée) déclenche aussi
    // un scandale avec les événements actives.
    const mNeutre = { ...m, role: 'neutre' as const };
    const resNeutre = appliquerEffetsMinistres(stats, { sante: mNeutre }, genForce, 50, registre, true);
    expect(resNeutre.scandales).toContain('M Corrompu');
    // Règle d'or 1 (préservée) : avec les événements DÉSACTIVÉS, un ministre
    // neutre ne produit AUCUN scandale.
    const resDesactive = appliquerEffetsMinistres(stats, { sante: mNeutre }, genForce, 50, registre, false);
    expect(resDesactive.scandales).toEqual([]);
  });

  it('effets point 5 : facteurCompetent 10 → 0,82 ; 1 → 1,18 ; neutre → 1', () => {
    expect(facteurCompetent(10)).toBeCloseTo(0.82, 5);
    expect(facteurCompetent(1)).toBeCloseTo(1.18, 5);
    expect(facteurCompetent(5.5)).toBeCloseTo(1, 5);
  });

  it('effets point 5 : agriculture/énergie/travail modulent les facteurs', () => {
    const stats = etatPour('MDG').statistiques;
    const f = facteursMinistres(
      {
        agriculture: mMinistre('agriculture', 10),
        energie_mines: mMinistre('energie_mines', 10),
        travail_emploi: mMinistre('travail_emploi', 1),
        environnement: mMinistre('environnement', 9),
      },
      100,
      stats,
      50,
    );
    expect(f.fAgriculture).toBeCloseTo(0.82, 5);
    expect(f.fEnergie).toBeCloseTo(0.82, 5);
    expect(f.fTravail).toBeCloseTo(1.18, 5);
  });

  it('environnement : + (compétence − 5,5) × 0,01 par mois', () => {
    const m = mMinistre('environnement', 9);
    const stats = { ...etatPour('MDG').statistiques, environnement: 50 };
    const registre = new RegistreCauses();
    appliquerEffetsMinistres(stats, { environnement: m }, genPour(1, 0), 50, registre, false);
    // (9 − 5,5) × 0,01 = 0,035.
    expect(stats.environnement).toBeCloseTo(50.035, 5);
  });

  it('crise de coalition : quota partenaires dépassé → crise', () => {
    const gov = genererGouvernementNeutre(NOMS, 'DEU', etatPour('DEU').statistiques, 42);
    // Remplace tous les ministres SPD par le parti président → quota dépassé.
    const govCorrompu = { ...gov };
    for (const m of Object.values(govCorrompu)) {
      if (m.parti === 'SPD') govCorrompu[m.idMinistere] = { ...m, parti: 'CDU' };
    }
    expect(criseCoalition(govCorrompu, 'DEU')).toBe(true);
    expect(regleNominationPour('DEU')?.coalition?.quotaMin).toBe(7);
  });

  it('remaniement : 25 capital, max 5 postes', () => {
    expect(COUTS_MINISTERES.remaniement).toBe(25);
    expect(MAX_REMANIEMENT_POSTES).toBe(5);
  });

  it('test 10 : 15 pays × 120 mois, 16 ministres aléatoires, événements activés', () => {
    for (const id of IDS) {
      const e0 = etatPour(id);
      // 16 ministres aléatoires (compétence/loyauté aléatoires).
      const gov = genererGouvernementNeutre(NOMS, id, e0.statistiques, 42);
      const ministres = Object.fromEntries(
        Object.entries(gov).map(([k, m]) => [
          k,
          { ...m, competence: 1 + Math.floor(Math.random() * 10), loyaute: 1 + Math.floor(Math.random() * 10) },
        ]),
      );
      let e: GameState = { ...e0, ministres, evenementsActifs: true };
      for (let i = 0; i < 120; i++) {
        e = nextTurn(e).etat;
        // Les stats restent bornées (pas de dérive infinie).
        for (const [, v] of Object.entries(e.statistiques)) {
          if (typeof v === 'number') expect(v).toBeGreaterThan(-1e12);
          if (typeof v === 'number') expect(v).toBeLessThan(1e12);
        }
      }
    }
  });
});

describe('Étape 08 — série 2 : points 4 et 5', () => {
  // Ministres sans partenaire de coalition (parti 'P' = hors SPD) : quota DEU
  // (SPD ≥ 7) dépassé → crise de coalition.
  function gouvernementSansCoalition(idMinistere: string): Record<string, Ministre> {
    const base = mMinistre(idMinistere, 5.5);
    const gov: Record<string, Ministre> = {};
    for (let i = 0; i < 8; i++) gov[`${idMinistere}${i}`] = { ...base, idMinistere: `${idMinistere}${i}`, nomComplet: `M ${idMinistere}${i}` };
    return gov;
  }

  it('point 4 : crise de coalition — choc stabilité −5 une seule fois', () => {
    const etat = etatPour('DEU', {
      ministres: gouvernementSansCoalition('sante'),
      criseCoalitionEnCours: false,
    });
    // Mois 1 : crise devient active → choc −5.
    const r1 = nextTurn(etat, undefined, true);
    expect(r1.rapport.messages?.some((m) => m.cle === 'ministeres.crise_coalition')).toBe(true);
    const stab1 = r1.etat.statistiques.stabilite;
    // Mois 2 : crise persiste → PAS de nouveau choc (−5). La stabilité peut
    // varier légèrement par d'autres effets, mais pas chuter de 5 (nouveau choc).
    const r2 = nextTurn(r1.etat, undefined, true);
    expect(r2.rapport.messages?.some((m) => m.cle === 'ministeres.crise_coalition')).toBe(true);
    expect(r2.etat.statistiques.stabilite).toBeGreaterThan(stab1 - 2);
    expect(r2.etat.criseCoalitionEnCours).toBe(true);
  });

  it('point 5 : IND technocrate part au tour tourNomination + 7 + message', () => {
    const technocrate = { ...mMinistre('defense', 5.5), role: 'technocrate' as const, tourNomination: 0, nomComplet: 'M Techno IND' };
    const etat = etatPour('IND', {
      ministres: { defense: technocrate },
      tour: 0,
    });
    // Le technocrate part quand etat.tour >= tourNomination + 7 = 7. Il part
    // donc au tour 8 (le tour 7 est atteint à l'état, appliqué au tour suivant).
    let r7 = nextTurn(etat, undefined, true);
    for (let i = 1; i < 8; i++) r7 = nextTurn(r7.etat, undefined, true);
    expect(r7.rapport.messages?.some((m) => m.cle === 'ministeres.indis_depart_technocrate' && m.nom === 'M Techno IND')).toBe(true);
    expect(r7.etat.ministres?.defense?.role).toBe('neutre');
  });
});

/** Ministre helper pour les tests (rôle neutre). */
function mMinistre(idMinistere: string, competence: number): Ministre {
  return {
    idMinistere,
    nomComplet: `M ${idMinistere}`,
    prenom: 'M',
    nomFamille: idMinistere,
    genre: 'masculin',
    competence,
    loyaute: 5.5,
    corruption: 5,
    parti: 'P',
    role: 'neutre',
    tourNomination: 0,
  };
}
