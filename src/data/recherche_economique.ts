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
 * Trajectoires budgétaires FMI (étape 03C, audit 2 — 04/12/2026).
 *
 * Sources (consultées le 04/12/2026) :
 * - Recettes (GGR_G01_GDP_PT) et solde primaire (GGXONLB_G01_GDP_PT) : FMI,
 *   Fiscal Monitor octobre 2026, API DataMapper
 *   (https://www.imf.org/external/datamapper/api/v1/<code>/<pays>),
 *   en % du PIB (tableau A).
 * - Solde global (GGXCNL_G01_GDP_PT) et dette (GGXWDG_NGDP) : FMI, World
 *   Economic Outlook octobre 2026, en % du PIB (tableau B).
 * - Taux d'intérêt implicite NET : (solde primaire − solde global) ÷ dette de
 *   l'année précédente, FMI WEO octobre 2026 (tableau C). Ce sont des
 *   intérêts NETS (intérêts payés − intérêts reçus), cohérents avec le
 *   solde global du FMI. Le Japon a un taux NET très bas (0,1 %) car l'État
 *   reçoit aussi beaucoup d'intérêts sur ses actifs : donnée réelle, non corrigée.
 * Règle 18 : données réelles, jamais modifiées pour calibrer le moteur.
 */
export interface TrajectoireBudgetFmi {
  /** Recettes publiques, en % du PIB (tableau A). */
  recettes: Record<number, number>;
  /** Solde primaire (recettes − dépenses hors intérêts), en % du PIB (tableau A). */
  soldePrimaire: Record<number, number>;
  /** Solde global (recettes − dépenses totales), en % du PIB (tableau B). */
  soldeGlobal: Record<number, number>;
  /** Dette publique, en % du PIB (tableau B). */
  dette: Record<number, number>;
  /** Taux d'intérêt implicite NET, en % (tableau C). */
  tauxInteret: Record<number, number>;
}

export const TRAJECTOIRES_BUDGET_FMI: Record<string, TrajectoireBudgetFmi> = {
  MDG: {
    recettes: { 2025: 11.4, 2026: 12.6, 2027: 12.2, 2028: 12.2, 2029: 12.4, 2030: 12.6, 2031: 12.9 },
    soldePrimaire: { 2025: -1.4, 2026: -3.6, 2027: -3.0, 2028: -3.0, 2029: -3.0, 2030: -3.0, 2031: -3.0 },
    soldeGlobal: { 2026: -4.5, 2027: -3.8, 2028: -3.8, 2029: -3.8, 2030: -3.7 },
    dette: { 2025: 47.7, 2026: 49.8, 2027: 50.6, 2028: 50.9, 2029: 50.9, 2030: 49.9 },
    tauxInteret: { 2025: 1.4, 2026: 1.9, 2027: 1.6, 2028: 1.6, 2029: 1.5, 2030: 1.3, 2031: 1.1 },
  },
  FRA: {
    recettes: { 2025: 52.2, 2026: 52.4, 2027: 52.5, 2028: 52.6, 2029: 52.7, 2030: 52.8, 2031: 52.9 },
    soldePrimaire: { 2025: -3.0, 2026: -2.9, 2027: -2.5, 2028: -1.8, 2029: -1.3, 2030: -0.8, 2031: -0.2 },
    soldeGlobal: { 2026: -5.4, 2027: -5.2, 2028: -4.9, 2029: -4.5, 2030: -4.2 },
    dette: { 2025: 115.5, 2026: 118.5, 2027: 120.4, 2028: 121.7, 2029: 122.6, 2030: 123.2 },
    tauxInteret: { 2025: 1.8, 2026: 2.1, 2027: 2.3, 2028: 2.5, 2029: 2.7, 2030: 2.8, 2031: 3.0 },
  },
  USA: {
    recettes: { 2025: 30.5, 2026: 29.7, 2027: 29.9, 2028: 29.9, 2029: 29.9, 2030: 30.1, 2031: 30.3 },
    soldePrimaire: { 2025: -3.9, 2026: -4.9, 2027: -4.0, 2028: -3.9, 2029: -3.7, 2030: -3.6, 2031: -3.4 },
    soldeGlobal: { 2026: -8.5, 2027: -7.8, 2028: -8.1, 2029: -8.3, 2030: -8.4 },
    dette: { 2025: 124.4, 2026: 126.8, 2027: 128.7, 2028: 132.3, 2029: 136.4, 2030: 140.7 },
    tauxInteret: { 2025: 2.6, 2026: 2.9, 2027: 3.0, 2028: 3.2, 2029: 3.5, 2030: 3.6, 2031: 3.6 },
  },
  CHN: {
    recettes: { 2025: 25.0, 2026: 24.3, 2027: 24.5, 2028: 24.7, 2029: 24.8, 2030: 24.8, 2031: 24.8 },
    soldePrimaire: { 2025: -6.9, 2026: -6.9, 2027: -7.1, 2028: -6.9, 2029: -6.6, 2030: -6.5, 2031: -6.4 },
    soldeGlobal: { 2026: -8.0, 2027: -8.4, 2028: -8.2, 2029: -8.0, 2030: -8.0 },
    dette: { 2025: 98.6, 2026: 104.4, 2027: 109.1, 2028: 113.2, 2029: 116.4, 2030: 119.5 },
    tauxInteret: { 2025: 1.1, 2026: 1.1, 2027: 1.2, 2028: 1.2, 2029: 1.2, 2030: 1.3, 2031: 1.3 },
  },
  RUS: {
    recettes: { 2025: 35.3, 2026: 36.1, 2027: 35.6, 2028: 35.1, 2029: 34.9, 2030: 34.7, 2031: 34.6 },
    soldePrimaire: { 2025: -3.6, 2026: -2.1, 2027: -2.4, 2028: -2.4, 2029: -2.1, 2030: -2.0, 2031: -1.9 },
    soldeGlobal: { 2026: -3.2, 2027: -3.2, 2028: -3.3, 2029: -3.2, 2030: -3.2 },
    dette: { 2025: 16.6, 2026: 19.3, 2027: 22.2, 2028: 24.8, 2029: 27.2, 2030: 29.1 },
    tauxInteret: { 2025: 1.5, 2026: 6.4, 2027: 4.1, 2028: 4.2, 2029: 4.7, 2030: 4.6, 2031: 4.6 },
  },
  BRA: {
    recettes: { 2025: 39.5, 2026: 40.5, 2027: 40.4, 2028: 40.5, 2029: 40.4, 2030: 40.6, 2031: 40.7 },
    soldePrimaire: { 2025: -0.1, 2026: -0.3, 2027: -0.1, 2028: 0.4, 2029: 0.7, 2030: 1.0, 2031: 1.1 },
    soldeGlobal: { 2026: -8.1, 2027: -7.7, 2028: -6.6, 2029: -6.6, 2030: -6.4 },
    dette: { 2025: 93.3, 2026: 97.0, 2027: 99.3, 2028: 101.3, 2029: 103.2, 2030: 104.5 },
    tauxInteret: { 2025: 8.4, 2026: 8.3, 2027: 7.8, 2028: 7.1, 2029: 7.1, 2030: 7.2, 2031: 7.2 },
  },
  NGA: {
    recettes: { 2025: 10.2, 2026: 11.5, 2027: 10.5, 2028: 9.8, 2029: 9.8, 2030: 9.8, 2031: 9.8 },
    soldePrimaire: { 2025: 0.8, 2026: -1.0, 2027: -0.5, 2028: -0.3, 2029: -0.3, 2030: -0.4, 2031: -0.3 },
    soldeGlobal: { 2026: -3.3, 2027: -2.9, 2028: -2.7, 2029: -2.7, 2030: -2.7 },
    dette: { 2025: 36.1, 2026: 34.6, 2027: 32.8, 2028: 32.9, 2029: 32.5, 2030: 32.2 },
    tauxInteret: { 2025: 6.5, 2026: 6.5, 2027: 7.0, 2028: 7.3, 2029: 7.1, 2030: 7.3, 2031: 7.4 },
  },
  IND: {
    recettes: { 2025: 20.9, 2026: 21.0, 2027: 21.1, 2028: 21.3, 2029: 21.4, 2030: 21.4, 2031: 21.5 },
    soldePrimaire: { 2025: -2.2, 2026: -2.2, 2027: -1.8, 2028: -1.7, 2029: -1.7, 2030: -1.7, 2031: -1.7 },
    soldeGlobal: { 2026: -7.5, 2027: -7.2, 2028: -7.0, 2029: -6.9, 2030: -6.8 },
    dette: { 2025: 84.3, 2026: 83.1, 2027: 81.3, 2028: 79.8, 2029: 78.4, 2030: 77.0 },
    tauxInteret: { 2025: 6.0, 2026: 6.3, 2027: 6.5, 2028: 6.5, 2029: 6.5, 2030: 6.5, 2031: 6.4 },
  },
  DEU: {
    recettes: { 2025: 47.2, 2026: 46.9, 2027: 47.0, 2028: 46.9, 2029: 47.2, 2030: 47.1, 2031: 47.1 },
    soldePrimaire: { 2025: -2.1, 2026: -3.4, 2027: -3.6, 2028: -3.2, 2029: -2.9, 2030: -2.6, 2031: -2.4 },
    soldeGlobal: { 2026: -4.3, 2027: -4.6, 2028: -4.5, 2029: -4.2, 2030: -4.1 },
    dette: { 2025: 62.7, 2026: 64.6, 2027: 66.9, 2028: 69.3, 2029: 71.5, 2030: 73.6 },
    tauxInteret: { 2025: 1.4, 2026: 1.5, 2027: 1.7, 2028: 1.8, 2029: 2.0, 2030: 2.1, 2031: 2.1 },
  },
  JPN: {
    recettes: { 2025: 36.3, 2026: 36.0, 2027: 36.0, 2028: 35.9, 2029: 35.9, 2030: 35.9, 2031: 35.9 },
    soldePrimaire: { 2025: -0.5, 2026: -1.2, 2027: -1.5, 2028: -1.6, 2029: -1.8, 2030: -1.9, 2031: -2.1 },
    soldeGlobal: { 2026: -1.4, 2027: -2.1, 2028: -2.7, 2029: -3.2, 2030: -3.6 },
    dette: { 2025: 204.8, 2026: 199.4, 2027: 196.4, 2028: 193.8, 2029: 191.5, 2030: 190.1 },
    tauxInteret: { 2025: 0.1, 2026: 0.1, 2027: 0.3, 2028: 0.5, 2029: 0.7, 2030: 0.8, 2031: 1.0 },
  },
  ZAF: {
    recettes: { 2025: 28.5, 2026: 28.8, 2027: 28.8, 2028: 28.8, 2029: 28.8, 2030: 28.8, 2031: 28.8 },
    soldePrimaire: { 2025: -0.2, 2026: 1.0, 2027: 1.5, 2028: 1.3, 2029: 1.5, 2030: 1.6, 2031: 1.7 },
    soldeGlobal: { 2026: -4.4, 2027: -3.9, 2028: -3.9, 2029: -3.7, 2030: -3.5 },
    dette: { 2025: 78.4, 2026: 78.0, 2027: 78.1, 2028: 78.8, 2029: 79.5, 2030: 79.7 },
    tauxInteret: { 2025: 7.1, 2026: 6.9, 2027: 6.8, 2028: 6.7, 2029: 6.6, 2030: 6.4, 2031: 6.4 },
  },
  MAR: {
    recettes: { 2025: 27.5, 2026: 28.5, 2027: 27.8, 2028: 27.6, 2029: 27.6, 2030: 27.5, 2031: 27.5 },
    soldePrimaire: { 2025: -1.1, 2026: -1.6, 2027: -1.3, 2028: -1.2, 2029: -1.0, 2030: -0.9, 2031: -0.9 },
    soldeGlobal: { 2026: -3.9, 2027: -3.5, 2028: -3.3, 2029: -3.2, 2030: -3.1 },
    dette: { 2025: 66.6, 2026: 66.6, 2027: 66.2, 2028: 65.3, 2029: 63.9, 2030: 62.6 },
    tauxInteret: { 2025: 3.6, 2026: 3.4, 2027: 3.3, 2028: 3.2, 2029: 3.5, 2030: 3.5, 2031: 3.5 },
  },
  EGY: {
    recettes: { 2025: 16.1, 2026: 16.5, 2027: 17.9, 2028: 18.0, 2029: 17.6, 2030: 17.5, 2031: 17.5 },
    soldePrimaire: { 2025: 3.3, 2026: 3.1, 2027: 3.7, 2028: 3.6, 2029: 3.5, 2030: 3.5, 2031: 3.5 },
    soldeGlobal: { 2026: -11.4, 2027: -8.9, 2028: -7.7, 2029: -4.7, 2030: -3.5 },
    dette: { 2025: 86.8, 2026: 84.0, 2027: 82.9, 2028: 81.4, 2029: 78.0, 2030: 75.0 },
    tauxInteret: { 2025: 10.8, 2026: 16.7, 2027: 15.0, 2028: 13.5, 2029: 10.2, 2030: 9.0, 2031: 8.5 },
  },
  SAU: {
    recettes: { 2025: 23.3, 2026: 21.8, 2027: 23.5, 2028: 23.4, 2029: 22.8, 2030: 22.3, 2031: 21.8 },
    soldePrimaire: { 2025: -5.6, 2026: -5.9, 2027: -3.3, 2028: -3.2, 2029: -3.4, 2030: -3.5, 2031: -3.5 },
    soldeGlobal: { 2026: -6.5, 2027: -4.0, 2028: -4.1, 2029: -4.4, 2030: -4.6 },
    dette: { 2025: 31.8, 2026: 35.4, 2027: 37.3, 2028: 40.2, 2029: 43.1, 2030: 45.9 },
    tauxInteret: { 2025: 0.8, 2026: 1.7, 2027: 2.0, 2028: 2.3, 2029: 2.5, 2030: 2.7, 2031: 2.9 },
  },
  ARG: {
    recettes: { 2025: 31.0, 2026: 30.9, 2027: 31.3, 2028: 31.2, 2029: 31.8, 2030: 32.7, 2031: 32.5 },
    soldePrimaire: { 2025: 1.3, 2026: 1.7, 2027: 2.1, 2028: 2.2, 2029: 2.8, 2030: 3.5, 2031: 3.4 },
    soldeGlobal: { 2026: 0.4, 2027: 0.7, 2028: 0.4, 2029: 0.5, 2030: 1.0 },
    dette: { 2025: 80.1, 2026: 69.3, 2027: 70.4, 2028: 65.6, 2029: 60.3, 2030: 56.7 },
    tauxInteret: { 2025: 1.7, 2026: 1.6, 2027: 1.9, 2028: 2.5, 2029: 3.5, 2030: 4.1, 2031: 4.3 },
  }
};

