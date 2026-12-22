/** Structures de données de la mécanique parlementaire 09C, sans écran. */
export type CampDepute = 'fidèle' | 'frondeur' | 'proche_gouvernement' | 'proche_opposition' | 'opposant' | 'ouvert';
export interface DeputePolitique {
  id: string;
  prenom: string;
  nom: string;
  genre: 'f' | 'h';
  parti: string;
  region: string;
  ecart: number;
  vraiCamp: CampDepute;
  intention: number;
  corruptible: number;
  peureux: number;
  ambitieux: number;
  dossier: boolean;
  connu: boolean;
  rapportFaux?: boolean;
  fiabilite?: number;
  bonus: number;
  force: number | null;
  poste: boolean;
  vote?: boolean | null;
  enqueteFin?: EcheanceHorlogePolitique;
}
export interface EcheanceHorlogePolitique {
  tour: number;
  jour: number;
}
export interface EnquetePolitique {
  deputeId: string;
  fin: EcheanceHorlogePolitique;
  coutTresor: number;
  fiabilite: number;
  risqueDecouverte: number;
}
export interface LoiEnPreparation {
  id: string;
  valeur: number;
  valeurActuelle: number | null;
  appliqueDansMois: 0 | 3 | 6;
  vote: EcheanceHorlogePolitique;
  intensite?: 'moderee' | 'normale' | 'forte';
}
export interface EtatPolitique {
  deputes: DeputePolitique[];
  loiEnPreparation?: LoiEnPreparation | null;
  enquetes: EnquetePolitique[];
  rapports: Array<{ deputeId: string; vraiCampRapporte: CampDepute; faux: boolean; fiabilite: number }>;
  engagements?: Array<{ deputeId: string; region: string; echeanceTour: number; tenue: boolean }>;
  votesPublics?: Array<{ loiId: string; pour: string[]; contre: string[]; absents: string[] }>;
  tirages?: number;
}
