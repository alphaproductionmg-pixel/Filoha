/**
 * Briefing du chef de cabinet (étape 04, point 3).
 * À chaque mois, le chef de cabinet résume ce qui a bougé. Un point n'est
 * affiché que si sa variation dépasse le seuil de sa statistique (SEUIL_BRIEFING,
 * CHOIX DE JEU, avec la bonne unité), pour que le briefing reste bref quand
 * rien ne bouge. Les alertes sont détachées :
 * - popularité sous 30 ;
 * - inflation au-delà de la trajectoire FMI de l'année + 5 points ;
 * - Trésor sous 1 mois de dépenses ;
 * - risque de coup d'État ou de révolution (rapport.risques) ;
 * - crise des marchés en cours.
 * Chaque changement porte sa cause principale (le mécanisme de plus grande
 * valeur) pour que le chef de cabinet explique POURQUOI.
 *
 * Module pur TypeScript : pas d'import React, testable seul.
 */

import {
  BRIEFING_ALERTES_INFLATION_ECART,
  BRIEFING_ALERTES_POPULARITE,
  BRIEFING_ALERTES_TRESOR_MOIS,
  SEUIL_BRIEFING,
} from './constants';
import { interpolerTrajectoire } from './economy';
import { TRAJECTOIRES_FMI } from '../data/recherche_economique';
import { CLES_RAPPORT, metaIndicateur } from './rapport';
import type { RapportMensuel } from './types';

/** Type d'une ligne du briefing. */
export type TypeLigne = 'alerte' | 'note' | 'sondage';

/** Une ligne du briefing. */
export interface LigneBriefing {
  /** Statistique concernée (clé CLES_RAPPORT) ou identifiant spécial
   *  (« sondage », « coup_detat », « revolution », « crise_marches »). */
  cle: string;
  /** Variation du mois (arrondie à 2 décimales). Pour le sondage : sa valeur. */
  delta: number;
  /** true si c'est une alerte (prioritaire), false si c'est une note. */
  alerte: boolean;
  /** Type de ligne (alerte / note / sondage). */
  type: TypeLigne;
  /** Clé i18n de l'étiquette de la ligne. */
  libelle: string;
  /** Identifiant de la cause principale (mécanisme de plus grande valeur),
   *  ou null si aucune / pour les alertes système. */
  causePrincipale: string | null;
}

/** Seuil applicable à une statistique (absolu, ou relatif pour pib/tresor/pop). */
function seuilPour(cle: string, nouveau: number): number {
  const seuil = SEUIL_BRIEFING[cle] ?? 0.3;
  // Montants monétaires et population : seuil RELATIF (fraction de la valeur).
  if (cle === 'pib' || cle === 'tresor' || cle === 'population') {
    return seuil * Math.abs(nouveau);
  }
  return seuil;
}

/**
 * Construit la liste des lignes du briefing à partir du rapport mensuel et du
 * pays (pour la trajectoire FMI de l'inflation). Les alertes sont mises en
 * premier, puis les changements significatifs dans l'ordre d'importance
 * (|delta| décroissant). La ligne du sondage du mois est ajoutée.
 */
export function construireBriefing(rapport: RapportMensuel, paysId: string): LigneBriefing[] {
  const lignes: LigneBriefing[] = [];

  // --- Alertes ---------------------------------------------------------

  // Popularité sous le seuil d'alerte.
  const popChangement = rapport.changements.find((c) => c.cle === 'popularite');
  if (popChangement && popChangement.nouveau < BRIEFING_ALERTES_POPULARITE) {
    lignes.push({
      cle: 'popularite',
      delta: popChangement.delta,
      alerte: true,
      type: 'alerte',
      libelle: metaIndicateur('popularite')?.étiquette ?? 'indicateurs.popularite',
      causePrincipale: causePrincipale(popChangement),
    });
  }

  // Inflation au-delà de la trajectoire FMI de l'année + 5 points.
  const infChangement = rapport.changements.find((c) => c.cle === 'inflation');
  const traj = TRAJECTOIRES_FMI[paysId];
  if (infChangement && traj) {
    const trajInflation = interpolerTrajectoire(traj.inflation, rapport.date.annee);
    if (infChangement.nouveau > trajInflation + BRIEFING_ALERTES_INFLATION_ECART) {
      lignes.push({
        cle: 'inflation',
        delta: infChangement.delta,
        alerte: true,
        type: 'alerte',
        libelle: metaIndicateur('inflation')?.étiquette ?? 'indicateurs.inflation',
        causePrincipale: causePrincipale(infChangement),
      });
    }
  }

  // Trésor sous 1 mois de dépenses.
  const tresorChangement = rapport.changements.find((c) => c.cle === 'tresor');
  if (
    tresorChangement &&
    rapport.finances.depenses > 0 &&
    tresorChangement.nouveau < rapport.finances.depenses * BRIEFING_ALERTES_TRESOR_MOIS
  ) {
    lignes.push({
      cle: 'tresor',
      delta: tresorChangement.delta,
      alerte: true,
      type: 'alerte',
      libelle: metaIndicateur('tresor')?.étiquette ?? 'indicateurs.tresor',
      causePrincipale: causePrincipale(tresorChangement),
    });
  }

  // Risque de coup d'État / révolution.
  if (rapport.risques.coupDetat) {
    lignes.push({
      cle: 'coup_detat',
      delta: 0,
      alerte: true,
      type: 'alerte',
      libelle: 'briefing.alerte_coup_detat',
      causePrincipale: null,
    });
  }
  if (rapport.risques.revolution) {
    lignes.push({
      cle: 'revolution',
      delta: 0,
      alerte: true,
      type: 'alerte',
      libelle: 'briefing.alerte_revolution',
      causePrincipale: null,
    });
  }

  // Crise des marchés en cours.
  if (rapport.finances.criseMarches) {
    lignes.push({
      cle: 'crise_marches',
      delta: 0,
      alerte: true,
      type: 'alerte',
      libelle: 'briefing.alerte_crise_marches',
      causePrincipale: null,
    });
  }

  // --- Changements significatifs (notes) --------------------------------

  if (rapport.budgetEnVigueur) {
    lignes.push({
      cle: 'budget_en_vigueur',
      delta: 0,
      alerte: false,
      type: 'note',
      libelle: 'budget.en_vigueur',
      causePrincipale: null,
    });
  }

  for (const changement of rapport.changements) {
    if (changement.cle === 'popularite' || changement.cle === 'inflation' || changement.cle === 'tresor') {
      // Déjà listés en alerte (si le cas se présente).
      continue;
    }
    if (Math.abs(changement.delta) < seuilPour(changement.cle, changement.nouveau)) continue;
    if (!CLES_RAPPORT.includes(changement.cle) && !['santeDirigeant', 'stress', 'capitalPolitique'].includes(changement.cle)) continue;
    lignes.push({
      cle: changement.cle,
      delta: changement.delta,
      alerte: false,
      type: 'note',
      libelle: metaIndicateur(changement.cle)?.étiquette ?? `indicateurs.${changement.cle}`,
      causePrincipale: causePrincipale(changement),
    });
  }

  // --- Ligne du sondage du mois ----------------------------------------

  lignes.push({
    cle: 'sondage',
    delta: rapport.sondage.valeur,
    alerte: false,
    type: 'sondage',
    libelle: 'briefing.sondage',
    causePrincipale: null,
  });

  // Tri : alertes en premier, puis |delta| décroissant (le sondage en fin).
  lignes.sort((a, b) => {
    if (a.type === 'note' && b.type === 'note' && a.cle !== b.cle) {
      if (a.cle === 'budget_en_vigueur') return -1;
      if (b.cle === 'budget_en_vigueur') return 1;
    }
    if (a.type !== b.type) {
      if (a.type === 'alerte') return -1;
      if (b.type === 'alerte') return 1;
      if (a.type === 'note') return -1; // notes avant sondage
      return 1;
    }
    return Math.abs(b.delta) - Math.abs(a.delta);
  });
  return lignes;
}

/** Cause principale d'un changement : la cause de plus grande valeur absolue. */
function causePrincipale(changement: { causes: { cause: string; valeur: number }[] }): string | null {
  if (!changement.causes || changement.causes.length === 0) return null;
  return changement.causes[0].cause;
}

/** Retrouve l'étiquette i18n d'une ligne (via le registre d'icônes). */
export function étiquetteBriefing(cle: string): string | undefined {
  return metaIndicateur(cle)?.étiquette;
}
