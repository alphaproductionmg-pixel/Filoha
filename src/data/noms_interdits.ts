/**
 * Noms interdits (étape 08, plan §3 règle 2).
 *
 * Chefs d'État et de gouvernement RÉELS en fonction au 07/12/2026. Un
 * nom complet généré par le moteur ne doit JAMAIS être égal à une entrée
 * de cette liste (test 9 du plan). Les personnages du jeu sont TOUJOURS
 * fictifs : aucun dirigeant réel vivant n'est nommé (règle AGENTS.md 16).
 *
 * Format : { pays, prenom, nom, complet }. 31 entrées exactes, copiées
 * sans modification depuis les instructions de l'étape 08.
 */

export interface NomInterdit {
  /** Code ISO du pays. */
  pays: string;
  /** Prénom (vide si le dirigeant n'a pas de prénom usuel, ex. Naruhito). */
  prenom: string;
  /** Nom de famille (vide si le dirigeant est connu par son titre, ex. Mohammed VI). */
  nom: string;
  /** Nom complet affiché (ex. « Emmanuel Macron »). */
  complet: string;
}

export const NOMS_INTERDITS: NomInterdit[] = [
  // France
  { pays: 'FRA', prenom: 'Emmanuel', nom: 'Macron', complet: 'Emmanuel Macron' },
  { pays: 'FRA', prenom: 'Sébastien', nom: 'Lecornu', complet: 'Sébastien Lecornu' },
  // États-Unis
  { pays: 'USA', prenom: 'Donald', nom: 'Trump', complet: 'Donald Trump' },
  { pays: 'USA', prenom: 'JD', nom: 'Vance', complet: 'JD Vance' },
  // Chine (nom puis prénom : « Xi Jinping »)
  { pays: 'CHN', prenom: 'Jinping', nom: 'Xi', complet: 'Xi Jinping' },
  { pays: 'CHN', prenom: 'Qiang', nom: 'Li', complet: 'Li Qiang' },
  // Russie
  { pays: 'RUS', prenom: 'Vladimir', nom: 'Putin', complet: 'Vladimir Putin' },
  { pays: 'RUS', prenom: 'Mikhail', nom: 'Mishustin', complet: 'Mikhail Mishustin' },
  // Brésil
  { pays: 'BRA', prenom: 'Luiz Inácio', nom: 'Lula da Silva', complet: 'Luiz Inácio Lula da Silva' },
  { pays: 'BRA', prenom: 'Geraldo', nom: 'Alckmin', complet: 'Geraldo Alckmin' },
  { pays: 'BRA', prenom: 'Luiz', nom: 'da Silva', complet: 'Luiz da Silva' },
  // Nigéria
  { pays: 'NGA', prenom: 'Bola', nom: 'Tinubu', complet: 'Bola Tinubu' },
  { pays: 'NGA', prenom: 'Kashim', nom: 'Shettima', complet: 'Kashim Shettima' },
  // Inde
  { pays: 'IND', prenom: 'Droupadi', nom: 'Murmu', complet: 'Droupadi Murmu' },
  { pays: 'IND', prenom: 'Narendra', nom: 'Modi', complet: 'Narendra Modi' },
  // Allemagne
  { pays: 'DEU', prenom: 'Frank-Walter', nom: 'Steinmeier', complet: 'Frank-Walter Steinmeier' },
  { pays: 'DEU', prenom: 'Friedrich', nom: 'Merz', complet: 'Friedrich Merz' },
  // Japon
  { pays: 'JPN', prenom: 'Naruhito', nom: '', complet: 'Naruhito' },
  { pays: 'JPN', prenom: 'Sanae', nom: 'Takaichi', complet: 'Sanae Takaichi' },
  // Afrique du Sud
  { pays: 'ZAF', prenom: 'Cyril', nom: 'Ramaphosa', complet: 'Cyril Ramaphosa' },
  { pays: 'ZAF', prenom: 'Paul', nom: 'Mashatile', complet: 'Paul Mashatile' },
  // Maroc
  { pays: 'MAR', prenom: 'Mohammed VI', nom: '', complet: 'Mohammed VI' },
  { pays: 'MAR', prenom: 'Fatima Ezzahra', nom: 'El Mansouri', complet: 'Fatima Ezzahra El Mansouri' },
  // Égypte
  { pays: 'EGY', prenom: 'Abdel Fattah', nom: 'al-Sisi', complet: 'Abdel Fattah al-Sisi' },
  { pays: 'EGY', prenom: 'Mostafa', nom: 'Madbouly', complet: 'Mostafa Madbouly' },
  // Arabie saoudite
  { pays: 'SAU', prenom: 'Salman bin Abdulaziz', nom: 'Al Saud', complet: 'Salman bin Abdulaziz Al Saud' },
  { pays: 'SAU', prenom: 'Mohammed bin Salman', nom: 'Al Saud', complet: 'Mohammed bin Salman Al Saud' },
  // Argentine
  { pays: 'ARG', prenom: 'Javier', nom: 'Milei', complet: 'Javier Milei' },
  { pays: 'ARG', prenom: 'Victoria', nom: 'Villaruel', complet: 'Victoria Villarruel' },
  // Madagascar
  { pays: 'MDG', prenom: 'Michaël', nom: 'Randrianirina', complet: 'Michaël Randrianirina' },
  { pays: 'MDG', prenom: 'Mamitiana', nom: 'Rajaonarison', complet: 'Mamitiana Rajaonarison' },
];

/** Noms interdits par pays (pour le test 9). */
export function nomsInterditsPourPays(pays: string): NomInterdit[] {
  return NOMS_INTERDITS.filter((n) => n.pays === pays);
}
