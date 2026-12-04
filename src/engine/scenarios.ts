/**
 * Moteur générique de scénarios (feuille de route §2.7).
 * Un scénario = un pays + une époque, décrit dans
 * src/data/scenarios/<PAYS>_<ANNE>.json. Le moteur reste identique :
 * ajouter un pays ou une époque = ajouter un fichier, sans modifier le code.
 */
import { Scenario, NomTraduit } from './types';
import scenariosJson from '../data/scenarios.json';

/** Charge un scénario par son identifiant (ex. « MDG_2026 »). */
export function chargerScenario(id: string): Scenario {
  const scenario = scenariosJson.find((s) => s.id === id);
  if (!scenario) throw new Error(`Scénario introuvable : ${id}`);
  return scenario;
}

/** Liste tous les scénarios disponibles, triés par pays puis année. */
export function listeScenarios(): Scenario[] {
  return [...scenariosJson].sort((a, b) =>
    a.pays === b.pays ? a.annee - b.annee : a.pays.localeCompare(b.pays)
  );
}

/** Détails d'un scénario pour l'interface (avec le profil du pays). */
export interface DetailScenario {
  id: string;
  pays: string;
  annee: number;
  regime: string;
  description: NomTraduit;
  evenements: string[];
}

/** Retourne les détails affichables d'un scénario. */
export function detailsScenario(scenario: Scenario): DetailScenario {
  return {
    id: scenario.id,
    pays: scenario.pays,
    annee: scenario.annee,
    regime: scenario.regime_actuel,
    description: scenario.description,
    evenements: scenario.evenements_programmes.map((e) => `${e.date} · ${e.type}`),
  };
}
