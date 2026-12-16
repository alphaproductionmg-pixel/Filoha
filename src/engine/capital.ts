/**
 * Capital politique du président (étape 04, point 6).
 * Ressource (0–100) que le président dépense pour des actions. Une fonction
 * unique `depenserCapital` gère toutes les dépenses (refus + raison), et les
 * coûts vivent dans un seul tableau (`COUTS_ACTIONS`, constants.ts).
 *
 * Régénération mensuelle (CHOIX DE JEU) :
 *   gain = 2 + 4×(pop/100) + 2×(parlement/100) + 2×(stabilité/100)
 *   → entre 2 et 10 par mois, × le multiplicateur de niveau
 *   (Découverte ×1,5 / Réaliste ×1 / Impitoyable ×0,7).
 * Bonus « lune de miel » (Paul Light, « The President's Agenda », 1982) :
 *   +3 au 1er mois, décroissant jusqu'à 0 au 7e mois.
 *
 * Action « Discours à la nation » (dans Dossiers) : coût 10, 1×/3 mois,
 * +1 de popularité qui s'efface en 2 mois (George C. Edwards III, 2003 ;
 * +1/2 mois = CHOIX DE JEU). L'effet est programmé via le système effets
 * différés (simulation.ts) : +1 le mois suivant, −0,5 puis −0,5 les deux mois
 * suivants (effet net 0 en 2 mois). `programmerDiscours` est l'UNIQUE endroit
 * qui programme cet effet (point 6 : un seul lieu).
 *
 * Module pur TypeScript : aucun import React, testable seul.
 */

import {
  CAPITAL_DEPART,
  CAPITAL_GAIN_BASE,
  CAPITAL_GAIN_PARLEMENT,
  CAPITAL_GAIN_POPULARITE,
  CAPITAL_GAIN_STABILITE,
  CAPITAL_LUNE_DECROISSANCE_MOIS,
  CAPITAL_LUNE_DE_MIEL,
  CAPITAL_MAX,
  CAPITAL_MULTIPLICATEUR_NIVEAU,
  COUTS_ACTIONS,
  DISCOURS_EFFETS_DELAIS_MOIS,
  DISCOURS_EFFETS_POPULARITE,
  DISCOURS_INTERVALLE_MOIS,
} from './constants';
import { borne } from './helpers';
import type { EffetDiffere, GameState, NiveauDeJeu, Statistiques } from './types';

/** Action « Discours à la nation » (identifiant interne). */
export const ACTION_DISCOURS_NATION = 'discours_nation';

/** Valeur mensuelle du gain de capital (hors lune de miel et niveau). */
export function gainCapitalMensuel(stats: Statistiques): number {
  return (
    CAPITAL_GAIN_BASE +
    CAPITAL_GAIN_POPULARITE * (stats.popularite / 100) +
    CAPITAL_GAIN_PARLEMENT * (stats.soutienParlement / 100) +
    CAPITAL_GAIN_STABILITE * (stats.stabilite / 100)
  );
}

/** Bonus de lune de miel au mois `moisDepuisDebutMandat` (0 = 1er mois). */
export function bonusLuneDeMiel(moisDepuisDebutMandat: number): number {
  if (moisDepuisDebutMandat >= CAPITAL_LUNE_DECROISSANCE_MOIS) return 0;
  return CAPITAL_LUNE_DE_MIEL * (1 - moisDepuisDebutMandat / CAPITAL_LUNE_DECROISSANCE_MOIS);
}

/** Met à jour le capital politique au début d'un mois (régénération). */
export function appliquerGainCapital(
  capital: number,
  stats: Statistiques,
  niveauDeJeu: NiveauDeJeu,
  moisDepuisDebutMandat: number,
  bonusLuneDeMielMultiplicateur = 1,
): number {
  const gain = gainCapitalMensuel(stats) * CAPITAL_MULTIPLICATEUR_NIVEAU[niveauDeJeu];
  const total = capital + gain + bonusLuneDeMiel(moisDepuisDebutMandat) * bonusLuneDeMielMultiplicateur;
  return borne(total, 0, CAPITAL_MAX);
}

/**
 * Détail du gain de capital du mois (point 6, panneau Capital) : chaque terme
 * avec sa valeur, pour que le joueur comprenne la régénération.
 */
export interface LigneGainCapital {
  /** Clé i18n du terme. */
  cle: string;
  /** Valeur du terme (avant multiplication par le niveau). */
  valeur: number;
}

/** Décompose le gain mensuel de capital en ses termes (CHOIX DE JEU). */
export function detailGainCapital(
  stats: Statistiques,
  niveauDeJeu: NiveauDeJeu,
  moisDepuisDebutMandat: number,
): LigneGainCapital[] {
  const lignes: LigneGainCapital[] = [
    { cle: 'capital.gain_base', valeur: CAPITAL_GAIN_BASE },
    { cle: 'capital.gain_popularite', valeur: CAPITAL_GAIN_POPULARITE * (stats.popularite / 100) },
    { cle: 'capital.gain_parlement', valeur: CAPITAL_GAIN_PARLEMENT * (stats.soutienParlement / 100) },
    { cle: 'capital.gain_stabilite', valeur: CAPITAL_GAIN_STABILITE * (stats.stabilite / 100) },
    { cle: 'capital.gain_lune', valeur: bonusLuneDeMiel(moisDepuisDebutMandat) },
    { cle: 'capital.gain_niveau', valeur: CAPITAL_MULTIPLICATEUR_NIVEAU[niveauDeJeu] },
  ];
  return lignes;
}

/** Résultat d'une tentative de dépense de capital. */
export interface ResultatDepense {
  /** true si la dépense a été acceptée. */
  accepte: boolean;
  /** Clé i18n de la raison du refus (vide si accepté). */
  raison: string;
  /** Capital restant après dépense (ou inchangé si refus). */
  capital: number;
}

/**
 * Tente de dépense `action` en capital politique. Une fonction UNIQUE gère
 * tous les refus : capital insuffisant, action inconnue, intervalle non
 * respecté. Renvoie le capital restant et la raison du refus (clé i18n).
 *
 * Correction point 6 : « jamais fait » (`dernierDiscoursMois < 0`) signifie
 * AUTORISÉ — un discours est possible dès le 1er mois.
 */
export function depenserCapital(
  etat: GameState,
  action: string,
  coutPersonnalise?: number,
): ResultatDepense {
  // Action non couverte (fonction inexistante ou non encore implémentée).
  if (!(action in COUTS_ACTIONS) && coutPersonnalise === undefined) {
    return { accepte: false, raison: 'erreur_action_inconnue', capital: etat.capitalPolitique };
  }
  const coutBase = coutPersonnalise ?? COUTS_ACTIONS[action];
  // Les niveaux de jeu modulent les gains de capital, pas le tarif des actions.
  const cout = coutBase;
  // Capital insuffisant.
  if (etat.capitalPolitique < cout) {
    return { accepte: false, raison: 'refus_capital_insuffisant', capital: etat.capitalPolitique };
  }
  // Intervalle de 3 mois pour le discours à la nation. « Jamais fait » = autorisé.
  if (action === ACTION_DISCOURS_NATION && etat.dernierDiscoursMois >= 0) {
    const ecart = etat.tour - etat.dernierDiscoursMois;
    if (ecart < DISCOURS_INTERVALLE_MOIS) {
      return { accepte: false, raison: 'refus_intervalle', capital: etat.capitalPolitique };
    }
  }
  const capital = etat.capitalPolitique - cout;
  return { accepte: true, raison: '', capital };
}

/**
 * Construit les effets différés de l'action « Discours à la nation » (point 6) :
 * trois effets (+1 le mois suivant, −0,5 puis −0,5 les deux mois suivants),
 * chacun avec la cause « discours_nation » dans le rapport. UNIQUE lieu de
 * programmation de l'effet. La dépense du capital est gérée par
 * `depenserCapital` (fonction unique de dépense).
 */
export function effetsDiscours(etat: GameState): {
  effets: EffetDiffere[];
  dernierDiscoursMois: number;
} {
  const effets: EffetDiffere[] = DISCOURS_EFFETS_POPULARITE.map((delta, i) => ({
    id: `discours-${etat.tour}-${i}`,
    effet: { cle: 'popularite', delta: delta * ((etat.promesses?.credibilite ?? 50) / 50) },
    delaiMois: DISCOURS_EFFETS_DELAIS_MOIS[i],
    echeanceMois: etat.tour + DISCOURS_EFFETS_DELAIS_MOIS[i],
    applique: false,
    cause: ACTION_DISCOURS_NATION,
  }));
  return { effets, dernierDiscoursMois: etat.tour };
}

/** Valeur de départ du capital politique. */
export const CAPITAL_DEPART_VALEUR = CAPITAL_DEPART;
