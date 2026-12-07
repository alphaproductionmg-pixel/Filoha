/**
 * Disposition de l'écran principal (étape 04, point 1 — disposition V4).
 * L'écran est organisé en zones fixes, dans un ordre défini. La disposition
 * est décrite en données (ici) pour pouvoir être testée sans rendu React et
 * ajustée sans toucher aux composants (AGENTS.md).
 *
 * ZONES V4 (dans l'ordre d'affichage, haut → bas) :
 * 1. barreHaut : 4 barres côté à côté (Trésor +, Santé verrouillée, Popularité
 *    sondage, Capital +).
 * 2. bande : bande bordée d'or (⚙️, président, drapeau, mandat, date).
 * 3. colonneGauche : âge (verrouillé), PAR MOIS, contrôle temps ⏸▶⏩.
 * 4. colonneDroite : Presse 🔔, Sondages, Parlement 🔔.
 * 5. centre : le président (Avatar) sur un fond simple.
 * 6. basGrosBoutons : Dossiers, Budget 🔔, Lois 🔔, Diplomatie 🔔.
 * 7. basPetitsBoutons : Ministres 🔔, Armée 🔔, Économie, Société, Santé 🔔,
 *    Famille 🔔.
 *
 * Chaque BOUTON a une ligne : identifiant, zone, ordre, icône, statut
 * (actif ou verrouillé). Déplacer un bouton = changer une ligne.
 *
 * Module pur TypeScript : pas d'import React, testable seul.
 */

/** Identif d'une zone de l'écran principal (disposition V4). */
export type ZoneEcran =
  | 'barreHaut'
  | 'bande'
  | 'colonneGauche'
  | 'colonneDroite'
  | 'centre'
  | 'basGrosBoutons'
  | 'basPetitsBoutons';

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
  /** Icône (emoji provisoire, registre d'icônes). */
  icone: string;
  /** Clé i18n du libellé affiché sous l'icône. */
  libelle: string;
  /** Statut : actif ou verrouillé. */
  statut: StatutBouton;
}

/** Disposition de l'écran : liste des zones dans l'ordre d'affichage. */
export const DISPOSITION_ECRAN: ZoneEcran[] = [
  'barreHaut',
  'bande',
  'colonneGauche',
  'colonneDroite',
  'centre',
  'basGrosBoutons',
  'basPetitsBoutons',
];

/**
 * Tous les boutons de l'écran, dans l'ordre zonal puis d'ordre. Chaque ligne
 * est un bouton : la modifier (zone, ordre, statut) repositionne le bouton
 * sans toucher aux composants.
 */
export const BOUTONS: BoutonDisposition[] = [
  // 1. Barre du haut (4 barres).
  { id: 'barre_tresor', zone: 'barreHaut', ordre: 0, icone: '💰', libelle: 'barre.tresor', statut: 'actif' },
  { id: 'barre_sante', zone: 'barreHaut', ordre: 1, icone: '❤️', libelle: 'barre.sante', statut: 'verrouille' },
  { id: 'barre_popularite', zone: 'barreHaut', ordre: 2, icone: '😊', libelle: 'barre.popularite', statut: 'actif' },
  { id: 'barre_capital', zone: 'barreHaut', ordre: 3, icone: '🤴', libelle: 'barre.capital', statut: 'actif' },

  // 2. Bande (⚙️ réglages).
  { id: 'bande_regler', zone: 'bande', ordre: 0, icone: '⚙️', libelle: 'bande.regler', statut: 'actif' },

  // 3. Colonne gauche.
  { id: 'gauche_age', zone: 'colonneGauche', ordre: 0, icone: '🎂', libelle: 'gauche.age', statut: 'verrouille' },
  { id: 'gauche_parmois', zone: 'colonneGauche', ordre: 1, icone: '📊', libelle: 'gauche.parmois', statut: 'actif' },
  { id: 'gauche_temps', zone: 'colonneGauche', ordre: 2, icone: '⏯️', libelle: 'gauche.temps', statut: 'actif' },

  // 4. Colonne droite.
  { id: 'droite_presse', zone: 'colonneDroite', ordre: 0, icone: '🔔', libelle: 'droite.presse', statut: 'verrouille' },
  { id: 'droite_sondages', zone: 'colonneDroite', ordre: 1, icone: '📊', libelle: 'droite.sondages', statut: 'actif' },
  { id: 'droite_parlement', zone: 'colonneDroite', ordre: 2, icone: '🔔', libelle: 'droite.parlement', statut: 'verrouille' },

  // 5. Centre : le président (Avatar). Pas de bouton (zone d'affichage).

  // 6. Bas — gros boutons.
  { id: 'gros_dossiers', zone: 'basGrosBoutons', ordre: 0, icone: '📁', libelle: 'gros.dossiers', statut: 'actif' },
  { id: 'gros_budget', zone: 'basGrosBoutons', ordre: 1, icone: '🔔', libelle: 'gros.budget', statut: 'verrouille' },
  { id: 'gros_lois', zone: 'basGrosBoutons', ordre: 2, icone: '🔔', libelle: 'gros.lois', statut: 'verrouille' },
  { id: 'gros_diplomatie', zone: 'basGrosBoutons', ordre: 3, icone: '🔔', libelle: 'gros.diplomatie', statut: 'verrouille' },

  // 7. Bas — petits boutons.
  { id: 'petits_ministres', zone: 'basPetitsBoutons', ordre: 0, icone: '🔔', libelle: 'petits.ministres', statut: 'verrouille' },
  { id: 'petits_armee', zone: 'basPetitsBoutons', ordre: 1, icone: '🔔', libelle: 'petits.armee', statut: 'verrouille' },
  { id: 'petits_economie', zone: 'basPetitsBoutons', ordre: 2, icone: '📈', libelle: 'petits.economie', statut: 'actif' },
  { id: 'petits_societe', zone: 'basPetitsBoutons', ordre: 3, icone: '🏙️', libelle: 'petits.societe', statut: 'actif' },
  { id: 'petits_sante', zone: 'basPetitsBoutons', ordre: 4, icone: '🔔', libelle: 'petits.sante', statut: 'actif' },
  { id: 'petits_famille', zone: 'basPetitsBoutons', ordre: 5, icone: '🔔', libelle: 'petits.famille', statut: 'verrouille' },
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
