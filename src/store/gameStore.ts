import { create } from "zustand";
import {
  initialiserPartie,
  nextTurn,
  rapportDepart,
  validerBudget,
} from "../engine/simulation";
import {
  CAPITAL_DEPART,
  RAPPORTS_GARDES,
  VERSION_ETAT,
} from "../engine/constants";
import {
  ACTION_DISCOURS_NATION,
  depenserCapital,
  effetsDiscours,
} from "../engine/capital";
import { appliquerReactions, reactionsBudget } from "../engine/groupes";
import { reprimer as moteurReprimer } from "../engine/rue";
import { initialiserSociete } from "../engine/societe";
import { creerPromesse } from "../engine/promesses";
import { budgetVide } from "../engine/budget";
import type {
  BudgetDetaille,
  Country,
  GameState,
  ModeDepart,
  NiveauDeJeu,
  President,
  RapportMensuel,
} from "../engine/types";
import { sauvegarder } from "../utils/storage";
import {
  creerParlementPays,
  soutienParlementDepart,
  proposerLoi as moteurProposerLoi,
  lancerOutil as moteurOutil,
  appliquerNominationPremierMinistre,
  abrogerLoi as moteurAbrogerLoi,
  voterBudgetAnnuel as moteurVoterBudget,
  ratifierLoi as moteurRatifier,
} from "../engine/parlement";
import type { OutilInstitutionnel } from "../data/institutions";
import type { Emplacement } from "../utils/storage";
import { calendrierInitial } from "../data/elections";
import { profilPaysParId } from "../data/profils";
import { ageInitial } from "../engine/vie";
import {
  choisirFinMandat as moteurChoisirFinMandat,
  type ChoixFinMandat,
} from "../engine/fin_mandat";
import type { Campagne } from "../engine/elections";

/** État de la partie au démarrage : janvier 2026, 1 tour = 1 mois. */
const DATE_DEBUT = { mois: 1, annee: 2026 } as const;

/** Ajoute les causes nommées des actions hors tour au rapport mensuel courant. */
function campagneOuverte(partie: GameState): boolean {
  if (!partie.electionsActives) return false;
  const courant = partie.date.annee * 12 + partie.date.mois;
  return (partie.calendrierElections ?? []).some((election) => {
    const [annee, mois] = election.date.split("-").map(Number);
    const ecart = annee * 12 + mois - courant;
    return ecart >= 0 && ecart <= 6;
  });
}

function rapportAvecCauses(
  rapport: RapportMensuel | null,
  variations: Array<{ cle: string; ancien: number; nouveau: number }>,
  cause: string,
): RapportMensuel | null {
  if (!rapport || variations.length === 0) return rapport;
  const changements = [...rapport.changements];
  for (const variation of variations) {
    if (variation.ancien === variation.nouveau) continue;
    const index = changements.findIndex((item) => item.cle === variation.cle);
    const causeStat = {
      statistique: variation.cle,
      cause,
      valeur: variation.nouveau - variation.ancien,
    };
    if (index >= 0) {
      const precedent = changements[index];
      changements[index] = {
        ...precedent,
        nouveau: variation.nouveau,
        delta: variation.nouveau - precedent.ancien,
        causes: [...precedent.causes, causeStat],
      };
    } else {
      changements.push({
        cle: variation.cle,
        ancien: variation.ancien,
        nouveau: variation.nouveau,
        delta: variation.nouveau - variation.ancien,
        causes: [causeStat],
      });
    }
  }
  return { ...rapport, changements };
}

function ajouterCausesFinMandat(
  rapport: RapportMensuel,
  pending: NonNullable<GameState["causesFinMandatPending"]>,
): RapportMensuel {
  const changements = [...rapport.changements];
  const parCle = new Map<string, typeof pending>();
  for (const variation of pending) {
    if (variation.ancien === variation.nouveau) continue;
    parCle.set(variation.cle, [
      ...(parCle.get(variation.cle) ?? []),
      variation,
    ]);
  }
  for (const [cle, variations] of parCle) {
    const premier = variations[0];
    const index = changements.findIndex((item) => item.cle === cle);
    const causes = variations.map((variation) => ({
      statistique: cle,
      cause: variation.cause,
      valeur: variation.nouveau - variation.ancien,
    }));
    if (index >= 0) {
      const courant = changements[index];
      changements[index] = {
        ...courant,
        ancien: premier.ancien,
        delta: courant.nouveau - premier.ancien,
        causes: [...causes, ...courant.causes],
      };
    } else {
      const dernier = variations[variations.length - 1];
      changements.push({
        cle,
        ancien: premier.ancien,
        nouveau: dernier.nouveau,
        delta: dernier.nouveau - premier.ancien,
        causes,
      });
    }
  }
  return { ...rapport, changements };
}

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
  validerBudget: (budget: BudgetDetaille) => {
    accepte: boolean;
    raison: string;
  };
  /** Propose une loi et l'inscrit au prochain vote institutionnel. */
  proposerLoi: (
    id: string,
    negociation?: number,
  ) => {
    ok: boolean;
    raison: string;
    prevision?: {
      pour: number;
      total: number;
      seuil: number;
      probabilite: number;
      adoptee: boolean;
    };
  };
  /** Utilise un pouvoir constitutionnel disponible dans le pays. */
  utiliserOutil: (
    outil: OutilInstitutionnel,
    loiId?: string,
  ) => { ok: boolean; raison: string };
  /** Ratifie une ordonnance ou une mesure temporaire avant sa caducité. */
  ratifierLoi: (id: string) => {
    ok: boolean;
    raison: string;
    adopte?: boolean;
  };
  /** Abroge une loi en vigueur, avec une dépense de capital politique. */
  abrogerLoi: (id: string) => { ok: boolean; raison: string };
  /** Organise le vote du budget au mois prévu par les institutions. */
  voterBudgetAnnuel: () => { ok: boolean; raison: string; adopte?: boolean };
  /** Réprime une manifestation ou grève en cours (coût de 20 capital). */
  reprimer: () => {
    ok: boolean;
    raison: string;
    succes?: boolean;
    chance?: number;
  };
  /** Fait une promesse publique (maximum trois en cours). */
  fairePromesse: (id: string) => { ok: boolean; raison: string };
  /** Dépose une motion de censure (vote au tour suivant). */
  /** Choisit un des trois candidats fictifs au poste de Premier ministre. */
  nommerPremierMinistre: (nom: string) => void;
  /**
   * Étape 07 : choisir une réponse à un événement en attente. Le choix est
   * stocké dans l'état (`EvenementEnCours.choix`) et appliqué au prochain tour
   * par le moteur (plan §8 : la carte s'ouvre en pause, le joueur choisit).
   */
  faireChoixEvenement: (evenementId: string, choixIndex: number) => void;
  /** Étape 13 : choisit une option de fin de mandat. */
  choisirFinMandat: (
    choix: ChoixFinMandat,
    options?: { competenceDauphin?: number; nomDauphin?: string },
  ) => { ok: boolean; raison: string; gagne?: boolean; chance?: number };
  /** Dépense une part du PIB pour la campagne (maximum 0,10 %). */
  depenserCampagne: (pctPib: number) => { ok: boolean; raison: string };
  /** Organise un meeting (coût 5 de capital, maximum 4). */
  faireMeeting: () => { ok: boolean; raison: string };
  /** Choisit l'une des trois réponses au débat. */
  choisirReponseDebat: (index: number) => { ok: boolean; raison: string };
  /** Restaure l'état et l'historique complet des rapports. */
  chargerPartie: (etat: GameState, rapports: RapportMensuel[]) => void;
  /** Enregistre la partie courante dans la sauvegarde automatique. */
  sauvegarderAuto: () => Promise<boolean>;
  /** Enregistre la partie courante dans un emplacement manuel. */
  sauvegarderDans: (
    emplacement: Exclude<Emplacement, "auto">,
  ) => Promise<boolean>;
}

/**
 * Store du jeu : mémorise la partie en cours, initialisée par le moteur de
 * simulation (statistiques et repères réalistes à partir des données du pays).
 * Les sauvegardes passent par l'interface abstraite `utils/storage.ts` (étape 06).
 */
export const useJeuStore = create<EtatJeu>()((set, get) => ({
  partie: null,
  rapport: null,
  rapports: [],
  demarrerPartie: (
    pays,
    president,
    modeDepart: ModeDepart = "classique",
    niveauDeJeu: NiveauDeJeu = "réaliste",
  ) => {
    const { statistiques, politiqueFiscale, reperes } = initialiserPartie(
      pays,
      modeDepart,
    );
    const parlement = creerParlementPays(pays.id);
    const soutienInitial = soutienParlementDepart(pays.id);
    if (soutienInitial !== undefined)
      statistiques.soutienParlement = soutienInitial;
    const societe = initialiserSociete({ pays, statistiques, tour: 0 });
    const partie: GameState = {
      version: VERSION_ETAT,
      pays,
      president: { ...president, age: ageInitial(pays.id, president.age) },
      electionsActives: true,
      ageActif: true,
      calendrierElections: calendrierInitial(pays.id),
      resultatsElections: [],
      mandatsEffectues: 1,
      mandatsConsecutifs: 1,
      populariteDepart: statistiques.popularite,
      statsDepart: { ...statistiques },
      croissanceCumulee: 0,
      moisJoues: 0,
      age: ageInitial(pays.id, president.age),
      dateNaissance: {
        mois: DATE_DEBUT.mois,
        annee: DATE_DEBUT.annee - ageInitial(pays.id, president.age),
      },
      campagne: { depensePctPib: 0, meetings: 0, debat: 0, promesses: 0 },
      failliteMois: 0,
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
      evenements: {
        enCours: [],
        historique: [],
        derniereApparition: {},
        drapeaux: [],
      },
      parlement,
      ...societe,
    };
    // Correction A1 : un premier briefing + un premier sondage au mois 1,
    // avant tout tour (la partie démarre en pause, briefing ouvert).
    const premierRapport = rapportDepart(partie);
    set({ partie, rapport: premierRapport, rapports: [premierRapport] });
  },
  chargerPartie: (partie, rapports) => {
    const historique = rapports.slice(0, RAPPORTS_GARDES);
    const rapport = historique[0] ?? rapportDepart(partie);
    set({
      partie,
      rapport,
      rapports: historique.length ? historique : [rapport],
    });
  },
  sauvegarderAuto: async () => {
    const { partie, rapports } = get();
    if (!partie) return false;
    return sauvegarder("auto", partie, rapports);
  },
  sauvegarderDans: async (emplacement) => {
    const { partie, rapports } = get();
    if (!partie) return false;
    return sauvegarder(emplacement, partie, rapports);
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
      const resultat = nextTurn(etat.partie);
      const pending = etat.partie.causesFinMandatPending ?? [];
      const rapport = pending.length
        ? ajouterCausesFinMandat(resultat.rapport, pending)
        : resultat.rapport;
      const nouvelEtat = pending.length
        ? { ...resultat.etat, causesFinMandatPending: undefined }
        : resultat.etat;
      // Historique des 12 derniers rapports (du plus récent au plus ancien).
      return {
        partie: nouvelEtat,
        rapport,
        rapports: [rapport, ...etat.rapports].slice(0, RAPPORTS_GARDES),
      };
    });
    // L'état et le rapport du mois sont installés ensemble avant sérialisation.
    void get().sauvegarderAuto();
  },
  choisirFinMandat: (choix, options) => {
    const partie = get().partie;
    if (!partie) return { ok: false, raison: "partie_absente" };
    if (!partie.finMandatEnAttente)
      return { ok: false, raison: "limite_non_atteinte" };
    const resultat = moteurChoisirFinMandat(partie, choix, options);
    if (resultat.ok) {
      const variations = (["liberte", "tensions", "popularite"] as const)
        .map((cle) => ({
          cle,
          ancien: partie.statistiques[cle],
          nouveau: resultat.etat.statistiques[cle],
          cause: `fin_mandat:${choix}`,
        }))
        .filter((variation) => variation.ancien !== variation.nouveau);
      set({
        partie: {
          ...resultat.etat,
          causesFinMandatPending: [
            ...(partie.causesFinMandatPending ?? []),
            ...variations,
          ],
        },
      });
      void get().sauvegarderAuto();
    }
    return {
      ok: resultat.ok,
      raison: resultat.raison,
      gagne: resultat.gagne,
      chance: resultat.chance,
    };
  },
  depenserCampagne: (pctPib) => {
    const partie = get().partie;
    if (!partie) return { ok: false, raison: "partie_absente" };
    if (!campagneOuverte(partie)) return { ok: false, raison: "hors_campagne" };
    const campagne: Campagne = partie.campagne ?? {
      depensePctPib: 0,
      meetings: 0,
      debat: 0,
      promesses: 0,
    };
    const pct = Math.max(
      0,
      Math.min(Math.max(0, 0.1 - campagne.depensePctPib), pctPib),
    );
    const cout = (partie.statistiques.pibNominal * pct) / 100;
    if (partie.statistiques.tresor < cout)
      return { ok: false, raison: "fonds_insuffisants" };
    const nouvelEtat = {
      ...partie,
      statistiques: {
        ...partie.statistiques,
        tresor: partie.statistiques.tresor - cout,
      },
      campagne: { ...campagne, depensePctPib: campagne.depensePctPib + pct },
    };
    const rapport = rapportAvecCauses(
      get().rapport,
      [
        {
          cle: "tresor",
          ancien: partie.statistiques.tresor,
          nouveau: nouvelEtat.statistiques.tresor,
        },
      ],
      "depense_campagne",
    );
    const historique = get().rapports;
    set({
      partie: nouvelEtat,
      ...(rapport
        ? { rapport, rapports: [rapport, ...historique.slice(1)] }
        : {}),
    });
    void get().sauvegarderAuto();
    return { ok: true, raison: "" };
  },
  faireMeeting: () => {
    const partie = get().partie;
    if (!partie) return { ok: false, raison: "partie_absente" };
    if (!campagneOuverte(partie)) return { ok: false, raison: "hors_campagne" };
    const campagne: Campagne = partie.campagne ?? {
      depensePctPib: 0,
      meetings: 0,
      debat: 0,
      promesses: 0,
    };
    if (campagne.meetings >= 4) return { ok: false, raison: "limite_meetings" };
    const depense = depenserCapital(partie, "negociation", 5);
    if (!depense.accepte) return { ok: false, raison: depense.raison };
    set({
      partie: {
        ...partie,
        capitalPolitique: depense.capital,
        campagne: { ...campagne, meetings: campagne.meetings + 1 },
      },
    });
    void get().sauvegarderAuto();
    return { ok: true, raison: "" };
  },
  choisirReponseDebat: (index) => {
    const partie = get().partie;
    if (!partie) return { ok: false, raison: "partie_absente" };
    if (!campagneOuverte(partie)) return { ok: false, raison: "hors_campagne" };
    if (!["FRA", "USA", "BRA", "ARG"].includes(partie.pays.id))
      return { ok: false, raison: "debat_non_disponible" };
    if (![0, 1, 2].includes(index))
      return { ok: false, raison: "reponse_invalide" };
    const campagne: Campagne = partie.campagne ?? {
      depensePctPib: 0,
      meetings: 0,
      debat: 0,
      promesses: 0,
    };
    if (campagne.debatUtilise) return { ok: false, raison: "debat_deja_fait" };
    const profil = profilPaysParId(partie.pays.id);
    const effet =
      index === 0
        ? partie.statistiques.popularite >= 50
          ? 2
          : -2
        : index === 1
          ? 0
          : (profil?.mentalite.culture_contestation ?? 0) >= 50
            ? 2
            : -2;
    set({
      partie: {
        ...partie,
        campagne: { ...campagne, debat: effet, debatUtilise: true },
      },
    });
    void get().sauvegarderAuto();
    return { ok: true, raison: "" };
  },
  faireDiscours: () => {
    const etat = get();
    const partie = etat.partie;
    if (!partie)
      return { accepte: false, raison: "erreur_action_inconnue", capital: 0 };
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
    if (!partie) return { accepte: false, raison: "erreur_action_inconnue" };
    // Validation + dépense : `validerBudget` déduit le capital et stocke le
    // choc de prix pour 12 mois (le budget s'applique au début du mois suivant).
    const res = validerBudget(partie, budget);
    if (!res.accepte || !res.etat)
      return { accepte: false, raison: res.raison };
    set({ partie: res.etat });
    return { accepte: true, raison: "" };
  },
  proposerLoi: (id, negociation = 0) => {
    const partie = get().partie;
    if (!partie) return { ok: false, raison: "partie_absente" };
    const resultat = moteurProposerLoi(partie, id, negociation);
    if (resultat.ok && resultat.etat) {
      set({ partie: resultat.etat });
      void get().sauvegarderAuto();
    }
    return {
      ok: resultat.ok,
      raison: resultat.raison,
      prevision: resultat.prevision,
    };
  },
  utiliserOutil: (outil, loiId) => {
    const partie = get().partie;
    if (!partie) return { ok: false, raison: "partie_absente" };
    const resultat = moteurOutil(partie, outil, loiId);
    if (resultat.ok && resultat.etat) {
      set({ partie: resultat.etat });
      void get().sauvegarderAuto();
    }
    return { ok: resultat.ok, raison: resultat.raison };
  },
  ratifierLoi: (id) => {
    const partie = get().partie;
    if (!partie) return { ok: false, raison: "partie_absente" };
    const resultat = moteurRatifier(partie, id);
    if (resultat.ok && resultat.etat) {
      set({ partie: resultat.etat });
      void get().sauvegarderAuto();
    }
    return {
      ok: resultat.ok,
      raison: resultat.raison,
      adopte: resultat.adopte,
    };
  },
  abrogerLoi: (id) => {
    const partie = get().partie;
    if (!partie) return { ok: false, raison: "partie_absente" };
    const resultat = moteurAbrogerLoi(partie, id);
    if (resultat.ok && resultat.etat) {
      set({ partie: resultat.etat });
      void get().sauvegarderAuto();
    }
    return { ok: resultat.ok, raison: resultat.raison };
  },
  voterBudgetAnnuel: () => {
    const partie = get().partie;
    if (!partie) return { ok: false, raison: "partie_absente" };
    const resultat = moteurVoterBudget(partie);
    if (resultat.ok && resultat.etat) {
      let prochain = resultat.etat;
      if (
        resultat.adopte &&
        partie.parlement?.budgetReference &&
        prochain.groupes
      ) {
        const ancien = {
          ...partie.budget,
          variationsImpots: partie.parlement.budgetReference.variationsImpots,
          variationsPostes: partie.parlement.budgetReference.variationsPostes,
        };
        prochain = appliquerReactions(
          prochain,
          reactionsBudget(ancien, prochain.budget),
        );
      }
      set({ partie: prochain });
      void get().sauvegarderAuto();
    }
    return {
      ok: resultat.ok,
      raison: resultat.raison,
      adopte: resultat.adopte,
    };
  },
  reprimer: () => {
    const partie = get().partie;
    if (!partie) return { ok: false, raison: "partie_absente" };
    const resultat = moteurReprimer(partie);
    if (resultat.ok && resultat.etat) {
      set({ partie: resultat.etat });
      void get().sauvegarderAuto();
    }
    return {
      ok: resultat.ok,
      raison: resultat.raison,
      succes: resultat.succes,
      chance: resultat.chance,
    };
  },
  fairePromesse: (id) => {
    const partie = get().partie;
    if (!partie) return { ok: false, raison: "partie_absente" };
    const resultat = creerPromesse(partie, id);
    if (resultat.ok && resultat.etat) {
      set({ partie: resultat.etat });
      void get().sauvegarderAuto();
    }
    return { ok: resultat.ok, raison: resultat.raison };
  },
  nommerPremierMinistre: (nom) => {
    const partie = get().partie;
    if (!partie?.parlement?.nominationRequise) return;
    set({ partie: appliquerNominationPremierMinistre(partie, nom) });
    void get().sauvegarderAuto();
  },
  faireChoixEvenement: (evenementId, choixIndex) => {
    set((etat) => {
      const partie = etat.partie;
      if (!partie || !partie.evenements) return etat;
      const enCours = partie.evenements.enCours.map((e) =>
        e.id === evenementId ? { ...e, choix: choixIndex } : e,
      );
      return {
        partie: { ...partie, evenements: { ...partie.evenements, enCours } },
      };
    });
  },
}));
