/**
 * Budget detaille (etape 05) : fonctions PURES (pas de React, pas d'etat).
 * Ecrit et teste par le verificateur. Formules du plan etape-05.md, paragraphes 1 et 4.
 *
 * Regle d'or : le moteur garde ses deux leviers globaux (PolitiqueFiscale).
 * `agregerBudget` les CALCULE a partir des lignes. Sans action (tout a 0), on
 * retrouve exactement les reperes du pays.
 */
import { CONSO_MENAGES, PARTS_DEPENSES, PARTS_RECETTES } from '../data/budget_pays';
import type {
  BudgetDetaille,
  CleImpot,
  ClePoste,
  CleRecetteFixe,
  PolitiqueFiscale,
  ReperesPays,
} from './types';

/**
 * Leviers globaux calcules par `agregerBudget` : les 2 leviers du moteur
 * (PolitiqueFiscale) + le facteur de croissance selon le type d'impot (plan 4b,
 * 1 = neutre).
 */
export interface LeviersBudget extends PolitiqueFiscale {
  facteurCroissanceImpots: number;
}

/** Les 7 impots modifiables, dans l'ordre d'affichage. */
export const CLES_IMPOTS: readonly CleImpot[] = [
  'ir',
  'is',
  'cotisations',
  'tva',
  'accises',
  'douane',
  'autresImpots',
];
/** Les 2 recettes non modifiables. */
export const CLES_RECETTES_FIXES: readonly CleRecetteFixe[] = ['petrole', 'nonFiscal'];
/** Les 7 postes de depenses (hors interets), dans l'ordre d'affichage. */
export const CLES_POSTES: readonly ClePoste[] = [
  'sante',
  'education',
  'defense',
  'securite',
  'social',
  'economie',
  'administration',
];

/** Bornes et pas des variations du joueur, en %. */
export const BUDGET_VARIATION_MIN = -50;
export const BUDGET_VARIATION_MAX = 50;
export const BUDGET_VARIATION_PAS = 5;

/** Ecart "equivalent" d'un poste, borne a [-10 ; +10] points de PIB (choix de jeu). */
export const ECART_EQUIVALENT_MAX = 10;

/** Poids brut de chaque impot sur la croissance (classement OCDE, Arnold 2008 ; choix de jeu). */
export const POIDS_CROISSANCE_IMPOTS: Record<CleImpot, number> = {
  is: 1.5,
  ir: 1.0,
  cotisations: 1.0,
  douane: 1.0,
  tva: 0.6,
  accises: 0.6,
  autresImpots: 0.4,
};

/** Budget de depart : toutes les variations a 0. */
export function budgetVide(): BudgetDetaille {
  return {
    variationsImpots: { ir: 0, is: 0, cotisations: 0, tva: 0, accises: 0, douane: 0, autresImpots: 0 },
    variationsPostes: {
      sante: 0,
      education: 0,
      defense: 0,
      securite: 0,
      social: 0,
      economie: 0,
      administration: 0,
    },
  };
}

/** Vrai si la variation est autorisee : entre -50 et +50, multiple de 5. */
export function variationValide(variation: number): boolean {
  return (
    Number.isInteger(variation) &&
    variation >= BUDGET_VARIATION_MIN &&
    variation <= BUDGET_VARIATION_MAX &&
    variation % BUDGET_VARIATION_PAS === 0
  );
}

/** Un impot est modifiable seulement si sa part dans le pays est > 0 (sinon ligne grisee). */
export function impotModifiable(paysId: string, cle: CleImpot): boolean {
  const parts = PARTS_RECETTES[paysId];
  return parts !== undefined && parts[cle] > 0;
}

/** Un poste est modifiable seulement si sa part dans le pays est > 0. */
export function posteModifiable(paysId: string, cle: ClePoste): boolean {
  const parts = PARTS_DEPENSES[paysId];
  return parts !== undefined && parts[cle] > 0;
}

/** deltaImpot_i (points de PIB) = part_i / 100 x recettesPourcent x variation_i / 100. */
export function deltaImpot(paysId: string, reperes: ReperesPays, cle: CleImpot, variation: number): number {
  if (!impotModifiable(paysId, cle)) return 0;
  return (PARTS_RECETTES[paysId][cle] / 100) * reperes.recettesPourcent * (variation / 100);
}

/** deltaPoste_j (points de PIB) = part_j / 100 x depensesPubliques x variation_j / 100. */
export function deltaPoste(paysId: string, reperes: ReperesPays, cle: ClePoste, variation: number): number {
  if (!posteModifiable(paysId, cle)) return 0;
  return (PARTS_DEPENSES[paysId][cle] / 100) * reperes.depensesPubliques * (variation / 100);
}

/** Somme des deltaImpot (points de PIB). */
export function sommeDeltaImpots(paysId: string, reperes: ReperesPays, budget: BudgetDetaille): number {
  return CLES_IMPOTS.reduce(
    (s, cle) => s + deltaImpot(paysId, reperes, cle, budget.variationsImpots[cle]),
    0,
  );
}

/** Somme des deltaPoste (points de PIB). */
export function sommeDeltaPostes(paysId: string, reperes: ReperesPays, budget: BudgetDetaille): number {
  return CLES_POSTES.reduce(
    (s, cle) => s + deltaPoste(paysId, reperes, cle, budget.variationsPostes[cle]),
    0,
  );
}

/**
 * Facteur de croissance selon le type d'impot (plan 4b).
 * poidsNormalise_i = poids_i / (somme part_k x poids_k / somme part_k), k = impots modifiables.
 * facteur = somme poidsNormalise_i x deltaImpot_i / somme deltaImpot_i ; = 1 si la somme vaut 0.
 * Toutes les variations egales -> facteur = 1 exactement.
 */
export function facteurCroissanceImpots(paysId: string, reperes: ReperesPays, budget: BudgetDetaille): number {
  const parts = PARTS_RECETTES[paysId];
  if (!parts) return 1;
  let sommeParts = 0;
  let sommePartsPoids = 0;
  for (const cle of CLES_IMPOTS) {
    sommeParts += parts[cle];
    sommePartsPoids += parts[cle] * POIDS_CROISSANCE_IMPOTS[cle];
  }
  if (sommeParts <= 0 || sommePartsPoids <= 0) return 1;
  const poidsMoyen = sommePartsPoids / sommeParts;
  let sommeDelta = 0;
  let sommePonderee = 0;
  for (const cle of CLES_IMPOTS) {
    const d = deltaImpot(paysId, reperes, cle, budget.variationsImpots[cle]);
    sommeDelta += d;
    sommePonderee += (POIDS_CROISSANCE_IMPOTS[cle] / poidsMoyen) * d;
  }
  if (Math.abs(sommeDelta) < 1e-9) return 1;
  return sommePonderee / sommeDelta;
}

/**
 * Calcule les deux leviers globaux du moteur a partir du budget detaille (plan 1).
 * tauxImpots = reperes.tauxImpots + somme deltaImpot ;
 * depensesPubliquesPourcentPib = reperes.depensesPubliques + somme deltaPoste.
 */
export function agregerBudget(paysId: string, reperes: ReperesPays, budget: BudgetDetaille): LeviersBudget {
  return {
    tauxImpots: reperes.tauxImpots + sommeDeltaImpots(paysId, reperes, budget),
    depensesPubliquesPourcentPib: reperes.depensesPubliques + sommeDeltaPostes(paysId, reperes, budget),
    facteurCroissanceImpots: facteurCroissanceImpots(paysId, reperes, budget),
  };
}

/**
 * Ecart "equivalent" d'un poste (plan 4a), en points de PIB, borne a [-10 ; +10] :
 * ecartEquivalent_j = deltaPoste_j / (part_j / 100).
 * Si tous les postes bougent du meme %, il vaut l'ancien ecart total.
 */
export function ecartEquivalentPoste(
  paysId: string,
  reperes: ReperesPays,
  budget: BudgetDetaille,
  cle: ClePoste,
): number {
  if (!posteModifiable(paysId, cle)) return 0;
  const part = PARTS_DEPENSES[paysId][cle] / 100;
  const ecart = deltaPoste(paysId, reperes, cle, budget.variationsPostes[cle]) / part;
  return Math.max(-ECART_EQUIVALENT_MAX, Math.min(ECART_EQUIVALENT_MAX, ecart));
}

/**
 * Choc de prix de la TVA et des accises (plan 4c), en points d'inflation annuelle,
 * applique pendant 12 mois : (deltaTva + deltaAccises) x efficaciteImpots / conso x 100.
 * `efficaciteImpots` = celle du moteur (informel + corruption).
 */
export function chocPrixTvaAccises(
  paysId: string,
  reperes: ReperesPays,
  budget: BudgetDetaille,
  efficaciteImpots: number,
): number {
  const conso = CONSO_MENAGES[paysId];
  if (!conso) return 0;
  const d =
    deltaImpot(paysId, reperes, 'tva', budget.variationsImpots.tva) +
    deltaImpot(paysId, reperes, 'accises', budget.variationsImpots.accises);
  return ((d * efficaciteImpots) / conso) * 100;
}
