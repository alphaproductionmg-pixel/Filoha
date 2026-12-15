/** Calcul du score d'héritage et comparaison FMI, plan étape 13 §11. */
import { REALITE_FMI, ANNEES_FMI_PREVISION } from "../data/realite_fmi";
import type { GameState } from "./types";
export type AxesHeritage = {
  prosperite: number;
  developpementHumain: number;
  stabilite: number;
  libertes: number;
  puissance: number;
  total: number;
};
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
  const stabilite =
    50 +
    (etat.statistiques.stabilite - depart.statistiques.stabilite) +
    (etat.bonusHeritageStabilite ?? 0);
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
export function croissanceFmi(pays: string, annee: number): number | null {
  const i = Math.max(
    0,
    Math.min(ANNEES_FMI_PREVISION.length - 1, annee - ANNEES_FMI_PREVISION[0]),
  );
  return REALITE_FMI[pays]?.croissance[i] ?? null;
}
