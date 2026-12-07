import { create } from 'zustand';
import { initialiserPartie, nextTurn } from '../engine/simulation';
import { CAPITAL_DEPART } from '../engine/constants';
import type { Country, GameState, ModeDepart, NiveauDeJeu, President, RapportMensuel } from '../engine/types';

/** État de la partie au démarrage : janvier 2026, 1 tour = 1 mois. */
const DATE_DEBUT = { mois: 1, annee: 2026 } as const;

/**
 * Version du format de l'état de partie (pour les migrations de sauvegarde,
 * étape 06). Passée à 3 à l'étape 03C : ajout de `pibNominal`, des effets
 * différés et du `niveauDeJeu`. Passée à 4 (audit 03C) : ajout de `detteLocale`
 * et de l'effet budgétaire sur le niveau du PIB (`ecartPibBudget`…). Passée à 5
 * (audit 03C, trajectoires FMI) : ajout de `croissanceReference`, retrait de
 * `reperes.excesDetreDepart`, nouvelles données de départ 2025.
 */
const VERSION_ETAT = 5;

/** État global du jeu (Zustand). */
interface EtatJeu {
  /** Partie en cours, ou null si aucune partie n'a été lancée. */
  partie: GameState | null;
  /** Rapport du dernier tour (pour l'écran principal et le panneau détail). */
  rapport: RapportMensuel | null;
  /** Lance une nouvelle partie avec le pays choisi, le président créé et le mode de départ. */
  demarrerPartie: (
    pays: Country,
    president: President,
    modeDepart?: ModeDepart,
    niveauDeJeu?: NiveauDeJeu,
  ) => void;
  /** Change le niveau de jeu (aide / réaliste / impitoyable) en cours de partie. */
  changerNiveauDeJeu: (niveauDeJeu: NiveauDeJeu) => void;
  /** Remet l'état à zéro (retour au menu, « Rejouer »…). */
  quitterPartie: () => void;
  /** Avance la simulation d'un mois et mémorise le rapport. */
  avancerTour: () => void;
}

/**
 * Store du jeu : mémorise la partie en cours, initialisée par le moteur de
 * simulation (statistiques et repères réalistes à partir des données du pays).
 * La sauvegarde automatique dans le navigateur arrivera à l'étape 06.
 */
export const useJeuStore = create<EtatJeu>()((set) => ({
  partie: null,
  rapport: null,
  demarrerPartie: (pays, president, modeDepart: ModeDepart = 'classique', niveauDeJeu: NiveauDeJeu = 'réaliste') => {
    const { statistiques, politiqueFiscale, reperes } = initialiserPartie(pays, modeDepart);
    set({
      partie: {
        version: VERSION_ETAT,
        pays,
        president,
        date: { ...DATE_DEBUT },
        difficulte: pays.difficulte,
        niveauDeJeu,
        // Graine aléatoire unique pour cette partie : le joueur peut la reproduire.
        seed: Math.floor(Math.random() * 2147483647) + 1,
        tour: 0,
        modeDepart,
        politiqueFiscale,
        reperes,
        statistiques,
        effetsDifferes: [],
        capitalPolitique: CAPITAL_DEPART,
        dernierDiscoursMois: -1,
      },
    });
  },
  changerNiveauDeJeu: (niveauDeJeu) =>
    set((etat) => ({
      partie: etat.partie ? { ...etat.partie, niveauDeJeu } : etat.partie,
    })),
  quitterPartie: () => {
    set({ partie: null, rapport: null });
  },
  avancerTour: () => {
    set((etat) => {
      if (!etat.partie) return etat;
      const { etat: nouvelEtat, rapport } = nextTurn(etat.partie);
      return { partie: nouvelEtat, rapport };
    });
  },
}));
