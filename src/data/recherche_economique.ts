/**
 * Données de recherche économiques (étape 03C, audit moteur — 04/12/2026).
 * Toutes ces valeurs sont des données RÉELLES avec source. Règle 18 AGENTS.md :
 * on ne les modifie jamais pour calibrer le moteur. Le moteur part de ces
 * valeurs de départ et calcule seulement les VARIATIONS (décisions du joueur,
 * événements, temps qui passe) — règle 20.
 *
 * Sources :
 * - Inflation (PCPIPCH) et croissance réelle (NGDP_RPCH) : FMI, World Economic
 *   Outlook, édition octobre 2026 (https://www.imf.org/external/datamapper),
 *   années 2026 | 2027 | 2028 | 2030, en %.
 * - Recettes (GGR_G01_GDP_PT) et dépenses totales (G_X_G01_GDP_PT) : FMI,
 *   Fiscal Monitor, octobre 2026, année 2025, administrations publiques, en %
 *   du PIB. (Contrôle : recettes − dépenses = soldes de la recherche, à 0,3
 *   point près.)
 * - Stabilité politique : Banque mondiale, Worldwide Governance Indicators,
 *   GOV_WGI_PV.SC (Political Stability and Absence of Violence), score 0–100,
 *   année 2024, mis à jour le 25/09/2026.
 * - Multiplicateurs budgétaires : FMI, Batini, Eyraud, Forni, Weber 2014,
 *   « Fiscal Multipliers: Size, Determinants, and Use in Macroeconomic
 *   Projections », Technical Notes TNM/14/04 (d'après Mineshima et al. 2014,
 *   41 études) ; pays émergents/pauvres : Ilzetzki 2011.
 * - Coefficients d'Okun : Ball, Leigh, Loungani 2017, « Okun's Law: Fit at 50? »,
 *   FMI WP 13/10 ; pays en développement : Ball, Furceri, Leigh, Loungani 2016,
 *   « Does One Law Fit All? ».
 */

/** Trajectoire FMI d'inflation et de croissance réelle, par pays et année (%). */
export interface TrajectoireFmi {
  inflation: { 2026: number; 2027: number; 2028: number; 2030: number };
  croissance: { 2026: number; 2027: number; 2028: number; 2030: number };
}

export const TRAJECTOIRES_FMI: Record<string, TrajectoireFmi> = {
  MDG: { inflation: { 2026: 8.4, 2027: 8.0, 2028: 6.5, 2030: 5.5 }, croissance: { 2026: 3.8, 2027: 4.5, 2028: 4.6, 2030: 4.8 } },
  FRA: { inflation: { 2026: 2.4, 2027: 2.2, 2028: 1.9, 2030: 1.9 }, croissance: { 2026: 0.4, 2027: 0.7, 2028: 1.2, 2030: 1.1 } },
  USA: { inflation: { 2026: 3.6, 2027: 2.8, 2028: 2.1, 2030: 1.9 }, croissance: { 2026: 2.3, 2027: 2.3, 2028: 2.1, 2030: 1.8 } },
  CHN: { inflation: { 2026: 1.0, 2027: 1.4, 2028: 1.6, 2030: 2.0 }, croissance: { 2026: 4.5, 2027: 4.0, 2028: 4.0, 2030: 3.3 } },
  RUS: { inflation: { 2026: 6.1, 2027: 4.8, 2028: 4.0, 2030: 4.0 }, croissance: { 2026: 0.9, 2027: 0.9, 2028: 1.0, 2030: 1.0 } },
  BRA: { inflation: { 2026: 4.4, 2027: 4.1, 2028: 3.1, 2030: 3.0 }, croissance: { 2026: 2.2, 2027: 1.9, 2028: 2.4, 2030: 2.5 } },
  NGA: { inflation: { 2026: 15.6, 2027: 14.7, 2028: 13.3, 2030: 10.5 }, croissance: { 2026: 4.2, 2027: 4.3, 2028: 4.1, 2030: 4.2 } },
  IND: { inflation: { 2026: 5.0, 2027: 4.4, 2028: 3.9, 2030: 4.0 }, croissance: { 2026: 7.0, 2027: 7.0, 2028: 6.9, 2030: 6.8 } },
  DEU: { inflation: { 2026: 2.7, 2027: 3.1, 2028: 2.0, 2030: 2.1 }, croissance: { 2026: 1.3, 2027: 1.1, 2028: 1.1, 2030: 0.7 } },
  JPN: { inflation: { 2026: 2.0, 2027: 2.6, 2028: 2.0, 2030: 2.0 }, croissance: { 2026: 0.7, 2027: 0.7, 2028: 0.6, 2030: 0.6 } },
  ZAF: { inflation: { 2026: 4.4, 2027: 3.9, 2028: 3.3, 2030: 3.0 }, croissance: { 2026: 1.0, 2027: 1.3, 2028: 1.5, 2030: 1.8 } },
  MAR: { inflation: { 2026: 0.9, 2027: 1.4, 2028: 1.7, 2030: 2.0 }, croissance: { 2026: 4.5, 2027: 4.2, 2028: 4.4, 2030: 4.1 } },
  EGY: { inflation: { 2026: 13.3, 2027: 14.8, 2028: 8.9, 2030: 5.8 }, croissance: { 2026: 5.1, 2027: 4.7, 2028: 5.0, 2030: 4.8 } },
  SAU: { inflation: { 2026: 1.9, 2027: 2.2, 2028: 2.0, 2030: 2.0 }, croissance: { 2026: -3.3, 2027: 7.9, 2028: 4.8, 2030: 3.5 } },
  ARG: { inflation: { 2026: 32.5, 2027: 21.2, 2028: 14.8, 2030: 7.5 }, croissance: { 2026: 2.1, 2027: 3.5, 2028: 4.2, 2030: 3.3 } },
};

/** Recettes et dépenses totales réelles (FMI Fiscal Monitor octobre 2026, % PIB). */
export interface DonneesFiscales {
  recettes: number;
  depensesTotales: number;
}

export const DONNEE_FISCALES: Record<string, DonneesFiscales> = {
  MDG: { recettes: 11.4, depensesTotales: 13.5 },
  FRA: { recettes: 52.2, depensesTotales: 57.2 },
  USA: { recettes: 30.5, depensesTotales: 37.6 },
  CHN: { recettes: 25.0, depensesTotales: 32.9 },
  RUS: { recettes: 35.3, depensesTotales: 39.1 },
  BRA: { recettes: 39.5, depensesTotales: 46.9 },
  NGA: { recettes: 10.2, depensesTotales: 12.0 },
  IND: { recettes: 20.9, depensesTotales: 28.2 },
  DEU: { recettes: 47.2, depensesTotales: 50.1 },
  JPN: { recettes: 36.3, depensesTotales: 37.0 },
  ZAF: { recettes: 28.5, depensesTotales: 34.1 },
  MAR: { recettes: 27.5, depensesTotales: 31.0 },
  EGY: { recettes: 16.1, depensesTotales: 22.7 },
  SAU: { recettes: 23.3, depensesTotales: 29.1 },
  ARG: { recettes: 31.0, depensesTotales: 31.1 },
};

/** Score de stabilité politique (Banque mondiale WGI, 2024, 0–100). */
export const SCORES_STABILITE_WGI: Record<string, number> = {
  MDG: 56.9, FRA: 62.8, USA: 63.6, CHN: 64.4, RUS: 49.3, BRA: 58.8, NGA: 33.2,
  IND: 53.2, DEU: 69.0, JPN: 87.5, ZAF: 57.1, MAR: 57.5, EGY: 49.1, SAU: 65.3,
  ARG: 65.8,
};

/** Groupes économiques : multiplicateurs budgétaires et coefficient d'Okun. */
export interface GroupeEconomique {
  /** Pays avancés : multiplicateurs plus forts (FMI TNM/14/04). */
  avancés: boolean;
  /** Multiplicateur de dépenses publiques (année 1, sans récession). */
  multiplicateurDepenses: number;
  /** Multiplicateur de recettes (impôts) (année 1, sans récession). */
  multiplicateurRecettes: number;
  /** Coefficient d'Okun (Δchômage ≈ coefficient × écart de croissance). */
  coefficientOkun: number;
}

const AVANCÉS = ['FRA', 'USA', 'DEU', 'JPN'];

/** Coefficients d'Okun spécifiques (Ball et al. 2017 / 2016), sinon la moyenne du groupe. */
const COEFFICIENTS_OKUN_SPECIFIQUES: Record<string, number> = {
  USA: -0.48, DEU: -0.28, JPN: -0.17, FRA: -0.3, ZAF: -0.33, RUS: -0.15,
};

export const GROUPES_ECONOMIQUES: Record<string, GroupeEconomique> = Object.fromEntries(
  Object.keys(TRAJECTOIRES_FMI).map((id) => {
    const avancé = AVANCÉS.includes(id);
    return [
      id,
      {
        avancés: avancé,
        multiplicateurDepenses: avancé ? 0.75 : 0.2,
        multiplicateurRecettes: avancé ? 0.25 : 0.3,
        coefficientOkun: COEFFICIENTS_OKUN_SPECIFIQUES[id] ?? (avancé ? -0.4 : -0.2),
      } as GroupeEconomique,
    ];
  }),
);

/**
 * Série annuelle FMI : valeurs successives à partir de l'année `debut`
 * (ex. debut 2025, valeurs [a, b, c] → 2025 = a, 2026 = b, 2027 = c).
 */
export interface SerieAnnuelle {
  debut: number;
  valeurs: number[];
}

/**
 * Budget « sans action » prévu par le FMI (audit 03C, correction 1).
 * Source : FMI, Fiscal Monitor octobre 2026 (API DataMapper,
 * https://www.imf.org/external/datamapper/api/v1/<code>/<pays>, consultée le
 * 04/12/2026) — administrations publiques, % du PIB, années 2025 à 2031 :
 * - recettes : GGR_G01_GDP_PT ;
 * - solde primaire (hors intérêts) : GGXONLB_G01_GDP_PT.
 * Dépenses HORS intérêts sans action = recettes − solde primaire.
 * Recherche fournie par le propriétaire du projet (statut : verifie).
 */
export interface BudgetFmi {
  recettes: SerieAnnuelle;
  soldePrimaire: SerieAnnuelle;
}

export const BUDGETS_FMI: Record<string, BudgetFmi> = {
  MDG: { recettes: { debut: 2025, valeurs: [11.4, 12.6, 12.2, 12.2, 12.4, 12.6, 12.9] }, soldePrimaire: { debut: 2025, valeurs: [-1.4, -3.6, -3, -3, -3, -3, -3] } },
  FRA: { recettes: { debut: 2025, valeurs: [52.2, 52.4, 52.5, 52.6, 52.7, 52.8, 52.9] }, soldePrimaire: { debut: 2025, valeurs: [-3, -2.9, -2.5, -1.8, -1.3, -0.8, -0.2] } },
  USA: { recettes: { debut: 2025, valeurs: [30.5, 29.7, 29.9, 29.9, 29.9, 30.1, 30.3] }, soldePrimaire: { debut: 2025, valeurs: [-3.9, -4.9, -4, -3.9, -3.7, -3.6, -3.4] } },
  CHN: { recettes: { debut: 2025, valeurs: [25, 24.3, 24.5, 24.7, 24.8, 24.8, 24.8] }, soldePrimaire: { debut: 2025, valeurs: [-6.9, -6.9, -7.1, -6.9, -6.6, -6.5, -6.4] } },
  RUS: { recettes: { debut: 2025, valeurs: [35.3, 36.1, 35.6, 35.1, 34.9, 34.7, 34.6] }, soldePrimaire: { debut: 2025, valeurs: [-3.6, -2.1, -2.4, -2.4, -2.1, -2, -1.9] } },
  BRA: { recettes: { debut: 2025, valeurs: [39.5, 40.5, 40.4, 40.5, 40.4, 40.6, 40.7] }, soldePrimaire: { debut: 2025, valeurs: [-0.1, -0.3, -0.1, 0.4, 0.7, 1, 1.1] } },
  NGA: { recettes: { debut: 2025, valeurs: [10.2, 11.5, 10.5, 9.8, 9.8, 9.8, 9.8] }, soldePrimaire: { debut: 2025, valeurs: [0.8, -1, -0.5, -0.3, -0.3, -0.4, -0.3] } },
  IND: { recettes: { debut: 2025, valeurs: [20.9, 21, 21.1, 21.3, 21.4, 21.4, 21.5] }, soldePrimaire: { debut: 2025, valeurs: [-2.2, -2.2, -1.8, -1.7, -1.7, -1.7, -1.7] } },
  DEU: { recettes: { debut: 2025, valeurs: [47.2, 46.9, 47, 46.9, 47.2, 47.1, 47.1] }, soldePrimaire: { debut: 2025, valeurs: [-2.1, -3.4, -3.6, -3.2, -2.9, -2.6, -2.4] } },
  JPN: { recettes: { debut: 2025, valeurs: [36.3, 36, 36, 35.9, 35.9, 35.9, 35.9] }, soldePrimaire: { debut: 2025, valeurs: [-0.5, -1.2, -1.5, -1.6, -1.8, -1.9, -2.1] } },
  ZAF: { recettes: { debut: 2025, valeurs: [28.5, 28.8, 28.8, 28.8, 28.8, 28.8, 28.8] }, soldePrimaire: { debut: 2025, valeurs: [-0.2, 1, 1.5, 1.3, 1.5, 1.6, 1.7] } },
  MAR: { recettes: { debut: 2025, valeurs: [27.5, 28.5, 27.8, 27.6, 27.6, 27.5, 27.5] }, soldePrimaire: { debut: 2025, valeurs: [-1.1, -1.6, -1.3, -1.2, -1, -0.9, -0.9] } },
  EGY: { recettes: { debut: 2025, valeurs: [16.1, 16.5, 17.9, 18, 17.6, 17.5, 17.5] }, soldePrimaire: { debut: 2025, valeurs: [3.3, 3.1, 3.7, 3.6, 3.5, 3.5, 3.5] } },
  SAU: { recettes: { debut: 2025, valeurs: [23.3, 21.8, 23.5, 23.4, 22.8, 22.3, 21.8] }, soldePrimaire: { debut: 2025, valeurs: [-5.6, -5.9, -3.3, -3.2, -3.4, -3.5, -3.5] } },
  ARG: { recettes: { debut: 2025, valeurs: [31, 30.9, 31.3, 31.2, 31.8, 32.7, 32.5] }, soldePrimaire: { debut: 2025, valeurs: [1.3, 1.7, 2.1, 2.2, 2.8, 3.5, 3.4] } },
};

/**
 * Solde budgétaire GLOBAL prévu par le FMI (intérêts compris), % du PIB,
 * années 2026 à 2030. Source : FMI, Fiscal Monitor octobre 2026,
 * GGXCNL_G01_GDP_PT (API DataMapper, consultée le 04/12/2026). Sert de
 * contrôle (tests) : le moteur sans action doit le suivre à ±1 point.
 */
export const SOLDES_GLOBAUX_FMI: Record<string, SerieAnnuelle> = {
  MDG: { debut: 2026, valeurs: [-4.5, -3.8, -3.8, -3.8, -3.7] },
  FRA: { debut: 2026, valeurs: [-5.4, -5.2, -4.9, -4.5, -4.2] },
  USA: { debut: 2026, valeurs: [-8.5, -7.8, -8.1, -8.3, -8.4] },
  CHN: { debut: 2026, valeurs: [-8, -8.4, -8.2, -8, -8] },
  RUS: { debut: 2026, valeurs: [-3.2, -3.2, -3.3, -3.2, -3.2] },
  BRA: { debut: 2026, valeurs: [-8.1, -7.7, -6.6, -6.6, -6.4] },
  NGA: { debut: 2026, valeurs: [-3.3, -2.9, -2.7, -2.7, -2.7] },
  IND: { debut: 2026, valeurs: [-7.5, -7.2, -7, -6.9, -6.8] },
  DEU: { debut: 2026, valeurs: [-4.3, -4.6, -4.5, -4.2, -4.1] },
  JPN: { debut: 2026, valeurs: [-1.4, -2.1, -2.7, -3.2, -3.6] },
  ZAF: { debut: 2026, valeurs: [-4.4, -3.9, -3.9, -3.7, -3.5] },
  MAR: { debut: 2026, valeurs: [-3.9, -3.5, -3.3, -3.2, -3.1] },
  EGY: { debut: 2026, valeurs: [-11.4, -8.9, -7.7, -4.7, -3.5] },
  SAU: { debut: 2026, valeurs: [-6.5, -4, -4.1, -4.4, -4.6] },
  ARG: { debut: 2026, valeurs: [0.4, 0.7, 0.4, 0.5, 1] },
};

/**
 * Dette publique brute prévue par le FMI, % du PIB, FIN d'année 2025 à 2030.
 * Source : FMI, World Economic Outlook octobre 2026, GGXWDG_NGDP (API
 * DataMapper, consultée le 04/12/2026). Sert de référence à la prime de
 * risque des taux (audit 03C, correction 2b) et de contrôle (tests).
 */
export const DETTES_FMI: Record<string, SerieAnnuelle> = {
  MDG: { debut: 2025, valeurs: [47.7, 49.8, 50.6, 50.9, 50.9, 49.9] },
  FRA: { debut: 2025, valeurs: [115.5, 118.5, 120.4, 121.7, 122.6, 123.2] },
  USA: { debut: 2025, valeurs: [124.4, 126.8, 128.7, 132.3, 136.4, 140.7] },
  CHN: { debut: 2025, valeurs: [98.6, 104.4, 109.1, 113.2, 116.4, 119.5] },
  RUS: { debut: 2025, valeurs: [16.6, 19.3, 22.2, 24.8, 27.2, 29.1] },
  BRA: { debut: 2025, valeurs: [93.3, 97, 99.3, 101.3, 103.2, 104.5] },
  NGA: { debut: 2025, valeurs: [36.1, 34.6, 32.8, 32.9, 32.5, 32.2] },
  IND: { debut: 2025, valeurs: [84.3, 83.1, 81.3, 79.8, 78.4, 77] },
  DEU: { debut: 2025, valeurs: [62.7, 64.6, 66.9, 69.3, 71.5, 73.6] },
  JPN: { debut: 2025, valeurs: [204.8, 199.4, 196.4, 193.8, 191.5, 190.1] },
  ZAF: { debut: 2025, valeurs: [78.4, 78, 78.1, 78.8, 79.5, 79.7] },
  MAR: { debut: 2025, valeurs: [66.6, 66.6, 66.2, 65.3, 63.9, 62.6] },
  EGY: { debut: 2025, valeurs: [86.8, 84, 82.9, 81.4, 78, 75] },
  SAU: { debut: 2025, valeurs: [31.8, 35.4, 37.3, 40.2, 43.1, 45.9] },
  ARG: { debut: 2025, valeurs: [80.1, 69.3, 70.4, 65.6, 60.3, 56.7] },
};

/**
 * Taux d'intérêt implicite NET prévu par le FMI (%), années 2025 à 2031.
 * Calcul : intérêts NETS (= solde primaire − solde global, c'est-à-dire
 * intérêts payés − intérêts reçus) ÷ dette de l'année précédente.
 * Sources : FMI Fiscal Monitor octobre 2026 (GGXONLB_G01_GDP_PT,
 * GGXCNL_G01_GDP_PT) et WEO octobre 2026 (GGXWDG_NGDP), consultés le
 * 04/12/2026 ; calcul fourni par le propriétaire du projet.
 * Ce sont des intérêts NETS, cohérents avec le solde global du FMI : le
 * Japon a un taux net très bas (0,1 %) parce que l'État reçoit aussi beaucoup
 * d'intérêts sur ses actifs (vraie donnée, à ne pas corriger).
 */
export const TAUX_INTERET_NETS_FMI: Record<string, SerieAnnuelle> = {
  MDG: { debut: 2025, valeurs: [1.4, 1.9, 1.6, 1.6, 1.5, 1.3, 1.1] },
  FRA: { debut: 2025, valeurs: [1.8, 2.1, 2.3, 2.5, 2.7, 2.8, 3] },
  USA: { debut: 2025, valeurs: [2.6, 2.9, 3, 3.2, 3.5, 3.6, 3.6] },
  CHN: { debut: 2025, valeurs: [1.1, 1.1, 1.2, 1.2, 1.2, 1.3, 1.3] },
  RUS: { debut: 2025, valeurs: [1.5, 6.4, 4.1, 4.2, 4.7, 4.6, 4.6] },
  BRA: { debut: 2025, valeurs: [8.4, 8.3, 7.8, 7.1, 7.1, 7.2, 7.2] },
  NGA: { debut: 2025, valeurs: [6.5, 6.5, 7, 7.3, 7.1, 7.3, 7.4] },
  IND: { debut: 2025, valeurs: [6, 6.3, 6.5, 6.5, 6.5, 6.5, 6.4] },
  DEU: { debut: 2025, valeurs: [1.4, 1.5, 1.7, 1.8, 2, 2.1, 2.1] },
  JPN: { debut: 2025, valeurs: [0.1, 0.1, 0.3, 0.5, 0.7, 0.8, 1] },
  ZAF: { debut: 2025, valeurs: [7.1, 6.9, 6.8, 6.7, 6.6, 6.4, 6.4] },
  MAR: { debut: 2025, valeurs: [3.6, 3.4, 3.3, 3.2, 3.5, 3.5, 3.5] },
  EGY: { debut: 2025, valeurs: [10.8, 16.7, 15, 13.5, 10.2, 9, 8.5] },
  SAU: { debut: 2025, valeurs: [0.8, 1.7, 2, 2.3, 2.5, 2.7, 2.9] },
  ARG: { debut: 2025, valeurs: [1.7, 1.6, 1.9, 2.5, 3.5, 4.1, 4.3] },
};

/**
 * Données de départ 2025 (audit 03C, correction 3) — copiées dans
 * src/data/countries.json (dette_pourcent_pib, pib_milliards, population,
 * chomage). Source : FMI, World Economic Outlook octobre 2026 (API DataMapper,
 * consultée le 04/12/2026) : GGXWDG_NGDP (dette, % PIB), NGDPD (PIB, milliards
 * de dollars), LP (population, millions), LUR (chômage, %).
 * `chomage: null` = pas de donnée FMI (Madagascar, Nigéria) : la valeur
 * précédente de countries.json est gardée (docs/recherches/a_verifier.md).
 */
export interface DonneesDepartFmi {
  dette: number;
  pibMilliards: number;
  populationMillions: number;
  chomage: number | null;
}

export const DONNEES_DEPART_FMI_2025: Record<string, DonneesDepartFmi> = {
  MDG: { dette: 47.7, pibMilliards: 19, populationMillions: 31.4, chomage: null },
  FRA: { dette: 115.5, pibMilliards: 3383, populationMillions: 68.9, chomage: 7.7 },
  USA: { dette: 124.4, pibMilliards: 30861, populationMillions: 341.9, chomage: 4.3 },
  CHN: { dette: 98.6, pibMilliards: 19626, populationMillions: 1404.9, chomage: 5.1 },
  RUS: { dette: 16.6, pibMilliards: 2572, populationMillions: 144, chomage: 2.2 },
  BRA: { dette: 93.3, pibMilliards: 2280, populationMillions: 213.4, chomage: 6 },
  NGA: { dette: 36.1, pibMilliards: 290, populationMillions: 237.6, chomage: null },
  IND: { dette: 84.3, pibMilliards: 3909, populationMillions: 1463.9, chomage: 5 },
  DEU: { dette: 62.7, pibMilliards: 5116, populationMillions: 83.5, chomage: 3.8 },
  JPN: { dette: 204.8, pibMilliards: 4453, populationMillions: 123.3, chomage: 2.5 },
  ZAF: { dette: 78.4, pibMilliards: 427, populationMillions: 63.1, chomage: 32.4 },
  MAR: { dette: 66.6, pibMilliards: 184, populationMillions: 37.7, chomage: 13 },
  EGY: { dette: 86.8, pibMilliards: 365, populationMillions: 107.9, chomage: 7.3 },
  SAU: { dette: 31.8, pibMilliards: 1274, populationMillions: 36, chomage: 3.2 },
  ARG: { dette: 80.1, pibMilliards: 684, populationMillions: 47.5, chomage: 7.4 },
};
