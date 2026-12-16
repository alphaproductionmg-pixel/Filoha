/** Calcul du score d'héritage et comparaison FMI, plan étape 13 §11. */
import { REALITE_FMI, ANNEES_FMI_PREVISION } from "../data/realite_fmi";
import {
  EPILOGUES_AXES,
  EPILOGUES_FINS,
  type NiveauAxe,
} from "../data/epilogues";
import type { Langue, Statistiques } from "./types";
import type { GameState } from "./types";
export type AxesHeritage = {
  prosperite: number;
  developpementHumain: number;
  stabilite: number;
  libertes: number;
  puissance: number;
  total: number;
};

/** Indicateurs comparés à la fin de partie; la population est volontairement exclue. */
export const STATS_BILAN = [
  { cle: "popularite", sens: 1 },
  { cle: "stabilite", sens: 1 },
  { cle: "pib", sens: 1 },
  { cle: "croissance", sens: 1 },
  { cle: "tresor", sens: 1 },
  { cle: "liberte", sens: 1 },
  { cle: "sante", sens: 1 },
  { cle: "education", sens: 1 },
  { cle: "infrastructures", sens: 1 },
  { cle: "dette", sens: -1 },
  { cle: "chomage", sens: -1 },
  { cle: "inflation", sens: -1 },
  { cle: "tensions", sens: -1 },
  { cle: "corruption", sens: -1 },
  { cle: "criminalite", sens: -1 },
] as const satisfies readonly { cle: keyof Statistiques; sens: 1 | -1 }[];

export type StatBilan = (typeof STATS_BILAN)[number]["cle"];
export interface VariationBilan {
  cle: StatBilan;
  delta: number;
  score: number;
}

/** Classe les variations relatives en tenant compte du sens souhaitable de chaque indicateur. */
export function calculerBilanStatistiques(
  depart: Statistiques,
  actuel: Statistiques,
): { meilleure: VariationBilan; pire: VariationBilan } {
  const variations = STATS_BILAN.map(({ cle, sens }) => {
    const delta = actuel[cle] - depart[cle];
    const score =
      (delta / Math.max(Math.abs(depart[cle]), 1)) * 100 * sens;
    return { cle, delta, score };
  });
  return {
    meilleure: variations.reduce((best, item) =>
      item.score > best.score ? item : best,
    ),
    pire: variations.reduce((worst, item) =>
      item.score < worst.score ? item : worst,
    ),
  };
}

const borne = (n: number) => Math.max(0, Math.min(100, n));
export function croissanceFmiMoyenne(pays: string, annees: number[]): number {
  const valeurs = annees
    .map((a) => {
      const i = Math.max(
        0,
        Math.min(ANNEES_FMI_PREVISION.length - 1, a - ANNEES_FMI_PREVISION[0]),
      );
      return REALITE_FMI[pays]?.croissance[i];
    })
    .filter((v): v is number => v !== undefined && v !== null);
  return valeurs.length
    ? valeurs.reduce((s, v) => s + v, 0) / valeurs.length
    : 0;
}
/** Compare la moyenne de croissance aux mêmes années FMI et calcule les cinq axes (§11a). */
export function calculerHeritage(
  etat: GameState,
  depart: GameState,
  croissanceMoyenne: number,
  annees: number[],
): AxesHeritage {
  const croissanceFmi = croissanceFmiMoyenne(etat.pays.id, annees);
  const prosp = 50 + 10 * (croissanceMoyenne - croissanceFmi);
  const develop =
    50 +
    (etat.statistiques.sante -
      depart.statistiques.sante +
      (etat.statistiques.education - depart.statistiques.education)) /
      2;
  const penaliteInstabilite =
    etat.fin?.code === "coup_etat" ||
    etat.fin?.code === "revolution" ||
    etat.fin?.raison === "refus_de_partir"
      ? -20
      : 0;
  const stabilite =
    50 +
    (etat.statistiques.stabilite - depart.statistiques.stabilite) +
    (etat.bonusHeritageStabilite ?? 0) +
    penaliteInstabilite;
  const liberte =
    50 + (etat.statistiques.liberte - depart.statistiques.liberte);
  // Relations valent 0 sans l'étape 11 (P16).
  const puissance =
    50 +
    (etat.statistiques.puissanceMilitaire -
      depart.statistiques.puissanceMilitaire) /
      2;
  const axes = {
    prosperite: borne(prosp),
    developpementHumain: borne(develop),
    stabilite: borne(stabilite),
    libertes: borne(liberte),
    puissance: borne(puissance),
  };
  return {
    ...axes,
    total:
      (axes.prosperite +
        axes.developpementHumain +
        axes.stabilite +
        axes.libertes +
        axes.puissance) /
      5,
  };
}
export type CleAxeHeritage = Exclude<keyof AxesHeritage, "total">;

export const NOMS_AXES_HERITAGE: Record<
  CleAxeHeritage,
  { fr: string; en: string }
> = {
  prosperite: { fr: "Prospérité", en: "Prosperity" },
  developpementHumain: { fr: "Développement humain", en: "Human development" },
  stabilite: { fr: "Stabilité", en: "Stability" },
  libertes: { fr: "Libertés", en: "Freedoms" },
  puissance: { fr: "Puissance", en: "Influence" },
};

function niveauAxe(valeur: number): NiveauAxe {
  if (valeur < 40) return "bas";
  if (valeur > 60) return "haut";
  return "moyen";
}

/** Trois paragraphes localisés : cause de fin, meilleur axe, axe le plus faible. */
export function construireEpilogue(
  codeFin: string,
  pays: string,
  duree: string,
  axes: AxesHeritage,
  langue: Langue,
): string[] {
  const cles = Object.keys(NOMS_AXES_HERITAGE) as CleAxeHeritage[];
  const meilleur = cles.reduce((a, b) => (axes[a] >= axes[b] ? a : b));
  const pire = cles.reduce((a, b) => (axes[a] <= axes[b] ? a : b));
  const paragraphes = [
    EPILOGUES_FINS[codeFin] ?? EPILOGUES_FINS.depart_volontaire,
    EPILOGUES_AXES[meilleur][niveauAxe(axes[meilleur])],
    EPILOGUES_AXES[pire][niveauAxe(axes[pire])],
  ];
  return paragraphes.map((paragraphe) =>
    paragraphe[langue].replace(/\{pays\}/g, pays).replace(/\{duree\}/g, duree),
  );
}

export function croissanceFmi(pays: string, annee: number): number | null {
  const i = Math.max(
    0,
    Math.min(ANNEES_FMI_PREVISION.length - 1, annee - ANNEES_FMI_PREVISION[0]),
  );
  return REALITE_FMI[pays]?.croissance[i] ?? null;
}
