import type { ProfilPays } from '../engine/types';
import donneesJson from './profils_pays.json';

/**
 * Profils des pays (docs/profils_pays.md) : système politique, scénario réel,
 * économie structurelle, mentalité, clivages, mémoires historiques,
 * géopolitique et événements récurrents.
 * Toutes les données viennent du fichier JSON (règle AGENTS.md).
 */
export const PROFILS: ProfilPays[] = donneesJson as ProfilPays[];

/** Retrouve le profil d'un pays par son identifiant (ex. « MDG »), ou undefined s'il n'existe pas. */
export function profilPaysParId(id: string): ProfilPays | undefined {
  return PROFILS.find((profil) => profil.id === id);
}
