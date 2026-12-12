import { create } from 'zustand';
import { initialiserPartie, nextTurn, rapportDepart, validerBudget } from '../engine/simulation';
import { CAPITAL_DEPART } from '../engine/constants';
import { ACTION_DISCOURS_NATION, depenserCapital, effetsDiscours } from '../engine/capital';
import { budgetVide } from '../engine/budget';
import type { BudgetDetaille, Country, GameState, ModeDepart, NiveauDeJeu, President, RapportMensuel } from '../engine/types';

/** État de la partie au démarrage : janvier 2026, 1 tour = 1 mois. */
const DATE_DEBUT = { mois: 1, annee: 2026 } as const;

/**
 * Version du format de l'état de partie (pour les migrations de sauvegarde,
 * étape 06). Passée à 3 à l'étape 03C : ajout de `pibNominal`, des effets
 * différés et du `niveauDeJeu`. Passée à 4 (audit 03C) : ajout de `detteLocale`
 * et de l'effet budgétaire sur le niveau du PIB (`ecartPibBudget`…). Passée à 5
 * (audit 03C, trajectoires FMI) : ajout de `croissanceReference`, retrait de
 * `reperes.excesDetreDepart`, nouvelles données de départ 2025. Passée à 6
 * (corrections étape 04) : le champ `cause` sur les effets différés. Passée à
 * 7 (étape 05) : ajout du `budget` détaillé (impôts + postes de dépenses).
 */
const VERSION_ETAT = 7;

/** État global du jeu (Zustand). */
interface EtatJeu {
  /** Partie en cours, ou null si aucune partie n'a été lancée. */
  partie: GameState | null;
  /** Rapport du dernier tour (pour l'écran principal et le panneau détail). */
  rapport: RapportMensuel | null;
  /** Historique des rapports (du plus récent au plus ancien), pour le panneau
   *  Dossiers (12 derniers mois) et Sondages (courbe des 12 sondages). */
  rapports: RapportMensuel[];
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
  /**
   * Réalise l'action « Discours à la nation » (point 6). Appelle
   * `depenserCapital` (fonction unique de dépense) ; si accepté, programme
   * l'effet différé et enregistre le discours. UNIQUE lieu de l'action (le
   * bouton se trouve dans Dossiers). Renvoie le résultat de la dépense.
   */
  faireDiscours: () => { accepte: boolean; raison: string; capital: number };
  /**
   * Valider le budget détaillé (étape 05, plan §5). Coûte 10 capital politique
   * fixe (COUTS_ACTIONS.budget) ; appliqué au début du mois suivant (le choc
   * de prix de la TVA/accises est stocké dans l'état). UNIQUE lieu de
   * validation : le bouton Valider de l'écran Budget.
   */
  validerBudget: (budget: BudgetDetaille) => { accepte: boolean; raison: string };
  /**
   * Étape 07 : choisir une réponse à un événement en attente. Le choix est
   * stocké dans l'état (`EvenementEnCours.choix`) et appliqué au prochain tour
   * par le moteur (plan §8 : la carte s'ouvre en pause, le joueur choisit).
   */
  faireChoixEvenement: (evenementId: string, choixIndex: number) => void;
}

/**
 * Store du jeu : mémorise la partie en cours, initialisée par le moteur de
 * simulation (statistiques et repères réalistes à partir des données du pays).
 * La sauvegarde automatique dans le navigateur arrivera à l'étape 06.
 */
export const useJeuStore = create<EtatJeu>()((set, get) => ({
  partie: null,
  rapport: null,
  rapports: [],
  demarrerPartie: (pays, president, modeDepart: ModeDepart = 'classique', niveauDeJeu: NiveauDeJeu = 'réaliste') => {
    const { statistiques, politiqueFiscale, reperes } = initialiserPartie(pays, modeDepart);
    const partie: GameState = {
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
      // Étape 05 : budget détaillé (toutes les variations à 0 au départ).
      budget: budgetVide(),
      // Étape 05 : aucun choc de prix en cours au départ.
      chocsPrix: [],
      chocPrixApplique: 0,
      // Étape 07 : événements actifs par défaut dans le jeu (plan §1.1), état
      // des événements vide au départ (§9).
      evenementsActifs: true,
      evenements: { enCours: [], historique: [], derniereApparition: {}, drapeaux: [] },
    };
    // Correction A1 : un premier briefing + un premier sondage au mois 1,
    // avant tout tour (la partie démarre en pause, briefing ouvert).
    const premierRapport = rapportDepart(partie);
    set({ partie, rapport: premierRapport, rapports: [premierRapport] });
  },
  changerNiveauDeJeu: (niveauDeJeu) =>
    set((etat) => ({
      partie: etat.partie ? { ...etat.partie, niveauDeJeu } : etat.partie,
    })),
  quitterPartie: () => {
    set({ partie: null, rapport: null, rapports: [] });
  },
  avancerTour: () => {
    set((etat) => {
      if (!etat.partie) return etat;
      const { etat: nouvelEtat, rapport } = nextTurn(etat.partie);
      // Historique des 12 derniers rapports (du plus récent au plus ancien).
      return { partie: nouvelEtat, rapport, rapports: [rapport, ...etat.rapports].slice(0, 12) };
    });
  },
  faireDiscours: () => {
    const etat = get();
    const partie = etat.partie;
    if (!partie) return { accepte: false, raison: 'erreur_action_inconnue', capital: 0 };
    // Validation + dépense : `depenserCapital` est l'unique fonction de dépense.
    const res = depenserCapital(partie, ACTION_DISCOURS_NATION);
    if (!res.accepte) return res;
    // Effet différé + enregistrement du discours (le capital est déjà déduit).
    const { effets, dernierDiscoursMois } = effetsDiscours(partie);
    set({
      partie: {
        ...partie,
        capitalPolitique: res.capital,
        dernierDiscoursMois,
        effetsDifferes: [...partie.effetsDifferes, ...effets],
      },
    });
    return res;
  },
  validerBudget: (budget) => {
    const etat = get();
    const partie = etat.partie;
    if (!partie) return { accepte: false, raison: 'erreur_action_inconnue' };
    // Validation + dépense : `validerBudget` déduit le capital et stocke le
    // choc de prix pour 12 mois (le budget s'applique au début du mois suivant).
    const res = validerBudget(partie, budget);
    if (!res.accepte || !res.etat) return { accepte: false, raison: res.raison };
    set({ partie: res.etat });
    return { accepte: true, raison: '' };
  },
  faireChoixEvenement: (evenementId, choixIndex) => {
    set((etat) => {
      const partie = etat.partie;
      if (!partie || !partie.evenements) return etat;
      const enCours = partie.evenements.enCours.map((e) =>
        e.id === evenementId ? { ...e, choix: choixIndex } : e,
      );
      return { partie: { ...partie, evenements: { ...partie.evenements, enCours } } };
    });
  },
}));
