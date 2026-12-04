/**
 * Coefficients d'équilibrage du moteur de simulation (étape 03).
 * Tous les réglages numériques sont réunis ici, pour équilibrer le jeu
 * sans toucher aux formules (AGENTS.md, étape 03).
 */

/** Bornes des statistiques : aucune valeur ne peut jamais sortir de ces limites. */
export const BORNES = {
  popularite: { min: 0, max: 100 },
  stabilite: { min: 0, max: 100 },
  croissance: { min: -10, max: 15 },
  inflation: { min: 0, max: 150 },
  chomage: { min: 1, max: 55 },
  corruption: { min: 0, max: 100 },
  criminalite: { min: 0, max: 100 },
  sante: { min: 10, max: 95 },
  education: { min: 10, max: 95 },
  infrastructures: { min: 5, max: 95 },
  environnement: { min: 5, max: 95 },
  puissanceMilitaire: { min: 0, max: 100 },
  liberte: { min: 5, max: 90 },
  soutienArmee: { min: 5, max: 95 },
  soutienParlement: { min: 5, max: 95 },
} as const;

/** Niveau de richesse de référence (500 $ de PIB par habitant) pour les formules. */
export const PIB_HAB_REFERENCE = 500;

/* ----------------------- Finances publiques ----------------------- */

/** Trésor initial : réserve de l'État en part du PIB (5 %). */
export const TRESOR_PART_PIB_INITIALE = 0.05;
/** Au-delà de cette part du PIB en réserve, le surplus rembourse automatiquement la dette. */
export const TRESOR_PART_PIB_MAX = 0.2;

/** Pression fiscale de référence (recettes publiques en % du PIB) : repère de popularité et de croissance. */
export const TAUX_IMPOTS_REPERE = 18;
/** Pression fiscale initiale : bornes et effet de la richesse du pays. */
export const TAUX_IMPOTS_MIN = 8;
export const TAUX_IMPOTS_MAX = 40;
export const TAUX_IMPOTS_EFFET_RICHESSE = 7;

/** Taux d'intérêt annuel sur la dette : de 2 % (dette faible) jusqu'à 6 % (dette très élevée). */
export const TAUX_INTERET_BASE = 2;
export const TAUX_INTERET_EFFET_MAX = 4;
/** La hausse du taux commence quand la dette dépasse 90 % du PIB (cahier des charges, 2.3). */
export const TAUX_INTERET_SEUIL_DETTE = 90;
/** Points de dette (en % du PIB) nécessaires pour atteindre le taux maximal. */
export const TAUX_INTERET_MONTANT = 60;
/** Intérêts plafonnées à 4 % du PIB par an (une dette très ancienne ne coûte pas plus que ça). */
export const CHARGE_INTERETS_MAX_PIB = 4;

/* ------------------------- Croissance ----------------------------- */

/** Croissance de référence du pays sans atout ni problème, en % par an. */
export const CROISSANCE_BASE = 2;
/** Vitesse de convergence de la croissance vers sa cible (par mois). */
export const CROISSANCE_CONVERGENCE = 0.15;
/** Variation maximale de la croissance d'un mois au suivant, en points. */
export const CROISSANCE_VARIATION_MAX = 0.5;
/** Bruit aléatoire de la croissance (±), en points. */
export const CROISSANCE_BRUIT = 0.4;
/** Effets sur la cible de croissance (par point ou par niveau). */
export const CROISSANCE_EFFET_IMPOTS = 0.04;
export const CROISSANCE_EFFET_INFRASTRUCTURES = 0.02;
export const CROISSANCE_EFFET_EDUCATION = 0.015;
export const CROISSANCE_EFFET_STABILITE = 0.02;
export const CROISSANCE_EFFET_CORRUPTION = 0.02;
export const CROISSANCE_SEUIL_INFLATION = 5;
export const CROISSANCE_EFFET_INFLATION = 0.02;
export const CROISSANCE_EFFET_INFLATION_MAX = 2.5;
/** Le frein de la dette est relatif au repère du pays : ce qui compte, c'est l'endettement NOUVEAU. */
export const CROISSANCE_EFFET_DETTE = 0.005;
/** Rattrapage (pays sans croissance_potentielle dans le JSON) : les pays pauvres croissent plus vite. */
export const CROISSANCE_RATTRAPAGE_MAX = 3;
export const CROISSANCE_SEUIL_PPC_RATTRAPAGE = 3000;
/** Croissance de long terme par défaut d'un pays développé, en % par an. */
export const CROISSANCE_POTENTIELLE_DEFAUT = 1.5;

/* ------------------------- Inflation ------------------------------ */

export const INFLATION_CIBLE = 2;
/** L'inflation augmente quand les dépenses dépassent beaucoup les recettes (cahier des charges, 2.3). */
export const INFLATION_EFFET_DEFICIT = 0.3;
export const INFLATION_EFFET_DEFICIT_MAX = 10;
export const INFLATION_CONVERGENCE = 0.08;
/** Variation maximale de l'inflation d'un mois au suivant, en points. */
export const INFLATION_VARIATION_MAX = 4;

/* -------------------------- Chômage ------------------------------- */

export const CHOMAGE_CONVERGENCE = 0.02;
export const CHOMAGE_EFFET_CROISSANCE = 0.01;
export const CHOMAGE_CROISSANCE_REPERE = 2.5;
export const CHOMAGE_VARIATION_MAX = 0.3;
/** Chômage structurel : 4 % de base, augmenté par la corruption et une éducation faible. */
export const CHOMAGE_EFFET_CORRUPTION = 0.04;
export const CHOMAGE_EFFET_EDUCATION = 0.04;

/* --------------------- Société et population ----------------------- */

/** Vitesse de convergence (par mois) des indices sociaux et variation maximale. */
export const SOCIETE_CONVERGENCE = 0.03;
export const SOCIETE_VARIATION_MAX = 0.3;
export const CRIMINALITE_CONVERGENCE = 0.05;
/** Cible de santé : base + dépenses publiques − corruption. */
export const CIBLE_SANTE_BASE = 25;
export const CIBLE_SANTE_EFFET_DEPENSES = 1.4;
export const CIBLE_SANTE_EFFET_CORRUPTION = 0.15;
/** L'éducation suit la santé avec un petit avantage. */
export const CIBLE_EDUCATION_BONUS = 4;
export const CIBLE_INFRASTRUCTURES_BASE = 20;
export const CIBLE_INFRASTRUCTURES_EFFET_DEPENSES = 1.5;
export const CIBLE_INFRASTRUCTURES_EFFET_CORRUPTION = 0.1;
export const CIBLE_ENVIRONNEMENT_BASE = 55;
export const CIBLE_ENVIRONNEMENT_EFFET_CORRUPTION = 0.2;
export const CIBLE_ENVIRONNEMENT_SEUIL_CROISSANCE = 3;
export const CIBLE_ENVIRONNEMENT_EFFET_CROISSANCE = 1.5;
export const CIBLE_ENVIRONNEMENT_BONUS_BUDGET_FAIBLE = 5;
export const CIBLE_ENVIRONNEMENT_SEUIL_DEPENSES = 10;
export const CIBLE_CRIMINALITE_BASE = 15;
export const CIBLE_CRIMINALITE_EFFET_CORRUPTION = 0.35;
export const CIBLE_CRIMINALITE_SEUIL_CHOMAGE = 8;
export const CIBLE_CRIMINALITE_EFFET_CHOMAGE = 0.8;
export const CIBLE_CRIMINALITE_EFFET_EDUCATION = 0.1;
/** Croissance naturelle de la population : forte quand la santé est faible (pays jeunes), faible sinon. */
export const POPULATION_CROISSANCE_BASE = 2.6;
export const POPULATION_EFFET_SANTE = 2.2;
export const POPULATION_CROISSANCE_MIN = -0.5;
export const POPULATION_CROISSANCE_MAX = 3;

/* ------------------------- Politique ------------------------------ */

export const POPULARITE_REPERE = 50;
export const POPULARITE_CONVERGENCE = 0.12;
export const POPULARITE_VARIATION_MAX = 3;
export const POPULARITE_BRUIT = 1;
export const POPULARITE_SEUIL_INFLATION = 4;
export const POPULARITE_EFFET_INFLATION = 0.15;
export const POPULARITE_EFFET_INFLATION_MAX = 8;
export const POPULARITE_SEUIL_CHOMAGE = 8;
export const POPULARITE_EFFET_CHOMAGE = 0.3;
export const POPULARITE_EFFET_IMPOTS = 0.4;
export const POPULARITE_EFFET_IMPOTS_MAX = 8;
export const POPULARITE_EFFET_SANTE = 0.1;
export const POPULARITE_EFFET_EDUCATION = 0.1;
export const POPULARITE_SEUIL_CRIMINALITE = 40;
export const POPULARITE_EFFET_CRIMINALITE = 0.1;

export const STABILITE_BASE = 40;
export const STABILITE_CONVERGENCE = 0.1;
export const STABILITE_VARIATION_MAX = 3;
export const STABILITE_BRUIT = 0.5;
export const STABILITE_EFFET_POPULARITE = 0.35;
export const STABILITE_SEUIL_CHOMAGE = 10;
export const STABILITE_EFFET_CHOMAGE = 0.5;
export const STABILITE_EFFET_ARMEE = 0.25;
export const STABILITE_EFFET_LIBERTE = 0.1;
export const STABILITE_EFFET_CRIMINALITE = 0.15;

/**
 * Soutien de l'armée : l'équilibre est propre à chaque pays (puissance
 * militaire, corruption, régime) et reste stable sans action du joueur.
 */
export const SOUTIEN_ARMEE_BASE = 45;
export const SOUTIEN_ARMEE_EFFET_PUISSANCE = 0.2;
export const SOUTIEN_ARMEE_CORRUPTION_SEUIL = 60;
export const SOUTIEN_ARMEE_EFFET_CORRUPTION = 0.1;
export const SOUTIEN_ARMEE_CONVERGENCE = 0.02;
export const SOUTIEN_ARMEE_VARIATION_MAX = 0.3;
export const SOUTIEN_ARMEE_BRUIT = 0.3;
/** Bonus de soutien de l'armée selon le régime (régimes où l'armée est au cœur du pouvoir). */
export const REGIME_BONUS_ARMEE = {
  republique_presidentielle: 0,
  republique_parlementaire: 0,
  republique_semi_presidentielle: 0,
  monarchie_parlementaire: 0,
  monarchie_constitutionnelle: 3,
  monarchie_absolue: 5,
  parti_unique: 5,
} as const;

/** Soutien du parlement : dépend du pays (corruption, régime) et de la popularité. */
export const SOUTIEN_PARLEMENT_BASE = 20;
export const SOUTIEN_PARLEMENT_EFFET_POPULARITE = 0.5;
export const SOUTIEN_PARLEMENT_EFFET_CORRUPTION = 0.15;
/** Bonus selon le régime : parlements plus dociles dans les régimes forts. */
export const REGIME_BONUS_PARLEMENT = {
  republique_presidentielle: 0,
  republique_parlementaire: 0,
  republique_semi_presidentielle: 0,
  monarchie_parlementaire: 3,
  monarchie_constitutionnelle: 5,
  monarchie_absolue: 10,
  parti_unique: 15,
} as const;
export const SOUTIEN_PARLEMENT_CONVERGENCE = 0.1;
export const SOUTIEN_PARLEMENT_VARIATION_MAX = 2;

/**
 * Risques de renversement (cahier des charges, 2.3) :
 * coup d'État si soutien de l'armée < 30 ET stabilité < 30,
 * révolution si popularité < 15 ET stabilité < 20.
 * Les fins de partie elles-mêmes seront jouées à l'étape 13.
 */
export const COUP_DETAT_SEUIL_ARMEE = 30;
export const COUP_DETAT_SEUIL_STABILITE = 30;
export const COUP_DETAT_PROBA = 0.3;
export const REVOLUTION_SEUIL_POPULARITE = 15;
export const REVOLUTION_SEUIL_STABILITE = 20;
export const REVOLUTION_PROBA = 0.35;
/** Seuil d'alerte affiché au joueur (probabilité mensuelle). */
export const RISQUE_PROBA_ALERTE = 0.05;

/** Multiplicateurs de difficulté : « negatif » aggrave les mauvais effets, « positif » freine les bons. */
export const MULTIPLICATEURS_DIFFICULTE = {
  facile: { negatif: 0.75, positif: 1.15 },
  normal: { negatif: 1, positif: 1 },
  difficile: { negatif: 1.25, positif: 0.9 },
} as const;

/** Bonus de stabilité selon le régime : les régimes forts contrôlent mieux les crises. */
export const REGIME_BONUS_STABILITE = {
  republique_presidentielle: 0,
  republique_parlementaire: 0,
  republique_semi_presidentielle: 0,
  monarchie_parlementaire: 5,
  monarchie_constitutionnelle: 2,
  monarchie_absolue: 8,
  parti_unique: 10,
} as const;

/** Liberté de départ selon le régime politique (coefficient d'équilibrage, pas une donnée de pays). */
export const REGIME_LIBERTE_BASE = {
  republique_presidentielle: 55,
  republique_parlementaire: 62,
  republique_semi_presidentielle: 52,
  monarchie_parlementaire: 65,
  monarchie_constitutionnelle: 50,
  monarchie_absolue: 25,
  parti_unique: 22,
} as const;

/** Clés des statistiques suivies dans le rapport mensuel. */
export const CLES_RAPPORT = [
  'pib',
  'croissance',
  'tresor',
  'dette',
  'inflation',
  'chomage',
  'popularite',
  'stabilite',
  'sante',
  'education',
  'infrastructures',
  'environnement',
  'criminalite',
  'liberte',
  'soutienArmee',
  'soutienParlement',
  'puissanceMilitaire',
  'population',
] as const;
