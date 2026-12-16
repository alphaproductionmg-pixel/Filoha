/**
 * Disposition de l'écran principal (étape 04 — disposition V4, corrections
 * série 2). L'écran est organisé en zones fixes, dans un ordre défini. La
 * disposition est décrite en données (ici) pour pouvoir être testée sans
 * rendu React et ajustée sans toucher aux composants (AGENTS.md).
 *
 * ZONES V4 (dans l'ordre d'affichage, haut → bas) :
 * 1. barreHaut : 4 barres sur une seule ligne (Trésor, Santé verrouillée,
 *    Popularité = sondage, Capital).
 * 2. bande : bande bordée d'or (⚙️, président, drapeau, mandat, date).
 * 3. colonneGauche : âge (verrouillé), PAR MOIS, contrôle temps ⏸▶⏩.
 * 4. colonneDroite : Presse, Sondages, Parlement.
 * 5. centre : le président (Avatar).
 * 6. basGrosBoutons : Dossiers, Budget, Lois, Diplomatie.
 * 7. basPetitsBoutons : Ministres, Armée, Économie, Société, Santé, Famille.
 *
 * Chaque BOUTON a une ligne : identifiant, zone, ordre, clé d'icône
 * (l'emoji est dans `icones.ts`), panneau à ouvrir, statut (actif/verrouillé).
 * Déplacer un bouton = changer une ligne. UNIQUE tableau : chaque identifiant
 * est écrit une seule fois, et chaque bouton actif est relié à son panneau.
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
 * est un bouton : la modifier (zone, ordre, statut, panneau) repositionne le
 * bouton sans toucher aux composants. UNIQUE tableau : chaque identifiant
 * est écrit une seule fois, et chaque bouton actif est relié à son panneau.
 */
export const BOUTONS: BoutonDisposition[] = [
  // 1. Barre du haut (4 barres sur une seule ligne).
  { id: 'barre_tresor', zone: 'barreHaut', ordre: 0, iconeCle: 'barre_tresor', libelle: 'barre.tresor', panneau: 'tresor', statut: 'actif' },
  { id: 'barre_sante', zone: 'barreHaut', ordre: 1, iconeCle: 'barre_sante', libelle: 'barre.sante', panneau: null, statut: 'verrouille' },
  { id: 'barre_popularite', zone: 'barreHaut', ordre: 2, iconeCle: 'barre_popularite', libelle: 'barre.popularite', panneau: 'sondage', statut: 'actif' },
  { id: 'barre_capital', zone: 'barreHaut', ordre: 3, iconeCle: 'barre_capital', libelle: 'barre.capital', panneau: 'capital', statut: 'actif' },

  // 2. Bande (⚙️ réglages).
  { id: 'bande_regler', zone: 'bande', ordre: 0, iconeCle: 'bande_regler', libelle: 'bande.regler', panneau: 'regler', statut: 'actif' },

  // 3. Colonne gauche. (L'âge est le seul bouton ; « PAR MOIS » et le
  //    contrôle temps ⏸▶⏩ sont des éléments fixes de la colonne, hors tableau
  //    des boutons — le spec V4 compte exactement 19 boutons.)
  { id: 'gauche_age', zone: 'colonneGauche', ordre: 0, iconeCle: 'gauche_age', libelle: 'gauche.age', panneau: null, statut: 'verrouille' },

  // 4. Colonne droite.
  { id: 'droite_presse', zone: 'colonneDroite', ordre: 0, iconeCle: 'droite_presse', libelle: 'droite.presse', panneau: null, statut: 'verrouille' },
  { id: 'droite_sondages', zone: 'colonneDroite', ordre: 1, iconeCle: 'droite_sondages', libelle: 'droite.sondages', panneau: 'sondage', statut: 'actif' },
  { id: 'droite_parlement', zone: 'colonneDroite', ordre: 2, iconeCle: 'droite_parlement', libelle: 'droite.parlement', panneau: 'parlement', statut: 'actif' },

  // 5. Centre : le président (Avatar). Pas de bouton (zone d'affichage).

  // 6. Bas — gros boutons.
  { id: 'gros_dossiers', zone: 'basGrosBoutons', ordre: 0, iconeCle: 'gros_dossiers', libelle: 'gros.dossiers', panneau: 'dossiers', statut: 'actif' },
  { id: 'gros_budget', zone: 'basGrosBoutons', ordre: 1, iconeCle: 'gros_budget', libelle: 'gros.budget', panneau: 'budget', statut: 'actif' },
  { id: 'gros_lois', zone: 'basGrosBoutons', ordre: 2, iconeCle: 'gros_lois', libelle: 'gros.lois', panneau: 'lois', statut: 'actif' },
  { id: 'gros_diplomatie', zone: 'basGrosBoutons', ordre: 3, iconeCle: 'gros_diplomatie', libelle: 'gros.diplomatie', panneau: null, statut: 'verrouille' },

  // 7. Bas — petits boutons.
  // Étape 08 : panneau « ministres » actif.
  { id: 'petits_ministres', zone: 'basPetitsBoutons', ordre: 0, iconeCle: 'petits_ministres', libelle: 'petits.ministres', panneau: 'ministres', statut: 'actif' },
  { id: 'petits_armee', zone: 'basPetitsBoutons', ordre: 1, iconeCle: 'petits_armee', libelle: 'petits.armee', panneau: null, statut: 'verrouille' },
  { id: 'petits_economie', zone: 'basPetitsBoutons', ordre: 2, iconeCle: 'petits_economie', libelle: 'petits.economie', panneau: 'economie', statut: 'actif' },
  { id: 'petits_societe', zone: 'basPetitsBoutons', ordre: 3, iconeCle: 'petits_societe', libelle: 'petits.societe', panneau: 'societe', statut: 'actif' },
  { id: 'petits_sante', zone: 'basPetitsBoutons', ordre: 4, iconeCle: 'petits_sante', libelle: 'petits.sante', panneau: null, statut: 'verrouille' },
  { id: 'petits_famille', zone: 'basPetitsBoutons', ordre: 5, iconeCle: 'petits_famille', libelle: 'petits.famille', panneau: null, statut: 'verrouille' },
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
