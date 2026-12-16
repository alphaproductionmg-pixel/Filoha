/** Moteur des élections et campagne, plan étape 13 §5. Hasard isolé du flux principal. */
import { ELECTIONS, type ModeScrutin } from "../data/elections";
import type { DateJeu, GameState } from "./types";
import { REGLAGES_DAUPHIN } from "./dauphin";
import { creerGenerateur, melangerSeed, type GenerateurNombre } from "./random";
export interface ResultatElection {
  date: string;
  mode: ModeScrutin;
  scoreCamp: number;
  scoreAffiche: number;
  partSieges: number;
  gagne: boolean;
  secondTour: boolean;
  type: string;
}
export interface Campagne {
  depensePctPib: number;
  meetings: number;
  debat: number;
  debatUtilise?: boolean;
  promesses: number;
}

function numeroMois(date: string | DateJeu): number {
  if (typeof date === "string") {
    const [annee, mois] = date.split("-").map(Number);
    return annee * 12 + mois;
  }
  return date.annee * 12 + date.mois;
}

/** Mois du mandat en cours, compté depuis l'investiture (ou le début de partie). */
export function calculerMoisMandat(
  date: DateJeu,
  paysId: string,
  tour: number,
  resultats: readonly ResultatElection[] = [],
): number {
  const regle = ELECTIONS[paysId];
  const total = Math.max(1, (regle?.mandatAns ?? 0) * 12);
  const derniereVictoire = [...resultats]
    .reverse()
    .find((resultat) => resultat.type === "dirigeant" && resultat.gagne);
  if (!derniereVictoire) return Math.max(1, Math.min(total, tour + 1));

  const premiereElectionDirigeant = regle?.calendrier.find(
    (election) => election.type === "dirigeant",
  );
  let debutMandat = numeroMois(derniereVictoire.date);
  if (premiereElectionDirigeant?.investiture) {
    const delaiInvestiture = Math.max(
      0,
      numeroMois(premiereElectionDirigeant.investiture) -
        numeroMois(premiereElectionDirigeant.date),
    );
    debutMandat += delaiInvestiture;
  }
  return Math.max(1, Math.min(total, numeroMois(date) - debutMandat + 1));
}

const borner = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));
function bruitNormal(gen: GenerateurNombre): number {
  const u = Math.max(gen.nombre(), 1e-12);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * gen.nombre()) * 2;
}
/** Calcul déterministe de base partagé par le vote et le sondage. */
export function scoreCampSansBruit(
  popularite: number,
  campagne: number,
  mandatsConsecutifs: number,
): number {
  return borner(
    50 +
      0.8 * (popularite - 50) +
      borner(campagne, -5, 5) -
      2 * Math.max(0, mandatsConsecutifs - 1),
    5,
    95,
  );
}
/** Score de l'électorat du camp selon §5a, score borné 5–95. */
export function scoreCamp(
  popularite: number,
  campagne: number,
  mandatsConsecutifs: number,
  gen: GenerateurNombre,
): number {
  return borner(
    scoreCampSansBruit(popularite, campagne, mandatsConsecutifs) +
      bruitNormal(gen),
    5,
    95,
  );
}
/** Score électoral du dauphin : mêmes bornes, bruit normal et bonus de campagne que le titulaire. */
export function scoreDauphin(etat: GameState, bruit?: number): number {
  const d = etat.dauphin;
  if (!d) return REGLAGES_DAUPHIN.scoreMin;
  const bonusCampagne = borner(
    (etat.campagne?.depensePctPib ?? 0) * 20 + (etat.campagne?.meetings ?? 0) * 0.5 + (etat.campagne?.debat ?? 0) + (etat.campagne?.promesses ?? 0),
    REGLAGES_DAUPHIN.bonusCampagneMin, REGLAGES_DAUPHIN.bonusCampagneMax,
  );
  const mandat = Math.max(0, (etat.mandatsConsecutifs ?? 1) - 1);
  const electionsAlternance = ["USA", "FRA", "DEU", "JPN", "IND", "BRA", "ARG", "ZAF", "NGA", "MDG"].includes(etat.pays.id);
  const usureScore = electionsAlternance ? REGLAGES_DAUPHIN.usurePartiParMandat * mandat : 0;
  const groupeRegion: Record<string, string> = { haoussa: "nord", yoruba: "sud", igbo: "sud" };
  const alternance = etat.pays.id === "NGA" && d.groupe && etat.president.groupe && groupeRegion[d.groupe] === groupeRegion[etat.president.groupe] ? REGLAGES_DAUPHIN.malusRegionNGA : 0;
  const bruitDauphin = bruit ?? bruitNormal(creerGenerateur(melangerSeed(etat.seed, "dauphin") + etat.tour + 0x39));
  return borner(REGLAGES_DAUPHIN.scoreBase + REGLAGES_DAUPHIN.poidsPopularite * (etat.statistiques.popularite - REGLAGES_DAUPHIN.scoreReference) + REGLAGES_DAUPHIN.poidsCharisme * (d.charisme - REGLAGES_DAUPHIN.scoreReference) + REGLAGES_DAUPHIN.poidsCompetence * (d.competence - REGLAGES_DAUPHIN.scoreReference) + bonusCampagne + (d.bonusScore ?? 0) - usureScore + alternance + bruitDauphin, REGLAGES_DAUPHIN.scoreMin, REGLAGES_DAUPHIN.scoreMax);
}
/** Sièges IND par loi du cube (Kendall et Stuart, plan §5b). */
export function partSiegesCube(score: number): number {
  const a = score ** 3,
    b = (100 - score) ** 3;
  return (a / (a + b)) * 100;
}
/** Résout le mode de scrutin simplifié du pays, sans modifier l'état. */
export function resoudreVote(
  pays: string,
  score: number,
  options: {
    crisePiliers?: boolean;
    pilierParti?: number;
    scoreReel?: number;
    popularite?: number;
    populariteDepart?: number;
    avanceSecond?: number;
    mode?: ModeScrutin;
  } = {},
): Pick<
  ResultatElection,
  "gagne" | "secondTour" | "scoreAffiche" | "partSieges"
> {
  const mode = options.mode ?? ELECTIONS[pays]?.mode ?? "direct_2_tours";
  const scoreAffiche =
    mode === "controle"
      ? borner(
          (options.scoreReel ?? (pays === "RUS" ? 87.3 : 89.6)) +
            ((options.popularite ?? 50) - (options.populariteDepart ?? 50)) / 2,
          50,
          99,
        )
      : score;
  if (mode === "monarchie")
    return { gagne: true, secondTour: false, scoreAffiche, partSieges: score };
  if (mode === "parti_unique") {
    const gagne = (options.pilierParti ?? 50) >= 30 && !options.crisePiliers;
    return {
      gagne,
      secondTour: false,
      scoreAffiche,
      partSieges: gagne ? 100 : 0,
    };
  }
  if (mode === "controle") {
    const gagne = !options.crisePiliers;
    return {
      gagne,
      secondTour: !gagne,
      scoreAffiche,
      partSieges: scoreAffiche,
    };
  }
  if (mode === "argentine") {
    const avance = options.avanceSecond ?? 10;
    const elu = score >= 45 || (score >= 40 && avance >= 10);
    return {
      gagne: elu || score > 50,
      secondTour: !elu && score <= 50,
      scoreAffiche,
      partSieges: score,
    };
  }
  if (mode === "direct_2_tours") {
    const tour1 = score * 0.62;
    const second = tour1 > 50;
    return {
      gagne: second || score > 50,
      secondTour: !second,
      scoreAffiche,
      partSieges: score,
    };
  }
  if (mode === "direct_1_tour") {
    const conditionEtats = score >= 25;
    return {
      gagne: score > 50 && conditionEtats,
      secondTour: !(score > 50 && conditionEtats),
      scoreAffiche,
      partSieges: score,
    };
  }
  if (mode === "majoritaire")
    return {
      gagne: score > 50,
      secondTour: false,
      scoreAffiche,
      partSieges: partSiegesCube(score),
    };
  if (mode === "mixte")
    return {
      gagne: score > 50,
      secondTour: false,
      scoreAffiche,
      partSieges: (partSiegesCube(score) * 289 + score * 176) / 465,
    };
  return {
    gagne: score > 50,
    secondTour: false,
    scoreAffiche,
    partSieges: score,
  };
}
/** Prévision d'un sondage masquant le score réel avec la marge de l'étape 04. */
export function sondageElection(
  score: number,
  marge: number,
  gen: GenerateurNombre,
  plafond?: number,
): { valeur: number; marge: number } {
  return {
    valeur: borner(
      Math.min(score + (gen.nombre() * 2 - 1) * marge, plafond ?? 100),
      0,
      100,
    ),
    marge,
  };
}
export function genererResultatElection(
  pays: string,
  date: string,
  etat: {
    seed: number;
    tour: number;
    popularite: number;
    campagne?: Campagne;
    mandatsConsecutifs?: number;
    crisePiliers?: boolean;
    pilierParti?: number;
    populariteDepart?: number;
    avanceSecond?: number;
  },
  evenementForce?: { type: string; mode: ModeScrutin },
): ResultatElection {
  const gen = creerGenerateur(melangerSeed(etat.seed, "elections") + etat.tour);
  const campagne = etat.campagne;
  const evenement =
    evenementForce ?? ELECTIONS[pays]?.calendrier.find((e) => e.date === date);
  const bonus =
    (campagne?.depensePctPib ?? 0) * 20 +
    (campagne?.meetings ?? 0) * 0.5 +
    (campagne?.debat ?? 0) +
    (campagne?.promesses ?? 0);
  const score =
    scoreCamp(etat.popularite, bonus, etat.mandatsConsecutifs ?? 1, gen) -
    (evenement?.type === "mi_mandat" ? 2 : 0);
  const mode = evenement?.mode ?? ELECTIONS[pays]?.mode ?? "direct_2_tours";
  const resultat = resoudreVote(pays, score, {
    crisePiliers: etat.crisePiliers,
    pilierParti: etat.pilierParti,
    popularite: etat.popularite,
    populariteDepart: etat.populariteDepart,
    avanceSecond: etat.avanceSecond,
    mode,
  });
  return {
    date,
    mode,
    scoreCamp: score,
    scoreAffiche: resultat.scoreAffiche,
    partSieges: resultat.partSieges,
    gagne: resultat.gagne,
    secondTour: resultat.secondTour,
    type: evenement?.type ?? "dirigeant",
  };
}
/** Flux déterministe nommé disponible pour les résolutions répétées/tests. */
export function generateurElections(
  seed: number,
  tour: number,
): GenerateurNombre {
  return creerGenerateur(melangerSeed(seed, "elections") + tour);
}
