import type { Country } from '../engine/types';
import donneesJson from './countries.json';

/**
 * Liste des pays jouables.
 * Toutes les données viennent du fichier JSON (règle AGENTS.md : aucune donnée en dur dans le code).
 */
export const PAYS: Country[] = donneesJson as Country[];

/** Retrouve un pays par son identifiant (ex. « MDG »), ou undefined s'il n'existe pas. */
export function paysParId(id: string): Country | undefined {
  return PAYS.find((pays) => pays.id === id);
}
