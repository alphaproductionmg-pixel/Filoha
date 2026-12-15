import type { IdGroupe, ProfilPays } from "../engine/types";
import { soutienParlementDepart } from "../engine/parlement";

/** Données démographiques sources mobilisées par le calcul des groupes (§3a). */
export interface DonneesGroupePays {
  pauvrete: { valeur: number; annee: number; source: string };
  jeunes: { valeur: number; annee: number; source: string };
  emploiAgricole: { valeur: number; annee: number; source: string };
  emploiIndustriel: { valeur: number; annee: number; source: string };
  revenusRiches: { valeur: number; annee: number; source: string };
  chomageJeunes: { valeur: number; annee: number; source: string };
  syndicalisation: { valeur: number; annee: number; source: string };
  ideInvestissements: { valeur: number; annee: number; source: string };
}

const sourceBanqueMondiale = "Banque mondiale";
const sourceTravail = "OIT ILOSTAT ILR_TUMT_NOC_RT_A";
const sourceIde = "Banque mondiale BX.KLT.DINV.WD.GD.ZS";

function creerDonnees(
  pauvrete: number,
  anneePauvrete: number,
  jeunes: number,
  emploiAgricole: number,
  emploiIndustriel: number,
  revenusRiches: number | null,
  chomageJeunes: number,
  syndicalisation: number,
  ideInvestissements: number,
): DonneesGroupePays {
  return {
    pauvrete: {
      valeur: pauvrete,
      annee: anneePauvrete,
      source: `${sourceBanqueMondiale} SI.POV.SOPO`,
    },
    jeunes: {
      valeur: jeunes,
      annee: 2025,
      source: `${sourceBanqueMondiale} SP.POP.1519 + SP.POP.2024 (calcul) / 2`,
    },
    emploiAgricole: {
      valeur: emploiAgricole,
      annee: 2025,
      source: `${sourceBanqueMondiale} SL.AGR.EMPL.ZS`,
    },
    emploiIndustriel: {
      valeur: emploiIndustriel,
      annee: 2025,
      source: `${sourceBanqueMondiale} SL.IND.EMPL.ZS`,
    },
    revenusRiches: {
      valeur: revenusRiches ?? 30,
      annee: revenusRiches === null ? 2025 : anneePauvrete,
      source:
        revenusRiches === null
          ? "Estimation de jeu documentée au plan §3c"
          : `${sourceBanqueMondiale} SI.DST.10TH.10`,
    },
    chomageJeunes: {
      valeur: chomageJeunes,
      annee: 2025,
      source: `${sourceBanqueMondiale} SL.UEM.1524.ZS`,
    },
    syndicalisation: {
      valeur: syndicalisation,
      annee: 2025,
      source: sourceTravail,
    },
    ideInvestissements: {
      valeur: ideInvestissements,
      annee: 2025,
      source: sourceIde,
    },
  };
}

/** Données sociales nationales; coefficients conservés à l'identique. */
export const DONNEES_GROUPES: Record<string, DonneesGroupePays> = {
  MDG: creerDonnees(69.2, 2021, 20.1, 69.2, 9.9, 29.6, 5.2, 7.2, 4.5),
  FRA: creerDonnees(13.2, 2023, 12.5, 2.3, 19.3, 25, 18.9, 8.9, 1.8),
  USA: creerDonnees(20.2, 2024, 13.2, 1.5, 18.9, 30.7, 9.3, 10.3, 1),
  CHN: creerDonnees(19.7, 2022, 11.5, 21.7, 31.8, 28.4, 15.8, 44.2, 0.4),
  RUS: creerDonnees(13.7, 2023, 10.9, 5.1, 25.8, 25.1, 7.6, 27.5, 0.4),
  BRA: creerDonnees(26.2, 2024, 14.2, 7.6, 20.2, 39.3, 14, 13, 3.4),
  NGA: creerDonnees(41.8, 2022, 20.9, 33.5, 17, 26.3, 5.3, 9.9, 1.4),
  IND: creerDonnees(17.4, 2023, 17.5, 41.6, 25.8, 20.5, 16, 19.8, 1),
  DEU: creerDonnees(13.3, 2022, 9.5, 1.1, 26, 26.2, 6.9, 16.3, 1.9),
  JPN: creerDonnees(15.4, 2020, 9.6, 2.8, 23.2, 24.3, 3.9, 16.8, 1),
  ZAF: creerDonnees(33.8, 2022, 16.3, 5.4, 20.8, 42.1, 59.9, 29.1, -0.5),
  MAR: creerDonnees(23.1, 2013, 16.1, 27.9, 23.8, 31.9, 21.9, 10.9, 1.8),
  EGY: creerDonnees(16.3, 2021, 17.7, 17.5, 29.4, 24.6, 18.3, 23.8, 4.2),
  SAU: creerDonnees(5, 2025, 15.4, 2.5, 23.1, null, 10, 0, 2.6),
  ARG: creerDonnees(24.1, 2024, 15.4, 7, 21.2, 31.2, 19.2, 27.7, 0.6),
};

DONNEES_GROUPES.SAU.pauvrete.source =
  "Profil pays Filoha — estimation, absence de valeur Banque mondiale comparable (voir docs/recherches/a_verifier.md)";
DONNEES_GROUPES.SAU.syndicalisation.source =
  "OIT : syndicats interdits, taux retenu à 0 (voir docs/plan/etape-10.md §3a)";

/** Groupes représentés dans les parts de population. */
export const GROUPES_POPULATION = [
  "peuple",
  "pauvres",
  "riches",
  "jeunes",
  "agriculteurs",
  "ouvriers",
  "religieux",
] as const;
/** Groupes d'influence qui ne forment pas une part de l'électorat. */
export const GROUPES_INFLUENCE = [
  "armee",
  "opposition",
  "medias",
  "investisseurs_etrangers",
] as const;
/** Noms de groupes utilisables par le moteur social. */
export type { IdGroupe };
/** Libellés français et anglais des groupes. */
export const NOMS_GROUPES: Record<IdGroupe, { fr: string; en: string }> = {
  peuple: { fr: "Peuple / classe moyenne", en: "People / middle class" },
  pauvres: { fr: "Pauvres", en: "Poor" },
  riches: { fr: "Riches / entrepreneurs", en: "Wealthy / entrepreneurs" },
  jeunes: { fr: "Jeunes", en: "Young people" },
  agriculteurs: { fr: "Agriculteurs", en: "Farmers" },
  ouvriers: { fr: "Ouvriers / syndicats", en: "Workers / unions" },
  religieux: { fr: "Religieux", en: "Religious groups" },
  armee: { fr: "Armée", en: "Military" },
  opposition: { fr: "Opposition", en: "Opposition" },
  medias: { fr: "Médias", en: "Media" },
  investisseurs_etrangers: {
    fr: "Investisseurs étrangers",
    en: "Foreign investors",
  },
};

/** Résultat des calculs de poids, d'influence et d'écarts sociaux initiaux. */
export interface PoidsGroupes {
  poidsElectoral: Partial<Record<IdGroupe, number>>;
  influence: Partial<Record<IdGroupe, number>>;
  ecartDepart: Partial<Record<IdGroupe, number>>;
}

/**
 * Calcule les poids électoraux bruts (pauvres = pauvreté; jeunes = part des jeunes;
 * agriculture/industrie = emploi × (1 − chômage) × 0,5; puis normalisation à 100),
 * l'influence et les écarts centrés sur la moyenne pondérée. Plan étape 10, §3 :
 * fournir une base sociale sourcée pour les 15 pays du jeu.
 */
export function calculerPoidsGroupes(
  paysId: string,
  profil: ProfilPays,
  stats: { chomage: number; popularite: number; soutienParlement: number },
): PoidsGroupes {
  const donnees = DONNEES_GROUPES[paysId];
  if (!donnees) throw new Error(`donnees_groupes_absentes:${paysId}`);

  const tauxEmploi = 1 - stats.chomage / 100;
  const pauvres = donnees.pauvrete.valeur;
  const riches = donnees.revenusRiches.valeur;
  const poidsBruts: Record<(typeof GROUPES_POPULATION)[number], number> = {
    peuple: Math.max(0, 100 - pauvres - 10),
    pauvres,
    riches: 10,
    jeunes: donnees.jeunes.valeur,
    agriculteurs: donnees.emploiAgricole.valeur * tauxEmploi * 0.5,
    ouvriers: donnees.emploiIndustriel.valeur * tauxEmploi * 0.5,
    religieux: profil.mentalite.poids_religion * 0.3,
  };
  const totalBrut = Object.values(poidsBruts).reduce(
    (total, valeur) => total + valeur,
    0,
  );
  const poidsElectoral = Object.fromEntries(
    Object.entries(poidsBruts).map(([groupe, valeur]) => [
      groupe,
      (valeur / totalBrut) * 100,
    ]),
  ) as Partial<Record<IdGroupe, number>>;

  const ecarts: Partial<Record<IdGroupe, number>> = {
    jeunes: -0.3 * (donnees.chomageJeunes.valeur - stats.chomage),
    pauvres: -0.1 * (pauvres - 20),
    riches: 0.1 * (riches - 30),
    peuple: 0,
    agriculteurs: 0,
    ouvriers: 0,
    religieux: 0,
    armee: 0,
    opposition: 0,
    medias: 0,
    investisseurs_etrangers: 0,
  };
  const moyennePonderee =
    GROUPES_POPULATION.reduce(
      (somme, groupe) =>
        somme + (poidsElectoral[groupe] ?? 0) * (ecarts[groupe] ?? 0),
      0,
    ) / 100;
  for (const groupe of GROUPES_POPULATION)
    ecarts[groupe] = (ecarts[groupe] ?? 0) - moyennePonderee;

  const soutienParlement = soutienParlementDepart(paysId);
  const opposition =
    paysId === "CHN" || paysId === "SAU"
      ? 5
      : paysId === "MDG"
        ? Math.max(5, 100 - stats.soutienParlement)
        : Math.max(5, 100 - (soutienParlement ?? stats.soutienParlement));
  const influence: Partial<Record<IdGroupe, number>> = {
    armee: profil.mentalite.role_politique_armee,
    opposition,
    medias: Number(profil.indicateurs_realisme.liberte_presse.valeur),
    investisseurs_etrangers: Math.min(
      80,
      20 + 10 * donnees.ideInvestissements.valeur,
    ),
    riches,
  };

  return { poidsElectoral, influence, ecartDepart: ecarts };
}
