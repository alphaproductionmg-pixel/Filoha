/**
 * Ministres (étape 08, plan §1 à §8).
 *
 * Règle d'or de NON-RÉGRESSION (plan §1) : au début de la partie, chaque
 * poste a un ministre « neutre » : compétence 5,5, loyauté 5,5, corruption
 * = `corruptionNeutre(pays)`. Avec ces ministres neutres et sans action,
 * l'audit 10 ans × 15 pays est IDENTIQUE (au centième) à celui de fin de
 * l'étape 07 (événements désactivés). Chaque effet d'un ministre est
 * donc un ÉCART à la neutralité : à compétence 5,5 et corruption neutre,
 * l'efficacité du poste = capacité de l'État : rien ne change.
 *
 * Règles de tirage des noms (instructions étape 08, message 1) :
 * 1. Le genre est tiré d'abord (§4a) ; 2. pays avec « noms » : nom au hasard ;
 * 3. pays avec « groupes » : groupe proportionnel au nombre de noms ;
 * 4. RUS : homme → « noms », femme → « nomsFemmes » ; 5. IND femme « nord » :
 * les nomsFemmesSeulement s'ajoutent ; 6. CHN : NOM puis prénom ;
 * 7. Jamais prénom = nom ; jamais deux noms complets identiques ;
 * 8. Tout le tirage utilise `creerGenerateur(melangerSeed(seed, 'ministres') + tour)`.
 *
 * Module pur TypeScript : aucun import React, testable seul.
 */

import { creerGenerateur, melangerSeed, type GenerateurNombre } from './random';
import { borne } from './helpers';
import { RegistreCauses } from './causes';
import { MINISTERES, ministereParId } from '../data/ministeres';
import { nomsInterditsPourPays } from '../data/noms_interdits';
import { regleNominationPour } from '../data/regles_nomination';
import type { ClePoste, NiveauDeJeu } from './types';
import type { Genre, Statistiques } from './types';

/* ------------------------------------------------------------------ */
/* Types                                                                */
/* ------------------------------------------------------------------ */

/** Données de noms d'un pays, extraites de `names.json`. */
export interface DonneesNomsPays {
  /** Noms de famille (pays à « noms »). */
  noms?: string[];
  /** Groupes de noms (NGA, IND, ZAF, MAR). */
  groupes?: Record<string, string[]>;
  /** Noms au féminin (RUS : forme féminine). */
  nomsFemmes?: string[];
  /** Noms réservés aux femmes (IND : groupe « nord »). */
  nomsFemmesSeulement?: string[];
  /** Ordre d'affichage : « nom_prenom » pour CHN. */
  ordre?: 'nom_prenom';
  /** Prénoms hommes. */
  prenomsHommes: string[];
  /** Prénoms femmes. */
  prenomsFemmes: string[];
}

/** Part réelle des femmes ministres par pays (§4a, UN Women / UIP 2025). */
export const PART_FEMMES_MINISTERES: Record<string, number> = {
  MDG: 42.3,
  ZAF: 43.8,
  DEU: 46.2,
  FRA: 40.0,
  USA: 40.0,
  BRA: 32.3,
  MAR: 26.3,
  ARG: 25.0,
  EGY: 13.3,
  JPN: 10.0,
  RUS: 9.5,
  NGA: 8.8,
  CHN: 8.3,
  IND: 5.6,
  SAU: 0.0,
};

/** Rôle d'un candidat par rapport au poste. */
export type RôleCandidat = 'fidèle' | 'technocrate' | 'allié';

/** Rôle d'un ministre en poste (étape 08, point 2a : + « neutre »). */
export type RôleMinistre = 'fidèle' | 'technocrate' | 'allié' | 'neutre';

/** Un ministre en poste. */
export interface Ministre {
  /** Identifiant du ministère (ex. « santé »). */
  idMinistere: string;
  /** Nom complet affiché (prénom + nom, ou NOM + prénom pour CHN). */
  nomComplet: string;
  prenom: string;
  nomFamille: string;
  genre: Genre;
  /** Compétence, 1 à 10 (entier). */
  competence: number;
  /** Loyauté, 1 à 10 (entier). */
  loyaute: number;
  /** Corruption, 1 à 10 (entier). */
  corruption: number;
  /** Parti politique. */
  parti: string;
  /** Groupe régional (NGA, IND, ZAF, MAR ; pour l'étape 10). */
  groupe?: string;
  /** Rôle du ministre (étape 08, point 2a). */
  role: RôleMinistre;
  /** Tour de nomination (étape 08, point 2a : base des délais IND/JPN). */
  tourNomination: number;
  /** true si le vrai chiffre a été révélé pour ce ministre (§7). */
  chiffresReveles?: boolean;
}

/** Un candidat proposé pour remplacer un ministre. */
export interface CandidatMinistre {
  prenom: string;
  nomFamille: string;
  nomComplet: string;
  genre: Genre;
  competence: number;
  loyaute: number;
  corruption: number;
  parti: string;
  groupe?: string;
  rôle: RôleCandidat;
}

/** État des ministres dans une partie (plan §9). */
export interface EtatMinistres {
  /** Ministres en poste, par identifiant de ministère. */
  ministres: Record<string, Ministre>;
  /** Candidats en cours de sélection, par identifiant de ministère. */
  candidatsEnCours: Record<string, CandidatMinistre[]>;
}

/* ------------------------------------------------------------------ */
/* Valeurs de départ (§4b)                                              */
/* ------------------------------------------------------------------ */

/** Corruption de départ du ministre : `1 + 9 × corruption / 100`. */
export function corruptionNeutre(statistiques: Statistiques): number {
  return 1 + 9 * statistiques.corruption / 100;
}

/** Compétence moyenne : `1 + 9 × capacite_etat / 100`. */
export function competenceMoyenne(capaciteEtat: number): number {
  return 1 + 9 * capaciteEtat / 100;
}

/** Arrondit à l'entier le plus proche, borné entre 1 et 10. */
function entier1a10(valeur: number): number {
  return borne(Math.round(valeur), 1, 10);
}

/**
 * Tire une valeur normale (moyenne μ, écart-type σ) et renvoie l'entier
 * 1 à 10 le plus proche (plan §4b). Utilise le générateur du flux ministres.
 */
function normale1a10(gen: GenerateurNombre, moyenne: number, ecart: number): number {
  // Box-Muller : deux uniformes → normale standard.
  const u1 = Math.max(gen.nombre(), 1e-12);
  const u2 = gen.nombre();
  const normale = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return entier1a10(moyenne + ecart * normale);
}

/* ------------------------------------------------------------------ */
/* Tirage des noms (règles 1 à 8)                                       */
/* ------------------------------------------------------------------ */

/** Format d'un nom complet selon l'ordre du pays (règle 6). */
function nomComplet(prenom: string, nom: string, ordre?: 'nom_prenom'): string {
  return ordre === 'nom_prenom' ? `${nom} ${prenom}` : `${prenom} ${nom}`;
}

/**
 * Tire un prénom selon le genre (règle 1). Jamais prénom = nom (règle 7).
 * Relance jusqu'à obtenir un prénom différent du nom.
 */
function tirerPrénom(
  gen: GenerateurNombre,
  donnees: DonneesNomsPays,
  genre: Genre,
  nom: string,
): string {
  const liste = genre === 'feminin' ? donnees.prenomsFemmes : donnees.prenomsHommes;
  for (let essai = 0; essai < 50; essai++) {
    const prenom = liste[gen.entier(0, liste.length - 1)];
    if (prenom !== nom) return prenom;
  }
  // Repli : un prénom différent du nom (le dernier différent, sinon premier).
  return liste.find((p) => p !== nom) ?? liste[0];
}

/**
 * Tire un NOM de famille selon les règles (règles 2 à 5).
 * Retourne le nom et le groupe (si applicable).
 */
function tirerNom(
  gen: GenerateurNombre,
  donnees: DonneesNomsPays,
  genre: Genre,
): { nom: string; groupe?: string } {
  // Règle 4 : RUS — homme → « noms », femme → « nomsFemmes ».
  if (donnees.nomsFemmes && donnees.noms) {
    const liste = genre === 'feminin' ? donnees.nomsFemmes : donnees.noms;
    return { nom: liste[gen.entier(0, liste.length - 1)] };
  }

  // Règle 3 : pays avec « groupes » (NGA, IND, ZAF, MAR).
  if (donnees.groupes) {
    const groupes = Object.entries(donnees.groupes);
    const total = groupes.reduce((s, [, noms]) => s + noms.length, 0);
    // Tirage proportionnel au nombre de noms du groupe.
    const tire = gen.nombre() * total;
    let accu = 0;
    let groupeChoisi = groupes[0];
    for (const g of groupes) {
      accu += g[1].length;
      if (tire < accu) {
        groupeChoisi = g;
        break;
      }
    }
    const [nomGroupe, noms] = groupeChoisi;

    // Règle 5 : IND — femme du groupe « nord » : les nomsFemmesSeulement
    // s'ajoutent. Un homme ne reçoit jamais ces noms.
    let pool = noms;
    if (
      donnees.nomsFemmesSeulement &&
      genre === 'feminin' &&
      nomGroupe === 'nord'
    ) {
      pool = [...noms, ...donnees.nomsFemmesSeulement];
    }
    return { nom: pool[gen.entier(0, pool.length - 1)], groupe: nomGroupe };
  }

  // Règle 2 : pays avec « noms ».
  if (donnees.noms) {
    return { nom: donnees.noms[gen.entier(0, donnees.noms.length - 1)] };
  }

  // Repli prudent (ne devrait pas arriver : tous les pays ont des noms).
  return { nom: '' };
}

/**
 * Tire un nom complet (prénom + nom) selon toutes les règles.
 * `nomsUtilises` permet d'éviter deux noms complets identiques (règle 7).
 * Renvoie null si impossible (tous les noms sont déjà pris).
 */
export function tirerNomComplet(
  gen: GenerateurNombre,
  donnees: DonneesNomsPays,
  genre: Genre,
  nomsUtilises: Set<string>,
): { prenom: string; nomFamille: string; nomComplet: string; groupe?: string } | null {
  for (let essai = 0; essai < 50; essai++) {
    const { nom, groupe } = tirerNom(gen, donnees, genre);
    if (!nom) continue;
    const prenom = tirerPrénom(gen, donnees, genre, nom);
    if (prenom === nom) continue; // règle 7 : jamais prénom = nom.
    const complet = nomComplet(prenom, nom, donnees.ordre);
    if (nomsUtilises.has(complet)) continue; // règle 7 : jamais deux fois le même.
    return { prenom, nomFamille: nom, nomComplet: complet, groupe };
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Génération des ministres et candidats                               */
/* ------------------------------------------------------------------ */

/** Nom du parti par défaut (le parti du président, fictif). */
const PARTI_PAR_DEFAUT = 'Parti du président';

/**
 * Crée un ministre NEUTRE pour un poste (plan §1) : compétence 5,5,
 * loyauté 5,5, corruption = `corruptionNeutre`. Le nom est tiré selon les
 * règles. Avec un ministre neutre, l'efficacité du poste = capacité de l'État.
 *
 * `partFemmes` est la part réelle des femmes ministres du pays (§4a).
 * `nomsInterdits` rejette les noms complets de personnes réelles (plan §3
 * règle 2 : personnages fictifs — jamais égal à un chef d'État/de gouvernement).
 */
export function genererMinistreNeutre(
  gen: GenerateurNombre,
  donnees: DonneesNomsPays,
  idMinistere: string,
  statistiques: Statistiques,
  partFemmes: number,
  nomsUtilises: Set<string>,
  nomsInterdits: Set<string> = new Set(),
  tour = 0,
): Ministre | null {
  // Le genre est tiré d'abord (§4a) : probabilité = part réelle des femmes.
  const genre: Genre = gen.probabilite(partFemmes / 100) ? 'feminin' : 'masculin';
  let nom = tirerNomComplet(gen, donnees, genre, nomsUtilises);
  // Règle 2 (§3) : rejette un nom complet interdit (personne réelle).
  let attempts = 0;
  while (nom && nomsInterdits.has(nom.nomComplet) && attempts < 50) {
    nom = tirerNomComplet(gen, donnees, genre, nomsUtilises);
    attempts++;
  }
  if (!nom || nomsInterdits.has(nom.nomComplet)) return null;
  return {
    idMinistere,
    nomComplet: nom.nomComplet,
    prenom: nom.prenom,
    nomFamille: nom.nomFamille,
    genre,
    competence: 5.5,
    loyaute: 5.5,
    corruption: corruptionNeutre(statistiques),
    parti: PARTI_PAR_DEFAUT,
    groupe: nom.groupe,
    role: 'neutre',
    tourNomination: tour,
  };
}

/**
 * Génère les 16 ministres neutres d'un gouvernement de départ.
 * Jamais deux noms complets identiques (règle 7).
 * Étape 08, point 2f : pour DEU/ZAF, répartit les postes entre les partis de
 * coalition selon `regles_nomination.coalition` (gouvernement neutre).
 */
export function genererGouvernementNeutre(
  donnees: Record<string, DonneesNomsPays>,
  paysId: string,
  statistiques: Statistiques,
  seed: number,
  tour = 0,
): Record<string, Ministre> {
  const gen = creerGenerateur(melangerSeed(seed, 'ministres') + tour);
  const donneesPays = donnees[paysId];
  const partFemmes = PART_FEMMES_MINISTERES[paysId] ?? 0;
  const nomsInterdits = new Set(nomsInterditsPourPays(paysId).map((n) => n.complet));
  const ministres: Record<string, Ministre> = {};
  const nomsUtilises = new Set<string>();
  for (const ministere of MINISTERES) {
    const m = genererMinistreNeutre(gen, donneesPays, ministere.id, statistiques, partFemmes, nomsUtilises, nomsInterdits, tour);
    if (m) {
      ministres[ministere.id] = m;
      nomsUtilises.add(m.nomComplet);
    }
  }
  // Coalition DEU/ZAF : répartition des postes entre partis au départ.
  const regle = regleNominationPour(paysId);
  const coalition = regle?.coalition;
  if (coalition) {
    const postesParParti: Record<string, string[]> = {};
    for (const parti of Object.keys(coalition.parties)) {
      postesParParti[parti] = [];
    }
    const ordres = MINISTERES.map((m) => m.id);
    // Remplit chaque parti au prorata de son nombre de postes (ordre fixe).
    let idx = 0;
    for (const [parti, nbPostes] of Object.entries(coalition.parties)) {
      for (let i = 0; i < nbPostes && idx < ordres.length; i++) {
        postesParParti[parti].push(ordres[idx++]);
      }
    }
    // Les postes restants (si la somme dépasse 16) reviennent au parti du président.
    while (idx < ordres.length) {
      postesParParti[PARTI_PAR_DEFAUT] ??= [];
      postesParParti[PARTI_PAR_DEFAUT].push(ordres[idx++]);
    }
    for (const [parti, postes] of Object.entries(postesParParti)) {
      for (const idPoste of postes) {
        const m = ministres[idPoste];
        if (m) m.parti = parti;
      }
    }
  }
  return ministres;
}

/**
 * Génère 3 candidats pour un poste (plan §4b). Les 3 candidats sont
 * DIFFÉRENTS : un « fidèle » (loyauté +3, compétence −1), un « technocrate »
 * (compétence +2, loyauté −1), un « allié politique ».
 *
 * `capaciteEtat` et `corruptionNeutreVal` donnent les valeurs de départ.
 */
export function genererCandidats(
  gen: GenerateurNombre,
  donnees: DonneesNomsPays,
  capaciteEtat: number,
  corruptionNeutreVal: number,
  partFemmes: number,
  nomsUtilises: Set<string>,
  nomsInterdits: Set<string> = new Set(),
  paysId = '',
): CandidatMinistre[] {
  const moyenneComp = competenceMoyenne(capaciteEtat) + 1; // plan §4b.
  const candidats: CandidatMinistre[] = [];
  const rôles: RôleCandidat[] = ['fidèle', 'technocrate', 'allié'];
  // Étape 08, point 2f : parti d'un candidat « allié » en coalition DEU/ZAF.
  const regle = regleNominationPour(paysId);
  const coalition = regle?.coalition;

  for (const rôle of rôles) {
    // Compétence et loyauté de base, modifiées selon le rôle [réglage de jeu].
    let competence = normale1a10(gen, moyenneComp, 2);
    let loyaute = normale1a10(gen, 5.5, 2);
    if (rôle === 'fidèle') {
      loyaute = entier1a10(loyaute + 3);
      competence = entier1a10(competence - 1);
    } else if (rôle === 'technocrate') {
      competence = entier1a10(competence + 2);
      loyaute = entier1a10(loyaute - 1);
    }
    const corruption = normale1a10(gen, corruptionNeutreVal, 2);

    // Le genre est tiré d'abord (§4a).
    const genre: Genre = gen.probabilite(partFemmes / 100) ? 'feminin' : 'masculin';
    // Règle 2 (§3) : rejette un nom complet interdit (personne réelle).
    let nom = tirerNomComplet(gen, donnees, genre, nomsUtilises);
    let attempts = 0;
    while (nom && nomsInterdits.has(nom.nomComplet) && attempts < 50) {
      nom = tirerNomComplet(gen, donnees, genre, nomsUtilises);
      attempts++;
    }
    if (!nom || nomsInterdits.has(nom.nomComplet)) continue;
    nomsUtilises.add(nom.nomComplet);

    // Parti : « allié » en coalition DEU/ZAF vient d'un parti partenaire.
    let parti = PARTI_PAR_DEFAUT;
    if (rôle === 'allié' && coalition && coalition.partenaires.length > 0) {
      parti = coalition.partenaires[gen.entier(0, coalition.partenaires.length - 1)];
    }

    candidats.push({
      prenom: nom.prenom,
      nomFamille: nom.nomFamille,
      nomComplet: nom.nomComplet,
      genre,
      competence,
      loyaute,
      corruption,
      parti,
      groupe: nom.groupe,
      rôle,
    });
  }
  return candidats;
}

/**
 * Génère 3 candidats pour un poste de destination, en tenant compte de
 * les noms déjà utilisés dans la partie (règle 7). Utilise le flux de
 * hasard ministres (plan §1.2).
 */
export function genererCandidatsPourPoste(
  donnees: DonneesNomsPays,
  capaciteEtat: number,
  statistiques: Statistiques,
  partFemmes: number,
  seed: number,
  tour: number,
  nomsUtilises: Set<string>,
  nomsInterdits?: Set<string>,
  paysId = '',
  marque = 'ministres',
): CandidatMinistre[] {
  // Étape 08, point 8d : flux par poste (melangerSeed(seed, 'ministres:'+id))
  // pour que les postes du remaniement ne partagent pas le même flux.
  const gen = creerGenerateur(melangerSeed(seed, marque) + tour);
  return genererCandidats(gen, donnees, capaciteEtat, corruptionNeutre(statistiques), partFemmes, nomsUtilises, nomsInterdits, paysId);
}

/* ------------------------------------------------------------------ */
/* Efficacité du poste et effets (§5)                                  */
/* ------------------------------------------------------------------ */

/**
 * Efficacité d'un poste de dépenses (plan §5, règle commune) :
 *   `capaciteEtat × (1 + (compétence − 5,5) × 0,02) × (1 − (corruption − corruptionNeutre) × 0,02)`
 * Avec un ministre neutre (compétence 5,5 ; corruption = corruptionNeutre),
 * l'efficacité = capacité de l'État : rien ne change (non-régression).
 */
export function efficacitePoste(
  capaciteEtat: number,
  competence: number,
  corruption: number,
  corruptionNeutreVal: number,
): number {
  return (
    capaciteEtat *
    (1 + (competence - 5.5) * 0.02) *
    (1 - (corruption - corruptionNeutreVal) * 0.02)
  );
}

/**
 * Effet de la compétence du ministre de l'Économie sur les recettes
 * (plan §5) : `recettes × (1 + (compétence − 5,5) × 0,004)`. À compétence
 * 5,5 : facteur 1 (rien ne change).
 */
export function facteurRecettes(competence: number): number {
  return 1 + (competence - 5.5) * 0.004;
}

/**
 * Effet du ministre de la Justice sur la corruption (plan §5) : baisse
 * lente si compétence ≥ 7 et corruption du ministre ≤ 3. Renvoie le
 * facteur multiplicatif appliqué à la baisse (1 = aucune baisse).
 */
export function facteurCorruptionJustice(competence: number, corruption: number): number {
  if (competence >= 7 && corruption <= 3) return 1.5; // baisse accélérée.
  return 1;
}

/**
 * Facteur d'efficacité d'un ministère sans poste de dépenses (étape 08,
 * point 5) : `f = 1 − (compétence − 5,5) × 0,04`. Compétence 10 → 0,82 ;
 * compétence 1 → 1,18 ; neutre → 1. Il module les effets des événements
 * (agriculture, énergie, travail). Avec un ministre neutre : f = 1 (audit
 * identique, non-régression règle d'or 1).
 */
export function facteurCompetent(competence: number): number {
  return 1 - (competence - 5.5) * 0.04;
}

/**
 * Applique les effets des ministres sur les statistiques, via le registre
 * des causes (plan §1.3 : chaque effet est une cause nommée). Avec des
 * ministres neutres, tous les facteurs valent 1 : aucune variation.
 *
 * L'intégration se fait en modulant l'efficacité des postes (capacité de
 * l'État) et les recettes. Cette fonction calcule les facteurs ; l'application
 * réelle est faite par `appliquerEffetsMinistres` dans le moteur.
 *
 * Étape 08, point 6 : `corruptionNeutre` est calculé sur la corruption de
 * DÉPART du pays (`corruptionDepart`, = repères/état initial), pas sur la
 * corruption du mois (sinon le « neutre » bougerait avec la corruption).
 */
export function facteursMinistres(
  ministres: Record<string, Ministre>,
  capaciteEtat: number,
  statistiques: Statistiques,
  corruptionDepart?: number,
): {
  /** Efficacité par poste de dépenses (remplace capaciteEtat). */
  efficacitesParPoste: Partial<Record<ClePoste, number>>;
  /** Facteur sur les recettes (Économie et Finances). */
  facteurRecettes: number;
  /** Facteur sur la corruption (Justice). */
  facteurCorruption: number;
  /** Facteur agriculture (effets de sécheresse/prix × f). */
  fAgriculture: number;
  /** Facteur énergie (probabilité délestages × f). */
  fEnergie: number;
  /** Facteur travail (effets grèves × f). */
  fTravail: number;
} {
  const corruptionNeutreVal = corruptionNeutre({ corruption: corruptionDepart ?? statistiques.corruption } as Statistiques);
  const efficacitesParPoste: Partial<Record<ClePoste, number>> = {};
  let facteurRecettesVal = 1;
  let facteurCorruptionVal = 1;
  let fAgricultureVal = 1;
  let fEnergieVal = 1;
  let fTravailVal = 1;

  for (const ministre of Object.values(ministres)) {
    const ministere = ministereParId(ministre.idMinistere);
    if (!ministere) continue;
    if (ministere.lienBudget === 'recettes' && ministere.statInfluencee === 'recettes') {
      facteurRecettesVal *= facteurRecettes(ministre.competence);
    } else if (ministere.statInfluencee === 'corruption') {
      facteurCorruptionVal *= facteurCorruptionJustice(ministre.competence, ministre.corruption);
    } else if (ministere.lienBudget !== 'recettes' && ministere.lienBudget !== 'evenements') {
      // Poste de dépenses : l'efficacité remplace la capacité de l'État.
      const efficacite = efficacitePoste(
        capaciteEtat,
        ministre.competence,
        ministre.corruption,
        corruptionNeutreVal,
      );
      efficacitesParPoste[ministere.lienBudget as ClePoste] = efficacite;
    }
    // Étape 08, point 5 : facteurs d'efficacité des ministères sans poste
    // de dépenses (agriculture, énergie, travail) modulent les effets des
    // événements. Neutre = 1 (audit identique).
    if (ministere.id === 'agriculture') fAgricultureVal = facteurCompetent(ministre.competence);
    if (ministere.id === 'energie_mines') fEnergieVal = facteurCompetent(ministre.competence);
    if (ministere.id === 'travail_emploi') fTravailVal = facteurCompetent(ministre.competence);
  }
  return {
    efficacitesParPoste,
    facteurRecettes: facteurRecettesVal,
    facteurCorruption: facteurCorruptionVal,
    fAgriculture: fAgricultureVal,
    fEnergie: fEnergieVal,
    fTravail: fTravailVal,
  };
}

/* ------------------------------------------------------------------ */
/* Embellissement des chiffres (§7)                                   */
/* ------------------------------------------------------------------ */

/** Plafond de l'embellissement, en points (plan §7). */
export const EMBELLISSEMENT_PLAFOND = 2.5;

/**
 * Valeur ajoutée par l'embellissement selon la loyauté (plan §7) :
 * loyauté ≤ 5 → `(6 − loyaute) × 0,5`, plafonné à +2,5. Sinon 0.
 */
export function embellissementAjout(loyaute: number): number {
  if (loyaute <= 5) {
    return Math.min((6 - loyaute) * 0.5, EMBELLISSEMENT_PLAFOND);
  }
  return 0;
}

/**
 * Embellit un indicateur affiché au joueur selon la loyauté du ministre
 * (plan §7). Si loyauté ≤ 5 : `affiché = réel + (6 − loyauté) × 0,5`,
 * plafonné à +2,5. Sinon : `affiché = réel` (pas d'embellissement).
 */
export function embellir(valeurReelle: number, loyaute: number): number {
  return valeurReelle + embellissementAjout(loyaute);
}

/**
 * Embellissement de la criminalité (indicateur Intérieur, §7) : affiché =
 * réel − même valeur (moins de criminalité affichée). Découverte : jamais
 * embelli (les jauges du ministre restent vraies).
 */
export function embellirCriminalite(valeurReelle: number, loyaute: number): number {
  return valeurReelle - embellissementAjout(loyaute);
}

/**
 * Vérifie si la vérité sort ce mois-ci (plan §7) : chance
 * `liberte_presse / 100 × 0,05`. Renvoie true si le vrai chiffre est
 * affiché (pas d'embellissement).
 */
export function veriteSort(gen: GenerateurNombre, libertePresse: number): boolean {
  return gen.probabilite((libertePresse / 100) * 0.05);
}


/**
 * Indicateur social affiché au joueur (étape 08, §7). Pour chaque
 * indicateur, on embellit selon la loyauté du ministre responsable :
 * sante/education/infrastructures/environnement → `réel + (6 − loyauté)×0,5`
 * (plafonné +2,5) ; criminalite → `réel − même`. Si le vrai chiffre a été
 * révélé (`chiffresReveles`) ou qu'il n'y a pas de ministre, on affiche le
 * réel (découverte jamais embelli).
 */
export function indicateurAffiché(
  ministres: Record<string, Ministre> | undefined,
  poste: 'sante' | 'education' | 'infrastructures' | 'environnement' | 'criminalite',
  valeurReelle: number,
  niveauDeJeu: NiveauDeJeu = 'réaliste',
): number {
  // Étape 08, point 7 : en mode « découverte », le joueur voit le chiffre
  // VRAI (pas d'embellissement) pour tous les indicateurs. En « réaliste » /
  // « impitoyable », l'embellissement selon la loyauté du ministre s'applique.
  if (niveauDeJeu === 'decouverte') return valeurReelle;
  const idMinistere =
    poste === 'sante' ? 'sante'
      : poste === 'education' ? 'education'
      : poste === 'infrastructures' ? 'transports_infrastructures'
      : poste === 'environnement' ? 'environnement'
      : 'interieur';
  const m = ministres?.[idMinistere];
  if (!m || m.chiffresReveles) return valeurReelle;
  return poste === 'criminalite' ? embellirCriminalite(valeurReelle, m.loyaute) : embellir(valeurReelle, m.loyaute);
}

/* ------------------------------------------------------------------ */
/* Corruption : risque de scandale (§8)                              */
/* ------------------------------------------------------------------ */

/**
 * Probabilité mensuelle de scandale pour un ministre (plan §8) :
 * `(corruption / 10)² × 0,01 × (liberte_presse / 50)`.
 */
export function probabiliteScandale(corruption: number, libertePresse: number): number {
  return (corruption / 10) ** 2 * 0.01 * (libertePresse / 50);
}

/**
 * Vérifie si un scandale éclate ce mois-ci pour un ministre. Si oui,
 * le nom du ministre est associé à l'événement `scandale_ministre`
 * (étape 07).
 */
export function scandaleCeMois(
  gen: GenerateurNombre,
  corruption: number,
  libertePresse: number,
): boolean {
  return gen.probabilite(probabiliteScandale(corruption, libertePresse));
}

/* ------------------------------------------------------------------ */
/* Actions et capital (§9)                                            */
/* ------------------------------------------------------------------ */

/** Coûts en capital politique des actions ministres (plan §9). */
export const COUTS_MINISTERES: Record<string, number> = {
  nommer: 5,
  renvoyer: 10,
  renvoyer_fidele: 20,
  remaniement: 25,
  entretien: 3,
};

/** Nombre maximum de postes remaniés simultanément (étape 08, point 8). */
export const MAX_REMANIEMENT_POSTES = 5;

/**
 * Vérifie si un renvoi est possible (plan §9) : coût 10, ou 20 si
 * loyauté ≥ 8 (réseau fidèle) ou partenaire de coalition. Renvoie le
 * coût et la raison si impossible.
 */
export function coutRenvoi(loyaute: number, estPartenaireCoalition = false): number {
  if (loyaute >= 8 || estPartenaireCoalition) return COUTS_MINISTERES.renvoyer_fidele;
  return COUTS_MINISTERES.renvoyer;
}

/**
 * Applique l'entretien d'un ministre (loyauté +1, max 1 par mois).
 * Renvoie le nouveau ministre (nouvel objet, l'original n'est pas modifié).
 */
export function entretienMinistre(ministre: Ministre): Ministre {
  return { ...ministre, loyaute: borne(ministre.loyaute + 1, 1, 10) };
}

/* ------------------------------------------------------------------ */
/* Règles constitutionnelles (§6, étape 08, point 2)                  */
/* ------------------------------------------------------------------ */

/** Ministères de force nommés SANS vote (RUS, EGY, MAR). */
const MINISTRES_DE_FORCE = ['defense', 'interieur', 'affaires_etrangeres', 'justice'];

/** Chance d'approbation par le Sénat (USA, NGA) selon le contrôle du Sénat. */
export const CHANCE_APPROBATION_SENAT_MAJORITAIRE = 0.95;
export const CHANCE_APPROBATION_SENAT_OPPOSITION = 0.60;
/** Chance d'approbation quasi automatique (RUS, EGY, CHN) — sauf ministères
 *  de force (1,0 = pas de vote). */
export const CHANCE_APPROBATION_AUTOMATIQUE = 0.99;

/** true si le poste est un ministère de force (pas de vote). */
export function estMinistreDeForce(ministereId: string): boolean {
  return MINISTRES_DE_FORCE.includes(ministereId);
}

/**
 * Chance d'approbation d'une nomination (étape 08, point 2b) :
 * - USA, NGA : 0,95 si le Sénat est majoritaire (`senatMajoritaire`), 0,60
 *   sinon (opposition).
 * - RUS, EGY : 0,99, SAUF les ministères de force (défense, intérieur,
 *   affaires étrangères, justice) : pas de vote (1,0).
 * - CHN : 0,99.
 * - Autres pays : 1,0 (pas d'approbation).
 */
export function chanceApprobation(
  paysId: string,
  ministereId: string,
  senatMajoritaire: boolean,
): number {
  if (paysId === 'USA' || paysId === 'NGA') {
    return senatMajoritaire ? CHANCE_APPROBATION_SENAT_MAJORITAIRE : CHANCE_APPROBATION_SENAT_OPPOSITION;
  }
  if (paysId === 'RUS' || paysId === 'EGY') {
    return estMinistreDeForce(ministereId) ? 1 : CHANCE_APPROBATION_AUTOMATIQUE;
  }
  if (paysId === 'CHN') {
    return CHANCE_APPROBATION_AUTOMATIQUE;
  }
  return 1;
}

/**
 * Tire l'approbation d'une nomination (flux `melangerSeed(seed,'ministres')
 * + tour`). Renvoie true si approuvé.
 */
export function approbationReussie(
  gen: GenerateurNombre,
  paysId: string,
  ministereId: string,
  senatMajoritaire: boolean,
): boolean {
  return gen.probabilite(chanceApprobation(paysId, ministereId, senatMajoritaire));
}

/**
 * true si le poste est un « choix du Palais » (MAR : intérieur, affaires
 * étrangères, défense). Ces ministères ne peuvent pas être remplacés par le
 * joueur (étape 08, point 2e).
 */
export function estChoixDuPalais(paysId: string, ministereId: string): boolean {
  if (paysId !== 'MAR') return false;
  return ['interieur', 'affaires_etrangeres', 'defense'].includes(ministereId);
}

/** Nombre de ministres technocrates en poste. */
export function nbTechnocrates(ministres: Record<string, Ministre>): number {
  return Object.values(ministres).filter((m) => m.role === 'technocrate').length;
}

/**
 * true si la coalition est en crise (étape 08, point 2f) : les partenaires
 * ont perdu des postes sous leur quota (DEU : SPD < 7 ; ZAF : < 6). Avec un
 * gouvernement neutre, le quota est respecté → false (non-régression).
 */
export function criseCoalition(
  ministres: Record<string, Ministre>,
  paysId: string,
): boolean {
  const regle = regleNominationPour(paysId);
  const coalition = regle?.coalition;
  if (!coalition) return false;
  // Sans ministres (état sans gouvernement) : pas de coalition → pas de
  // crise (non-régression règle d'or 1 : ministres neutres = pas de ministres).
  if (Object.keys(ministres).length === 0) return false;
  const compteParParti: Record<string, number> = {};
  for (const m of Object.values(ministres)) {
    compteParParti[m.parti] = (compteParParti[m.parti] ?? 0) + 1;
  }
  const totalPartenaires = coalition.partenaires.reduce(
    (s, p) => s + (compteParParti[p] ?? 0),
    0,
  );
  return totalPartenaires < coalition.quotaMin;
}

/**
 * Applique les règles constitutionnelles mensuelles sur les ministres
 * (étape 08, point 2) : départ forcé d'un technocrate IND après 7 mois, et
 * crise de coalition (DEU/ZAF). Renvoie le nouvel état des ministres et les
 * messages (causes nommées).
 */
export function appliquerReglesConstitutionnelles(
  ministres: Record<string, Ministre>,
  paysId: string,
  tour: number,
): { ministres: Record<string, Ministre>; messages: string[] } {
  const messages: string[] = [];
  let nouveaux = { ...ministres };
  // IND : un technocrate doit devenir député dans les 6 mois (art. 75(5)) ;
  // au tour tourNomination + 7, il quitte le poste s'il n'est pas élu.
  if (paysId === 'IND') {
    for (const [id, m] of Object.entries(nouveaux)) {
      if (m.role === 'technocrate' && tour >= m.tourNomination + 7) {
        // Le remplaçant est un ministre neutre (même poste, rôle neutre).
        nouveaux[id] = {
          ...m,
          role: 'neutre',
          competence: 5.5,
          loyaute: 5.5,
          tourNomination: tour,
        };
        messages.push(`indis_depart_technocrate:${m.nomComplet}`);
      }
    }
  }
  // Crise de coalition (DEU/ZAF) : stabilité −5, popularité −2, cause nommée.
  if (criseCoalition(nouveaux, paysId)) {
    messages.push('crise_coalition');
  }
  return { ministres: nouveaux, messages };
}

/* ------------------------------------------------------------------ */
/* Application des effets mensuels (§5 Justice, §8 Scandale)          */
/* ------------------------------------------------------------------ */

/** Effet mensuel de la Justice sur la corruption (plan §5), en points. */
export const JUSTICE_CORRUPTION_EFFET = 0.1;

/**
 * Effet de la Justice sur la corruption ce mois-ci (plan §5) : baisse
 * lente si compétence ≥ 7 et corruption du ministre ≤ 3. Avec un ministre
 * neutre (compétence 5,5) : aucun effet (non-régression règle d'or 1).
 */
export function effetJusticeCorruption(competence: number, corruption: number): number {
  if (competence >= 7 && corruption <= 3) {
    return -JUSTICE_CORRUPTION_EFFET;
  }
  return 0;
}

/** Effet de popularité d'un scandale (§8), en points. Appliqué par l'événement
 *  `scandale_ministre` (les choix ont leurs propres effets de popularité). */
export const SCANDALE_POPULARITE_EFFET = -1;

/** Effet mensuel de l'Environnement (§5, point 5), par point de compétence. */
export const ENVIRONNEMENT_EFFET_COMPETENCE = 0.01;

/**
 * Applique les effets mensuels des ministres sur les statistiques, via le
 * registre des causes (plan §1.3 : chaque effet est une cause nommée).
 *
 * - Justice : baisse lente de la corruption (§5). Avec un ministre neutre :
 *   aucun effet (non-régression).
 * - Environnement (§5, point 5) : chaque mois `environnement + (compétence
 *   − 5,5) × 0,01`, cause nommée `ministre_environnement`. Neutre → 0.
 * - Scandale (§8, point 4) : chaque ministre a une chance de scandale. Le
 *   nom du ministre est collecté (l'événement `scandale_ministre` forcé
 *   est injecté par le moteur, avec le nom dans le texte). Aucune baisse de
 *   popularité directe : les effets viennent des choix de l'événement.
 * - Vérité sort (§7, point 3) : chaque mois, chance `veriteSort` par ministre
 *   embellisseur → le vrai chiffre est révélé (`chiffresReveles`) et un
 *   événement « Chiffres truqués » est injecté (popularité −2).
 *
 * Les scandales et la vérité ne se déclenchent que si les événements sont
 * activés (`evenementsActifs`) : avec les événements désactivés (audit
 * non-régression), rien ne se déclenche → l'audit est identique à la fin
 * de l'étape 07 (règle d'or 1).
 *
 * Modification de `stats` (copie préparée par le moteur) et du registre.
 * Renvoie les ministres touchés par un scandale et par la vérité sortie.
 */
export function appliquerEffetsMinistres(
  stats: Statistiques,
  ministres: Record<string, Ministre>,
  gen: GenerateurNombre,
  libertePresse: number,
  registre: RegistreCauses,
  evenementsActifs = true,
): { scandales: string[]; chiffresTruques: string[] } {
  const scandales: string[] = [];
  const chiffresTruques: string[] = [];

  // 1. Justice : baisse lente de la corruption (§5). Cause nommée.
  const justice = ministres['justice'];
  if (justice) {
    const delta = effetJusticeCorruption(justice.competence, justice.corruption);
    if (delta !== 0) {
      const avant = stats.corruption;
      stats.corruption = borne(stats.corruption + delta, 0, 100);
      registre.ajouter('corruption', 'justice_corruption', stats.corruption - avant);
    }
  }

  // 2. Environnement (§5, point 5) : chaque mois + (compétence − 5,5) × 0,01.
  const environnement = ministres['environnement'];
  if (environnement) {
    const deltaEnv = (environnement.competence - 5.5) * ENVIRONNEMENT_EFFET_COMPETENCE;
    if (deltaEnv !== 0) {
      const avant = stats.environnement;
      stats.environnement = borne(stats.environnement + deltaEnv, 5, 95);
      registre.ajouter('environnement', 'ministre_environnement', stats.environnement - avant);
    }
  }

  // 3. Scandales (§8, point 4) et vérité sort (§7, point 3) : seulement si
  // les événements sont activés. RÈGLE D'OR 1 : un ministre NEUTRE (gouvernement
  // de départ, rôle 'neutre') ne produit AUCUN effet — pas de scandale, pas
  // de vérité sort. Seuls les ministres nommés par le joueur (fidèle,
  // technocrate, allié) peuvent déclencher ces événements.
  if (!evenementsActifs) return { scandales, chiffresTruques };
  for (const ministre of Object.values(ministres)) {
    // Scandales (§8, point 3a) : TOUS les ministres, y compris NEUTRES.
    // La règle d'or 1 (audit) ne concerne que les événements DÉSACTIVÉS ;
    // avec les événements actifs, un ministre neutre peut faire scandale.
    if (scandaleCeMois(gen, ministre.corruption, libertePresse)) {
      scandales.push(ministre.nomComplet);
    }
    // Vérité sort (§7) : seulement pour un ministre embellisseur
    // (loyauté ≤ 5). Un ministre neutre (loyauté 5,5) ne déclenche rien.
    if (ministre.loyaute <= 5 && veriteSort(gen, libertePresse)) {
      // Étape 08, point 6 : le vrai chiffre est révélé (`chiffresReveles`).
      // On ne modifie PAS l'objet ministre de l'état d'avant (règle « ne pas
      // modifier l'état d'avant ») : on collecte le nom, et le moteur applique
      // `ministresApres[id] = { ...m, chiffresReveles: true }` sur la copie.
      chiffresTruques.push(ministre.nomComplet);
    }
  }
  return { scandales, chiffresTruques };
}
