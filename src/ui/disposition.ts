/**
 * Disposition de l'écran principal (étape 09B — style illustré V5).
 * L'écran est organisé en zones fixes, dans un ordre défini. La disposition est
 * décrite en données (ici) pour pouvoir être testée sans rendu React et
 * ajustée sans toucher aux composants (AGENTS.md).
 *
 * ZONES V5 (dans l'ordre d'affichage, haut → bas) :
 * 1. haut         : drapeau + avatar président, nom du pays, badge titre,
 *                   pastille Capital, date, contrôle du temps ⏸▶⏩.
 * 2. tuiles       : 4 tuiles stat (Trésor, Popularité, Stabilité, Croissance).
 * 3. ville        : image du décor + étiquettes Palais/Marché, humeur de la rue.
 * 4. coteVille    : réglages, presse, succès (vertouillé).
 * 5. evenement    : événement en cours (ou bulle conseiller si absent).
 * 6. cartesBas    gauche : budget de l'année ; droite : prochaine échéance.
 * 7. navigation   : 6 boutons Accueil · Budget · Actus · Lois · Société · Plus.
 * 8. plus         : grille de 13 tuiles (panneau actuel de chaque bouton).
 *
 * Chaque BOUTON a une ligne : identifiant, zone, ordre, clé d'icône (l'emoji
 * est dans `icones.ts`), panneau à ouvrir, statut (actif/verrouillé).
 * Déplacer un bouton = changer une ligne. UNIQUE tableau : chaque identifiant
 * est écrit une seule fois, et chaque bouton actif est relié à son panneau.
 * Un même panneau peut avoir deux boutons (ex. Réglages sur la ville et dans
 * « Plus ») : chaque bouton a son propre id.
 *
 * Module pur TypeScript : pas d'import React, testable seul.
 */

/** Identifiant d'une zone de l'écran principal (disposition V5). */
export type ZoneEcran =
  | 'haut'
  | 'tuiles'
  | 'ville'
  | 'coteVille'
  | 'evenement'
  | 'cartesBas'
  | 'navigation'
  | 'plus'
  | 'colonneGauche';

/** Statut d'un bouton : actif (ouvre son panneau) ou verrouillé. */
export type StatutBouton = 'actif' | 'verrouille';

/** Une ligne de la disposition : un bouton, dans une zone, à un ordre. */
export interface BoutonDisposition {
  /** Identifiant unique du bouton. */
  id: string;
  /** Zone où le bouton se trouve. */
  zone: ZoneEcran;
  /** Ordre d'affichage dans la zone (0 = premier). */
  ordre: number;
  /** Clé de l'icône (l'emoji est dans `icones.ts`, `ICONES_BOUTONS`). */
  iconeCle: string;
  /** Clé i18n du libellé affiché sous l'icône. */
  libelle: string;
  /** Panneau ouvert au toucher (identifiant de panneau) ou null si verrouillé
   *  ou si le bouton n'ouvre pas de panneau (ex. contrôle temps). */
  panneau: string | null;
  /** Statut : actif ou verrouillé. */
  statut: StatutBouton;
}

/** Disposition de l'écran : liste des zones dans l'ordre d'affichage. */
export const DISPOSITION_ECRAN: ZoneEcran[] = [
  'haut',
  'tuiles',
  'ville',
  'coteVille',
  'evenement',
  'cartesBas',
  'navigation',
  'plus',
];

/**
 * Tous les boutons de l'écran, dans l'ordre zonal puis d'ordre. Chaque ligne
 * est un bouton : la modifier (zone, ordre, statut, panneau) repositionne le
 * bouton sans toucher aux composants. UNIQUE tableau : chaque identifiant
 * est écrit une seule fois, et chaque bouton actif est relié à son panneau.
 */
export const BOUTONS: BoutonDisposition[] = [
  // 1. Haut : avatar/drapeau/pays/badge, pastille Capital, date, contrôle temps
  //    (éléments fixes rendus par le composant ; le seul bouton cliquable est
  //    la pastille Capital).
  { id: 'haut_capital', zone: 'haut', ordre: 0, iconeCle: 'barre_capital', libelle: 'barre.capital', panneau: 'capital', statut: 'actif' },

  // 2. Tuiles (4 tuiles stat).
  { id: 'tuile_tresor', zone: 'tuiles', ordre: 0, iconeCle: 'barre_tresor', libelle: 'barre.tresor', panneau: 'tresor', statut: 'actif' },
  { id: 'tuile_popularite', zone: 'tuiles', ordre: 1, iconeCle: 'barre_popularite', libelle: 'barre.popularite', panneau: 'sondage', statut: 'actif' },
  { id: 'tuile_stabilite', zone: 'tuiles', ordre: 2, iconeCle: 'barre_stabilite', libelle: 'barre.stabilite', panneau: 'societe', statut: 'actif' },
  { id: 'tuile_croissance', zone: 'tuiles', ordre: 3, iconeCle: 'barre_croissance', libelle: 'barre.croissance', panneau: 'economie', statut: 'actif' },

  // 3. Ville : étiquette Palais ouvre le parlement, Marché ouvre l'économie.
  { id: 'ville_palais', zone: 'ville', ordre: 0, iconeCle: 'bande_palais', libelle: 'ville.palais', panneau: 'parlement', statut: 'actif' },
  { id: 'ville_marche', zone: 'ville', ordre: 1, iconeCle: 'bande_marche', libelle: 'ville.marche', panneau: 'economie', statut: 'actif' },
  // 3b. Colonne gauche (main) : Âge (verrouillé), PAR MOIS, cadre ⏸▶⏩.
  { id: 'gauche_age', zone: 'colonneGauche', ordre: 0, iconeCle: 'gauche_age', libelle: 'gauche.age', panneau: 'age', statut: 'actif' },

  // 4. Côté ville : réglages, presse, succès (verrouillé).
  { id: 'cote_reglages', zone: 'coteVille', ordre: 0, iconeCle: 'bande_regler', libelle: 'bande.regler', panneau: 'regler', statut: 'actif' },
  { id: 'cote_presse', zone: 'coteVille', ordre: 1, iconeCle: 'droite_presse', libelle: 'droite.presse', panneau: null, statut: 'verrouille' },
  { id: 'cote_succes', zone: 'coteVille', ordre: 2, iconeCle: 'cote_succes', libelle: 'cote.succes', panneau: null, statut: 'verrouille' },

  // 5. Événement en cours (panneau « evenement »).
  { id: 'evenement_carte', zone: 'evenement', ordre: 0, iconeCle: 'bande_evenement', libelle: 'bande.evenement', panneau: 'evenement', statut: 'actif' },

  // 6. Cartes bas : budget (gauche) ; échéance (droite, aucune ouverture).
  { id: 'cartes_budget', zone: 'cartesBas', ordre: 0, iconeCle: 'gros_budget', libelle: 'gros.budget', panneau: 'budget', statut: 'actif' },

  // 7. Navigation : 6 boutons de navigation rapide.
  { id: 'nav_accueil', zone: 'navigation', ordre: 0, iconeCle: 'nav_accueil', libelle: 'nav.accueil', panneau: null, statut: 'actif' },
  { id: 'nav_budget', zone: 'navigation', ordre: 1, iconeCle: 'gros_budget', libelle: 'nav.budget', panneau: 'budget', statut: 'actif' },
  { id: 'nav_actus', zone: 'navigation', ordre: 2, iconeCle: 'gros_dossiers', libelle: 'nav.actus', panneau: 'dossiers', statut: 'actif' },
  { id: 'nav_lois', zone: 'navigation', ordre: 3, iconeCle: 'gros_lois', libelle: 'nav.lois', panneau: 'lois', statut: 'actif' },
  { id: 'nav_societe', zone: 'navigation', ordre: 4, iconeCle: 'petits_societe', libelle: 'nav.societe', panneau: 'societe', statut: 'actif' },
  { id: 'nav_plus', zone: 'navigation', ordre: 5, iconeCle: 'plus_menu', libelle: 'nav.plus', panneau: 'plus', statut: 'actif' },

  // 8. Plus — grille de 13 tuiles (panneau actuel de chaque bouton).
  { id: 'plus_ministres', zone: 'plus', ordre: 0, iconeCle: 'petits_ministres', libelle: 'petits.ministres', panneau: 'ministres', statut: 'actif' },
  { id: 'plus_parlement', zone: 'plus', ordre: 1, iconeCle: 'droite_parlement', libelle: 'droite.parlement', panneau: 'parlement', statut: 'actif' },
  { id: 'plus_economie', zone: 'plus', ordre: 2, iconeCle: 'petits_economie', libelle: 'petits.economie', panneau: 'economie', statut: 'actif' },
  { id: 'plus_sondages', zone: 'plus', ordre: 3, iconeCle: 'droite_sondages', libelle: 'droite.sondages', panneau: 'sondage', statut: 'actif' },
  { id: 'plus_diplomatie', zone: 'plus', ordre: 4, iconeCle: 'gros_diplomatie', libelle: 'gros.diplomatie', panneau: null, statut: 'verrouille' },
  { id: 'plus_armee', zone: 'plus', ordre: 5, iconeCle: 'petits_armee', libelle: 'petits.armee', panneau: null, statut: 'verrouille' },
  { id: 'plus_sante', zone: 'plus', ordre: 6, iconeCle: 'petits_sante', libelle: 'petits.sante', panneau: null, statut: 'verrouille' },
  { id: 'plus_sante_dirigeant', zone: 'plus', ordre: 7, iconeCle: 'barre_sante', libelle: 'barre.sante', panneau: null, statut: 'verrouille' },
  { id: 'plus_age', zone: 'plus', ordre: 8, iconeCle: 'gauche_age', libelle: 'gauche.age', panneau: null, statut: 'verrouille' },
  { id: 'plus_famille', zone: 'plus', ordre: 9, iconeCle: 'petits_famille', libelle: 'petits.famille', panneau: null, statut: 'verrouille' },
  { id: 'plus_sauvegarde', zone: 'plus', ordre: 10, iconeCle: 'plus_sauvegarde', libelle: 'plus.sauvegarde', panneau: 'sauvegarde', statut: 'actif' },
  { id: 'plus_succes', zone: 'plus', ordre: 11, iconeCle: 'cote_succes', libelle: 'cote.succes', panneau: null, statut: 'verrouille' },
  { id: 'plus_reglages', zone: 'plus', ordre: 12, iconeCle: 'bande_regler', libelle: 'bande.regler', panneau: 'regler', statut: 'actif' },
];

/** Boutons d'une zone, triés par ordre d'affichage. */
export function boutonsPourZone(zone: ZoneEcran): BoutonDisposition[] {
  return BOUTONS.filter((b) => b.zone === zone).sort((a, b) => a.ordre - b.ordre);
}

/** Bouton par son identifiant. */
export function boutonParId(id: string): BoutonDisposition | undefined {
  return BOUTONS.find((b) => b.id === id);
}

/** Nombre total de boutons de la disposition. */
export function compteBoutons(): number {
  return BOUTONS.length;
}

/**
 * Boutons actifs (ouvrant un panneau), par identifiant de panneau. Tableau
 * unique : chaque bouton actif est relié à son panneau, aucun identifiant
 * n'est écrit deux fois.
 */
export function boutonsParPanneau(): Record<string, string> {
  const map: Record<string, string> = {};
  for (const b of BOUTONS) {
    if (b.panneau && b.statut === 'actif') map[b.panneau] = b.id;
  }
  return map;
}
