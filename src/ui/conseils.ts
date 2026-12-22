/**
 * « À faire ce mois-ci » (étape 09B §7C) — fonction pure.
 * Décide, à partir de l'état de la partie, les conseils à afficher ce mois-ci
 * (3 au maximum, dans l'ordre de priorité de CONSEILS_DU_MOIS).
 * Module pur : pas d'import React, testable seul (règle AGENTS.md).
 */

import type { GameState, RapportMensuel } from '../engine/types';
import { CONSEILS_DU_MOIS, type TexteAide } from '../data/aide';

/** Un conseil à afficher. */
export interface Conseil {
  id: string;
  /** Panneau ouvert au toucher (ou null si aucun). */
  ouvre: string | null;
  /** Texte FR/EN. */
  texte: TexteAide;
}

/**
 * Conseils du mois courant. Conditions (7), dans l'ordre de priorité :
 * 1. Un dossier / événement attend une décision → dossier_en_attente.
 * 2. Le Trésor est négatif → tresor_negatif.
 * 3. Le budget de l'année n'est pas encore validé → budget_annee.
 * 4. Les tensions sont hautes (≥ 60) → tensions_hautes.
 * 5. La popularité est basse (< 40) → popularite_basse.
 * 6. Le capital politique est presque plein (≥ 80) → capital_plein.
 * 7. Sinon tout va bien → tout_va_bien.
 * Maximum 3 conseils affichés.
 */
export function conseilsDuMois(
  etat: GameState,
  rapport: RapportMensuel | null,
): Conseil[] {
  void rapport; // le rapport est réservé pour les conditions futures.
  const conseils: Conseil[] = [];

  // 1. Dossier / événement en attente de décision.
  const evenementEnAttente = (etat.evenements?.enCours ?? []).some((e) => e.choix === null);
  if (evenementEnAttente) {
    conseils.push(CONSEILS_DU_MOIS[0]);
  }

  // 2. Trésor négatif.
  if (etat.statistiques.tresor < 0) {
    conseils.push(CONSEILS_DU_MOIS[1]);
  }

  // 3. Budget de l'année non validé.
  if (!budgetValide(etat)) {
    conseils.push(CONSEILS_DU_MOIS[2]);
  }

  // 4. Tensions hautes (≥ 60).
  if (etat.statistiques.tensions >= 60) {
    conseils.push(CONSEILS_DU_MOIS[3]);
  }

  // 5. Popularité basse (< 40).
  if (etat.statistiques.popularite < 40) {
    conseils.push(CONSEILS_DU_MOIS[4]);
  }

  // 6. Capital politique presque plein (≥ 80).
  if (etat.capitalPolitique >= 80) {
    conseils.push(CONSEILS_DU_MOIS[5]);
  }

  // 7. Sinon tout va bien.
  if (conseils.length === 0) {
    conseils.push(CONSEILS_DU_MOIS[6]);
  }

  // Maximum 3 conseils.
  return conseils.slice(0, 3);
}

/** Le budget de l'année est validé quand une variation a été appliquée. */
function budgetValide(etat: GameState): boolean {
  const budget = etat.budget;
  const variations = [
    ...Object.values(budget.variationsImpots ?? {}),
    ...Object.values(budget.variationsPostes ?? {}),
  ];
  return variations.some((v) => v !== 0);
}
