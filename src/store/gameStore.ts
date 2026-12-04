import { create } from 'zustand';
import { initialiserPartie } from '../engine/simulation';
import type { Country, GameState, ModeDepart, President } from '../engine/types';

/** État de la partie au démarrage : janvier 2026, 1 tour = 1 mois. */
const DATE_DEBUT = { mois: 1, annee: 2026 } as const;

/**
 * Version du format de l'état de partie (pour les migrations de sauvegarde,
 * étape 06). Passée à 2 à l'étape 03C : ajout de la statistique `tensions`.
 */
const VERSION_ETAT = 2;

/** État global du jeu (Zustand). */
interface EtatJeu {
  /** Partie en cours, ou null si aucune partie n'a été lancée. */
  partie: GameState | null;
  /** Lance une nouvelle partie avec le pays choisi, le président créé et le mode de départ. */
  demarrerPartie: (pays: Country, president: President, modeDepart?: ModeDepart) => void;
  /** Remet l'état à zéro (retour au menu, « Rejouer »…). */
  quitterPartie: () => void;
}

/**
 * Store du jeu : mémorise la partie en cours, initialisée par le moteur de
 * simulation (statistiques et repères réalistes à partir des données du pays).
 * La sauvegarde automatique dans le navigateur arrivera à l'étape 06.
 */
export const useJeuStore = create<EtatJeu>()((set) => ({
  partie: null,
  demarrerPartie: (pays, president, modeDepart: ModeDepart = 'classique') => {
    const { statistiques, politiqueFiscale, reperes } = initialiserPartie(pays, modeDepart);
    set({
      partie: {
        version: VERSION_ETAT,
        pays,
        president,
        date: { ...DATE_DEBUT },
        difficulte: pays.difficulte,
        // Graine aléatoire unique pour cette partie : le joueur peut la reproduire.
        seed: Math.floor(Math.random() * 2147483647) + 1,
        tour: 0,
        modeDepart,
        politiqueFiscale,
        reperes,
        statistiques,
      },
    });
  },
  quitterPartie: () => {
    set({ partie: null });
  },
}));
