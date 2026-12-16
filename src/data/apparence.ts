/**
 * Apparence illustrée (étape 09B §6) — conseillers et décors de la capitale.
 * Ajouter un conseiller ou un décor = ajouter une ligne.
 * Les images viennent de src/assets/conseillers et src/assets/decors.
 */

import hasinaImg from '../assets/conseillers/hasina.webp';
import marcImg from '../assets/conseillers/marc.webp';
import henriImg from '../assets/conseillers/henri.webp';
import meiImg from '../assets/conseillers/mei.webp';
import kofiImg from '../assets/conseillers/kofi.webp';
import luciaImg from '../assets/conseillers/lucia.webp';
import tropicaleImg from '../assets/decors/tropicale.webp';
import metropoleImg from '../assets/decors/metropole.webp';
import desertImg from '../assets/decors/desert.webp';
import tempereeImg from '../assets/decors/temperee.webp';

/** Un conseiller qui guide le joueur (image §1, §4.5). */
export interface Conseiller {
  id: string;
  nom: string;
  image: string;
}

/** 6 conseillers (§6.1). */
export const CONSEILLERS: Conseiller[] = [
  { id: 'hasina', nom: 'Hasina', image: hasinaImg },
  { id: 'marc', nom: 'Marc', image: marcImg },
  { id: 'henri', nom: 'Henri', image: henriImg },
  { id: 'mei', nom: 'Mei', image: meiImg },
  { id: 'kofi', nom: 'Kofi', image: kofiImg },
  { id: 'lucia', nom: 'Lucia', image: luciaImg },
];

/** Un décor de capitale (§6.1). */
export interface Decor {
  id: string;
  nomFr: string;
  nomEn: string;
  image: string;
}

/** 4 décors de capitale (§6.1). */
export const DECORS: Decor[] = [
  { id: 'tropicale', nomFr: 'Tropicale', nomEn: 'Tropical', image: tropicaleImg },
  { id: 'metropole', nomFr: 'Métropole', nomEn: 'Metropolis', image: metropoleImg },
  { id: 'desert', nomFr: 'Désert', nomEn: 'Desert', image: desertImg },
  { id: 'temperee', nomFr: 'Tempérée', nomEn: 'Temperate', image: tempereeImg },
];

/**
 * Décor pré-sélectionné selon le pays (§4.6, le joueur peut le changer).
 * tropicale = MDG, NGA, BRA, IND ; métropole = USA, CHN, JPN, ZAF ;
 * désert = EGY, SAU, MAR ; tempérée = FRA, DEU, RUS, ARG.
 */
export const DECOR_PAR_PAYS: Record<string, string> = {
  MDG: 'tropicale',
  NGA: 'tropicale',
  BRA: 'tropicale',
  IND: 'tropicale',
  USA: 'metropole',
  CHN: 'metropole',
  JPN: 'metropole',
  ZAF: 'metropole',
  EGY: 'desert',
  SAU: 'desert',
  MAR: 'desert',
  FRA: 'temperee',
  DEU: 'temperee',
  RUS: 'temperee',
  ARG: 'temperee',
};

/** Conseiller par défaut (ancien joueur sans paramètre) : Hasina (§8). */
export const CONSEILLER_PAR_DEFAUT = 'hasina';

/** Recherche un conseiller par son id. */
export function conseillerParId(id: string): Conseiller | undefined {
  return CONSEILLERS.find((c) => c.id === id);
}

/** Recherche un décor par son id. */
export function decorParId(id: string): Decor | undefined {
  return DECORS.find((d) => d.id === id);
}

/** Décor de départ d'un pays (DECOR_PAR_PAYS, fallback tropicale). */
export function decorDepartPourPays(paysId: string): string {
  return DECOR_PAR_PAYS[paysId] ?? 'tropicale';
}
