/**
 * Briefing du chef de cabinet (étape 04, point 3).
 * À chaque mois, le chef de cabinet résume ce qui a bougé. Un point n'est
 * affiché que si sa variation dépasse le seuil (BRIEFING_SEUIL_CHANGEMENT),
 * pour que le briefing reste bref quand rien ne bouge. Les alertes sont
 * détachées (popularité basse, inflation hors trajectoire).
 *
 * Module pur TypeScript : pas d'import React, testable seul.
 */

import {
  BRIEFING_ALERTES_INFLATION_ECART,
  BRIEFING_ALERTES_POPULARITE,
  BRIEFING_SEUIL_CHANGEMENT,
} from './constants';
import { CLES_RAPPORT, metaIndicateur } from './rapport';
import type { RapportMensuel } from './types';

/** Une ligne du briefing. */
export interface LigneBriefing {
  /** Statistique concernée (clé CLES_RAPPORT). */
  cle: string;
  /** Variation du mois (arrondie à 2 décimales). */
  delta: number;
  /** true si c'est une alerte (prioritaire), false si c'est une note. */
  alerte: boolean;
}

/**
 * Construit la liste des lignes du briefing à partir du rapport mensuel.
 * Les alertes sont mises en premier, puis les changements significatifs
 * (hors seuil) dans l'ordre d'importance (|delta| décroissant).
 */
export function construireBriefing(rapport: RapportMensuel): LigneBriefing[] {
  const lignes: LigneBriefing[] = [];

  // 1. Alertes.
  // Popularité sous le seuil d'alerte.
  if (rapport.finances === undefined) {
    // Sans risque : le rapport fournit les changements.
  }
  const popChangement = rapport.changements.find((c) => c.cle === 'popularite');
  if (popChangement && popChangement.nouveau < BRIEFING_ALERTES_POPULARITE) {
    lignes.push({ cle: 'popularite', delta: popChangement.delta, alerte: true });
  }
  // Inflation hors trajectoire : on ne peut comparer qu'avec la référence du
  // rapport (le rapport ne contient pas la trajectoire FMI ; on alerte sur
  // un inflation absolue élevée à défaut de référence, via le seuil d'écart).
  // (La trajectoire est un repère interne ; l'alerte porte sur un inflation
  // très élevée : inflation > seuil d'écart, car la trajectoire n'est pas
  // dans le rapport. Voir BRIEFING_ALERTES_INFLATION_ECART.)
  const infChangement = rapport.changements.find((c) => c.cle === 'inflation');
  if (infChangement && infChangement.nouveau > BRIEFING_ALERTES_INFLATION_ECART) {
    lignes.push({ cle: 'inflation', delta: infChangement.delta, alerte: true });
  }

  // 2. Changements significatifs (hors alertes déjà listées).
  for (const changement of rapport.changements) {
    if (changement.cle === 'popularite' || changement.cle === 'inflation') continue;
    if (Math.abs(changement.delta) < BRIEFING_SEUIL_CHANGEMENT) continue;
    // Ne garde que les clés connues du registre.
    if (!CLES_RAPPORT.includes(changement.cle)) continue;
    lignes.push({ cle: changement.cle, delta: changement.delta, alerte: false });
  }

  // Tri : alertes en premier, puis |delta| décroissant.
  lignes.sort((a, b) => {
    if (a.alerte !== b.alerte) return a.alerte ? -1 : 1;
    return Math.abs(b.delta) - Math.abs(a.delta);
  });
  return lignes;
}

/** Retrouve l'étiquette i18n d'une ligne (via le registre d'icônes). */
export function étiquetteBriefing(cle: string): string | undefined {
  return metaIndicateur(cle)?.étiquette;
}
