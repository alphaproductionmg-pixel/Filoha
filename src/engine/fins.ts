/** Détection des fins de partie, plan étape 13 §10 et précisions P4–P14. */
import { creerGenerateur, melangerSeed } from "./random";
import type { GameState, RapportMensuel } from "./types";
export const CODES_FINS = [
  "defaite_electorale",
  "renverse_parlement",
  "destitution",
  "coup_etat",
  "revolution",
  "ecarte_par_parti",
  "faillite",
  "defaite_militaire",
  "depart_volontaire",
  "mort_au_pouvoir",
  "mort_de_vieillesse",
  "abdication",
] as const;
export type CodeFin = (typeof CODES_FINS)[number];
/** Noms localisés des fins, disponibles à l'interface de la partie 2. */
export const NOMS_FINS: Record<CodeFin, { fr: string; en: string }> = {
  defaite_electorale: { fr: "Défaite électorale", en: "Electoral defeat" },
  renverse_parlement: {
    fr: "Renversé par le Parlement",
    en: "Removed by Parliament",
  },
  destitution: { fr: "Destitution", en: "Impeachment" },
  coup_etat: { fr: "Coup d’État", en: "Coup d'état" },
  revolution: { fr: "Révolution", en: "Revolution" },
  ecarte_par_parti: { fr: "Écarté par le Parti", en: "Removed by the Party" },
  faillite: { fr: "Faillite de l’État", en: "State bankruptcy" },
  defaite_militaire: { fr: "Défaite militaire", en: "Military defeat" },
  depart_volontaire: { fr: "Départ volontaire", en: "Voluntary departure" },
  mort_au_pouvoir: { fr: "Mort au pouvoir", en: "Death in office" },
  mort_de_vieillesse: { fr: "Mort de vieillesse", en: "Death of old age" },
  abdication: { fr: "Abdication", en: "Abdication" },
};
export interface FinPartie {
  code: CodeFin;
  date: { mois: number; annee: number };
  raison: string;
}
export interface ContexteFin {
  rapport?: RapportMensuel;
  electionPerdue?: boolean;
  renverseParlement?: boolean;
  destitution?: boolean;
  defaiteMilitaire?: boolean;
  mortNaturelle?: boolean;
}
const moisNum = (d: { mois: number; annee: number }) => d.annee * 12 + d.mois;
/** Déclenchement mensuel des fins accessibles avant les étapes 11–12. */
export function detecterFin(
  etat: GameState,
  contexte: ContexteFin = {},
): FinPartie | undefined {
  const date = contexte.rapport?.date ?? etat.date;
  const fin = (code: CodeFin, raison = code): FinPartie => ({
    code,
    date: { ...date },
    raison,
  });
  if (contexte.electionPerdue) return fin("defaite_electorale");
  if (contexte.renverseParlement) return fin("renverse_parlement");
  if (contexte.destitution) return fin("destitution");
  if (
    ["USA", "BRA"].includes(etat.pays.id) &&
    etat.statistiques.soutienParlement < 33 &&
    scandaleActif(etat)
  )
    return fin("destitution");
  if (contexte.defaiteMilitaire) return fin("defaite_militaire");
  if (
    etat.pays.id === "CHN" &&
    etat.calendrierElections?.some(
      (e) =>
        e.date === `${date.annee}-${String(date.mois).padStart(2, "0")}` &&
        (e.type === "congres_parti" || e.type === "dirigeant"),
    ) &&
    (etat.piliers?.piliers.find((p) => p.id === "parti")?.satisfaction ?? 50) <
      30
  )
    return fin("ecarte_par_parti");
  if (etat.piliers?.renverse) return fin("revolution");
  const gen = creerGenerateur(melangerSeed(etat.seed, "fins") + etat.tour);
  if (
    contexte.rapport &&
    gen.probabilite(contexte.rapport.risques.probaCoupDetat)
  )
    return fin("coup_etat");
  if (contexte.mortNaturelle)
    return fin(
      etat.age !== undefined && etat.age >= 100
        ? "mort_de_vieillesse"
        : "mort_au_pouvoir",
    );
  if (
    etat.failliteMois !== undefined &&
    etat.failliteMois >= 12 &&
    etat.niveauDeJeu !== "decouverte"
  )
    return fin("faillite");
  return undefined;
}
/** Enregistre une fin distincte, sans mutation de l'état source. */
export function terminerPartie(etat: GameState, fin: FinPartie): GameState {
  return { ...etat, fin };
}
/** Une fin reste un état terminal : nextTurn doit le rendre inchangé. */
export function partieTerminee(etat: GameState): boolean {
  return Boolean(etat.fin);
}
/** Scandale actif selon P10 : scandale_ministre résolu dans les six derniers mois. */
export function scandaleActif(etat: GameState): boolean {
  return (etat.evenements?.historique ?? []).some(
    (e) =>
      e.id === "scandale_ministre" &&
      moisNum(etat.date) - moisNum(e.date) <= 6 &&
      moisNum(etat.date) >= moisNum(e.date),
  );
}
