import { paysParId } from "../../data/countries";
import { initialiserPartie } from "../simulation";
import { CAPITAL_DEPART } from "../constants";
import { budgetVide } from "../budget";
import { initialiserSociete } from "../societe";
import { soutienParlementDepart } from "../parlement";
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
  const etat: GameState = {
    version: 1,
    pays,
    president: PRESIDENT_TEST,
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
    evenements: {
      enCours: [],
      historique: [],
      derniereApparition: {},
      drapeaux: [],
    },
    evenementsActifs: false,
    ...modifications,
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
