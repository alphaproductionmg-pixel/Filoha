/**
 * Prochaine échéance électorale, à la date de départ (janvier 2026) (§6.2).
 * Chaque entrée porte sa source et son jour de vérification (règle 19).
 * Texte FR/EN pour chaque pays (clés FR/EN).
 */

export interface Echeance {
  /** Id du pays (code ISO, comme dans countries.json). */
  id: string;
  /** Texte de l'échéance, en FR et EN. */
  texte: { fr: string; en: string };
  /** Source (article de Constitution, avis officiel, calendrier…). */
  source: string;
  /** Jour de vérification des données (règle 19). */
  verifieLe: string;
}

/** Prochaine échéance électorale par pays (janvier 2026). */
export const ECHEANCES: Echeance[] = [
  {
    id: 'MDG',
    texte: { fr: 'Présidentielle : sept. 2027', en: 'Presidential: Sept. 2027' },
    source: 'HCC avis n°06 du 04/11/2026 ; calendrier officiel 2027-09',
    verifieLe: '2026-12-14',
  },
  {
    id: 'FRA',
    texte: { fr: 'Présidentielle : avril 2027', en: 'Presidential: April 2027' },
    source: 'Constitution art. 6–7 (mandat 2022–2027)',
    verifieLe: '2026-12-14',
  },
  {
    id: 'USA',
    texte: { fr: 'Élections de mi-mandat : nov. 2026', en: 'Midterm elections: Nov. 2026' },
    source: 'Constitution art. I §2 ; 3 nov. 2026',
    verifieLe: '2026-12-14',
  },
  {
    id: 'CHN',
    texte: { fr: 'Congrès du Parti : automne 2027', en: 'Party Congress: Autumn 2027' },
    source: 'rythme quinquennal (20e congrès oct. 2022)',
    verifieLe: '2026-12-14',
  },
  {
    id: 'RUS',
    texte: { fr: 'Douma : sept. 2026', en: 'Duma: Sept. 2026' },
    source: 'Constitution art. 96 (mandat 5 ans, élue en 2021)',
    verifieLe: '2026-12-14',
  },
  {
    id: 'BRA',
    texte: { fr: 'Présidentielle : oct. 2026', en: 'Presidential: Oct. 2026' },
    source: 'Constitution art. 77 ; 4 oct. 2026',
    verifieLe: '2026-12-14',
  },
  {
    id: 'NGA',
    texte: { fr: 'Présidentielle : févr. 2027', en: 'Presidential: Feb. 2027' },
    source: 'calendrier INEC connu au 1er janv. 2026 ; Constitution sect. 132',
    verifieLe: '2026-12-14',
  },
  {
    id: 'IND',
    texte: { fr: 'Législatives : avril 2029', en: 'General election: April 2029' },
    source: 'Constitution art. 83 (Lok Sabha élue en 2024)',
    verifieLe: '2026-12-14',
  },
  {
    id: 'DEU',
    texte: { fr: 'Législatives : févr. 2029', en: 'General election: Feb. 2029' },
    source: 'Loi fondamentale art. 39 (entre le 25/01 et le 25/03/2029)',
    verifieLe: '2026-12-14',
  },
  {
    id: 'JPN',
    texte: { fr: 'Chambre haute : juil. 2028', en: 'Upper house: July 2028' },
    source: 'Constitution art. 46 (moitié élue en 2025)',
    verifieLe: '2026-12-14',
  },
  {
    id: 'ZAF',
    texte: { fr: 'Législatives : mai 2029', en: 'General election: May 2029' },
    source: 'Constitution sect. 49 (élue en 2024)',
    verifieLe: '2026-12-14',
  },
  {
    id: 'MAR',
    texte: { fr: 'Législatives : sept. 2026', en: 'General election: Sept. 2026' },
    source: 'décret du 05/03/2026 : 23 sept. 2026 (Constitution art. 62)',
    verifieLe: '2026-12-14',
  },
  {
    id: 'EGY',
    texte: { fr: 'Présidentielle : déc. 2029', en: 'Presidential: Dec. 2029' },
    source: 'mandat 02/04/2024–2030 (Constitution art. 140)',
    verifieLe: '2026-12-14',
  },
  {
    id: 'SAU',
    texte: { fr: 'Aucune élection nationale', en: 'No national election' },
    source: 'Loi fondamentale de 1992',
    verifieLe: '2026-12-14',
  },
  {
    id: 'ARG',
    texte: { fr: 'Présidentielle : oct. 2027', en: 'Presidential: Oct. 2027' },
    source: 'Constitution art. 90 et 94',
    verifieLe: '2026-12-14',
  },
];

/** Échéance d'un pays par son id. */
export function echeancePourPays(paysId: string): Echeance | undefined {
  return ECHEANCES.find((e) => e.id === paysId);
}

/** Texte FR/EN de l'échéance d'un pays (texte « Prochaine échéance » §5). */
export function texteEcheance(paysId: string, langue: 'fr' | 'en'): string {
  const e = echeancePourPays(paysId);
  return e ? e.texte[langue] : '';
}
