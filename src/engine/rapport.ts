/**
 * Rapport « pourquoi » (étape 04, point 4).
 * Rassemble les clés de statistiques du rapport mensuel et les métadonnées
 * d'affichage (icône, étiquette i18n, catégorie). Le registre d'indicateurs
 * (`icones.ts`) reste la source des métadonnées ; ce module expose le
 * jeu de clés valides pour le rapport et le briefing.
 *
 * Module pur TypeScript : pas d'import React, testable seul.
 */

import { INDICATEURS, metaIndicateur } from '../ui/icones';
import type { CauseStat } from './causes';

/** Clés valides du rapport mensuel (19 statistiques). */
export const CLES_RAPPORT: readonly string[] = [
  ...INDICATEURS.map((ind) => ind.cle),
  'puissanceMilitaire',
];

/** Retrouve les métadonnées d'un indicateur par sa clé (réexport). */
export { metaIndicateur };

/**
 * Affiche une cause en français (réexport pour le formatage de l'interface).
 * Le vrai texte traduit est dans le registre i18n (`causes.<cause>`).
 */
export function étiquetteCause(cause: CauseStat): string {
  return cause.cause;
}
