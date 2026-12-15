/**
 * Règles de nomination des ministres par pays (étape 08, plan §6).
 *
 * Ces règles suivent la CONSTITUTION de chaque pays (recherche vérifiée).
 * Elles déterminent, dans le jeu, les contraintes de nomination : vote
 * parlementaire possible, ministères sans vote, équilibre régional,
 * part des partenaires de coalition, etc.
 *
 * Données de recherche (statut `verifie`) : constitutions en vigueur et
 * situation politique au 07/12/2026 (voir docs/recherches/etape-08.md).
 */

/** Type de règle de nomination. */
export type TypeRegleNomination =
  /** Vote du parlement (sénat / chambre) : rejet possible si l'opposition contrôle. */
  | 'vote_parlement'
  /** Certains ministères sont nommés sans vote (défense, intérieur…). */
  | 'vote_parlement_sauf_forces'
  /** Approbation quasi automatique (parti unique). */
  | 'approbation_automatique'
  /** Le ministre doit devenir député dans un délai (ex. IND : 6 mois). */
  | 'delai_mandat_parlementaire'
  /** Majorité des ministres doivent être parlementaires (ex. JPN). */
  | 'majorite_parlementaire'
  /** Part des partenaires de coalition à respecter (ex. ZAF, DEU). */
  | 'coalition_parts'
  /** Nomination libre par le président (pas d'approbation). */
  | 'nomination_libre'
  /** Nomination par le chef de l'État, pas de vote pendant la transition. */
  | 'transition_sans_vote';

export interface RegleNomination {
  /** Code ISO du pays. */
  pays: string;
  /** Type de règle. */
  type: TypeRegleNomination;
  /** Explication courte (source constitutionnelle). */
  source: string;
  /**
   * Ministères nommés SANS vote (pour `vote_parlement_sauf_forces`).
   * Ex. RUS/EGY : Défense, Intérieur, Affaires étrangères, Justice.
   */
  sansVote?: string[];
  /**
   * Délai (mois) pour devenir parlementaire (pour
   * `delai_mandat_parlementaire`). Ex. IND : 6 mois.
   */
  delaiMoisParlement?: number;
  /**
   * Nombre maximal de ministres hors parlement (pour
   * `majorite_parlementaire`). Ex. JPN : 7 sur 16.
   */
  maxHorsParlement?: number;
  /**
   * Part minimum des partenaires de coalition (pour `coalition_parts`).
   * Ex. ZAF : 12 postes sur 32 ; DEU : accord de coalition.
   */
  partPartenairesMin?: number;
  /**
   * true si le Sénat / la chambre est contrôlée par la majorité présidentielle
   * au départ (étape 08, point 2b : USA 53/100, NGA APC). Si l'opposition
   * prend le Sénat plus tard, la chance d'approbation passe de 0,95 à 0,60.
   */
  senatMajoritaire?: boolean;
  /**
   * Distribution des 16 postes entre partis au départ (étape 08, point 2f).
   * `parties` : nom du parti → nombre de postes. `partenaires` : partis
   * partenaires de coalition. `quotaMin` : nombre minimum de postes que
   * doivent garder les partenaires (sinon crise de coalition).
   */
  coalition?: {
    parties: Record<string, number>;
    partenaires: string[];
    quotaMin: number;
  };
}

/** Règles de nomination pour les 15 pays (plan §6). */
export const REGLES_NOMINATION: RegleNomination[] = [
  {
    pays: 'USA',
    type: 'vote_parlement',
    source: 'Constitution, art. II, §2 : les secrétaires sont confirmés par le Sénat.',
    senatMajoritaire: true, // 53/100 au départ (majorité présidentielle).
  },
  {
    pays: 'NGA',
    type: 'vote_parlement',
    source: 'Constitution 1999, s. 147 : confirmation par le Sénat ; au moins 1 ministre par État (s. 147(3)).',
    senatMajoritaire: true, // APC (parti du président) au départ.
  },
  {
    pays: 'RUS',
    type: 'vote_parlement_sauf_forces',
    source: 'Constitution, art. 83 et 112 : la Douma approuve les ministres, sauf les ministères de force.',
    sansVote: ['defense', 'interieur', 'affaires_etrangeres', 'justice'],
  },
  {
    pays: 'EGY',
    type: 'vote_parlement_sauf_forces',
    source: 'Constitution 2014, art. 146 : approbation de la Chambre ; Défense, Intérieur, Affaires étrangères, Justice choisis par le Président.',
    sansVote: ['defense', 'interieur', 'affaires_etrangeres', 'justice'],
  },
  {
    pays: 'CHN',
    type: 'approbation_automatique',
    source: "Constitution, art. 62 : les ministres du Conseil des affaires d'État sont approuvés par l'ANP (parti unique).",
  },
  {
    pays: 'IND',
    type: 'delai_mandat_parlementaire',
    source: 'Constitution, art. 75(5) : un ministre doit devenir député dans les 6 mois.',
    delaiMoisParlement: 6,
  },
  {
    pays: 'JPN',
    type: 'majorite_parlementaire',
    source: 'Constitution, art. 68 : la majorité des ministres doivent être membres de la Diète.',
    maxHorsParlement: 7,
  },
  {
    pays: 'ZAF',
    type: 'coalition_parts',
    source: "Constitution, s. 91(3)(c) : au plus 2 ministres hors Assemblée ; gouvernement d'unité nationale 2024 (Reuters, 01/07/2024).",
    partPartenairesMin: 12,
    // GNU 2024 : 20/6/2/1/1/1/1 sur 32, divisé par 2 → 10/3/1/1/1 sur 16.
    coalition: {
      parties: { ANC: 10, DA: 3, IFP: 1, PA: 1, 'FF+': 1 },
      partenaires: ['DA', 'IFP', 'PA', 'FF+'],
      quotaMin: 6,
    },
  },
  {
    pays: 'DEU',
    type: 'coalition_parts',
    source: 'Gouvernement Merz (mai 2025) : accord de coalition CDU/SPD/CSU.',
    partPartenairesMin: 7,
    // Accord Merz 2025 : 7/7/3 sur 17, ramené à 16. Partenaire = SPD.
    coalition: {
      parties: { CDU: 6, SPD: 7, CSU: 3 },
      partenaires: ['SPD'],
      quotaMin: 7,
    },
  },
  {
    pays: 'MAR',
    type: 'vote_parlement_sauf_forces',
    source: 'Constitution 2011, art. 47 : le Roi nomme sur proposition du Chef du gouvernement ; ministères de souveraineté proches du Palais.',
    sansVote: ['interieur', 'affaires_etrangeres', 'defense'],
  },
  {
    pays: 'SAU',
    type: 'nomination_libre',
    source: "Le Roi est Premier ministre ; nominations par décret royal (pas d'approbation).",
  },
  {
    pays: 'FRA',
    type: 'vote_parlement',
    source: 'Constitution, art. 8 : le Président nomme le Premier ministre ; les ministres sur proposition du Premier ministre.',
  },
  {
    pays: 'BRA',
    type: 'nomination_libre',
    source: 'Le Président nomme librement (coalition : partenaires à satisfaire).',
  },
  {
    pays: 'ARG',
    type: 'nomination_libre',
    source: 'Le Président nomme librement.',
  },
  {
    pays: 'MDG',
    type: 'transition_sans_vote',
    source: "Constitution 2010 : le chef de l'État nomme le Premier ministre ; les ministres sur proposition du Premier ministre ; transition depuis octobre 2025.",
  },
];

/** Retrouve la règle de nomination d'un pays. */
export function regleNominationPour(pays: string): RegleNomination | undefined {
  return REGLES_NOMINATION.find((r) => r.pays === pays);
}
