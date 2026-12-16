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
 * Registre des ICONES des boutons de la disposition V4.
 * Chaque icone est une IMAGE (fichier `src/assets/icones/<nom>.webp`), creee par
 * le proprietaire. `disposition.ts` contient la CLE du bouton ; ce registre donne
 * le NOM du fichier image. Changer une icone = remplacer le fichier (meme nom).
 * Les noms sont en lettres simples (a-z) uniquement.
 */
const FICHIERS_ICONES = import.meta.glob('../assets/icones/*.webp', {
  eager: true,
  import: 'default',
}) as Record<string, string>;

/** Adresse (URL) de chaque image d'icone, par nom de fichier sans extension. */
export const IMAGES_ICONES: Record<string, string> = Object.fromEntries(
  Object.entries(FICHIERS_ICONES).map(([chemin, url]) => [
    chemin.replace(/^.*\//, '').replace(/\.webp$/, ''),
    url,
  ]),
);

/** Cle du bouton -> nom du fichier image (sans extension). */
export const ICONES_BOUTONS: Record<string, string> = {
  // Barre du haut.
  barre_tresor: 'tresor',
  barre_sante: 'sante',
  barre_popularite: 'popularite',
  barre_capital: 'capital',
  // Bande.
  bande_regler: 'reglages',
  // Colonne gauche.
  gauche_age: 'age',
  gauche_parmois: 'parmois',
  // Controle du temps.
  temps_pause: 'pause',
  temps_jouer: 'lecture',
  temps_accelerer: 'avance',
  // Colonne droite.
  droite_presse: 'presse',
  droite_sondages: 'sondages',
  droite_parlement: 'parlement',
  // Bas : gros boutons.
  gros_dossiers: 'dossiers',
  gros_budget: 'budget',
  gros_lois: 'lois',
  gros_diplomatie: 'diplomatie',
  // Bas : petits boutons.
  petits_ministres: 'ministres',
  petits_armee: 'armee',
  petits_economie: 'economie',
  petits_societe: 'societe',
  petits_sante: 'santepub',
  petits_famille: 'famille',
  // Étape 09B — style V5 : nouvelles clés (réutilisent les images existantes).
  barre_stabilite: 'societe',
  barre_croissance: 'budget',
  bande_palais: 'parlement',
  bande_marche: 'budget',
  cote_succes: 'age',
  bande_evenement: 'dossiers',
  nav_accueil: 'parlement',
  plus_menu: 'dossiers',
  plus_sauvegarde: 'reglages',
};

/** Nom de l'image d'un bouton par sa cle (repli : reglages, jamais utilise). */
export function iconeBouton(cle: string): string {
  return ICONES_BOUTONS[cle] ?? 'reglages';
}

/** URL de l'image d'une icone par son nom ('' si le fichier n'existe pas). */
export function urlIcone(nom: string): string {
  return IMAGES_ICONES[nom] ?? '';
}
