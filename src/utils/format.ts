/**
 * Outils de formatage des nombres et des noms (utilisables aussi par le moteur
 * de simulation). Format FRANÇAIS obligatoire partout (étape 04, correction A5) :
 * virgule pour les décimales, unités explicites (« 0,95 Md $ », « 31,4 M »,
 * « 4,9 % »), une seule décimale pour les indices sur 100.
 */

import type { Country, Langue } from '../engine/types';
import { TAUX_CHANGE_2025 } from '../data/taux_change';

/** Transforme un texte pour une recherche sans accents ni majuscules. */
export function normaliser(texte: string): string {
  return texte
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

/** Séparateur décimal selon la langue (virgule en français, point en anglais). */
function separateur(langue: Langue): string {
  return langue === 'fr' ? ',' : '.';
}

/**
 * Formate un nombre avec un nombre fixe de décimales et le séparateur décimal
 * de la langue. Retire les zéros inutiles après la virgule.
 */
export function formaterNombre(valeur: number, decimales = 1, langue: Langue = 'fr'): string {
  if (!Number.isFinite(valeur)) return '—';
  let texte = valeur.toFixed(decimales);
  if (texte.includes('.')) texte = texte.replace(/0+$/, '').replace(/[.,]$/, '');
  return texte.replace('.', separateur(langue));
}

/** Indice sur 100 : une décimale (« 21,7 »). */
export function formaterIndice(valeur: number, langue: Langue = 'fr'): string {
  return formaterNombre(valeur, 1, langue);
}

/** Pourcentage : une décimale + « % » (« 4,9 % »). */
export function formaterPourcent(valeur: number, langue: Langue = 'fr'): string {
  return `${formaterNombre(valeur, 1, langue)} %`;
}

/** Dette en % du PIB : une décimale + « % du PIB » (« 9,1 % du PIB »). */
export function formaterDette(valeur: number, langue: Langue = 'fr'): string {
  return `${formaterNombre(valeur, 1, langue)} % du PIB`;
}

/**
 * Montant en milliards de dollars : deux décimales + « Md $ » (« 0,95 Md $ »).
 * La valeur est donnée en milliards.
 */
export function formaterMilliards(valeur: number, langue: Langue = 'fr'): string {
  return `${formaterNombre(valeur, 2, langue)} Md $`;
}

/** Montant en milliards de dollars converti en monnaie locale (USA : pas de doublon en USD). */
export function formaterMilliardsLocal(valeurMdDollars: number, paysId: string, langue: Langue): string {
  const taux = TAUX_CHANGE_2025[paysId];
  if (!taux || paysId === 'USA') return '';
  const montant = valeurMdDollars * taux.parDollar;
  const montantAffiche = Math.abs(montant) > 100
    ? Math.round(montant)
    : Math.round((montant + Math.sign(montant || 1) * 1e-9) * 10) / 10;
  const format = new Intl.NumberFormat(langue === 'fr' ? 'fr-FR' : 'en-US', {
    minimumFractionDigits: Math.abs(montant) > 100 ? 0 : 1,
    maximumFractionDigits: Math.abs(montant) > 100 ? 0 : 1,
  }).format(montantAffiche).replace(/[\u00a0\u202f]/g, ' ');
  return `${format} Md ${taux.code}`;
}

/**
 * Variation (delta) : signe explicite, une décimale (« +0,8 » / « −0,8 »).
 * Utilise le signe moins typographique pour les baisses.
 */
export function formaterVariation(valeur: number, decimales = 1, langue: Langue = 'fr'): string {
  const signe = valeur > 0 ? '+' : valeur < 0 ? '−' : '';
  return `${signe}${formaterNombre(Math.abs(valeur), decimales, langue)}`;
}

/**
 * Variation en milliards de dollars : signe + unité (« +0,02 Md $ »).
 * Utilisée sous la barre Trésor (point C3 : pas de « 0,0 » sans unité).
 */
export function formaterVariationMilliards(valeur: number, langue: Langue = 'fr'): string {
  return `${formaterVariation(valeur, 2, langue)} Md $`;
}

/**
 * Formate une population de façon compacte : « 30 M », « 1,43 Md » (français)
 * ou « 1.43 B » (anglais).
 */
export function formaterPopulation(population: number, langue: Langue = 'fr'): string {
  const s = separateur(langue);
  const suffixeMilliard = langue === 'fr' ? 'Md' : 'B';

  const nombreCompact = (valeur: number, decimales: number): string => {
    let texte = valeur.toFixed(decimales);
    if (texte.includes('.')) texte = texte.replace(/0+$/, '').replace(/[.,]$/, '');
    return texte.replace('.', s);
  };

  if (population >= 1_000_000_000) {
    return `${nombreCompact(population / 1_000_000_000, 2)} ${suffixeMilliard}`;
  }
  if (population >= 1_000_000) {
    return `${nombreCompact(population / 1_000_000, 1)} M`;
  }
  return nombreCompact(population, 0);
}

/** Nom du pays affiché dans la langue choisie par le joueur. */
export function nomPays(pays: Country, langue: Langue): string {
  return pays.nom[langue];
}
