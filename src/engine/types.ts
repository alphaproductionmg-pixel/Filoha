/**
 * Types du moteur de simulation (pure TypeScript, aucun import React).
 * Ces types sont la base de toutes les données du jeu (voir cahier des charges, parties 2.2 et 2.3).
 */

import type { CauseStat } from "./causes";

/** Langues du jeu. */
export type Langue = "fr" | "en";

/** Continents (clés traduites dans src/i18n). */
export type Continent =
  "afrique" | "europe" | "asie" | "amerique_nord" | "amerique_sud" | "oceanie";

/** Régimes politiques (clés traduites dans src/i18n). */
export type Regime =
  | "republique_presidentielle"
  | "republique_parlementaire"
  | "republique_semi_presidentielle"
  | "monarchie_parlementaire"
  | "monarchie_constitutionnelle"
  | "monarchie_absolue"
  | "parti_unique";

/** Niveaux de difficulté d'une partie. */
export type Difficulte = "facile" | "normal" | "difficile";

/** Idéologies politiques du président. */
export type Ideologie = "gauche" | "centre" | "droite" | "autoritaire";

/** Genre du président. */
export type Genre = "feminin" | "masculin";

/**
 * Mode de départ d'une partie (docs/profils_pays.md) :
 * « reel_2026 » = la vraie situation politique, économique et géopolitique du
 * pays au 1er janvier 2026 ; « classique » = institutions normales du pays,
 * sans crise particulière au départ.
 */
export type ModeDepart = "reel_2026" | "classique";

/** Types de systèmes politiques (docs/profils_pays.md, section 3). */
export type TypeSystemePolitique =
  | "presidentiel"
  | "semi_presidentiel"
  | "parlementaire"
  | "monarchie_constitutionnelle_forte"
  | "monarchie_absolue"
  | "parti_unique";

/** Mode de scrutin pour l'élection du dirigeant (feuille de route §2.3). */
export type ModeScrutin =
  | "direct_1_tour"
  | "direct_2_tours"
  | "grands_electeurs"
  | "elu_par_parlement"
  | "aucune_election";

/** Limite de mandats du dirigeant (feuille de route §2.3). */
export type LimiteMandats =
  "2_consecutifs" | "2_a_vie" | "1_unique" | "illimite";

/** Niveaux de jeu (choix du joueur) : aide et sévérité du hasard (feuille de route §2.2). */
export type NiveauDeJeu = "decouverte" | "réaliste" | "impitoyable";

/** Comment le joueur peut perdre le pouvoir dans ce pays. */
export type ModePertePouvoir =
  | "election"
  | "election_legislative"
  | "election_intermediaire"
  | "motion_censure"
  | "coalition_perdue"
  | "destitution"
  | "revolution"
  | "coup_etat"
  | "coup_etat_palais"
  | "destabilisation_elites"
  | "congres_parti"
  | "instabilite_sociale"
  | "demission_interne_parti"
  | "succession_familiale";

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
  /**
   * Croissance annuelle de long terme du pays, en % (champ optionnel) :
   * elle reflète la démographie, l'émergence économique… Si absent, le moteur
   * la calcule à partir du niveau de développement (rattrapage).
   */
  croissance_potentielle?: number;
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
  /** Âge du personnage (étape 13, partie 1). */
  age?: number;
  /** Groupe ethnique du président (NGA), tiré au démarrage parmi les trois groupes du pays. */
  groupe?: string;
  /** Choix faits à l'écran de création (étape 13B partie 1). */
  habitudesInitiales?: import("./sante").HabitudesVie;
  familleInitiale?: import("./sante").FamilleDirigeant;
}

/**
 * Toutes les statistiques du pays (cahier des charges, partie 2.2).
 * Elles évoluent chaque mois avec le moteur de simulation.
 */
export interface Statistiques {
  /** Opinion du peuple sur le président, 0–100 %. */
  popularite: number;
  /** Risque de révolte ou de coup d'État si la valeur est basse, 0–100. */
  stabilite: number;
  /**
   * Tensions sociales : grèves, manifestations, contestation (0–100).
   * Séparée de la stabilité : une démocratie où l'on manifeste beaucoup n'est
   * pas forcément au bord de l'effondrement (étape 03C, docs/feuille_de_route.md).
   */
  tensions: number;
  /** Produit intérieur brut RÉEL, en milliards de dollars (croissance réelle). */
  pib: number;
  /**
   * Produit intérieur brut NOMINAL, en milliards de dollars
   * (croissance réelle + inflation). Utilisé pour la dette, les recettes
   * et les ratios (étape 03C : l'inflation grignote la dette en % du PIB).
   */
  pibNominal: number;
  /** Évolution annuelle du PIB, en pourcentage. */
  croissance: number;
  /** Argent disponible dans les caisses de l'État, en milliards de dollars. */
  tresor: number;
  /**
   * Dette publique TOTALE, en milliards de dollars (valeur en monnaie locale) :
   * toujours égale à `detteLocale + detteDevises`, recalculée chaque mois
   * (étape 03C, audit défaut 2).
   */
  dette: number;
  /** Dette en monnaie locale, en milliards de dollars. Le déficit s'y ajoute. */
  detteLocale: number;
  /**
   * Dette en devises étrangères, en milliards de dollars (valeur en monnaie
   * locale). Grandit avec la dépréciation de la monnaie du pays.
   */
  detteDevises: number;
  /**
   * Taux d'intérêt EFFECTIF sur l'ensemble de la dette, en % par an.
   * Départ = taux implicite (intérêts 2024 ÷ dette 2024). Évolue progressivement :
   * chaque année, la part arrivant à échéance (1/durée) est réempruntée au
   * taux du moment (taux de départ + prime de risque) (étape 03C, point 2).
   */
  tauxInteretEfficace: number;
  /** Hausse des prix, en pourcentage. */
  inflation: number;
  /** Chômage, en pourcentage. */
  chomage: number;
  /**
   * Effet des décisions budgétaires sur le NIVEAU du PIB (étape 03C, audit
   * défaut 1 — FMI, Batini et al. 2014, TNM/14/04 : l'effet sur la production
   * atteint son maximum la 2e année puis disparaît en ~5 ans, même si la
   * mesure est maintenue). Trois états internes :
   * - `impulsionBudgetMontee` et `impulsionBudget` : la demande créée par la
   *   décision arrive progressivement dans l'économie (~1 an) ;
   * - `ajustementBudget` : l'économie s'ajuste lentement (prix, taux,
   *   éviction) et efface l'effet en ~5 ans.
   * `ecartPibBudget` = écart de NIVEAU du PIB réel dû au budget, en % (0 sans
   * action). La croissance de l'année = croissance hors budget + variation de
   * cet écart.
   */
  impulsionBudgetMontee: number;
  impulsionBudget: number;
  ajustementBudget: number;
  ecartPibBudget: number;
  /**
   * Croissance HORS effet de niveau budgétaire (trajectoire FMI + effets
   * structurels + bruit), en % par an. La croissance affichée (`croissance`)
   * = cette valeur + variation de l'écart de niveau budgétaire.
   */
  croissanceHorsBudget: number;
  /**
   * Croissance de référence SANS ACTION, en % par an : la trajectoire FMI
   * suivie au même rythme que l'économie, sans décisions du joueur ni
   * événements (audit 03C, correction 4). Le facteur de récession ne se
   * déclenche que si la croissance passe SOUS cette référence.
   */
  croissanceReference: number;
  /** Corruption, 0 (faible) à 100 (très élevée). */
  corruption: number;
  /** Sécurité / criminalité, 0 à 100 (100 = criminalité très forte). */
  criminalite: number;
  /** Qualité du système de santé, 0–100. */
  sante: number;
  /** Qualité du système éducatif, 0–100. */
  education: number;
  /** Routes, électricité, internet… 0–100. */
  infrastructures: number;
  /** Qualité de l'environnement, 0–100. */
  environnement: number;
  /** Score militaire, 0–100. */
  puissanceMilitaire: number;
  /** Liberté / démocratie, 0–100. */
  liberte: number;
  /** Soutien de l'armée, 0–100 (si bas → risque de coup d'État). */
  soutienArmee: number;
  /** Soutien du parlement, 0–100 (nécessaire pour voter les lois). */
  soutienParlement: number;
  /** Nombre d'habitants. */
  population: number;
}

/**
 * Choix fiscaux de l'État.
 * À l'étape 03 : deux valeurs globales ; l'écran Budget et l'écran Impôts
 * (étape 05) les remplaceront par le détail des impôts et des 16 ministères.
 */
export interface PolitiqueFiscale {
  /** Recettes publiques annuelles (pression fiscale totale), en % du PIB. */
  tauxImpots: number;
  /** Dépenses publiques annuelles hors intérêts de la dette, en % du PIB. */
  depensesPubliquesPourcentPib: number;
  /**
   * Facteur de croissance selon le TYPE d'impot (plan étape 05, §4b ;
   * classement OCDE, Arnold 2008) : 1 = neutre (défaut). Il pondère les
   * recettes RÉELLEMENT collectées pour le calcul de l'effet budgétaire sur
   * la croissance (les impôts nuisibles freinent plus le PIB). Calculé par
   * `agregerBudget` à partir des lignes du budget détaillé.
   */
  facteurCroissanceImpots?: number;
}

/* ------------------------------------------------------------------ */
/* Profils des pays (docs/profils_pays.md) — types + données prêts      */
/* pour les étapes 07 (événements), 09 (lois) et 13 (fins de partie).   */
/* ------------------------------------------------------------------ */

/** Système politique réel du pays : comment on gouverne et comment on perd le pouvoir. */
export interface SystemePolitique {
  type: TypeSystemePolitique;
  titre_dirigeant: NomTraduit;
  /** Durée d'un mandat en années ; 0 = pas d'élections. */
  duree_mandat: number;
  /** Limite de mandats (feuille de route §2.3). */
  limite_mandats: LimiteMandats;
  /** Mode de scrutin du dirigeant (feuille de route §2.3). */
  mode_scrutin: ModeScrutin;
  /** Pouvoirs du dirigeant (décrets, budget, nominations, armées…). */
  pouvoirs_dirigeant: string[];
  /** Délais institutionnels (temps de traitement, dissolution, référendum…). */
  delais_institutionnels: string[];
  /** Contre-pouvoirs (parlement, justice, médias, armée…). */
  contre_pouvoirs: string[];
  mode_perte_pouvoir: ModePertePouvoir[];
  /** true si des élections intermédiaires existent (mi-mandat USA/ARG, législatives anticipées…). */
  elections_intermediaires: boolean;
  /** true si le parlement peut renverser l'exécutif (motion de censure, coalition perdue). */
  parlement_peut_renverser: boolean;
  /** true si des coalitions sont nécessaires pour gouverner. */
  coalitions_necessaires: boolean;
}

/** Un événement politique programmé dans le scénario du pays. */
export interface EvenementProgramme {
  /** Date au format « AAAA-MM ». */
  date: string;
  type: string;
}

/**
 * Un scénario de jeu = un pays + une époque (feuille de route §2.7).
 * La donnée réside dans src/data/scenarios/<PAYS>_<ANNE>.json ; le moteur est
 * générique : ajouter un pays ou une époque = ajouter un fichier.
 */
export interface Scenario {
  /** Identifiant unique, ex. « MDG_2026 ». */
  id: string;
  /** Code ISO du pays. */
  pays: string;
  /** Année de départ du scénario. */
  annee: number;
  /** Identifiant du régime actuel (ex. « transition_militaire »). */
  regime_actuel: string;
  description: NomTraduit;
  evenements_programmes: EvenementProgramme[];
  /** Sources des données du scénario (feuille de route §1.4). */
  sources: string[];
  /** Date de vérification des données du scénario. */
  date_verification: string;
}

/**
 * Indicateurs de réalisme du pays (feuille de route §2.4).
 * Chaque valeur porte sa source, sa date de vérification et son statut.
 */
export interface IndicateurRealiste {
  /** Valeur numérique ou texte. */
  valeur: number | string;
  /** Source de la donnée. */
  source: string;
  /** Date de vérification (AAAA-MM). */
  date_verification: string;
  /** Statut : verifie / estimation / a_verifier. */
  statut: "verifie" | "estimation" | "a_verifier";
}

/** Indicateurs de réalisme du pays (feuille de route §2.4). */
export interface IndicateursRealisme {
  /** Accès à l'électricité, % de la population. */
  accès_électricité: IndicateurRealiste;
  /** Accès à l'eau, % de la population. */
  accès_eau: IndicateurRealiste;
  /** Prix des aliments de base (indice ou prix de référence). */
  prix_aliments: IndicateurRealiste;
  /** Prix du carburant, USD par litre. */
  prix_carburant: IndicateurRealiste;
  /** Taux de pauvreté, % de la population. */
  pauvreté: IndicateurRealiste;
  /** Secteurs clés de l'économie, avec part de PIB estimée. */
  secteurs_cles: { nom: string; part_pib: number }[];
  /** Confiance dans la justice, 0–100. */
  confiance_justice: IndicateurRealiste;
  /** Loyauté de la police, 0–100. */
  loyaute_police: IndicateurRealiste;
  /** Liberté de la presse, 0–100. */
  liberte_presse: IndicateurRealiste;
  /** Relations avec les bailleurs (FMI, Banque mondiale…). */
  relations_bailleurs: string[];
  /** Capacité de l'État, 0–100 (« annoncer ≠ réaliser »). */
  capacite_etat: IndicateurRealiste;
  /** Emploi agricole, % de la population active (Banque mondiale, SL.AGR.EMPL.ZS). */
  emploi_agricole: IndicateurRealiste;
  /** Population urbaine, % de la population (Banque mondiale, SP.URB.TOTL.IN.ZS). */
  population_urbaine: IndicateurRealiste;
  /** Accès à Internet, % de la population (Banque mondiale, IT.NET.USER.ZS). */
  internet: IndicateurRealiste;
}

/** Monnaie du pays (réalisme économique, étape 11 et suivantes). */
export interface Monnaie {
  nom: string;
  reserve_mondiale: boolean;
  arrimee: boolean;
  /** Volatilité de change, 0–100 (50 = moyenne mondiale). */
  volatilite: number;
}

/** Économie structurelle du pays : sa « normalité » propre (docs/profils_pays.md). */
export interface EconomieStructurelle {
  /** Croissance annuelle de long terme, en %. */
  croissance_potentielle: number;
  /** Chômage de long terme (chômage officiel ; l'informel ajoute du sous-emploi), en %. */
  chomage_structurel: number;
  /** Inflation de long terme, en % (Argentine ≠ Allemagne). */
  inflation_habituelle: number;
  /** Croissance démographique annuelle, en % (négative au Japon, en Chine, en Russie). */
  croissance_population: number;
  /** Part de l'économie informelle, 0–100 : réduit les impôts réellement collectés. */
  part_informel: number;
  /** Taux de dette en % du PIB à partir duquel les marchés exigent des taux plus élevés. */
  tolerance_dette_marches: number;
  /**
   * Intérêts de départ payés sur la dette, en % du PIB (2024, FMI PFMH « ie »
   * pour la plupart ; EGY et MDG ont des sources spécifiques). La charge d'intérêts
   * mensuelle est calibrée sur cette valeur (étape 03C, point 2).
   */
  interets_pourcent_pib_depart: number;
  /**
   * Durée moyenne de la dette, en années (Banque mondiale, Kose et al. 2022).
   * Chaque année, la part arrivée à échéance (1 ÷ durée) est réempruntée au
   * taux du moment : le coût de la dette évolue progressivement (étape 03C, point 2).
   */
  duree_moyenne_dette_ans: number;
  /**
   * Part de la dette publique en DEVINESSES ÉTRANGÈRES, 0–100 (étape 03C,
   * point 2). En monnaie locale, cette part grandit avec la DÉPRÉCIATION
   * (inflation du pays − inflation USA, si positive) : l'inflation locale ne
   * réduit pas la dette locale (indexation supprimée, point 2e).
   */
  part_dette_devises: number;
  /**
   * Part de la dette extérieure CONCÉSSIONNELLE (bailleurs publics, pas les
   * marchés), 0–100. Pour un pays comme Madagascar (82,6 % concessionnelle,
   * Stratégie de la dette 2026-2028), la crise des marchés touche surtout la
   * dette intérieure : cette part n'est pas comptée dans l'excès de dette
   * des marchés (problème 0b). Par défaut 0 (aucune dette concessionnelle).
   */
  part_dette_concessionnelle?: number;
  /**
   * Solde budgétaire réel de départ (recettes − dépenses), en % du PIB
   * (négatif = déficit). Point de départ des dépenses et des recettes
   * (étape 03C, recherche FMI WEO — docs/recherches/etape-03C.md).
   */
  solde_budget_pourcent_pib: number;
  monnaie: Monnaie;
  /** Secteurs et flux dont dépend l'économie du pays. */
  dependances: string[];
}

/** Mentalité et culture politique du pays : multiplient les réactions de la population. */
export interface Mentalite {
  /** Sensibilité de la population à chaque variable, 0–100 (50 = moyenne mondiale). */
  sensibilite_inflation: number;
  sensibilite_chomage: number;
  sensibilite_prix_alimentaires: number;
  sensibilite_energie_services: number;
  /** Tolérance aux impôts : plus elle est faible, plus une hausse fait baisser la popularité. */
  tolerance_impots: number;
  /** Tolérance à la corruption : plus elle est faible, plus les scandales coûtent cher. */
  tolerance_corruption: number;
  attente_libertes: number;
  tolerance_autoritarisme: number;
  /** Force des grèves et manifestations (France ≠ Japon). */
  culture_contestation: number;
  /** Poids des religions et des chefs religieux. */
  poids_religion: number;
  /** Ralliement au drapeau en cas de crise extérieure, réaction aux concessions. */
  nationalisme: number;
  /** Confiance dans les institutions : efficacité des réformes, crédibilité des promesses. */
  confiance_institutions: number;
  /** Rôle politique de l'armée : détermine les seuils de coup d'État du pays. */
  role_politique_armee: number;
  /** Vitesse de propagation des mouvements de jeunes sur les réseaux sociaux. */
  poids_jeunesse_connectee: number;
}

/** Déclencheur d'une mémoire historique : franchir le seuil réveille le souvenir. */
export interface MemoireHistorique {
  id: string;
  declencheur: {
    /** Statistique ou situation surveillée (ex. « infrastructures », « inflation »). */
    variable: string;
    /** Seuil maximal (le souvenir se réveille si la valeur DESCEND sous ce seuil, « ≤ »). */
    seuil_max?: number;
    /** Seuil minimal (le souvenir se réveille si la valeur MONTE au-dessus de ce seuil, « ≥ »). */
    seuil_min?: number;
  };
  /** Fréquence historique réelle de l'événement mémoire (par mois). */
  frequenceMensuelle?: number;
  /** Effets multiplicateurs activés (ex. probabilite_manifestation_x : 2.5). */
  effet: Record<string, number>;
  texte: NomTraduit;
}

/** Contentieux diplomatique avec un autre pays (identifiant ISO à 3 lettres). */
export interface ContentieuxGeopolitique {
  pays: string;
  sujet: string;
}

/** Position géopolitique du pays : alliances, partenaires, rivalités, organisations. */
export interface Geopolitique {
  allies: string[];
  partenaires: string[];
  rivaux: string[];
  contentieux: ContentieuxGeopolitique[];
  organisations: string[];
}

/** Événement saisonnier récurrent du pays (cyclones, mousson, séismes…). */
export interface EvenementRecurrent {
  id: string;
  /** Mois de l'année (1 = janvier) où l'événement peut survenir. */
  mois: number[];
  /** Probabilité qu'il survienne pendant chacun de ces mois, entre 0 et 1. */
  probabilite_mensuelle: number;
}

/**
 * Profil complet d'un pays (fichier src/data/profils_pays.json).
 * Structure définie par docs/profils_pays.md, section 2.
 * Le scénario (pays + époque) réside dans src/data/scenarios/.
 */
export interface ProfilPays {
  id: string;
  systeme_politique: SystemePolitique;
  economie_structurelle: EconomieStructurelle;
  mentalite: Mentalite;
  /** Indicateurs de réalisme (feuille de route §2.4). */
  indicateurs_realisme: IndicateursRealisme;
  /** Grandes lignes de fracture de la société. */
  clivages: string[];
  memoires_historiques: MemoireHistorique[];
  geopolitique: Geopolitique;
  evenements_recurrents: EvenementRecurrent[];
  sources: string[];
  /** Année des données de référence (ex. « 2025 »). */
  date_donnees: string;
}

/* ------------------------------------------------------------------ */
/* Evenements (etape 07)                                              */
/* ------------------------------------------------------------------ */

/** Catégorie d'un événement (pour le tri et l'affichage). */
export type CategorieEvenement =
  | "catastrophe"
  | "economie"
  | "politique"
  | "social"
  | "international"
  | "securite"
  | "personnel";

/** Effets nommés d'un choix : deltas sur les statistiques (ex. « pop : −3 »). */
export type EffetsStats = Partial<Record<keyof Statistiques, number>>;

/** Conditions de déclenchement d'un événement (§3a : toutes optionnelles, en ET). */
export interface ConditionsEvenement {
  /** Bornes sur une statistique (ex. « éducation ≤ 45 »). Toutes en ET. */
  stat_min?: Record<string, number>;
  stat_max?: Record<string, number>;
  /** Types de système politique autorisés. */
  type_systeme?: TypeSystemePolitique[];
  /** Régimes actuels (scénario) autorisés. */
  regime_actuel?: string[];
  /** Bornes sur un champ de la mentalité du pays. */
  mentalite_min?: Record<string, number>;
  mentalite_max?: Record<string, number>;
  /** Variation max d'un poste du budget (étape 05, ex. éducation ≤ −10 %). */
  budget_poste_variation_max?: Record<string, number>;
  /** L'événement ne se déclenche pas si un autre événement est passé récent. */
  evenement_passe?: { id: string; delaiMois: number };
  /** Marqueurs posés par un choix (drapeaux) requis. */
  drapeau?: string[];
  /** Marqueurs à poser après le déclenchement (pour les suites). */
  pose_drapeau?: string[];
  /**
   * Alternatives (logique OU) : si présent, AU MOINS UNE de ces conditions
   * doit être satisfaite en plus des conditions principales (qui restent en ET).
   * Permet les déclencheurs « A ou B » du plan (§7a, ex. greve_enseignants).
   */
  ou?: ConditionsEvenement[];
}

/** Résultat incertain d'un choix (§6 : chanceSucces = base + Σ facteur×(stat−50)/50). */
export interface ResultatIncertain {
  /** Chance de base (sans facteurs). */
  base: number;
  /** Facteurs : { cle statistique, facteur } ; somme pondérée au-delà de 50. */
  facteurs: { cle: string; facteur: number }[];
}

/** Suite d'un choix : un autre événement peut se déclencher plus tard. */
export interface SuiteChoix {
  evenementId: string;
  /** Plage de mois (relatifs) où la suite peut survenir. */
  dansMois: [number, number];
  probabilite: number;
}

/** Effet différé d'un choix d'événement. */
export interface EffetDiffereChoix {
  dansMois: number;
  effets: EffetsStats;
  cause: NomTraduit;
}

/** Un choix possible d'un événement (§3). */
export interface ChoixEvenement {
  texte: NomTraduit;
  /** Réactions facultatives des groupes, absentes des événements historiques par défaut. */
  groupes?: Record<string, number>;
  /** Coût fixe en capital politique, identique à tous les niveaux de jeu. */
  coutCapital: number;
  /** Dépense ponctuelle en % du PIB (optionnel). */
  coutTresorPctPib?: number;
  /** Gain ponctuel en % du PIB (optionnel, signe +). */
  gainTresorPctPib?: number;
  /** Effets immédiats sur les statistiques. */
  effets: EffetsStats;
  /** Effets différés (« Dans N mois : … »). */
  effetsDifferes?: EffetDiffereChoix[];
  /** Suites possibles. */
  suite?: SuiteChoix[];
  /** Résultat incertain (§6). */
  incertain?: ResultatIncertain;
  /** Ministre concerné (utilisé à l'étape 08, compétence). */
  ministreConcerne?: string;
}

/** Phase d'une crise sur plusieurs mois (§5, modèle du cyclone MDG). */
export interface PhaseCrise {
  id: string;
  libelle: NomTraduit;
  /** Mois relatif au déclenchement (0 = mois de l'événement). */
  moment: number;
  /** Choix proposés à cette phase (absent = phase automatique). */
  choix?: ChoixEvenement[];
  /** Effets automatiques de la phase. */
  effets?: EffetsStats;
}

/** Un événement possible (universel ou par pays), décrit par les données JSON. */
export interface Evenement {
  id: string;
  categorie: CategorieEvenement;
  /** Pays concernés (absent = universel). */
  pays?: string[];
  /** Identifiant du récurrent du profil qui déclenche cet événement (§4.1). */
  recurrentId?: string;
  /** Identifiant de la mémoire historique du profil qui déclenche cet événement (§4.2). */
  memoireId?: string;
  /**
   * Universel remplacé par un récurrent du pays du même type (règle : un
   * universel ne sort pas dans un pays qui a déjà un récurrent du même type,
   * ex. `secheresse` universel remplacé par le récurrent `secheresse` de MAR).
   */
  remplacePar?: string[];
  titre: NomTraduit;
  texte: NomTraduit;
  conditions: ConditionsEvenement;
  /** Probabilité mensuelle AVANT les multiplicateurs (§4). */
  probabiliteMensuelle: number;
  /** Mois de l'année où il peut survenir (saisons, 1 = janvier). */
  mois?: number[];
  /** Délai de réapparition en mois (« cooldown »). */
  delaiReapparitionMois: number;
  /** Une seule fois par partie. */
  unique?: boolean;
  /** Compte dans la limite « 1 majeur par mois ». */
  majeur?: boolean;
  /** Crises sur plusieurs mois (§5). */
  phases?: PhaseCrise[];
  /** Choix proposés (2 à 4). */
  choix: ChoixEvenement[];
  /** Index du choix appliqué si le joueur ne répond pas (audit, mode auto). */
  choixParDefaut: number;
  /** Contexte historique (obligatoire pour les événements par pays). */
  contexteHistorique?: {
    texte: NomTraduit;
    source: string;
    dateVerification: string;
  };
}

/** Un événement en cours de crise (phase active) ou en attente de choix. */
export interface EvenementEnCours {
  id: string;
  date: DateJeu;
  /** Index de la phase active (0 = phase de déclenchement). */
  phaseIndex: number;
  /** Choix fait pour la phase courante (null si en attente). */
  choix: number | null;
  /** Titre mémorisé pour l'affichage. */
  titre: NomTraduit;
  /**
   * Nom du ministre concerné (étape 08, point 4 : scandale forcé avec le
   * nom du ministre dans le texte). Absent = événement classique.
   */
  nomMinistre?: string;
}

/** Un événement résolu, dans l'historique (Dossiers). */
export interface HistoriqueEvenement {
  id: string;
  date: DateJeu;
  /** Index du choix fait. */
  choix: number;
}

/** État des événements dans une partie (§9). Tolérant si absent : listes vides. */
export interface EtatEvenements {
  enCours: EvenementEnCours[];
  historique: HistoriqueEvenement[];
  /** Dernier mois de déclenchement par identifiant (délai de réapparition). */
  derniereApparition: Record<string, number>;
  /** Marqueurs posés par des choix. */
  drapeaux: string[];
  /** Scandales / chiffres truqués en attente : une carte est déjà ouverte,
   *  ils ne sont pas perdus (étape 08, point 3b). Injectés le premier mois
   *  sans carte ouverte — une seule carte forcée par mois. */
  forcesEnAttente: { id: string; nomMinistre: string }[];
}

/**
 * Repères du pays au début de la partie : l'« identité » du pays pour cette
 * partie. Les formules du moteur comparent la situation actuelle à ces repères
 * (ex. impôts au-dessus du repère → popularité en baisse), et les équilibres
 * (chômage structurel, stabilité de référence, soutien de l'armée) y sont
 * ancrés : chaque pays garde sa personnalité au fil des ans.
 * Les décisions du joueur (étapes 05 et suivantes) pourront les faire bouger.
 */
export interface ReperesPays {
  /**
   * Recettes publiques de départ, en % du PIB (FMI Fiscal Monitor 2026).
   * Point de départ RÉEL : les variations du joueur (impôts) s'ajoutent à
   * cette valeur (règle 20 : on part du réel, les formules calculent les
   * variations).
   */
  recettesPourcent: number;
  /** Pression fiscale de départ, en % du PIB (point neutre de popularité et de croissance). */
  tauxImpots: number;
  /**
   * Dépenses publiques HORS intérêts de départ, en % du PIB : niveau du levier
   * du joueur au début. Une décision du joueur = écart à ce repère, ajouté à
   * la base FMI du mois (audit 03C, correction 1).
   */
  depensesPubliques: number;
  /** Croissance annuelle de long terme du pays, en %. */
  croissancePotentielle: number;
  /** Croissance du pays au début de la partie, en %. */
  croissanceInitiale: number;
  /** Dette de départ, en % du PIB (repère du frein à la croissance). */
  dettePourcent: number;
  /** Intérêts de départ (% PIB, 2024) — charge de départ de la dette. */
  interetsDepartPourcent: number;
  /**
   * Taux d'intérêt de départ (%) : taux implicite NET du FMI au début de la
   * partie (audit 03C, correction 2). Valeur de secours si un pays n'a pas de
   * trajectoire FMI.
   */
  tauxInteretDepart: number;
  /** Durée moyenne de la dette (années) : part réempruntée chaque année = 1/durée. */
  dureeMoyenneDette: number;
  /** Part de la dette en devises (0–100). */
  partDetteDevises: number;
  /** Corruption de départ. */
  corruption: number;
  /** Chômage structurel = chômage de départ du pays. */
  chomage: number;
  /** Inflation de départ du pays (repère des tensions sociales). */
  inflation: number;
  /** Niveau de départ des tensions sociales (culture de contestation du pays). */
  tensions: number;
  /** Stabilité de référence du pays (régime, corruption, historique). */
  stabilite: number;
  /** Équilibre du soutien de l'armée pour ce pays. */
  soutienArmee: number;
  /** Indices sociaux de départ (repères des cibles). */
  sante: number;
  education: number;
  infrastructures: number;
  environnement: number;
  criminalite: number;
  /** Liberté de départ (repère de la stabilité). */
  liberte: number;
}

/**
 * Effet différé : une décision dont les conséquences se produisent plus tard
 * (système d'effets différés, feuille de route §2.5).
 * court = 0–1 an, moyen = 1–3 ans, long = 3–8 ans.
 */
export interface EffetDiffere {
  /** Identifiant unique de l'effet (déterministe : tour + compteur). */
  id: string;
  /** Valeur de l'effet à appliquer (delta sur une statistique). */
  effet: { cle: string; delta: number };
  /** Délai en mois avant que l'effet se produise (relatif au programmement). */
  delaiMois: number;
  /** Échéance absolue (tour de programmation + délai) : l'effet se produit
   *  quand le tour courant atteint cette valeur. */
  echeanceMois: number;
  /**true si l'effet a déjà été appliqué. */
  applique: boolean;
  /** Identifiant de la cause enregistrée dans le rapport (ex. « discours_nation »).
   *  Défaut « effet_differe » pour un effet générique. */
  cause?: string;
  /** Variation de crédibilité appliquée en même temps que l'effet différé. */
  deltaCredibilite?: number;
}

/**
 * État complet d'une partie en cours : le pays gouverné, le président,
 * la date du jeu et toutes les statistiques calculées par le moteur.
 */
export type CampParlementaire =
  "gouvernement" | "allie" | "opposition" | "opposition_radicale";
export type FamillePolitique =
  | "gauche_radicale"
  | "gauche"
  | "centre"
  | "droite"
  | "droite_nationaliste"
  | "regionaliste"
  | "parti_du_pouvoir";
export interface PartiParlementaire {
  id: string;
  nom: string;
  sieges: number;
  camp: CampParlementaire;
  famille: FamillePolitique;
  sourceFamille: string;
}
export interface ChambreParlementaire {
  nom: string;
  total: number;
  seuil: number | null;
  source: string;
  partis: PartiParlementaire[];
}
export interface LoiEnAttente {
  id: string;
  echeanceTour: number;
  capitalDepense: number;
  statut:
    | "vote"
    | "decret"
    | "mesure_provisoire"
    | "ordonnance"
    | "decret_loi"
    | "dnu";
  ratifiee?: boolean;
}
export interface LoiActive {
  id: string;
  moisRestants: number;
  moisEcoules: number;
}
export interface EtatParlement {
  chambres: ChambreParlementaire[];
  siegesInitiaux: ChambreParlementaire[];
  loisEnVigueur: string[];
  loisEnNavette: string[];
  loisActives: LoiActive[];
  decretsEnAttente: LoiEnAttente[];
  compteur49_3Session: number;
  derniereDissolution: number | null;
  dateDernieresElections: DateJeu | null;
  electionAnticipee: {
    echeanceTour: number;
    siegesParParti: Record<string, number>;
  } | null;
  motionCensure: { echeanceTour: number; cause: string; loiId?: string } | null;
  referendum: { loiId: string; echeanceTour: number } | null;
  budgetStatut:
    | "normal"
    | "shutdown"
    | "ordonnance_70j"
    | "provisoire"
    | "douziemes"
    | "gestion_provisoire"
    | "vote";
  budgetVoteAnnee: number | null;
  loisVeto: string[];
  loisAnnulees: string[];
  /** Budget voté de référence; variations postérieures déclenchent le vote annuel. */
  budgetReference: {
    variationsImpots: Record<CleImpot, number>;
    variationsPostes: Record<ClePoste, number>;
  };
  budgetMoisBloquesConsecutifs: number;
  budgetCause: "parlement:budget_reconduit" | null;
  /** Delta fiscal réellement appliqué par chaque loi, pour annulation exacte. */
  effetsFiscauxLois: Record<string, { cle: CleImpot; delta: number }>;
  vetosEnAttente: Array<{ loiId: string; echeanceTour: number }>;
  ralliements: Record<string, number>;
  premierMinistre?: string;
  nominationRequise?: boolean;
}

/** Groupes sociaux démographiques et d'influence de l'étape 10. */
export type IdGroupe =
  | "peuple"
  | "pauvres"
  | "riches"
  | "jeunes"
  | "agriculteurs"
  | "ouvriers"
  | "religieux"
  | "armee"
  | "opposition"
  | "medias"
  | "investisseurs_etrangers";
/** État mensuel d'un groupe social. */
export interface EtatGroupe {
  satisfaction: number;
  poidsElectoral: number;
  influence: number;
  ecartDepart: number;
  reactions: Record<string, number>;
}
/** État des groupes sociaux d'un pays. */
export interface EtatGroupes {
  groupes: Record<IdGroupe, EtatGroupe>;
}
/** Piliers du pouvoir politique. */
export type IdPilier =
  | "peuple"
  | "armee"
  | "police"
  | "elites"
  | "religieux"
  | "parti"
  | "etranger"
  | "royal";
/** État d'un pilier du pouvoir. */
export interface Pilier {
  id: IdPilier;
  satisfaction: number;
  poids: number;
}
/** État des piliers et du risque de renversement. */
export interface EtatPiliers {
  piliers: Pilier[];
  poidsLache: number;
  moisPoidsLache: number;
  criseRegime: boolean;
  renverse: boolean;
}
/** Promesse publique en cours d'évaluation. */
export interface PromesseEnCours {
  id: string;
  faiteAuTour: number;
  echeanceTour: number;
  reference: number;
  tauxImpotsReference?: number;
  variationsImpotsReference?: Record<string, number>;
}
/** État des promesses, dont la date de fin des dernières promesses par thème. */
export interface EtatPromesses {
  enCours: PromesseEnCours[];
  credibilite: number;
  electionsTenues: boolean;
  dernieresFins?: Record<string, number>;
}
/** État des mouvements de rue et des manifestations. */
export interface EtatRue {
  manifestationEnCours: boolean;
  greveEnCours: boolean;
  martyrsJusquAuTour: number;
  manifestations: number;
  greves: number;
  crisesRegime: number;
}

export interface GameState {
  /** Version du format de l'état (pour les migrations de sauvegarde, étape 06). */
  version: number;
  /** Pays gouverné. */
  pays: Country;
  /** Président incarné par le joueur. */
  president: President;
  /** Date actuelle du jeu (1 tour = 1 mois). */
  date: DateJeu;
  /** Difficulté de la partie (celle du pays choisi — réalité, ne change jamais). */
  difficulte: Difficulte;
  /** Niveau de jeu choisi par le joueur (aide et sévérité du hasard). */
  niveauDeJeu: NiveauDeJeu;
  /** Mode de départ : « Situation réelle 2026 » ou « Classique ». */
  modeDepart: ModeDepart;
  /** Graine du générateur aléatoire : même graine → même partie reproduite. */
  seed: number;
  /** Nombre de tours déjà joués depuis le début de la partie. */
  tour: number;
  /** Choix fiscaux en vigueur. */
  politiqueFiscale: PolitiqueFiscale;
  /** Repères du pays au début de la partie (identité du pays). */
  reperes: ReperesPays;
  /** Statistiques du pays. */
  statistiques: Statistiques;
  /** Effets différés en attente d'application. */
  effetsDifferes: EffetDiffere[];
  /** Capital politique du président (0–100), ressource pour les actions
   *  (étape 04, point 6). Départ 30, régénéré chaque mois. */
  capitalPolitique: number;
  /** Tour du dernier « Discours à la nation » (-1 si jamais) : gère l'intervalle
   *  de 3 mois entre deux discours (étape 04, point 6). */
  dernierDiscoursMois: number;
  /**
   * Budget détaillé (étape 05) : variations choisies par le joueur pour chaque
   * ligne d'impôts et de dépenses. Au départ : `budgetVide()` (toutes les
   * variations à 0). Copié par la simulation comme les autres champs (§7).
   */
  budget: BudgetDetaille;
  /**
   * Chocs de prix de la TVA/accises en cours (étape 05, plan §4c). Chaque
   * validation qui CHANGE la TVA ou les accises ajoute UN choc égal à la
   * DIFFÉRENCE avec le budget précédent (jamais le total : pas de double
   * compte). Un choc s'ajoute à l'inflation annuelle pendant 12 mois (effet
   * de niveau des prix, FMI Benedek 2015), puis disparaît d'un coup.
   */
  chocsPrix: ChocPrix[];
  /** Somme des chocs de prix DÉJÀ incluse dans `statistiques.inflation`
   *  (appliquée au dernier tour). 0 sans choc. */
  chocPrixApplique: number;
  /** Parlement, sièges et lois (étape 09). Absent uniquement des sauvegardes antérieures, complété à la migration. */
  parlement?: EtatParlement;
  /**
   * Événements (étape 07). Réglage : avec `evenementsActifs = false`, aucun
   * événement ne se déclenche (audit « sans action » identique, règle d'or 1).
   * Absent = faux (compatibilité non-régression : `etatPour` ne le pose pas).
   */
  evenementsActifs?: boolean;
  /** État des événements (en cours, historique, délais, drapeaux, §9).
   *  Tolérant si absent : listes vides. */
  evenements?: EtatEvenements;
  /**
   * Ministres en poste (étape 08). Tolérant si absent : pas de ministres
   * (comportement neutre — non-régression règle d'or 1). Une partie ancienne
   * n'a pas de ministres : le moteur applique l'efficacité de poste = capacité
   * de l'État (ministres neutres implicites).
   */
  ministres?: Record<string, Ministre>;
  /** Candidats en cours de sélection (étape 08, §9). Tolérant si absent. */
  candidatsEnCours?: Record<string, CandidatMinistre[]>;
  /** true si la crise de coalition est déjà en cours (étape 08, point 4).
   *  Le choc (stabilité −5, popularité −2) s'applique une seule fois, au
   *  mois où la crise COMMUNE (passage pas de crise → crise). Tolérant si
   *  absent (premier mois : état calculé). */
  criseCoalitionEnCours?: boolean;
  /** Majorité au Sénat (étape 08, point 8b). Absent = valeur de
   *  regles_nomination.ts (true par défaut). Lu par le store et l'écran. */
  senatMajoritaire?: boolean;
  /** Postes remaniés ce mois-ci (étape 08, point 8d). Nommer sur un de ces
   *  postes ne coûte rien (le remaniement a payé 25). Vidé à la fin du mois. */
  remaniementPostes?: string[];
  /** Tour où le budget a été validé (pour le briefing du mois d'application). */
  budgetValideAuTour?: number;
  /** Étape 10 partie 1 : groupes, piliers, rue et promesses (écran ajouté en partie 2). */
  groupes?: EtatGroupes;
  piliers?: EtatPiliers;
  loyautePolice?: number;
  promesses?: EtatPromesses;
  rue?: EtatRue;
  /** Étape 13B partie 1 : interrupteur de non-régression. Absent = faux. */
  vieDetailleeActive?: boolean;
  /** Étape 13B partie 2 : le dauphin complet est activé uniquement pour les nouvelles parties/migrations v14+. Absent = faux. */
  dauphinActif?: boolean;
  dauphin?: import("./dauphin").CandidatDauphin;
  vivier?: import("./dauphin").CandidatDauphin[];
  dauphinPhase?: import("./dauphin").PhaseDauphin;
  exigences?: import("./pacte").ExigenceDauphin[];
  pacte?: import("./pacte").ClausePacte[];
  anciensDirigeants?: import("./dauphin").AncienDirigeant[];
  demandeAncienEnCours?: string;
  demandeAncienPhase?: "transition" | "mandat";
  dernierRappelAncienTour?: number;
  dauphinActionAuTour?: number;
  dernierDauphinExigenceTour?: number;
  dauphinAnnoncee?: boolean;
  dauphinAnnonceMode?: "tot" | "tard" | "neutre";
  dauphinAnnonceAuTour?: number;
  dauphinElectionDate?: string;
  dauphinCanardBoiteux?: boolean;
  dauphinTransitionMoisRestants?: number;
  dauphinScoreElection?: number;
  dauphinElectionGagnee?: boolean;
  dauphinForcee?: boolean;
  dauphinPriseDistance?: boolean;
  dauphinRuptureEnCours?: boolean;
  dauphinTransitionChoix?: "cooperer" | "bloquer" | "nominations" | "sale_travail";
  bonusLuneDeMielMultiplicateur?: number;
  tourDebutMandatSuccesseur?: number;
  /** État du personnage (absent = ancien comportement inchangé). */
  santeDirigeant?: number;
  stress?: number;
  stressMoisEleve?: number;
  habitudes?: import("./sante").HabitudesVie;
  habitudesSouhaitees?: import("./sante").HabitudesVie;
  moisHabitudesEnAttente?: number;
  rythme?: import("./sante").RythmeVie;
  travailPersonnalise?: number;
  reposPersonnalise?: number;
  sportPersonnalise?: number;
  familleHeures?: number;
  medecin?: { competence: number; cout: number; loyaute: number } | null;
  bilansFrequents?: boolean;
  secretMedical?: "annonce" | "cache";
  famille?: import("./sante").FamilleDirigeant;
  securite?: import("./sante").NiveauSecurite;
  vacancesEnCours?: { moisRestants: number; type: "courtes" | "longues"; lieu?: "locale" | "luxueuse" | "etranger" };
  maladieGraveMoisRestants?: number;
  soinsEtrangerCeMois?: boolean;
  incapaciteEnCours?: boolean;
  vieAlertesPrealables?: number;
  /** Étape 13 : options et état de calendrier (désactivées par défaut sans écran). */
  electionsActives?: boolean;
  ageActif?: boolean;
  calendrierElections?: import("../data/elections").ElectionCalendrier[];
  resultatsElections?: import("./elections").ResultatElection[];
  mandatsEffectues?: number;
  mandatsConsecutifs?: number;
  /** Popularité du premier mois, référence des scrutins contrôlés. */
  populariteDepart?: number;
  /** Snapshot des statistiques à la création de la partie, référence de l'héritage. */
  statsDepart?: Statistiques;
  /** Somme des taux de croissance observés, pour la moyenne de carrière. */
  croissanceCumulee?: number;
  /** Nombre de mois joués ayant alimenté la moyenne de croissance. */
  moisJoues?: number;
  /** Effets d'un choix de fin de mandat à afficher dans le rapport du tour suivant. */
  causesFinMandatPending?: Array<{
    cle: string;
    ancien: number;
    nouveau: number;
    cause: string;
  }>;
  campagne?: import("./elections").Campagne;
  age?: number;
  dateNaissance?: DateJeu;
  fin?: import("./fins").FinPartie;
  failliteMois?: number;
  bonusHeritageStabilite?: number;
  probaCoupDetat?: number;
  vieEnCours?: { mortAuTour: number; alertesEmises: number };
  /** Le joueur doit résoudre les choix de fin du dernier mandat. */
  finMandatEnAttente?: boolean;
  /** Résultat de motion de censure parlementaire du tour courant (étape 09 → 13). */
  renverseParlement?: boolean;
}

/** Un changement d'une statistique, pour le rapport mensuel. */
export interface ChangementStat {
  /** Clé de la statistique (ex. « pib », « popularite »). */
  cle: string;
  ancien: number;
  nouveau: number;
  /** Nouveau − ancien (arrondi) : négatif = baisse, positif = hausse. */
  delta: number;
  /** Causes enregistrées du mois pour cette statistique (rapport « pourquoi »,
   *  étape 04 point 4). Triées par valeur absolue décroissante. */
  causes: CauseStat[];
}

/** Situation financière du mois, pour le rapport mensuel. */
export interface FinancesMois {
  /** Recettes publiques du mois, en milliards de dollars. */
  recettes: number;
  /** Dépenses publiques du mois (ministères + intérêts), en milliards de dollars. */
  depenses: number;
  /** Recettes − dépenses (négatif = déficit), en milliards de dollars. */
  solde: number;
  /** Taux d'intérêt annuel payé sur la dette, en pourcentage. */
  tauxInteret: number;
  /** Dette du mois, en pourcentage du PIB. */
  dettePourcentPib: number;
  /** true si une crise des marchés est en cours ce mois-ci (briefing, point 3). */
  criseMarches: boolean;
}

/** Risques de renversement calculés ce mois-ci (les fins de partie arrivent à l'étape 13). */
export interface RisquesMois {
  /** true si un coup d'État est possible ce mois-ci (soutien armée et stabilité très bas). */
  coupDetat: boolean;
  /** true si une révolution est possible ce mois-ci (popularité et stabilité très basses). */
  revolution: boolean;
  /** Probabilité mensuelle du coup d'État, entre 0 et 1. */
  probaCoupDetat: number;
  /** Probabilité mensuelle de révolution, entre 0 et 1. */
  probaRevolution: number;
}

/** Sondage du mois (étape 04, point 5). La barre Popularité affiche ce
 *  chiffre, PAS la popularité réelle : il inclut une erreur de marge tirée
 *  avec la graine (règle d'or : le joueur ne voit pas la valeur exacte). */
export interface SondageMensuel {
  /** Chiffre affiché (vraie popularité + erreur de marge), 0–100. */
  valeur: number;
  /** Marge d'erreur en points (±3 avancés, ±5 émergents, ±8 faible revenu). */
  marge: number;
}

/** Rapport affiché au joueur après chaque tour (fenêtre « Rapport mensuel », étape 04). */
export interface RapportMensuel {
  /** Nouvelle date après le tour. */
  date: DateJeu;
  /** Finances du mois. */
  finances: FinancesMois;
  /** Liste des changements des statistiques. */
  changements: ChangementStat[];
  /** Risques de renversement du mois. */
  risques: RisquesMois;
  /** Sondage du mois (affiché dans la barre Popularité et le panneau Sondages). */
  sondage: SondageMensuel;
  /** true si un budget validé le tour précédent entre en vigueur ce mois-ci. */
  budgetEnVigueur?: boolean;
  /** Messages événementiels du mois : crise de coalition (étape 08, point 4),
   *  départ du technocrate IND (point 5), etc. `cle` est une clé i18n FR/EN ;
   *  `nom` (facultatif) est le nom du ministre pour les messages nommés. */
  messages?: { cle: string; nom?: string }[];
  /** Messages moteur affichables par l'interface future (étape 13). */
  messagesEtape13?: Array<{ cle: string; fr: string; en: string }>;
  /** Sondage électoral de campagne : valeur bruitée, jamais le score réel. */
  sondageElection?: { date: string; valeur: number; marge: number };
}

/* ------------------------------------------------------------------ */
/* Budget detaille (etape 05)                                          */
/* ------------------------------------------------------------------ */

/** Impots modifiables par le joueur. */
export type CleImpot =
  "ir" | "is" | "cotisations" | "tva" | "accises" | "douane" | "autresImpots";
/** Recettes non modifiables (dependent du petrole et des entreprises publiques). */
export type CleRecetteFixe = "petrole" | "nonFiscal";
/** Toutes les lignes de recettes (tableau R). */
export type CleRecette = CleImpot | CleRecetteFixe;
/** Postes de depenses (tableau D, hors interets). */
export type ClePoste =
  | "sante"
  | "education"
  | "defense"
  | "securite"
  | "social"
  | "economie"
  | "administration";

/** Un choc de prix TVA/accises : points d'inflation, et mois restant a appliquer. */
export interface ChocPrix {
  valeur: number;
  moisRestants: number;
}

/* ------------------------------------------------------------------ */
/* Ministres (etape 08)                                               */
/* ------------------------------------------------------------------ */

/** Rôle d'un candidat par rapport au poste (plan §4b). */
export type RôleCandidat = 'fidèle' | 'technocrate' | 'allié';

/** Rôle d'un ministre en poste (étape 08, point 2a : + « neutre »). */
export type RôleMinistre = 'fidèle' | 'technocrate' | 'allié' | 'neutre';

/** Un ministre en poste (étape 08, plan §1 à §5). */
export interface Ministre {
  /** Identifiant du ministère (ex. « santé »). */
  idMinistere: string;
  /** Nom complet affiché (prénom + nom, ou NOM + prénom pour CHN). */
  nomComplet: string;
  prenom: string;
  nomFamille: string;
  genre: Genre;
  /** Compétence, 1 à 10 (entier). */
  competence: number;
  /** Loyauté, 1 à 10 (entier). */
  loyaute: number;
  /** Corruption, 1 à 10 (entier). */
  corruption: number;
  /** Parti politique. */
  parti: string;
  /** Groupe régional (NGA, IND, ZAF, MAR ; pour l'étape 10). */
  groupe?: string;
  /** Rôle du ministre (étape 08, point 2a). */
  role: RôleMinistre;
  /** Tour de nomination (étape 08, point 2a : base des délais IND/JPN). */
  tourNomination: number;
  /** true si le vrai chiffre a été révélé pour ce ministre (étape 08, §7). */
  chiffresReveles?: boolean;
}

/** Un candidat proposé pour remplacer un ministre (plan §4b). */
export interface CandidatMinistre {
  prenom: string;
  nomFamille: string;
  nomComplet: string;
  genre: Genre;
  competence: number;
  loyaute: number;
  corruption: number;
  parti: string;
  groupe?: string;
  rôle: RôleCandidat;
}

/** État des ministres dans une partie (plan §9). */
export interface EtatMinistres {
  /** Ministres en poste, par identifiant de ministère. */
  ministres: Record<string, Ministre>;
  /** Candidats en cours de sélection, par identifiant de ministère. */
  candidatsEnCours: Record<string, CandidatMinistre[]>;
}

/** Choix du joueur : variation de chaque ligne en %, de -50 a +50, par pas de 5. */
export interface BudgetDetaille {
  variationsImpots: Record<CleImpot, number>;
  variationsPostes: Record<ClePoste, number>;
}
