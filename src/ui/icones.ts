/**
 * Registre d'icônes (étape 04, point 1).
 * Chaque indicateur a une icône, une étiquette i18n et une catégorie.
 * Le registre est un tableau unique : les étapes suivantes ajouteront des
 * indicateurs sans toucher au code (AGENTS.md). Le composant Indicateur
 * (interface) importe les icônes Lucide directement, via cette clé.
 *
 * Module pur TypeScript : pas d'import React, testable seul.
 */

/** Catégorie d'un indicateur (couleur et position dans l'écran). */
export type CategorieIndicateur = 'economie' | 'social' | 'politique';

/** Métadonnées d'un indicateur de l'écran principal. */
export interface IndicateurMeta {
  /** Clé de la statistique dans Statistiques (ex. « pib »). */
  cle: string;
  /** Identifiant de l'icône Lucide (importé dans l'interface). */
  icone: string;
  /** Clé i18n de l'étiquette. */
  étiquette: string;
  /** Catégorie : couleur et placement. */
  categorie: CategorieIndicateur;
}

/** Registre des indicateurs de l'écran principal, par ordre d'affichage. */
export const INDICATEURS: IndicateurMeta[] = [
  // Économie
  { cle: 'pib', icone: 'Landmark', étiquette: 'indicateurs.pib', categorie: 'economie' },
  { cle: 'croissance', icone: 'TrendingUp', étiquette: 'indicateurs.croissance', categorie: 'economie' },
  { cle: 'inflation', icone: 'Coins', étiquette: 'indicateurs.inflation', categorie: 'economie' },
  { cle: 'chomage', icone: 'Users2', étiquette: 'indicateurs.chomage', categorie: 'economie' },
  { cle: 'dette', icone: 'PiggyBank', étiquette: 'indicateurs.dette', categorie: 'economie' },
  { cle: 'tresor', icone: 'Wallet', étiquette: 'indicateurs.tresor', categorie: 'economie' },
  // Social
  { cle: 'sante', icone: 'HeartPulse', étiquette: 'indicateurs.sante', categorie: 'social' },
  { cle: 'education', icone: 'GraduationCap', étiquette: 'indicateurs.education', categorie: 'social' },
  { cle: 'infrastructures', icone: 'Building2', étiquette: 'indicateurs.infrastructures', categorie: 'social' },
  { cle: 'environnement', icone: 'Leaf', étiquette: 'indicateurs.environnement', categorie: 'social' },
  { cle: 'criminalite', icone: 'ShieldAlert', étiquette: 'indicateurs.criminalite', categorie: 'social' },
  { cle: 'population', icone: 'Users', étiquette: 'indicateurs.population', categorie: 'social' },
  // Politique
  { cle: 'popularite', icone: 'Heart', étiquette: 'indicateurs.popularite', categorie: 'politique' },
  { cle: 'stabilite', icone: 'ShieldCheck', étiquette: 'indicateurs.stabilite', categorie: 'politique' },
  { cle: 'tensions', icone: 'Thermometer', étiquette: 'indicateurs.tensions', categorie: 'politique' },
  { cle: 'soutienArmee', icone: 'Sword', étiquette: 'indicateurs.soutienArmee', categorie: 'politique' },
  { cle: 'soutienParlement', icone: 'Building', étiquette: 'indicateurs.soutienParlement', categorie: 'politique' },
  { cle: 'liberte', icone: 'Scale', étiquette: 'indicateurs.liberte', categorie: 'politique' },
];

/** Retrouve les métadonnées d'un indicateur par sa clé de statistique. */
export function metaIndicateur(cle: string): IndicateurMeta | undefined {
  return INDICATEURS.find((ind) => ind.cle === cle);
}

/** Indicateurs d'une catégorie, dans l'ordre du registre. */
export function indicateursParCategorie(categorie: CategorieIndicateur): IndicateurMeta[] {
  return INDICATEURS.filter((ind) => ind.categorie === categorie);
}

/**
 * Registre des ICÔNES des boutons de la disposition V4 (corrections série 2,
 * point B7). UN SEUL registre : les emojis vivent ici, et `disposition.ts`
 * ne contient que la CLÉ de l'icône (pas l'emoji). Aucun bouton n'utilise
 * l'icône par défaut (🔧).
 *
 * Emojis provisoires (pas de reprises du décor de l'image de référence).
 */
export const ICONES_BOUTONS: Record<string, string> = {
  // Barre du haut (série 4, point 4 — liste exacte attendue par le test).
  barre_tresor: '💵',
  barre_sante: '❤️',
  barre_popularite: '😊',
  barre_capital: '\\u{1F9E0}',
  // Bande.
  bande_regler: '⚙️',
  // Colonne gauche.
  gauche_age: '⏳',
  gauche_parmois: '📊',
  gauche_temps: '⏯️',
  // Colonne droite.
  droite_presse: '📰',
  droite_sondages: '📋',
  droite_parlement: '🏛️',
  // Bas — gros boutons.
  gros_dossiers: '📁',
  gros_budget: '💰',
  gros_lois: '⚖️',
  gros_diplomatie: '🤝',
  // Bas — petits boutons.
  petits_ministres: '👔',
  petits_armee: '🪖',
  petits_economie: '📈',
  petits_societe: '👥',
  petits_sante: '🩺',
  petits_famille: '👨‍👩‍👧',
};

/** Icône d'un bouton par sa clé (repli : 🔧 = icône par défaut, jamais utilisée). */
export function iconeBouton(cle: string): string {
  return ICONES_BOUTONS[cle] ?? '🔧';
}
