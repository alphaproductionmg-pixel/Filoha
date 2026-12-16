/** Orchestration mensuelle des moteurs de l'étape 13 (aucune dépendance UI). */
import { calendrierInitial, ELECTIONS } from "../data/elections";
import { SUCCESSION } from "../data/succession";
import {
  genererResultatElection,
  scoreCampSansBruit,
  sondageElection,
} from "./elections";
import { MARGES_SONDAGE } from "./constants";
import { detecterFin, terminerPartie } from "./fins";
import { tirageMort, risqueMortMensuel } from "./vie";
import { resoudreElectionDauphin, appliquerDauphinMensuel, appliquerSuccessionForcee } from "./dauphin";
import { risqueMortDirigeant } from "./sante";
import { creerGenerateur, melangerSeed } from "./random";
import type { GameState, RapportMensuel, ChangementStat } from "./types";
const cleDate = (d: { mois: number; annee: number }) =>
  `${d.annee}-${String(d.mois).padStart(2, "0")}`;
function cause(
  changement: ChangementStat[],
  cle: string,
  ancien: number,
  nouveau: number,
  id: string,
): void {
  if (ancien === nouveau) return;
  changement.push({
    cle,
    ancien,
    nouveau,
    delta: nouveau - ancien,
    causes: [{ statistique: cle, cause: id, valeur: nouveau - ancien }],
  });
}
function dateSuivante(date: string, annees: number): string {
  const [a, m] = date.split("-").map(Number);
  return `${a + annees}-${String(m).padStart(2, "0")}`;
}
/** Applique les élections, âge, mortalité et fins après la simulation mensuelle. */
export function appliquerEtape13(
  avant: GameState,
  etatBase: GameState,
  rapportBase: RapportMensuel,
): { etat: GameState; rapport: RapportMensuel } {
  if (!etatBase.electionsActives && !etatBase.ageActif && etatBase.dauphinPhase !== "interim")
    return { etat: etatBase, rapport: rapportBase };
  let etat = { ...etatBase };
  const rapport = {
    ...rapportBase,
    changements: [...rapportBase.changements],
    messagesEtape13: [] as NonNullable<RapportMensuel["messagesEtape13"]>,
  };
  if (etat.renverseParlement)
    etat = terminerPartie(
      etat,
      detecterFin(etat, { renverseParlement: true })!,
    );
  if (etat.electionsActives && !etat.fin) {
    const calendrier =
      etat.calendrierElections ?? calendrierInitial(etat.pays.id);
    const date = cleDate(etat.date);
    const election = calendrier.find((e) => e.date === date);
    const prochaine = calendrier
      .filter((e) => cleDate(etat.date) <= e.date)
      .sort((a, b) => a.date.localeCompare(b.date))[0];
    if (prochaine) {
      const [anneeElection, moisElection] = prochaine.date
        .split("-")
        .map(Number);
      const distance =
        anneeElection * 12 +
        moisElection -
        (etat.date.annee * 12 + etat.date.mois);
      if (distance > 0 && distance <= 6) {
        const campagne = etat.campagne;
        const bonus =
          (campagne?.depensePctPib ?? 0) * 20 +
          (campagne?.meetings ?? 0) * 0.5 +
          (campagne?.debat ?? 0) +
          (campagne?.promesses ?? 0);
        const score = scoreCampSansBruit(
          etat.statistiques.popularite,
          bonus,
          etat.mandatsConsecutifs ?? 1,
        );
        const gen = creerGenerateur(
          melangerSeed(etat.seed, "elections") + etat.tour + 0x5f3759df,
        );
        const sondage = sondageElection(
          score,
          MARGES_SONDAGE[etat.pays.id] ?? 5,
          gen,
          etat.statistiques.popularite + 5,
        );
        rapport.sondageElection = { date: prochaine.date, ...sondage };
      }
    }

    if (election && etat.dauphinPhase !== "interim") {
      const limite = ELECTIONS[etat.pays.id]?.limiteMandats ?? "illimite";
      if (
        election.type === "dirigeant" &&
        limite !== "illimite" &&
        (etat.mandatsEffectues ?? 1) >= 2 &&
        !etat.finMandatEnAttente
      ) {
        etat.finMandatEnAttente = true;
        rapport.messagesEtape13?.push({
          cle: "choix_fin_mandat_requis",
          fr: "Le mandat arrive à son terme : un choix de fin de mandat est requis.",
          en: "The term is ending: an end-of-term choice is required.",
        });
      } else {
        const resolutionCandidate = etat.dauphinActif && etat.dauphinAnnoncee && (election.type === "dirigeant" || etat.pays.id === "CHN" && election.type === "congres_parti") ? resoudreElectionDauphin(etat) : undefined;
        const electionDauphin = Boolean(resolutionCandidate?.resultat);
        const resolutionDauphin = electionDauphin ? resolutionCandidate : undefined;
        const resultat = resolutionDauphin?.resultat ?? genererResultatElection(
          etat.pays.id,
          date,
          {
            seed: etat.seed,
            tour: etat.tour,
            popularite: etat.statistiques.popularite,
            campagne: etat.campagne,
            mandatsConsecutifs: etat.mandatsConsecutifs,
            crisePiliers: etat.piliers?.criseRegime,
            pilierParti: etat.piliers?.piliers.find((p) => p.id === "parti")
              ?.satisfaction,
            populariteDepart:
              etat.populariteDepart ?? avant.statistiques.popularite,
          },
          election,
        );
        if (resolutionCandidate) etat = resolutionCandidate.etat;
        if (!resolutionDauphin) {
          etat.resultatsElections = [
            ...(etat.resultatsElections ?? []),
            resultat,
          ];
        }
        if (election.type === "dirigeant") {
          if (resultat.gagne) {
            if (!electionDauphin) {
              etat.mandatsEffectues = (etat.mandatsEffectues ?? 1) + 1;
              etat.mandatsConsecutifs = (etat.mandatsConsecutifs ?? 1) + 1;
            }
          } else if (!electionDauphin) {
            etat = terminerPartie(etat, {
              code: "defaite_electorale",
              date: rapport.date,
              raison: "defaite_electorale",
            });
          }
        }
        const electionLegislative =
          election.type === "legislative" ||
          election.type === "mi_mandat" ||
          ["DEU", "IND", "JPN", "ZAF"].includes(etat.pays.id);
        if (electionLegislative) {
          const ancien = etat.statistiques.soutienParlement;
          etat.statistiques = {
            ...etat.statistiques,
            soutienParlement: resultat.partSieges,
          };
          cause(
            rapport.changements,
            "soutienParlement",
            ancien,
            resultat.partSieges,
            "resultat_election",
          );
        }
        if (election.type === "congres_parti" && !resultat.gagne)
          etat = terminerPartie(etat, {
            code: "ecarte_par_parti",
            date: rapport.date,
            raison: "ecarte_par_parti",
          });
        // Reprogramme le même scrutin à sa périodicité réelle après son occurrence.
        const repetition = election.periodiciteAns;
        etat.calendrierElections = calendrier.map((e) =>
          e === election ? { ...e, date: dateSuivante(e.date, repetition) } : e,
        );
        etat.campagne = {
          depensePctPib: 0,
          meetings: 0,
          debat: 0,
          promesses: 0,
        };
        rapport.messagesEtape13?.push({
          cle: resultat.gagne ? "election_gagnee" : "election_perdue",
          fr: resultat.gagne
            ? `Élection remportée avec ${resultat.scoreAffiche.toFixed(1)} %.`
            : `Élection perdue avec ${resultat.scoreAffiche.toFixed(1)} %.`,
          en: resultat.gagne
            ? `Election won with ${resultat.scoreAffiche.toFixed(1)}%.`
            : `Election lost with ${resultat.scoreAffiche.toFixed(1)}%.`,
        });
      }
    }
  }
  if (etat.dauphinActif && !etat.fin) {
    const suivi = appliquerDauphinMensuel(etat);
    etat = suivi.etat;
    for (const changement of suivi.changements ?? []) cause(rapport.changements, changement.cle, changement.ancien, changement.nouveau, changement.cause);
    if (etat.dauphinPhase === "transition" && etat.dauphinElectionGagnee) {
      const restant = Math.max(0, (etat.dauphinTransitionMoisRestants ?? 1) - 1);
      etat = { ...etat, dauphinTransitionMoisRestants: restant };
      if (restant === 0) {
        etat = { ...etat, dauphinPhase: "passation", finMandatEnAttente: true };
        rapport.messagesEtape13?.push({ cle: "passation_dauphin", fr: "La transition est prête : choisissez le rôle de l'ancien dirigeant pour achever la passation.", en: "The transition is ready: choose the former leader's role to complete the handover." });
      }
    } else if (etat.dauphinPhase === "interim") {
      const restant = Math.max(0, (etat.dauphinTransitionMoisRestants ?? 1) - 1);
      etat = { ...etat, dauphinTransitionMoisRestants: restant };
      if (restant === 0) {
        const date = `${etat.date.annee}-${String(etat.date.mois).padStart(2, "0")}`;
        const resultatSuccession = resoudreElectionDauphin({ ...etat, dauphinElectionDate: date, dauphinAnnoncee: true });
        etat = resultatSuccession.etat;
        rapport.messagesEtape13?.push({ cle: resultatSuccession.raison, fr: resultatSuccession.etat.fin ? "La succession n'a pas abouti ; la partie prend fin." : "Le vote de succession a lieu automatiquement.", en: resultatSuccession.etat.fin ? "The succession failed; the game is over." : "The succession vote is held automatically." });
      }
    }
  }
  if (etat.ageActif && !etat.fin) {
    etat.age = etat.age ?? etat.president.age ?? 50;
    if (etat.tour % 12 === 0 && etat.tour > 0) {
      etat.age += 1;
      etat.president = { ...etat.president, age: etat.age };
    }
    let mort = etat.age >= 100 && !etat.vieEnCours;
    if (
      !mort &&
      !etat.vieEnCours &&
      tirageMort(
        etat.seed, etat.tour, etat.pays.id, etat.age, undefined,
        etat.vieDetailleeActive
          ? risqueMortDirigeant(etat) / Math.max(1e-12, risqueMortMensuel(etat.pays.id, etat.age))
          : 1,
      )
    ) {
      if (etat.niveauDeJeu === "decouverte")
        etat.vieEnCours = { mortAuTour: etat.tour + 12, alertesEmises: 0 };
      else mort = true;
    }
    if (etat.vieEnCours) {
      const reste = etat.vieEnCours.mortAuTour - etat.tour;
      if ((reste === 12 || reste === 6) && etat.vieEnCours.alertesEmises < 2) {
        rapport.messagesEtape13?.push({
          cle: "alerte_medicale",
          fr: `Alerte médicale : un risque vital est prévu dans ${reste} mois.`,
          en: `Medical alert: a life-threatening event is expected in ${reste} months.`,
        });
        etat.vieEnCours = {
          ...etat.vieEnCours,
          alertesEmises: etat.vieEnCours.alertesEmises + 1,
        };
      }
      if (reste <= 0) mort = true;
    }
    if (mort) {
      if (etat.pays.id === "MAR" || etat.pays.id === "SAU") {
        const successeur = SUCCESSION[etat.pays.id];
        etat.president = {
          ...etat.president,
          nom: "Héritier",
          age: successeur?.ageHeritier ?? 22,
        };
        etat.age = etat.president.age;
        etat.vieEnCours = undefined;
        rapport.messagesEtape13?.push({
          cle: "succession_monarchie",
          fr: "L’héritier prend la succession ; la partie continue.",
          en: "The heir succeeds; the game continues.",
        });
      } else if (etat.dauphinActif && etat.dauphin) {
        const succession = appliquerSuccessionForcee(etat);
        if (succession) {
          etat = succession;
          if (etat.dauphinForcee) rapport.messagesEtape13?.push({ cle: "succession_forcee", fr: "Le successeur légal prend ses fonctions ; la partie continue.", en: "The legal successor takes office; the game continues." });
          else rapport.messagesEtape13?.push({ cle: "interim_succession", fr: "Un intérim constitutionnel est ouvert avant l'élection de succession.", en: "A constitutional interim begins before the succession election." });
        } else {
          const fin = detecterFin(etat, { mortNaturelle: true });
          if (fin) etat = terminerPartie(etat, fin);
        }
      } else {
        const fin = detecterFin(etat, { mortNaturelle: true });
        if (fin) etat = terminerPartie(etat, fin);
      }
    }
  }
  if (etat.soinsEtrangerCeMois) {
    const probaCoupDetat = Math.min(1, rapport.risques.probaCoupDetat * 1.5);
    rapport.risques = { ...rapport.risques, probaCoupDetat, coupDetat: probaCoupDetat > 0.05 };
    etat.soinsEtrangerCeMois = false;
  }
  etat.probaCoupDetat = rapport.risques.probaCoupDetat;
  const s = etat.statistiques;
  const interetsSurRecettes =
    rapport.finances.recettes > 0
      ? Math.max(0, (s.dette * s.tauxInteretEfficace) / 1200) /
        rapport.finances.recettes
      : 0;
  const fmiEnCours = ["MDG", "EGY", "ARG"].includes(etat.pays.id);
  const faillite = s.tresor < 0 && interetsSurRecettes > 0.3 && !fmiEnCours;
  etat.failliteMois = faillite ? (avant.failliteMois ?? 0) + 1 : 0;
  if (!etat.fin) {
    const fin = detecterFin(etat, { rapport });
    if (fin) etat = terminerPartie(etat, fin);
  }
  return { etat, rapport };
}
/** Probabilité du coup d'État du rapport (probabilité mensuelle déjà calculée dans politics.ts). */
export function verifierProbabiliteMensuelleCoup(
  seed: number,
  tour: number,
  probabilite: number,
): boolean {
  return creerGenerateur(melangerSeed(seed, "fins") + tour).probabilite(
    probabilite,
  );
}
/** Table de vérification pour les libellés de risque et audits. */
export function risqueVieReference(pays: string, age: number): number {
  return risqueMortMensuel(pays, age);
}
