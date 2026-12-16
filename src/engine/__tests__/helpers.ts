import { paysParId } from "../../data/countries";
import { initialiserPartie } from "../simulation";
import { CAPITAL_DEPART } from "../constants";
import { budgetVide } from "../budget";
import { genererGouvernementNeutre } from "../ministres";
import { NOMS } from "../../data/noms";
import { initialiserSociete } from "../societe";
import { soutienParlementDepart } from "../parlement";
import { calendrierInitial } from "../../data/elections";
import { ageInitial } from "../vie";
import { creerGenerateur, melangerSeed } from "../random";
import type { GameState, President } from "../types";

/** Président fictif pour les tests du moteur. */
const PRESIDENT_TEST: President = {
  nom: "Test",
  genre: "masculin",
  avatar: "couronne",
  parti: "Parti Test",
  ideologie: "centre",
};

/** Crée un état de partie complet pour un pays, avec des modifications optionnelles. */
export function etatPour(
  idPays: string,
  modifications: Partial<GameState> = {},
  avecSociete = true,
): GameState {
  const pays = paysParId(idPays);
  if (!pays) throw new Error(`Pays inconnu : ${idPays}`);
  const { statistiques, politiqueFiscale, reperes } = initialiserPartie(pays);
  // Étape 08 : 16 ministres neutres au départ (règle d'or 1). L'audit
  // non-régression se compare à une partie avec ces ministres neutres.
  const ministresComplets = genererGouvernementNeutre(NOMS, pays.id, statistiques, 42);
  const ministres = Object.fromEntries(Object.entries(ministresComplets).map(([id, ministre]) => [id, Object.fromEntries(Object.entries(ministre).filter(([, valeur]) => valeur !== undefined))])) as typeof ministresComplets;
  const etat: GameState = {
    version: 1,
    pays,
    president: { ...PRESIDENT_TEST, age: ageInitial(idPays), ...(idPays === "NGA" ? { groupe: ["haoussa", "yoruba", "igbo"][creerGenerateur(melangerSeed(42, "dauphin")).entier(0, 2)] } : {}) },
    electionsActives: false,
    ageActif: false,
    calendrierElections: calendrierInitial(idPays),
    resultatsElections: [],
    mandatsEffectues: 1,
    mandatsConsecutifs: 1,
    populariteDepart: statistiques.popularite,
    statsDepart: { ...statistiques },
    croissanceCumulee: 0,
    moisJoues: 0,
    age: ageInitial(idPays),
    dateNaissance: {
      mois: 1,
      annee: 2026 - ageInitial(idPays),
    },
    campagne: { depensePctPib: 0, meetings: 0, debat: 0, promesses: 0 },
    failliteMois: 0,
    date: { mois: 1, annee: 2026 },
    difficulte: pays.difficulte,
    niveauDeJeu: "réaliste" as const,
    seed: 42,
    tour: 0,
    modeDepart: "classique" as const,
    politiqueFiscale,
    reperes,
    statistiques,
    effetsDifferes: [],
    capitalPolitique: CAPITAL_DEPART,
    dernierDiscoursMois: -1,
    // Étape 05 : budget détaillé (vide au départ) et aucun choc de prix.
    budget: budgetVide(),
    chocsPrix: [],
    chocPrixApplique: 0,
    // Étape 07 : bloc événements (vide) et moteur activé.
    // Étape 07 : bloc événements (vide). Le moteur est INACTIF par défaut :
    // la non-régression (test 1) compare une partie sans événements.
    evenements: { enCours: [], historique: [], derniereApparition: {}, drapeaux: [], forcesEnAttente: [] },
    evenementsActifs: false,
    // Étape 08 : ministres neutres + aucune sélection en cours.
    ministres,
    candidatsEnCours: {},
    ...modifications,
    dauphinActif: modifications.dauphinActif ?? false,
    vivier: modifications.vivier ?? [],
    exigences: modifications.exigences ?? [],
    pacte: modifications.pacte ?? [],
    anciensDirigeants: modifications.anciensDirigeants ?? [],
  };
  if (
    modifications.parlement &&
    modifications.statistiques?.soutienParlement === undefined
  ) {
    const soutien = soutienParlementDepart(idPays);
    if (soutien !== undefined) etat.statistiques.soutienParlement = soutien;
  }
  return avecSociete ? { ...initialiserSociete(etat), ...etat } : etat;
}
