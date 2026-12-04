/**
 * Types du moteur de simulation (pure TypeScript, aucun import React).
 * Ces types sont la base de toutes les données du jeu (voir cahier des charges, partie 4.5).
 */

/** Langues du jeu (le malgache sera ajouté à l'étape 19). */
export type Langue = 'fr' | 'en';

/** Continents (clés traduites dans src/i18n). */
export type Continent = 'afrique' | 'europe' | 'asie' | 'amerique_nord' | 'amerique_sud' | 'oceanie';

/** Régimes politiques (clés traduites dans src/i18n). */
export type Regime =
  | 'republique_presidentielle'
  | 'republique_parlementaire'
  | 'republique_semi_presidentielle'
  | 'monarchie_parlementaire'
  | 'monarchie_constitutionnelle'
  | 'monarchie_absolue'
  | 'parti_unique';

/** Niveaux de difficulté d'une partie. */
export type Difficulte = 'facile' | 'normal' | 'difficile';

/** Idéologies politiques du président. */
export type Ideologie = 'gauche' | 'centre' | 'droite' | 'autoritaire';

/** Genre du président. */
export type Genre = 'feminin' | 'masculin';

/** Nom traduit en français et en anglais (les données viennent des fichiers JSON). */
export interface NomTraduit {
  fr: string;
  en: string;
}

/** Date du jeu : le mois va de 1 (janvier) à 12 (décembre). */
export interface DateJeu {
  mois: number;
  annee: number;
}

/**
 * Un pays jouable (fichier src/data/countries.json).
 * Format imposé par le cahier des charges, partie 4.5.
 */
export interface Country {
  /** Code ISO à 3 lettres, ex. « MDG ». */
  id: string;
  /** Nom du pays traduit en français et en anglais. */
  nom: NomTraduit;
  /** Chemin du drapeau local, ex. « flags/mdg.svg ». */
  drapeau: string;
  continent: Continent;
  /** Nombre d'habitants. */
  population: number;
  /** Produit intérieur brut, en milliards de dollars. */
  pib_milliards: number;
  /** Croissance annuelle du PIB, en pourcentage. */
  croissance: number;
  /** Dette publique, en pourcentage du PIB. */
  dette_pourcent_pib: number;
  /** Inflation, en pourcentage. */
  inflation: number;
  /** Chômage, en pourcentage. */
  chomage: number;
  /** Corruption, de 0 (faible) à 100 (très élevée). */
  corruption: number;
  regime: Regime;
  /** Durée d'un mandat en années ; 0 = pas d'élections (monarchie, parti unique). */
  duree_mandat: number;
  /** Puissance militaire, score de 0 à 100. */
  puissance_militaire: number;
  /** Ressources principales (clés traduites quand elles sont affichées). */
  ressources: string[];
  /** Identifiants des pays alliés au départ. */
  allies: string[];
  difficulte: Difficulte;
}

/** Le président incarné par le joueur. */
export interface President {
  nom: string;
  genre: Genre;
  /** Identifiant de l'avatar choisi (voir src/components/Avatar.tsx). */
  avatar: string;
  /** Nom du parti politique (choisi librement par le joueur). */
  parti: string;
  ideologie: Ideologie;
}

/**
 * État complet d'une partie en cours.
 * Les statistiques du pays (économie, popularité, stabilité…) seront ajoutées
 * au moteur de simulation à l'étape 03.
 */
export interface GameState {
  /** Version du format de l'état (pour les migrations de sauvegarde, étape 06). */
  version: number;
  /** Pays gouverné. */
  pays: Country;
  /** Président incarné par le joueur. */
  president: President;
  /** Date actuelle du jeu (1 tour = 1 mois). */
  date: DateJeu;
}
