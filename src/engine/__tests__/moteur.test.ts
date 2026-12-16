import { describe, expect, it } from 'vitest';
import { PAYS, paysParId } from '../../data/countries';
import { TRAJECTOIRES_FMI } from '../../data/recherche_economique';
import { profilPaysParId } from '../../data/profils';
import { recettesMensuelles, recettesPourcentPib, tauxInteretMarche } from '../economy';
import { TRANSMISSION_INFLATION } from '../constants';
import { risquesRenversement } from '../politics';
import { nextTurn, statistiquesInitiales, initialiserPartie } from '../simulation';
import { etatPour } from './helpers';

describe('Formules économiques (cahier des charges, 2.3)', () => {
  it('calcule les recettes mensuelles : PIB × recettes ÷ 100 ÷ 12', () => {
    expect(recettesMensuelles(100, 18)).toBeCloseTo(1.5, 3); // 100 × 18 % ÷ 12
    expect(recettesMensuelles(200, 30)).toBeCloseTo(5, 3);
  });

  it('baisse toujours les recettes quand les impôts baissent (problème 2)', () => {
    // Part de départ 18 % : une baisse d'impôts réduit les recettes, même
    // avec une efficacité parfaite.
    expect(recettesPourcentPib(18, -5, 1)).toBeLessThan(18);
    expect(recettesPourcentPib(18, -5, 1)).toBeCloseTo(13, 3);
  });

  it("lève un plafond progressif sur les hausses d'impôts seulement", () => {
    // Audit 03C, défaut 3 : plafond = recettes de départ + 10 points (marge),
    // jamais en dessous du départ ; rendement décroissant.
    const h1 = recettesPourcentPib(18, 5, 1);
    const h2 = recettesPourcentPib(18, 10, 1);
    expect(h2).toBeGreaterThan(h1);
    expect(h1).toBeLessThan(23); // moins que 18 + 5
    expect(h1 - 18).toBeGreaterThan(h2 - h1); // les 5 premiers points rapportent plus que les 5 suivants
    expect(h2).toBeLessThan(28); // sous le plafond 18 + 10
    expect(recettesPourcentPib(18, 100, 1)).toBeLessThanOrEqual(28);
    // Baisse : pas de plancher, la baisse est linéaire.
    expect(recettesPourcentPib(18, -10, 1)).toBeCloseTo(8, 3);
  });

  it("l'efficacité réduit l'effet des variations (informel, corruption)", () => {
    const eff1 = recettesPourcentPib(18, 5, 1);
    const eff0 = recettesPourcentPib(18, 5, 0);
    expect(eff1).toBeGreaterThan(eff0);
    expect(eff0).toBeCloseTo(18, 3);
  });

  it('augmente le taux d’intérêt quand la dette dépasse la tolérance des marchés', () => {
    // Taux de départ 0, exces de départ 0 et inflation 0 pour isoler la composante « risque ».
    expect(tauxInteretMarche(0, 0, 50, 90, 0, 0)).toBeCloseTo(0, 2);
    expect(tauxInteretMarche(0, 0, 120, 90, 0, 0)).toBeGreaterThan(tauxInteretMarche(0, 0, 50, 90, 0, 0));
    expect(tauxInteretMarche(0, 0, 150, 90, 0, 0)).toBeCloseTo(4, 2); // plafond de risque atteint
    expect(tauxInteretMarche(0, 0, 255, 90, 0, 0)).toBeLessThanOrEqual(4);
    // Le Japon (tolérance 260) garde un taux de risque bas même avec une dette énorme.
    expect(tauxInteretMarche(0, 0, 250, 260, 0, 0)).toBeCloseTo(0, 2);
    // L'Argentine (tolérance 10) paie très cher très vite en risque.
    expect(tauxInteretMarche(0, 0, 70, 10, 0, 0)).toBeCloseTo(4, 2);
  });

  it("inclut l'inflation dans le taux d'intérêt nominal (étape 03C, point 2)", () => {
    // Le taux du marché = taux implicite de départ + écart d'inflation depuis
    // le départ (partiellement, via TRANSMISSION_INFLATION) : une inflation
    // forte fait monter le coût nominal de la dette (empêche la dette de fondre).
    const base = tauxInteretMarche(2, 0, 50, 90, 0, 0);
    expect(tauxInteretMarche(2, 0, 50, 90, 10, 0)).toBeCloseTo(base + TRANSMISSION_INFLATION * 10, 2);
    // Un pays à forte inflation paie un taux nominal beaucoup plus élevé.
    expect(tauxInteretMarche(8, 0, 70, 10, 25, 0)).toBeGreaterThan(tauxInteretMarche(8, 0, 70, 10, 5, 0));
  });

  it('fait baisser la popularité quand les impôts montent', () => {
    const fiscale = etatPour('USA').politiqueFiscale;
    const etatImpotsBas = etatPour('USA', {
      politiqueFiscale: { ...fiscale, tauxImpots: 20 },
    });
    const etatImpotsHauts = etatPour('USA', {
      politiqueFiscale: { ...fiscale, tauxImpots: 36 },
    });

    let apresImpotsBas = etatImpotsBas;
    let apresImpotsHauts = etatImpotsHauts;
    for (let i = 0; i < 8; i++) {
      apresImpotsBas = nextTurn(apresImpotsBas).etat;
      apresImpotsHauts = nextTurn(apresImpotsHauts).etat;
    }

    expect(apresImpotsHauts.statistiques.popularite).toBeLessThan(
      apresImpotsBas.statistiques.popularite,
    );
  });

  it('affiche un taux d’intérêt plus élevé dans le rapport quand la dette dépasse 90 % du PIB', () => {
    const madagascar = etatPour('MDG');
    const endette = etatPour('MDG', {
      statistiques: { ...statistiquesInitiales(madagascar.pays), dette: madagascar.statistiques.pib * 1.2 },
    });

    const rapportNormal = nextTurn(madagascar).rapport;
    const rapportEndette = nextTurn(endette).rapport;

    expect(rapportEndette.finances.tauxInteret).toBeGreaterThan(rapportNormal.finances.tauxInteret);
  });
});

describe('Risques de renversement (cahier des charges, 2.3)', () => {
  it('signale un coup d’État quand le soutien de l’armée et la stabilité sont très bas', () => {
    const etat = etatPour('MDG', {
      statistiques: { ...statistiquesInitiales(paysParId('MDG')!), soutienArmee: 10, stabilite: 10 },
    });
    const risques = risquesRenversement(etat.statistiques, etat.difficulte, 80);
    expect(risques.coupDetat).toBe(true);
    expect(risques.probaCoupDetat).toBeGreaterThan(0);
  });

  it('signale une révolution quand la popularité et la stabilité sont très basses', () => {
    const etat = etatPour('MDG', {
      statistiques: { ...statistiquesInitiales(paysParId('MDG')!), popularite: 5, stabilite: 10 },
    });
    const risques = risquesRenversement(etat.statistiques, etat.difficulte, 80);
    expect(risques.revolution).toBe(true);
    expect(risques.probaRevolution).toBeGreaterThan(0);
  });

  it('ne signale aucun risque dans un pays sain', () => {
    const risques = risquesRenversement(etatPour('DEU').statistiques, 'normal', 2);
    expect(risques.coupDetat).toBe(false);
    expect(risques.revolution).toBe(false);
    expect(risques.probaCoupDetat).toBe(0);
    expect(risques.probaRevolution).toBe(0);
  });
});

describe('Déterminisme (générateur avec seed)', () => {
  it('donne exactement le même résultat avec la même seed', () => {
    const etat1 = etatPour('MDG');
    const etat2 = etatPour('MDG');

    let parcours1 = etat1;
    let parcours2 = etat2;
    for (let i = 0; i < 24; i++) {
      parcours1 = nextTurn(parcours1).etat;
      parcours2 = nextTurn(parcours2).etat;
    }

    expect(JSON.stringify(parcours1)).toBe(JSON.stringify(parcours2));
  });

  it('donne des résultats différents avec des seeds différentes', () => {
    const etat1 = etatPour('MDG', { seed: 42 });
    const etat2 = etatPour('MDG', { seed: 9999 });

    let parcours1 = etat1;
    let parcours2 = etat2;
    for (let i = 0; i < 24; i++) {
      parcours1 = nextTurn(parcours1).etat;
      parcours2 = nextTurn(parcours2).etat;
    }

    expect(JSON.stringify(parcours1.statistiques)).not.toBe(JSON.stringify(parcours2.statistiques));
  });
});

describe('Difficultés et variations', () => {
  it('fait baisser la popularité plus vite en difficulté qu’en facilité', () => {
    const etatFacile = etatPour('MDG', { difficulte: 'facile' });
    const etatDifficile = etatPour('MDG', { difficulte: 'difficile' });

    let parcoursFacile = etatFacile;
    let parcoursDifficile = etatDifficile;
    for (let i = 0; i < 24; i++) {
      parcoursFacile = nextTurn(parcoursFacile).etat;
      parcoursDifficile = nextTurn(parcoursDifficile).etat;
    }

    expect(parcoursDifficile.statistiques.popularite).toBeLessThan(parcoursFacile.statistiques.popularite);
  });

  it('limite les variations mensuelles (jamais de saut brutal)', () => {
    let etat = etatPour('MDG');
    for (let i = 0; i < 60; i++) {
      const avant = etat.statistiques;
      const resultat = nextTurn(etat);
      const apres = resultat.etat.statistiques;

      // Une promesse échue peut ajouter son effet ponctuel de −4 au mouvement politique mensuel.
      expect(Math.abs(apres.popularite - avant.popularite)).toBeLessThanOrEqual(4.51);
      expect(Math.abs(apres.stabilite - avant.stabilite)).toBeLessThanOrEqual(3.01);
      expect(Math.abs(apres.inflation - avant.inflation)).toBeLessThanOrEqual(4.01);
      expect(Math.abs(apres.croissance - avant.croissance)).toBeLessThanOrEqual(0.51);
      expect(Math.abs(apres.chomage - avant.chomage)).toBeLessThanOrEqual(0.31);
      expect(Math.abs(apres.sante - avant.sante)).toBeLessThanOrEqual(0.31);

      etat = resultat.etat;
    }
  });

  it('fait évoluer la population doucement et réalistement', () => {
    let etat = etatPour('MDG');
    const populationInitiale = etat.statistiques.population;

    for (let i = 0; i < 120; i++) {
      const avant = etat.statistiques.population;
      etat = nextTurn(etat).etat;
      const apres = etat.statistiques.population;
      // Moins de 0,5 % de variation par mois.
      expect(Math.abs(apres - avant) / avant).toBeLessThanOrEqual(0.005);
    }

    // Entre −10 % et +50 % en 10 ans : jamais d'explosion ni d'effondrement.
    const ratio = etat.statistiques.population / populationInitiale;
    expect(ratio).toBeGreaterThanOrEqual(0.9);
    expect(ratio).toBeLessThanOrEqual(1.5);
  });
});

describe('Cycle de jeu', () => {
  it('avance la date d’un mois à chaque tour', () => {
    let etat = etatPour('FRA');
    expect(etat.date).toEqual({ mois: 1, annee: 2026 });

    for (let i = 0; i < 14; i++) etat = nextTurn(etat).etat;

    expect(etat.date).toEqual({ mois: 3, annee: 2027 });
    expect(etat.tour).toBe(14);
  });

  it('produit un rapport mensuel complet et exploitable', () => {
    const { rapport } = nextTurn(etatPour('MDG'));

    expect(rapport.finances.recettes).toBeGreaterThan(0);
    expect(rapport.finances.depenses).toBeGreaterThan(0);
    // Dette en % du PIB NOMINAL (étape 03C) : proche de la dette de départ
    // (50 % du PIB réel), légèrement abaissée par l'inflation du mois.
    expect(rapport.finances.dettePourcentPib).toBeGreaterThan(40);
    expect(rapport.finances.dettePourcentPib).toBeLessThan(52);
    expect(rapport.changements.map((c) => c.cle)).toContain('pib');
    expect(rapport.changements.map((c) => c.cle)).toContain('popularite');
    expect(rapport.risques.coupDetat).toBe(false);
    expect(rapport.risques.revolution).toBe(false);
  });

  it('initialise des statistiques réalistes pour les 15 pays', () => {
    for (const pays of PAYS) {
      const stats = statistiquesInitiales(pays);
      expect(stats.population).toBe(pays.population);
      expect(stats.pib).toBe(pays.pib_milliards);
      expect(stats.corruption).toBe(pays.corruption);
      // Inflation de départ : trajectoire FMI WEO 2026 (problème 0bis).
      expect(stats.inflation).toBe(TRAJECTOIRES_FMI[pays.id]?.inflation['2026'] ?? pays.inflation);
      expect(stats.chomage).toBe(pays.chomage);
      // Croissance de départ : trajectoire FMI WEO 2026 (problème 0bis).
      expect(stats.croissance).toBe(TRAJECTOIRES_FMI[pays.id]?.croissance['2026'] ?? pays.croissance);
      expect(stats.puissanceMilitaire).toBe(pays.puissance_militaire);
      // Dette de départ = dette_pourcent_pib du pays.
      expect((stats.dette / stats.pib) * 100).toBeCloseTo(pays.dette_pourcent_pib, 0);
      for (const [cle, valeur] of Object.entries(stats)) {
        expect(Number.isFinite(valeur), `${pays.id}.${cle}`).toBe(true);
      }
    }
  });

  it('initialise des repères propres à chaque pays (identité)', () => {
    for (const pays of PAYS) {
      const { statistiques, politiqueFiscale, reperes } = initialiserPartie(pays);
      // Le chômage structurel vient du profil du pays (profils_pays.json) :
      // c'est l'ancre vers laquelle l'économie revient d'elle-même.
      const structurel = profilPaysParId(pays.id)?.economie_structurelle.chomage_structurel;
      expect(reperes.chomage).toBe(structurel ?? pays.chomage);
      // Croissance potentielle : valeur 2030 de la trajectoire FMI WEO
      // (problème 0bis, règle 20) — la trajectoire annuelle est l'ancre.
      if (TRAJECTOIRES_FMI[pays.id]) {
        expect(reperes.croissancePotentielle).toBe(TRAJECTOIRES_FMI[pays.id]!.croissance['2030']);
      } else if (pays.croissance_potentielle !== undefined) {
        expect(reperes.croissancePotentielle).toBe(pays.croissance_potentielle);
      }
      expect(reperes.croissancePotentielle).toBeGreaterThan(0);
      // Les repères reprennent la situation de départ du pays.
      expect(reperes.tauxImpots).toBe(politiqueFiscale.tauxImpots);
      expect(reperes.depensesPubliques).toBe(politiqueFiscale.depensesPubliquesPourcentPib);
      expect(reperes.dettePourcent).toBe(pays.dette_pourcent_pib);
      expect(reperes.corruption).toBe(pays.corruption);
      expect(reperes.stabilite).toBe(statistiques.stabilite);
      expect(reperes.soutienArmee).toBe(statistiques.soutienArmee);
    }
  });
});
