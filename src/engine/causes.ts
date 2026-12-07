/**
 * Registre des causes du rapport « pourquoi » (étape 04, point 4).
 * Chaque mécanisme du moteur qui fait bouger une statistique enregistre sa
 * part : { statistique, cause, valeur }. La somme des causes d'une statistique
 * doit égaler sa variation totale du mois (règle d'or : le joueur comprend
 * POURQUOI quelque chose s'est passé).
 *
 * Module pur TypeScript : aucun import React, testable seul.
 * La collecte est PASSIVE : elle n'a aucun effet sur les calculs (non-régression,
 * règle 21 b — même graine → mêmes statistiques).
 */

/** Une cause enregistrée pour une statistique, pendant un mois. */
export interface CauseStat {
  /** Clé de la statistique (ex. « popularite », « dette »). */
  statistique: string;
  /** Identifiant de la cause (clé i18n, ex. « usure_pouvoir »). */
  cause: string;
  /** Valeur de la contribution, dans l'unité de la statistique. */
  valeur: number;
}

/**
 * Collecteur de causes pour un mois de simulation.
 * Les mécanismes du moteur l'alimentent ; `causesPour` renvoie les causes d'une
 * statistique, triées par valeur absolue décroissante.
 */
export class RegistreCauses {
  private entrees: CauseStat[] = [];

  /** Enregistre une cause. Les valeurs négatives sont acceptées (baisse). */
  ajouter(statistique: string, cause: string, valeur: number): void {
    if (!Number.isFinite(valeur) || valeur === 0) return;
    this.entrees.push({ statistique, cause, valeur });
  }

  /** Toutes les causes enregistrées (copie). */
  toutes(): CauseStat[] {
    return [...this.entrees];
  }

  /** Causes d'une statistique, triées par valeur absolue décroissante. */
  causesPour(statistique: string): CauseStat[] {
    return this.entrees
      .filter((e) => e.statistique === statistique)
      .sort((a, b) => Math.abs(b.valeur) - Math.abs(a.valeur));
  }

  /** Somme des causes d'une statistique (doit égaler la variation du mois). */
  sommePour(statistique: string): number {
    return this.causesPour(statistique).reduce((acc, e) => acc + e.valeur, 0);
  }
}

/** Cause « retour vers la normale » : la convergence vers la cible et les
 *  limitations (variation limitée, bornes) qui n'apportent pas un effet nommé.
 *  Ce n'est pas une cause inventée : c'est le mécanisme de convergence du
 *  moteur (règle d'or « pourquoi »). */
export const CAUSE_RETOUR_NORMALE = 'retour_normale';

/**
 * Enregistre les causes nommées d'une statistique à convergence, puis le reste
 * (différence entre la variation appliquée et la somme des causes nommées)
 * sous la cause « retour vers la normale ». La somme des causes enregistrées
 * est EXACTEMENT la variation appliquée : pas de trou, pas de cause inventée.
 *
 * @param registre     collecteur du mois
 * @param statistique  clé de la statistique
 * @param variationAppliquee  nouveau − ancien (après limitation/borne)
 * @param causes        causes nommées { identifiant, valeur } (contributions)
 */
export function enregistrerConvergence(
  registre: RegistreCauses,
  statistique: string,
  variationAppliquee: number,
  causes: { cause: string; valeur: number }[],
): void {
  let somme = 0;
  for (const { cause, valeur } of causes) {
    registre.ajouter(statistique, cause, valeur);
    somme += valeur;
  }
  const reste = variationAppliquee - somme;
  registre.ajouter(statistique, CAUSE_RETOUR_NORMALE, reste);
}
