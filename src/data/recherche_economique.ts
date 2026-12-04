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
