import { describe, expect, it } from 'vitest';
import { CAPITAL_DEPART, CAPITAL_MAX } from '../constants';
import { appliquerGainCapital, ACTION_DISCOURS_NATION, bonusLuneDeMiel, depenserCapital, gainCapitalMensuel } from '../capital';
import { construireBriefing } from '../briefing';
import { sondageMensuel } from '../sondage';
import { nextTurn } from '../simulation';
import { DISPOSITION_ECRAN, BOUTONS } from '../../ui/disposition';
import { INDICATEURS } from '../../ui/icones';
import { CLES_RAPPORT } from '../rapport';
import { etatPour } from './helpers';
import { creerGenerateur } from '../random';
import type { RapportMensuel, Statistiques } from '../types';

/** Générateur de test contrôlé : retourne une valeur fixe. */
function genFixe(valeur: number) {
  return {
    nombre: () => valeur,
    entier: (min: number, max: number) => Math.floor(min + valeur * (max - min)),
    probabilite: (p: number) => valeur < p,
  };
}

/** Construit un rapport mensuel minimal pour tester le briefing. */
function rapportDeTest(changements: Partial<RapportMensuel['changements'][number]>[]): RapportMensuel {
  return {
    date: { mois: 1, annee: 2026 },
    finances: { recettes: 0, depenses: 0, solde: 0, tauxInteret: 0, dettePourcentPib: 0, criseMarches: false },
    changements: changements.map((c) => ({
      cle: c.cle ?? 'pib',
      ancien: c.ancien ?? 100,
      nouveau: c.nouveau ?? 100,
      delta: c.delta ?? 0,
      causes: c.causes ?? [],
      ...c,
    })) as RapportMensuel['changements'],
    risques: { coupDetat: false, revolution: false, probaCoupDetat: 0, probaRevolution: 0 },
    sondage: { valeur: 50, marge: 3 },
  };
}

describe("Étape 04 — disposition de l'écran principal", () => {
  it("présente les 7 zones V4 dans l'ordre", () => {
    expect(DISPOSITION_ECRAN).toEqual([
      'barreHaut',
      'bande',
      'colonneGauche',
      'colonneDroite',
      'centre',
      'basGrosBoutons',
      'basPetitsBoutons',
    ]);
  });

  it("présente tous les boutons dans une zone", () => {
    // Disposition V4 (corrections série 2) : exactement 19 boutons. « PAR MOIS »
    // et le contrôle temps ⏸▶⏩ sont des éléments fixes de la colonne gauche,
    // hors tableau des boutons.
    expect(BOUTONS.length).toBe(19);
    // Chaque bouton a une zone valide.
    const zones = new Set(DISPOSITION_ECRAN);
    for (const b of BOUTONS) expect(zones.has(b.zone)).toBe(true);
  });

  it("expose 18 indicateurs (6 × 3 catégories)", () => {
    expect(INDICATEURS.length).toBe(18);
  });

  it("toutes les clés d'indicateurs sont dans CLES_RAPPORT", () => {
    const cles = INDICATEURS.map((ind) => ind.cle);
    for (const cle of cles) expect(CLES_RAPPORT).toContain(cle);
    expect(CLES_RAPPORT).toHaveLength(19);
  });
});

describe("Étape 04 — sondage du mois", () => {
  const stats: Statistiques = {
    ...etatPour('USA').statistiques,
    popularite: 60,
    stabilite: 70,
    tensions: 30,
  };

  it("la valeur est dans la marge autour de la popularité", () => {
    const gen = genFixe(0.5); // erreur 0 → valeur exacte
    const s = sondageMensuel(stats, gen, 'republique_presidentielle', 'réaliste', 'USA');
    expect(s.valeur).toBeCloseTo(60, 5);
    expect(s.marge).toBe(3); // USA = pays avancé
  });

  it("respecte la marge en prenant les bornes", () => {
    const gen = genFixe(1); // erreur maximale +marge
    const s = sondageMensuel(stats, gen, 'republique_presidentielle', 'réaliste', 'USA');
    expect(s.valeur).toBeCloseTo(63, 5);
    const genMin = genFixe(0); // erreur maximale -marge
    const sMin = sondageMensuel(stats, genMin, 'republique_presidentielle', 'réaliste', 'USA');
    expect(sMin.valeur).toBeCloseTo(57, 5);
  });

  it("pays avancé : marge ±3, pays faible revenu : ±8", () => {
    const gen = genFixe(0.5);
    expect(sondageMensuel(stats, gen, 'republique_presidentielle', 'réaliste', 'USA').marge).toBe(3);
    expect(sondageMensuel(stats, gen, 'republique_presidentielle', 'réaliste', 'MDG').marge).toBe(8);
  });

  it("parti unique : estimation ×1,5", () => {
    const gen = genFixe(0.5);
    const avancé = sondageMensuel(stats, gen, 'republique_presidentielle', 'réaliste', 'USA');
    const partiUnique = sondageMensuel(stats, gen, 'parti_unique', 'réaliste', 'USA');
    expect(partiUnique.marge).toBe(avancé.marge * 1.5);
  });

  it("niveau Découverte : valeur exacte (marge 0)", () => {
    const gen = genFixe(0.1);
    const s = sondageMensuel(stats, gen, 'republique_presidentielle', 'decouverte', 'USA');
    expect(s.marge).toBe(0);
    expect(s.valeur).toBeCloseTo(60, 5);
  });

  it("le générateur est reproductible à la graine", () => {
    const g1 = creerGenerateur(1234);
    const g2 = creerGenerateur(1234);
    const s1 = sondageMensuel(stats, g1, 'republique_presidentielle', 'réaliste', 'USA');
    const s2 = sondageMensuel(stats, g2, 'republique_presidentielle', 'réaliste', 'USA');
    expect(s1).toEqual(s2);
  });
});

describe("Étape 04 — capital politique", () => {
  it("le gain mensuel est entre 2 et 10 (hors lune de miel)", () => {
    const stats = { ...etatPour('USA').statistiques, popularite: 100, stabilite: 100, soutienParlement: 100 };
    expect(gainCapitalMensuel(stats)).toBeCloseTo(10, 5);
    const statsMin = { ...etatPour('USA').statistiques, popularite: 0, stabilite: 0, soutienParlement: 0 };
    expect(gainCapitalMensuel(statsMin)).toBeCloseTo(2, 5);
  });

  it("la lune de miel du capital : bonus(0) = 3, bonus(6) = 0 (point F1)", () => {
    // CAPITAL_LUNE_DE_MIEL = 3 ; décroissance sur CAPITAL_LUNE_DECROISSANCE_MOIS = 6.
    expect(bonusLuneDeMiel(0)).toBeCloseTo(3, 5);
    expect(bonusLuneDeMiel(6)).toBe(0);
  });

  it("appliquerGainCapital est borné et ajoute le gain", () => {
    const etat = etatPour('USA');
    const apres = appliquerGainCapital(etat.capitalPolitique, etat.statistiques, 'réaliste', 0);
    expect(apres).toBeGreaterThan(CAPITAL_DEPART);
    expect(apres).toBeLessThanOrEqual(CAPITAL_MAX);
    const sature = appliquerGainCapital(CAPITAL_MAX, etat.statistiques, 'réaliste', 0);
    expect(sature).toBe(CAPITAL_MAX);
  });

  it("le niveau Découverte gagne plus, Impitoyable moins", () => {
    const etat = etatPour('USA');
    const decouverte = appliquerGainCapital(0, etat.statistiques, 'decouverte', 0);
    const realiste = appliquerGainCapital(0, etat.statistiques, 'réaliste', 0);
    const impitoyable = appliquerGainCapital(0, etat.statistiques, 'impitoyable', 0);
    expect(decouverte).toBeGreaterThan(realiste);
    expect(realiste).toBeGreaterThan(impitoyable);
  });

  it("depenserCapital refuse quand le capital est insuffisant", () => {
    const etat = etatPour('USA', { capitalPolitique: 5 });
    const res = depenserCapital(etat, ACTION_DISCOURS_NATION);
    expect(res.accepte).toBe(false);
    expect(res.raison).toBe('refus_capital_insuffisant');
    expect(res.capital).toBe(5);
  });

  it("depenserCapital accepte et déduit quand les conditions sont ok", () => {
    const etat = etatPour('USA', { capitalPolitique: 50, dernierDiscoursMois: -10 });
    const res = depenserCapital(etat, ACTION_DISCOURS_NATION);
    expect(res.accepte).toBe(true);
    expect(res.capital).toBe(40);
  });

  it("depenserCapital refuse à l'intervalle non respecté", () => {
    const etat = etatPour('USA', { capitalPolitique: 50, dernierDiscoursMois: 0 });
    const res = depenserCapital(etat, ACTION_DISCOURS_NATION);
    expect(res.accepte).toBe(false);
    expect(res.raison).toBe('refus_intervalle');
  });

  it("depenserCapital refuse une action inconnue", () => {
    const etat = etatPour('USA', { capitalPolitique: 50 });
    const res = depenserCapital(etat, 'action_fantaisiste');
    expect(res.accepte).toBe(false);
    expect(res.raison).toBe('erreur_action_inconnue');
  });
});

describe("Étape 04 — briefing du chef de cabinet", () => {
  it("ne liste aucune note quand rien ne dépasse le seuil (sauf la ligne sondage)", () => {
    const rapport = rapportDeTest([{ cle: 'pib', delta: 0.1 }]);
    const lignes = construireBriefing(rapport, 'USA');
    // Seule la ligne du sondage du mois est présente (pas de note).
    expect(lignes.filter((l) => l.type !== 'sondage')).toEqual([]);
    expect(lignes.some((l) => l.type === 'sondage')).toBe(true);
  });

  it("alerte sur une popularité sous 30", () => {
    const rapport = rapportDeTest([{ cle: 'popularite', delta: -2, nouveau: 25 }]);
    const lignes = construireBriefing(rapport, 'USA');
    expect(lignes.length).toBeGreaterThanOrEqual(1);
    expect(lignes[0].alerte).toBe(true);
    expect(lignes[0].cle).toBe('popularite');
  });

  it("alerte sur une inflation très élevée", () => {
    const rapport = rapportDeTest([{ cle: 'inflation', delta: 1, nouveau: 9 }]);
    const lignes = construireBriefing(rapport, 'USA');
    expect(lignes.some((l) => l.cle === 'inflation' && l.alerte)).toBe(true);
  });

  it("les alertes passent avant les notes et tri par importance", () => {
    const rapport = rapportDeTest([
      { cle: 'pib', delta: 1.5 },
      { cle: 'popularite', delta: -1, nouveau: 20 },
      { cle: 'chomage', delta: -0.8 },
    ]);
    const lignes = construireBriefing(rapport, 'USA');
    expect(lignes[0].cle).toBe('popularite'); // alerte en premier
    expect(lignes[0].alerte).toBe(true);
    // ensuite les notes par |delta| décroissant
    expect(lignes[1].cle).toBe('pib');
    expect(lignes[2].cle).toBe('chomage');
  });
});

describe("Étape 04 — rapport mensuel", () => {
  it("le rapport contient un sondage et des changements", () => {
    const etat = etatPour('USA');
    expect(etat.capitalPolitique).toBe(CAPITAL_DEPART);
    const { rapport } = nextTurn(etat);
    expect(rapport.sondage).toBeDefined();
    expect(rapport.sondage.valeur).toBeGreaterThanOrEqual(0);
    expect(rapport.sondage.valeur).toBeLessThanOrEqual(100);
    expect(rapport.changements.length).toBeGreaterThan(0);
  });

  it("le rapport est reproductible à la graine", () => {
    const etat = etatPour('USA');
    const { rapport: r1, etat: e1 } = nextTurn(etat);
    const { rapport: r2, etat: e2 } = nextTurn(etat);
    expect(r1.sondage).toEqual(r2.sondage);
    expect(e1.capitalPolitique).toBe(e2.capitalPolitique);
  });
});
