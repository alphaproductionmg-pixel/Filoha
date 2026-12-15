/**
 * Les 16 ministères (étape 08, plan §5).
 *
 * Chaque ministère a un lien avec le budget (étape 05) et une statistique
 * que la COMPÉTENCE du ministre influence. La corruption du ministre
 * réduit l'efficacité réelle du poste (plan §5, règle commune).
 *
 * Le moteur applique l'effet via `efficacitePoste` (plan §5) : avec un
 * ministre neutre (compétence 5,5 ; corruption = corruptionNeutre),
 * `efficacitePoste = capaciteEtat_pays` : l'audit est identique à la fin
 * de l'étape 07 (règle d'or 1, non-régression).
 */

/** Lien d'un ministère avec un poste du budget (étape 05, clés `ClePoste`). */
export type LienBudget =
  | 'sante'
  | 'education'
  | 'defense'
  | 'securite'
  | 'social'
  | 'economie'
  | 'administration'
  | /** Pas de poste de dépenses direct : le ministère affecte les recettes. */
  'recettes'
  /** Pas de poste de dépenses : effets d'événements (étape 07) ou à venir. */
  | 'evenements';

/** Statistique principale influencée par la compétence du ministre. */
export type StatInfluencee =
  | 'recettes'
  | 'criminalite'
  | 'soutienArmee'
  | 'sante'
  | 'education'
  | 'infrastructures'
  | 'corruption'
  | 'environnement'
  | 'relations';

export interface Ministere {
  /** Identifiant unique (ex. « économie_finances »). */
  id: string;
  /** Nom traduit (FR / EN). */
  nom: { fr: string; en: string };
  /** Lien avec le budget (poste de dépenses ou recettes). */
  lienBudget: LienBudget;
  /** Statistique influencée par la compétence. */
  statInfluencee: StatInfluencee;
}

/**
 * Les 16 ministères, dans l'ordre du cahier des charges. Le lien budget
 * indique comment la compétence du ministre module l'effet du poste.
 */
export const MINISTERES: Ministere[] = [
  { id: 'economie_finances', nom: { fr: 'Économie et Finances', en: 'Economy and Finance' }, lienBudget: 'recettes', statInfluencee: 'recettes' },
  { id: 'interieur', nom: { fr: 'Intérieur', en: 'Interior' }, lienBudget: 'securite', statInfluencee: 'criminalite' },
  { id: 'defense', nom: { fr: 'Défense', en: 'Defense' }, lienBudget: 'defense', statInfluencee: 'soutienArmee' },
  { id: 'affaires_etrangeres', nom: { fr: 'Affaires étrangères', en: 'Foreign Affairs' }, lienBudget: 'evenements', statInfluencee: 'relations' },
  { id: 'justice', nom: { fr: 'Justice', en: 'Justice' }, lienBudget: 'administration', statInfluencee: 'corruption' },
  { id: 'sante', nom: { fr: 'Santé', en: 'Health' }, lienBudget: 'sante', statInfluencee: 'sante' },
  { id: 'education', nom: { fr: 'Éducation', en: 'Education' }, lienBudget: 'education', statInfluencee: 'education' },
  { id: 'agriculture', nom: { fr: 'Agriculture', en: 'Agriculture' }, lienBudget: 'evenements', statInfluencee: 'recettes' },
  { id: 'industrie_commerce', nom: { fr: 'Industrie et Commerce', en: 'Industry and Trade' }, lienBudget: 'evenements', statInfluencee: 'recettes' },
  { id: 'energie_mines', nom: { fr: 'Énergie et Mines', en: 'Energy and Mines' }, lienBudget: 'evenements', statInfluencee: 'infrastructures' },
  { id: 'transports_infrastructures', nom: { fr: 'Transports et Infrastructures', en: 'Transport and Infrastructure' }, lienBudget: 'economie', statInfluencee: 'infrastructures' },
  { id: 'environnement', nom: { fr: 'Environnement', en: 'Environment' }, lienBudget: 'evenements', statInfluencee: 'environnement' },
  { id: 'travail_emploi', nom: { fr: 'Travail et Emploi', en: 'Labor and Employment' }, lienBudget: 'social', statInfluencee: 'recettes' },
  { id: 'culture_sport', nom: { fr: 'Culture et Sport', en: 'Culture and Sport' }, lienBudget: 'evenements', statInfluencee: 'recettes' },
  { id: 'communication_numerique', nom: { fr: 'Communication et Numérique', en: 'Communication and Digital' }, lienBudget: 'evenements', statInfluencee: 'recettes' },
  { id: 'tourisme', nom: { fr: 'Tourisme', en: 'Tourism' }, lienBudget: 'evenements', statInfluencee: 'recettes' },
];

/** Retrouve un ministère par son identifiant. */
export function ministereParId(id: string): Ministere | undefined {
  return MINISTERES.find((m) => m.id === id);
}
