/**
 * Coefficients d'équilibrage du moteur de simulation (étape 03).
 * Tous les réglages numériques sont réunis ici, pour équilibrer le jeu
 * sans toucher aux formules (AGENTS.md, étape 03).
 */

/** Version courante des données d'une partie, utilisée par les migrations. */
export const VERSION_ETAT = 14;
/** Taille maximale d'un fichier de sauvegarde, en octets. */
export const TAILLE_MAX_SAUVEGARDE_OCTETS = 200000;
/** Nombre maximal de rapports mensuels conservés (du plus récent au plus ancien). */
export const RAPPORTS_GARDES = 12;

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
  /** Tensions sociales : grèves, manifestations, contestation (0 = calme, 100 = très forte). */
  tensions: { min: 0, max: 100 },
} as const;

/** Niveau de richesse de référence (500 $ de PIB par habitant) pour les formules. */
export const PIB_HAB_REFERENCE = 500;

/* ----------------------- Finances publiques ----------------------- */

/** Trésor initial : réserve de l'État en part du PIB (5 %). */
export const TRESOR_PART_PIB_INITIALE = 0.05;
/**
 * Plafond du Trésor = son niveau de départ (étape 03C, audit défaut 5). Un
 * vrai État garde une réserve de trésorerie modeste et rembourse sa dette avec
 * un excédent : au-delà de ce plafond, l'excédent rembourse la dette.
 * Valeur de jeu (estimation, voir docs/recherches/a_verifier.md).
 */
export const TRESOR_PART_PIB_MAX = TRESOR_PART_PIB_INITIALE;

/**
 * Hausse d'impôts : marge maximale de recettes supplémentaires, en points de
 * PIB AU-DESSUS des recettes réelles de départ (étape 03C, audit défaut 3).
 * Le plafond se mesure toujours à partir des recettes de départ (règle 20) :
 * il ne peut jamais être en dessous. L'efficacité d'une hausse diminue
 * progressivement (forte au début, nulle vers départ + 10 points).
 * CHOIX DE JEU, sans source exacte (voir docs/recherches/a_verifier.md).
 */
export const MARGE_HAUSSE_RECETTES_PIB = 10;

/** Pression fiscale de référence (recettes publiques en % du PIB) : repère de popularité et de croissance. */
export const TAUX_IMPOTS_REPERE = 18;
/** Pression fiscale initiale : bornes et effet de la richesse du pays. */
export const TAUX_IMPOTS_MIN = 8;
export const TAUX_IMPOTS_MAX = 40;
export const TAUX_IMPOTS_EFFET_RICHESSE = 7;

/**
 * Taux d'intérêt annuel sur la dette : de 2 % (dette faible) jusqu'à 6 % (dette très élevée).
 * Taux d'intérêt : la prime de risque peut ajouter jusqu'à TAUX_INTERET_EFFET_MAX
 * points au taux implicite de départ (étape 03C, point 2).
 */
export const TAUX_INTERET_EFFET_MAX = 4;
/** Points de dette (en % du PIB) au-delà de la tolérance des marchés pour atteindre le taux maximal. */
export const TAUX_INTERET_MONTANT = 60;
/**
 * Transmission de l'inflation au coût nominal de la dette : le taux nominal
 * versé par l'État inclut une part de l'inflation du pays (les obligations
 * nominales rémunèrent l'inflation attendue). 0,4 = transmission progressive
 * (40 % de l'inflation se transmet au coût de la dette). Valeur calibrée pour
 * éviter un cercle vicieux inflation→intérêts→déficit→inflation (étape 03C,
 * point 1 : la dette reste proche des projections FMI).
 */
export const TRANSMISSION_INFLATION = 0.4;
/** Inflation de référence des États-Unis, pour le calcul de la dépréciation de la dette en devises. */
export const INFLATION_USA_REFERENCE = 3.0;
/**
 * Multiplicateur de crise des marchés : plafond théorique absolu de la dette
 * (tolérance × ce facteur). La crise ne se déclenche PLUS à ce seuil dès le
 * départ (problème 0a : aucun pays ne démarre en crise). Elle se déclenche
 * quand l'EXCÈS de dette augmente fortement depuis le départ (voir
 * CRISE_MARCHES_SEUIL_ECART).
 */
export const CRISE_MARCHES_MULTIPLICATEUR = 1.5;
/**
 * Seuil d'écart de l'excès de dette (normalisé 0–1) qui déclenche la crise
 * des marchés : la crise se produit quand l'excès de dette AUGMENTE de plus
 * de ce seuil par rapport au départ (règle 20 : on part du réel, la crise
 * est une variation, pas une situation de départ).
 */
export const CRISE_MARCHES_SEUIL_ECART = 0.25;
/**
 * Seuil (en points de PIB) d'augmentation de la dette des MARCHÉS par
 * rapport au départ qui déclenche la crise. La crise ne se déclenche que si
 * la dette des marchés (hors dette concessionnelle) dépasse aussi
 * tolérance × CRISE_MARCHES_MULTIPLICATEUR. Ainsi aucun pays ne démarre en
 * crise (problème 0a), même si sa dette de départ est déjà au-dessus de la
 * tolérance (Argentine, Égypte).
 */
export const CRISE_MARCHES_SEUIL_DETTE = 15;
/**
 * Plafond des intérêts en % du PIB : garde-fou contre les valeurs absurdes
 * seulement (valeur de jeu). Il doit rester AU-DESSUS des vrais chiffres :
 * relevé de 12 à 20 (audit 03C, correction 2) car le FMI prévoit des intérêts
 * nets de 14,5 % du PIB pour l'Égypte en 2026 (solde primaire +3,1 − solde
 * global −11,4) ; le plafond de 12 coupait 2,5 points de vrais intérêts.
 */
export const CHARGE_INTERETS_MAX_PIB = 20;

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
export const CROISSANCE_EFFET_INFRASTRUCTURES = 0.02;
export const CROISSANCE_EFFET_EDUCATION = 0.015;
export const CROISSANCE_EFFET_STABILITE = 0.02;
export const CROISSANCE_EFFET_CORRUPTION = 0.02;

/**
 * Multiplicateurs budgétaires (FMI, Batini et al. 2014, TNM/14/04) : une
 * variation des dépenses ou des recettes crée un écart de NIVEAU du PIB
 * (pas de taux de croissance — audit défaut 1). Forme de la réponse à une
 * mesure MAINTENUE, d'après la source : environ multiplicateur × variation la
 * 1re année, maximum la 2e année (10 à 30 % de plus), puis l'écart disparaît
 * en ~5 ans « même si les mesures sont permanentes ».
 * Les multiplicateurs par groupe (avancés / émergents-pauvres) sont dans
 * src/data/recherche_economique.ts (données de recherche, règle 18).
 *
 * Les 3 réglages ci-dessous donnent cette forme (calibrage, valeurs de jeu) :
 * écart de niveau du PIB pour une mesure maintenue, en multiples de
 * « multiplicateur × variation » = 0,95 (1 an), 1,08 (2 ans, +14 %), 0,71
 * (3 ans), 0,37 (4 ans), 0,17 (5 ans), 0,07 (6 ans), 0 (10 ans). Jamais de
 * rebond de signe contraire. Effet sur la croissance de chaque année : +0,95,
 * +0,13, −0,37, −0,34, −0,20, −0,10 (plus forte au début, légèrement plus
 * faible quand l'effet s'efface).
 */
/** Vitesse mensuelle d'arrivée de l'impulsion budgétaire dans l'économie (~1 an). */
export const BUDGET_VITESSE_IMPULSION = 0.1;
/** Vitesse mensuelle d'ajustement de l'économie qui efface l'effet (~5 ans). */
export const BUDGET_VITESSE_AJUSTEMENT = 0.09;
/** Échelle de l'écart de niveau : 1re année ≈ multiplicateur × variation. */
export const BUDGET_ECHELLE_ECART = 4.1;
/**
 * Facteur de récession des multiplicateurs : plus fort quand la croissance
 * est en dessous de la trajectoire (jusqu'à ×1,7 aux États-Unis, Auerbach et
 * Gorodnichenko 2012).
 */
export const RECESSION_EFFET_MAX = 0.7;
/** Écart de croissance (en points) qui sature le facteur de récession au maximum. */
export const RECESSION_SEUIL = 3;

/** Effet de l'inflation forte sur la croissance (déjà présent, réutilisé). */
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

/** L'inflation augmente quand les dépenses dépassent beaucoup les recettes (cahier des charges, 2.3). */
export const INFLATION_EFFET_DEFICIT = 0.1;
export const INFLATION_EFFET_DEFICIT_MAX = 3;
export const INFLATION_CONVERGENCE = 0.08;
/** Variation maximale de l'inflation d'un mois au suivant, en points. */
export const INFLATION_VARIATION_MAX = 4;

/* -------------------------- Chômage ------------------------------- */

export const CHOMAGE_CONVERGENCE = 0.02;
export const CHOMAGE_EFFET_CROISSANCE = 0.01;
export const CHOMAGE_CROISSANCE_REPERE = 2.5;
export const CHOMAGE_VARIATION_MAX = 0.3;
/**
 * Loi d'Okun (problème 3, Ball, Leigh, Loungani 2017 ; Ball et al. 2016) :
 * la variation du chômage ≈ coefficient × écart de croissance (réel −
 * trajectoire FMI). Le coefficient propre à chaque pays est dans
 * src/data/recherche_economique.ts (données de recherche). CHOMAGE_OKUN_ECART
 * est l'échelle de transmission (1,0 = la variation annuelle du chômage
 * égale le coefficient × l'écart de croissance).
 */
export const CHOMAGE_OKUN_ECART = 1.0;

/* --------------------- Société et population ----------------------- */

/** Vitesse de convergence (par mois) des indices sociaux et variation maximale. */
export const SOCIETE_CONVERGENCE = 0.03;
export const SOCIETE_VARIATION_MAX = 0.3;
export const CRIMINALITE_CONVERGENCE = 0.05;
export const CIBLE_SANTE_EFFET_DEPENSES = 1.4;
export const CIBLE_SANTE_EFFET_CORRUPTION = 0.15;
export const CIBLE_INFRASTRUCTURES_EFFET_DEPENSES = 1.5;
export const CIBLE_INFRASTRUCTURES_EFFET_CORRUPTION = 0.1;
export const CIBLE_ENVIRONNEMENT_EFFET_CORRUPTION = 0.2;
export const CIBLE_ENVIRONNEMENT_EFFET_CROISSANCE = 1.5;
export const CIBLE_ENVIRONNEMENT_BONUS_BUDGET_FAIBLE = 5;
export const CIBLE_ENVIRONNEMENT_SEUIL_DEPENSES = 10;
export const CIBLE_CRIMINALITE_EFFET_CORRUPTION = 0.35;
export const CIBLE_CRIMINALITE_SEUIL_CHOMAGE = 8;
export const CIBLE_CRIMINALITE_EFFET_CHOMAGE = 0.8;
export const CIBLE_CRIMINALITE_EFFET_EDUCATION = 0.1;
/**
 * Étape 05, plan §4a — effets PAR POSTE de dépenses (choix de jeu) :
 * une hausse de dépenses d'un poste crée un « écart équivalent » (points de
 * PIB) qui pousse l'indice concerné vers sa cible.
 */
/** Sécurité → criminalité : un écart de dépenses sécurité réduit la criminalité. */
export const CIBLE_CRIMINALITE_EFFET_SECURITE = 1.0;
/** Défense → soutien de l'armée : un écart de dépenses défense augmente le soutien (Powell 2012). */
export const SOUTIEN_ARMEE_EFFET_BUDGET = 1.0;
/** Social → tensions sociales : un écart de dépenses sociales réduit les tensions. */
export const TENSIONS_EFFET_SOCIAL = 0.5;
/**
 * Population : la croissance démographique de référence est celle du pays
 * (profil, ex. Japon −0,5 %, Nigéria +2,4 %) ; l'écart de santé la corrige
 * légèrement. Bornes de sécurité très larges.
 */
export const POPULATION_EFFET_SANTE = 0.01;
export const POPULATION_CROISSANCE_MIN = -2;
export const POPULATION_CROISSANCE_MAX = 4;

/* ---------------- Réalisme des pays (docs/profils_pays.md) ---------------- */

/** Sensibilité « moyenne mondiale » : 50 → les multiplicateurs valent ×1. */
export const SENSIBILITE_REFERENCE = 50;
/** Le secteur informel réduit le taux réellement collecté : facteur de division (200 = moitié à 100 % d'informel). */
export const INFORMEL_DIVISEUR = 200;
/**
 * Réaction à une hausse d'impôts : plus la tolérance aux impôts est faible,
 * plus la population sanctionne vite et fort. Formule super-linéaire pour que
 * les pays à très faible tolérance (Arabie saoudite, 10/100) réagissent
 * nettement plus fort que les autres : (100 − tolérance) ÷ (tolérance + 20).
 */
export const REACTION_IMPOTS_BASE = 100;
export const REACTION_IMPOTS_DIVISEUR = 20;

/* --------------------- Usure du pouvoir et lune de miel -------------------- */

/** Bonus de popularité de départ au début du mandat (effet « lune de miel »). */
export const HONEYMOON_DEPART = 6;
/** Durée de décroissance du bonus de lune de miel, en mois (exponentielle). */
export const HONEYMOON_DECROISSANCE_MOIS = 10;
/** Usure mensuelle de base de la popularité sans aucune action, en points. */
export const USURE_MOIS_BASE = 0.06;
/** Modulation de l'usure par la confiance dans les institutions (0 = pas d'effet). */
export const USURE_EFFET_CONFIANCE = 1;
/**
 * Modulation de l'usure par le type de système : un dirigeant élu par le
 * parlement dépend moins directement de la popularité (usure plus faible)
 * qu'un président au suffrage direct (étape 03C, ZAF : usure progressive).
 */
export const USURE_MODULATION_PARLEMENTAIRE = 0.6;
/** Durée de décroissance de l'usure (l'usure ralentit avec le temps). */
export const USURE_DECROISSANCE_MOIS = 12;

/* ------------------- Niveaux de jeu (choix du joueur) -------------------- */

/**
 * Multiplicateurs de niveau de jeu : aide et sévérité du hasard
 * (séparation difficulté du pays — réalité — / niveau de jeu — choix).
 * « decouverte » = aide, « impitoyable » = sévérité, « réaliste » = neutre.
 */
export const MULTIPLICATEURS_NIVEAU_JEU = {
  decouverte: { negatif: 0.8, positif: 1.2 },
  réaliste: { negatif: 1, positif: 1 },
  impitoyable: { negatif: 1.2, positif: 0.8 },
} as const;

/* --------------------------- Effets différés ------------------------------ */

/** Durées typiques des effets différés (feuille de route §2.5), en mois. */
export const DELAI_COURT_MOIS = 12; // 0–1 an
export const DELAI_MOYEN_MOIS = 36; // 1–3 ans
export const DELAI_LONG_MOIS = 96; // 3–8 ans

/* ------------------------ Capacité de l'État ------------------------------ */

/**
 * Capacité de l'État (« annoncer ≠ réaliser ») : une capacité faible réduit
 * l'efficacité des dépenses publiques sur les indices sociaux (feuille de route §2.5).
 * Effet maximal à capacité 0 et nul à capacité 100.
 */
export const CAPACITE_ETAT_EFFET_MAX = 0.5;
export const CAPACITE_ETAT_REFERENCE = 100;

/* --------------------------- Tensions sociales ----------------------------- */

/** Niveau de départ minimal des tensions sociales (pays très calmes). */
export const TENSIONS_BASE_MIN = 10;
/** Effet de la culture de contestation du pays sur le niveau de départ des tensions. */
export const TENSIONS_EFFET_CONTESTATION = 0.6;
/** Les tensions augmentent avec le chômage au-dessus du niveau structurel. */
export const TENSIONS_EFFET_CHOMAGE = 0.5;
/** Les tensions augmentent avec l'inflation au-dessus du niveau de départ. */
export const TENSIONS_EFFET_INFLATION = 0.1;
/** Les tensions diminuent quand la popularité est au-dessus de 50. */
export const TENSIONS_EFFET_POPULARITE = 0.1;
/** Vitesse de convergence des tensions (comme la criminalité). */
export const TENSIONS_CONVERGENCE = 0.05;
/** Variation maximale mensuelle des tensions. */
export const TENSIONS_VARIATION_MAX = 0.4;


/* ------------------------- Politique ------------------------------ */

export const POPULARITE_REPERE = 50;
export const POPULARITE_CONVERGENCE = 0.07;
export const POPULARITE_VARIATION_MAX = 3;
export const POPULARITE_BRUIT = 1;
export const POPULARITE_SEUIL_INFLATION = 4;
export const POPULARITE_EFFET_INFLATION = 0.15;
export const POPULARITE_EFFET_INFLATION_MAX = 8;
export const POPULARITE_SEUIL_CHOMAGE = 8;
export const POPULARITE_EFFET_CHOMAGE = 0.1;
/**
 * Effet du chômage sur la popularité — révisé (étape 03C, point 3) :
 * chaque point de chômage AU-DESSUS du niveau habituel coûte entre 1 et 3
 * points de popularité, modulé par la sensibilité du pays (Macri & Adrangi
 * 2019, Berlemann & Enkelmann 2013). L'effet s'installe progressivement sur
 * 6–12 mois (convergence de la popularité vers sa cible) et est ASYMÉTRIQUE :
 * une baisse du chômage fait monter la popularité ~2× moins que la hausse
 * n'en fait descendre (Mueller 1970).
 */
/** Coefficient de l'écart (chômage − chômage structurel) sur la popularité. */
export const POPULARITE_EFFET_CHOMAGE_ECART = 2.8;
/** Coefficient du niveau absolu du chômage (au-dessus du seuil) sur la popularité. */
export const POPULARITE_EFFET_CHOMAGE_NIVEAU = 0.05;
/** Asymétrie : une baisse du chômage (écart négatif) fait monter la popularité × ce facteur (0,5 = 2× moins). */
export const POPULARITE_CHOMAGE_ASYMMETRIE = 0.5;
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
export const STABILITE_EFFET_POPULARITE = 0.25;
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

/**
 * Seuils de coup d'État propres à chaque pays selon son rôle politique de
 * l'armée (docs/profils_pays.md) : plus l'armée pèse dans la politique, plus
 * elle intervient tôt (seuils hauts) et avec une probabilité forte.
 */
export const SEUIL_COUP_ARMEE_BASE = 30;
export const SEUIL_COUP_ARMEE_EFFET_ROLE = 0.3;
export const SEUIL_COUP_STABILITE_BASE = 30;
export const SEUIL_COUP_STABILITE_EFFET_ROLE = 0.15;
export const PROBA_COUP_EFFET_ROLE = 0.5; // proba = base × (0,5 + rôle ÷ 100)

/** Ajustements du mode « Situation réelle 2026 » selon le régime actuel du pays (petits écarts, neutres). */
export const AJUSTEMENTS_MODE_REEL: Record<string, Partial<{
  popularite: number;
  stabilite: number;
  soutienArmee: number;
  soutienParlement: number;
  liberte: number;
}>> = {
  transition_militaire: { soutienArmee: 10, soutienParlement: -15, liberte: -8, stabilite: 3 },
  instabilite_gouvernementale: { popularite: -5, stabilite: -3 },
  polarisation_bipartisane: { stabilite: -2 },
  guerre_sanctions: { popularite: -5, stabilite: -5 },
  polarisation_pre_election: { popularite: -3 },
  reformes_et_insecurite: { popularite: -3, stabilite: -5 },
  coalition_rearmement: {},
  parti_dominant_vieillissement: { popularite: -3 },
  gouvernement_unite_nationale: { popularite: -6, stabilite: -3 },
  monarchie_stable_investissements: {},
  domination_militaire_crise_economique: { stabilite: 3, popularite: -4 },
  vision_2030_diversification: {},
  ajustement_et_desinflation: { popularite: -8, stabilite: -4 },
  parti_unique_crise_immobiliere: {},
  coalition_dominante: {},
};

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
  'tensions',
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

/* ==================== ÉTAPE 04 : temps, capital politique, sondage ==================== */
/* Tous les réglages suivants sont des CHOIX DE JEU (pas de source exacte),
   rassemblés ici pour pouvoir les ajuster sans toucher au code (AGENTS.md). */

/** Temps de simulation : CHOIX DE JEU. Un mois toutes les N secondes. */
export const TEMPS_PAUSE = 0;
export const TEMPS_UN_MOIS_SECONDES = 30; // ▶ : un mois toutes les 30 s
export const TEMPS_ACCELERE_SECONDES = 10; // ⏩ : un mois toutes les 10 s

/** Capital politique : CHOIX DE JEU. Niveau de départ et maximum. */
export const CAPITAL_DEPART = 30;
export const CAPITAL_MAX = 100;
/** Coefficients du gain mensuel de capital politique (CHOIX DE JEU).
 *  gain = BASE + 4 × (popularité ÷ 100) + 2 × (soutien parlement ÷ 100)
 *        + 2 × (stabilité ÷ 100)  → entre 2 et 10 hors lune de miel. */
export const CAPITAL_GAIN_BASE = 2;
export const CAPITAL_GAIN_POPULARITE = 4;
export const CAPITAL_GAIN_PARLEMENT = 2;
export const CAPITAL_GAIN_STABILITE = 2;
/** Lune de miel du capital politique : +3 le 1er mois, décroît jusqu'à 0 au 7e mois.
 *  Idée source : Paul Light, « The President's Agenda » (1982). CHOIX DE JEU. */
export const CAPITAL_LUNE_DE_MIEL = 3;
// Correction série 2, point F1 : le 1er mois = indice 0 ; le bonus doit être 0
// au 7e mois (indice 6), donc la décroissance s'étale sur 6 mois.
export const CAPITAL_LUNE_DECROISSANCE_MOIS = 6;
/** Multiplicateur du gain selon le niveau de jeu (CHOIX DE JEU, feuille de route). */
export const CAPITAL_MULTIPLICATEUR_NIVEAU = {
  decouverte: 1.5,
  réaliste: 1,
  impitoyable: 0.7,
} as const;

/** Coûts des actions en capital politique. UN SEUL tableau : les étapes
 *  suivantes ajouteront des lignes sans toucher au code (AGENTS.md). */
export const COUTS_ACTIONS: Record<string, number> = {
  discours_nation: 10,
  proposition_loi: 10,
  negociation: 1,
  '49_3': 25,
  dnu: 25,
  mesure_provisoire: 25,
  ordonnance: 25,
  decret_loi: 25,
  decret: 25,
  dahir: 25,
  decret_royal: 25,
  veto: 10,
  dissolution: 40,
  referendum: 30,
  revision_constitutionnelle: 50,
  /** Etape 05 : valider un budget (cout fixe, sans multiplicateur de niveau). */
  budget: 10,
  /** Étape 08 : nommer un ministre (poste vide). */
  ministre_nommer: 5,
  /** Étape 08 : renvoyer un ministre. */
  ministre_renvoyer: 10,
  /** Étape 08 : renvoyer un ministre fidèle (loyauté ≥ 8) ou partenaire. */
  ministre_renvoyer_fidele: 20,
  /** Étape 08 : remaniement (jusqu'à 5 postes). */
  remaniement: 25,
  /** Étape 08 : entretien avec un ministre (loyauté +1, max 1 par mois). */
  ministre_entretien: 3,
  /** Réprimer une manifestation ou une grève (étape 10 §7). */
  reprimer: 20,
};

/** Retrouve le coût d'une action en capital politique. */
export function coutAction(action: string): number {
  return COUTS_ACTIONS[action] ?? 0;
}

/**
 * Marges d'erreur du sondage par PAYS (CHOIX DE JEU, point 5). Tableau par
 * code ISO, selon le spec :
 * - ±3 : FRA, USA, DEU, JPN (pays avancés — sondage de 1000 personnes ≈ ±3,1
 *   pts à 95 % de confiance, source statistique de base) ;
 * - ±8 : MDG, NGA (pays à faible revenu) ;
 * - ±5 : tous les autres (RUS, BRA, IND, ZAF, MAR, EGY, ARG) ;
 * - CHN, SAU : base ±5, puis estimation des services ×1,5 → ±7,5 (voir
 *   SEUIL_SONDAGE_ESTIMATION_MULTIPLICATEUR). */
export const MARGES_SONDAGE: Record<string, number> = {
  FRA: 3,
  USA: 3,
  DEU: 3,
  JPN: 3,
  MDG: 8,
  NGA: 8,
  RUS: 5,
  BRA: 5,
  IND: 5,
  ZAF: 5,
  MAR: 5,
  EGY: 5,
  ARG: 5,
  CHN: 5,
  SAU: 5,
};

/** Marge par défaut si un pays n'est pas dans le tableau (repli prudent). */
export const SEUIL_SONDAGE_MARGE_DEFAUT = 5;
/** Marge multipliée par 1,5 pour les pays sans sondage politique indépendant
 *  (régime parti_unique / monarchie_absolue : estimation des services).
 *  CHOIX DE JEU inspiré de la réalité (gameplay 3.4). */
export const SEUIL_SONDAGE_ESTIMATION_MULTIPLICATEUR = 1.5;
/** Marge selon le niveau de jeu (CHOIX DE JEU, feuille de route tableau niveaux). */
export const SEUIL_SONDAGE_MULTIPLICATEUR_NIVEAU = {
  decouverte: 0, // chiffre exact
  réaliste: 1,
  impitoyable: 2,
} as const;

/**
 * Seuils du briefing (CHOIX DE JEU, point 3) : un point n'est affiché que s'il
 * dépasse le seuil de sa statistique, avec la bonne unité. Les indices sur 100
 * utilisent 0,3 ; les taux en % utilisent un seuil plus fin ; la population et
 * les montants monétaires utilisent un seuil RELATIF (fraction de la valeur),
 * pour ne pas faire du bruit avec des variations forcément grandes.
 */
export const SEUIL_BRIEFING: Record<string, number> = {
  // Indices sur 100.
  popularite: 0.3,
  stabilite: 0.3,
  tensions: 0.3,
  sante: 0.3,
  education: 0.3,
  infrastructures: 0.3,
  environnement: 0.3,
  criminalite: 0.3,
  liberte: 0.3,
  soutienArmee: 0.3,
  soutienParlement: 0.3,
  puissanceMilitaire: 0.3,
  // Taux en % (points).
  croissance: 0.05,
  inflation: 0.2,
  chomage: 0.1,
  // Dette en % du PIB (points).
  dette: 0.2,
  // Montants monétaires et population : seuil RELATIF (fraction de la valeur).
  pib: 0.005,
  tresor: 0.005,
  population: 0.001,
};
/** Seuil de popularité d'alerte (popularité sous ce seuil → alerte rouge). */
export const BRIEFING_ALERTES_POPULARITE = 30;
/** Écart d'inflation par rapport à la trajectoire FMI de l'année qui déclenche
 *  une alerte rouge (inflation > trajectoire FMI + cet écart, en points). */
export const BRIEFING_ALERTES_INFLATION_ECART = 5;
/** Le Trésor sous ce nombre de mois de dépenses déclenche une alerte rouge. */
export const BRIEFING_ALERTES_TRESOR_MOIS = 1;

/** Mois d'attente entre deux « Discours à la nation » (CHOIX DE JEU). */
export const DISCOURS_INTERVALLE_MOIS = 3;
/**
 * Effet « Discours à la nation » sur la popularité (CHOIX DE JEU, point 6) :
 * +1,0 le mois suivant le discours, puis −0,5 le mois d'après, puis −0,5 encore
 * le mois d'après. L'effet net revient à 0 en 2 mois (George C. Edwards III,
 * « On Deaf Ears », 2003 ; +1/2 mois = CHOIX DE JEU). L'effet passe par les
 * effets différés : un effet par mois d'impact.
 */
export const DISCOURS_EFFETS_POPULARITE: number[] = [1, -0.5, -0.5];
export const DISCOURS_EFFETS_DELAIS_MOIS: number[] = [1, 2, 3];

/** Graine réservée au générateur du sondage (séparé du générateur du tour,
 *  point 5 : le sondage a sa propre graine, indépendamment des tirages du
 *  moteur). */
export const GRAINE_SONDAGE = 7919;
