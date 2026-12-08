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
 *
 * CORRECTIONS ÉTAPE 04 (point 4c) : aucune cause n'est inventée pour « boucher
 * le trou ». Chaque cause est calculée à partir de SA formule :
 * - `enregistrerCauses` : les causes sont des contributions EXACTES (caisses,
 *   PIB, croissance…) : leur somme est la variation, sans reste.
 * - `enregistrerConvergence` : pour une statistique à convergence
 *   (nouvelle = ancienne + vitesse × (cible − ancienne)) :
 *   * « Retour à la normale » = vitesse × (cible de base − ancienne), calculé
 *     explicitement (pas une différence de reste) ;
 *   * chaque composante de la cible donne une cause = vitesse × composante ;
 *   * si la variation est limitée par un plafond / une borne, la cause
 *     « Limite de variation » porte la valeur que la limite a OMIS
 *     (variation appliquée − somme des causes calculées), mécanisme réel du
 *     moteur. La somme des causes reste exactement la variation appliquée.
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

/** Cause « retour vers la normale » : convergence vers la cible de base. */
export const CAUSE_RETOUR_NORMALE = 'retour_normale';

/** Cause « limite de variation » : la part de la variation que le plafond ou la
 * borne mensuelle a OMIS (mécanisme réel du moteur, pas un reste inventé).
 * Elle n'est enregistrée QUE si la limite a vraiment joué (|mouvement brut| >
 * limite, ou valeur bloquée par une borne min/max) — sinon elle serait un
 * reste déguisé (corrections série 2, point E). */
export const CAUSE_LIMITE = 'limite_variation';

/** Cause « bruit » : l'aléa mensuel de la convergence (vrai mécanisme, point E). */
export const CAUSE_BRUIT = 'bruit';

/**
 * Enregistre des causes qui sont des contributions EXACTES : leur somme est
 * la variation de la statistique (cas des caisses, du PIB, de la croissance…).
 * Aucune cause « reste » n'est ajoutée (point 4c : pas de trou, pas de reste).
 *
 * @param registre  collecteur du mois
 * @param statistique  clé de la statistique
 * @param causes  contributions nommées { identifiant, valeur }
 */
export function enregistrerCauses(
  registre: RegistreCauses,
  statistique: string,
  causes: { cause: string; valeur: number }[],
): void {
  for (const { cause, valeur } of causes) {
    registre.ajouter(statistique, cause, valeur);
  }
}

/**
 * Enregistre les causes d'une statistique à CONVERGENCE, calculées à partir de
 * leurs formules (pas de reste, point 4c / corrections série 2, point E).
 *
 * Le mouvement théorique avant limitation vaut
 *   vitesse × facteur × (cible de base + Σ composantes − ancienne)
 * où « cible de base » est la cible SANS les décisions/composantes nommées.
 * Chaque terme est enregistré :
 * - « Retour à la normale » = vitesse × facteur × (cible de base − ancienne) ;
 * - chaque composante (dont le bruit, point E : vraie cause) = vitesse × facteur × composante ;
 * - « Limite de variation » UNIQUEMENT si la limite a VRAIMENT joué
 *   (|mouvement brut| > `limite`, ou valeur bloquée par une borne min/max).
 *   Sa valeur = mouvement appliqué − mouvement brut (ce que le plafond / la
 *   borne a omis). La somme finale des causes EXACTEMENT égale `variationAppliquee`.
 *
 * @param registre        collecteur du mois
 * @param statistique     clé de la statistique
 * @param variationAppliquee  nouveau − ancien (après limitation / borne)
 * @param vitesse         vitesse de convergence mensuelle
 * @param cibleDeBase     cible SANS les composantes nommées
 * @param ancienne        valeur avant le mois
 * @param causes          composantes de la cible { cause, valeur } (unités de la cible)
 * @param limite          plafond mensuel de |variation| (si connu)
 * @param facteur         multiplicateur global (difficulté × niveau de jeu)
 * @param bruitValeur     aléa mensuel appliqué (enregistré tel quel comme cause
 *   « bruit » ; utilisé quand le bruit est ajouté HORS de la cible, comme dans
 *   society.ts. Quand le bruit est déjà une composante de la cible, laisser 0).
 */
export function enregistrerConvergence(
  registre: RegistreCauses,
  statistique: string,
  variationAppliquee: number,
  vitesse: number,
  cibleDeBase: number,
  ancienne: number,
  causes: { cause: string; valeur: number }[],
  limite?: number,
  facteur = 1,
  bruitValeur = 0,
): void {
  // Retour vers la normale : convergence vers la cible de base (calcul explicite).
  const retour = vitesse * facteur * (cibleDeBase - ancienne);
  registre.ajouter(statistique, CAUSE_RETOUR_NORMALE, retour);

  // Chaque composante de la cible : vitesse × facteur × composante. Le bruit
  // peut être une composante (cible) ou un paramètre `bruitValeur` (hors cible).
  let totalBrut = retour;
  for (const { cause, valeur } of causes) {
    const contribution = vitesse * facteur * valeur;
    registre.ajouter(statistique, cause, contribution);
    totalBrut += contribution;
  }

  // Aléa du mois (point E : vraie cause, pas un reste). Enregistré tel quel
  // quand il est hors cible (society.ts) ; sinon il est déjà une composante.
  registre.ajouter(statistique, CAUSE_BRUIT, bruitValeur);

  // Limite de variation : la part que le plafond / la borne a omise. Le
  // mouvement de convergence appliqué est `variationAppliquee − bruitValeur`
  // (le bruit hors cible n'est pas limité). La limite ne s'enregistre QUE si
  // elle a VRAIMENT joué : |mouvement brut| > limite, ou valeur bloquée par
  // une borne min/max. Dans les cas ordinaires, aucune limite n'apparaît.
  const mouvementConvergenceApplique = variationAppliquee - bruitValeur;
  const limiteOmise = mouvementConvergenceApplique - totalBrut;
  // « Valeur bloquée par une borne » : la limite a omis une part non nulle.
  const valeurBloqueeParBorne = Math.abs(limiteOmise) > 1e-9;
  // Condition VRAIE (corrections série 3, point E) : la cause « Limite de
  // variation » s'enregistre seulement si la limite a VRAIMENT joué —
  // soit le mouvement brut dépasse le plafond, soit la valeur a été bloquée
  // par une borne (écart omis > 0). Sinon, un écart resterait sans cause
  // et le test de somme des causes échouerait (pas de cause pour cacher).
  if (limite !== undefined && (Math.abs(totalBrut) > limite || valeurBloqueeParBorne)) {
    registre.ajouter(statistique, CAUSE_LIMITE, limiteOmise);
  }
  // Invariant : retour + composantes + bruit + limite = variationAppliquee.
}
