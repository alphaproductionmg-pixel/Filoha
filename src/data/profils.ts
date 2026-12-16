import type { ProfilPays } from '../engine/types';
import donneesJson from './profils_pays.json';

/**
 * Profils des pays (docs/profils_pays.md) : système politique, économie
 * structurelle, mentalité, indicateurs de réalisme (§2.4), clivages,
 * mémoires historiques, géopolitique et événements récurrents.
 * Le scénario (pays + époque) réside dans src/data/scenarios/ (§2.7).
 * Toutes les données viennent du fichier JSON (règle AGENTS.md).
 */
export const PROFILS: ProfilPays[] = donneesJson as ProfilPays[];

/** Retrouve le profil d'un pays par son identifiant (ex. « MDG »), ou undefined s'il n'existe pas. */
export function profilPaysParId(id: string): ProfilPays | undefined {
  return PROFILS.find((profil) => profil.id === id);
}
