/** Choix de fin de mandat, plan étape 13 §6 et précisions P8–P9. */
import { creerGenerateur, melangerSeed } from "./random";
import { ELECTIONS } from "../data/elections";
import { depenserCapital } from "./capital";
import { profilPaysParId } from "../data/profils";
import type { GameState } from "./types";
import type { FinPartie } from "./fins";
import { resoudreElectionDauphin } from "./dauphin";
export type ChoixFinMandat =
  | "partir_dignement"
  | "soutenir_dauphin"
  | "changer_constitution"
  | "refuser_de_partir";
export const RAISONS_REFUS_FIN = {
  fr: {
    partie_terminee: "La partie est déjà terminée.",
    capital_insuffisant: "Capital politique insuffisant.",
    choix_invalide: "Choix de fin de mandat invalide.",
    limite_non_atteinte: "La limite de mandats n’est pas atteinte.",
  },
  en: {
    partie_terminee: "The game is already over.",
    capital_insuffisant: "Not enough political capital.",
    choix_invalide: "Invalid end-of-term choice.",
    limite_non_atteinte: "The term limit has not been reached.",
  },
} as const;
const CHANCES: Record<string, number> = {
  USA: 0,
  FRA: 0.1,
  DEU: 0.1,
  JPN: 0.1,
  IND: 0.1,
  BRA: 0.1,
  ARG: 0.1,
  ZAF: 0.1,
  NGA: 0.15,
  MDG: 0.3,
  EGY: 0.7,
  RUS: 0.8,
  CHN: 0.9,
};
function reprogrammerElection(etat: GameState, annees: number): GameState {
  const calendrier = etat.calendrierElections ?? [];
  const index = calendrier.findIndex((e) => e.type === "dirigeant");
  if (index < 0) return { ...etat, finMandatEnAttente: false };
  const e = calendrier[index];
  const [an, mois] = e.date.split("-").map(Number);
  const prochain = calendrier.map((item, i) =>
    i === index
      ? { ...item, date: `${an + annees}-${String(mois).padStart(2, "0")}` }
      : item,
  );
  return { ...etat, calendrierElections: prochain, finMandatEnAttente: false };
}
/** Relations et sanctions sont volontairement no-op jusqu'à l'étape 11 (P8). */
export function effetsRelationsFinMandat(_etat: GameState): GameState {
  return _etat;
}
export function chanceChangementConstitution(etat: GameState): number {
  const base = CHANCES[etat.pays.id] ?? 0;
  if (base === 0) return 0;
  return Math.max(
    0,
    Math.min(0.95, base * (etat.statistiques.soutienParlement / 50)),
  );
}

/** Risque d'un refus de départ : coup d'État ou attente de libertés du profil. */
export function risqueRefusDePartir(etat: GameState): number {
  const attenteLibertes =
    profilPaysParId(etat.pays.id)?.mentalite.attente_libertes ?? 0;
  return Math.min(
    1,
    Math.max(
      (etat.probaCoupDetat ?? 0) * 3,
      (attenteLibertes / 100) * 0.3,
    ),
  );
}
export type ResultatChoixFin = {
  ok: boolean;
  raison: string;
  etat: GameState;
  fin?: FinPartie;
  chance?: number;
  gagne?: boolean;
};
/** Applique l'un des quatre choix. Le hasard utilise un flux distinct et reproductible. */
export function choisirFinMandat(
  etat: GameState,
  choix: ChoixFinMandat,
  options: { competenceDauphin?: number; nomDauphin?: string } = {},
): ResultatChoixFin {
  if (etat.fin) return { ok: false, raison: "partie_terminee", etat };
  if (!etat.finMandatEnAttente)
    return { ok: false, raison: "limite_non_atteinte", etat };
  const gen = creerGenerateur(melangerSeed(etat.seed, "fins") + etat.tour);
  if (choix === "partir_dignement")
    return {
      ok: true,
      raison: "",
      etat: {
        ...etat,
        bonusHeritageStabilite: 10,
        fin: {
          code: "depart_volontaire",
          date: { ...etat.date },
          raison: "depart_volontaire",
        },
      },
    };
  if (choix === "soutenir_dauphin" && etat.dauphinActif && etat.dauphin) {
    const date = `${etat.date.annee}-${String(etat.date.mois).padStart(2, "0")}`;
    const resultat = resoudreElectionDauphin({ ...etat, dauphinElectionDate: date, dauphinAnnoncee: true });
    return { ok: resultat.ok, raison: resultat.raison, etat: resultat.etat, gagne: resultat.ok ? resultat.etat.dauphinElectionGagnee : undefined };
  }
  if (choix === "soutenir_dauphin") {
    const competence = options.competenceDauphin ?? 5;
    const score =
      50 +
      0.5 * (etat.statistiques.popularite - 50) +
      0.2 * (Math.max(1, Math.min(10, competence)) * 10 - 50) +
      (gen.nombre() * 2 - 1) * 2;
    const gagne = score > 50;
    const prochain = {
      ...etat,
      president: {
        ...etat.president,
        nom: options.nomDauphin ?? "Dauphin",
        age: 35,
      },
      mandatsEffectues: 1,
      mandatsConsecutifs: 1,
      campagne: undefined,
    };
    return {
      ok: true,
      raison: "",
      gagne,
      etat: gagne
        ? reprogrammerElection(
            prochain,
            ELECTIONS[etat.pays.id]?.mandatAns ?? 4,
          )
        : {
            ...etat,
            finMandatEnAttente: false,
            fin: {
              code: "defaite_electorale",
              date: { ...etat.date },
              raison: "dauphin_perd",
            },
          },
    };
  }
  if (choix === "changer_constitution") {
    const action =
      etat.pays.id === "CHN" ? "referendum" : "revision_constitutionnelle";
    const depense = depenserCapital(etat, action);
    if (!depense.accepte)
      return { ok: false, raison: "capital_insuffisant", etat };
    const chance = chanceChangementConstitution(etat);
    const gagne = gen.probabilite(chance);
    const stats = {
      ...etat.statistiques,
      liberte: Math.max(0, etat.statistiques.liberte - 10),
      tensions: Math.min(100, etat.statistiques.tensions + 15),
      popularite: gagne
        ? etat.statistiques.popularite
        : Math.max(0, etat.statistiques.popularite - 10),
    };
    const prochain = {
      ...etat,
      capitalPolitique: depense.capital,
      ...(gagne ? { mandatsEffectues: 0, mandatsConsecutifs: 0 } : {}),
      statistiques: stats,
    };
    const apres = gagne
      ? reprogrammerElection(prochain, ELECTIONS[etat.pays.id]?.mandatAns ?? 4)
      : prochain;
    return {
      ok: true,
      raison: "",
      chance,
      gagne,
      etat: effetsRelationsFinMandat(apres),
    };
  }
  if (choix === "refuser_de_partir") {
    const risque = risqueRefusDePartir(etat);
    const stats = {
      ...etat.statistiques,
      liberte: Math.max(0, etat.statistiques.liberte - 10),
      tensions: Math.min(100, etat.statistiques.tensions + 30),
    };
    const prochain = { ...etat, statistiques: stats, probaCoupDetat: risque };
    if (gen.probabilite(risque)) {
      const roleArmee =
        profilPaysParId(etat.pays.id)?.mentalite.role_politique_armee ?? 0;
      const code = roleArmee >= 50 ? "coup_etat" : "revolution";
      return {
        ok: true,
        raison: "",
        chance: risque,
        etat: {
          ...prochain,
          finMandatEnAttente: false,
          fin: {
            code,
            date: { ...etat.date },
            raison: "refus_de_partir",
          },
        },
      };
    }
    return {
      ok: true,
      raison: "",
      chance: risque,
      etat: effetsRelationsFinMandat(reprogrammerElection(prochain, 1)),
    };
  }
  return { ok: false, raison: "choix_invalide", etat };
}
