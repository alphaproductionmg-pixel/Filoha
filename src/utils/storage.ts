/** Stockage unique des sauvegardes : navigateur aujourd'hui, Capacitor ensuite. */
import { RAPPORTS_GARDES, TAILLE_MAX_SAUVEGARDE_OCTETS, VERSION_ETAT } from '../engine/constants';
import { migrerEtat } from '../engine/migrations';
import type { GameState, RapportMensuel } from '../engine/types';

export type Emplacement = 'auto' | 'slot1' | 'slot2' | 'slot3';
export const EMPLACEMENTS: readonly Emplacement[] = ['auto', 'slot1', 'slot2', 'slot3'];
export const CLE_SAUVEGARDE_CORROMPUE = 'filoha:sauvegarde:corrompue';

export interface ResumeSauvegarde {
  emplacement: Emplacement;
  paysId: string;
  nomPresident: string;
  dateJeu: { mois: number; annee: number };
  tour: number;
  popularite: number;
  dateReelle: string;
  /** Présent si la clé existe mais ne peut pas être chargée. */
  erreur?: RaisonChargement;
}

export interface SupportStockage {
  lire: (cle: string) => Promise<string | null>;
  ecrire: (cle: string, valeur: string) => Promise<void>;
  effacer: (cle: string) => Promise<void>;
}

export type RaisonChargement = 'vide' | 'abimee' | 'trop_recente';
export type ResultatChargement =
  | { ok: true; etat: GameState; rapports: RapportMensuel[]; resume: ResumeSauvegarde }
  | { ok: false; raison: RaisonChargement };

const PREFIXE = 'filoha:sauvegarde:';

/** true si la valeur est un objet (pas un tableau, pas null). */
function estObjet(valeur: unknown): valeur is Record<string, unknown> {
  return typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);
}

const supportNavigateur: SupportStockage = {
  lire: async (cle) => localStorage.getItem(cle),
  ecrire: async (cle, valeur) => localStorage.setItem(cle, valeur),
  effacer: async (cle) => localStorage.removeItem(cle),
};
let support: SupportStockage = supportNavigateur;
let fileEcritures: Promise<void> = Promise.resolve();

/** Place les écritures dans l'ordre pour qu'une sauvegarde lente ne remplace pas une plus récente. */
function ecrireEnSerie(cle: string, texte: string): Promise<boolean> {
  const supportActuel = support;
  const resultat = fileEcritures
    .then(() => supportActuel.ecrire(cle, texte))
    .then(() => true, () => false);
  fileEcritures = resultat.then(() => undefined);
  return resultat;
}

/** Remplace le support (par exemple Capacitor Preferences) sans changer le jeu. */
export function definirSupport(nouveauSupport: SupportStockage = supportNavigateur): void {
  support = nouveauSupport;
}

export function cleSauvegarde(emplacement: Emplacement): string {
  return `${PREFIXE}${emplacement}`;
}

function octets(texte: string): number {
  return new TextEncoder().encode(texte).length;
}

function creerResume(emplacement: Emplacement, etat: GameState): ResumeSauvegarde {
  return {
    emplacement,
    paysId: etat.pays.id,
    nomPresident: etat.president.nom,
    dateJeu: { mois: etat.date.mois, annee: etat.date.annee },
    tour: etat.tour,
    popularite: Math.round(etat.statistiques.popularite),
    dateReelle: new Date().toISOString(),
  };
}

/** Sérialise immédiatement (avant le premier await), pour éviter une sauvegarde à mi-tour. */
export function sauvegarder(
  emplacement: Emplacement,
  etat: GameState,
  rapports: RapportMensuel[] = [],
): Promise<boolean> {
  let texte: string;
  try {
    const resume = creerResume(emplacement, etat);
    // JSON.stringify est volontairement synchrone, avant tout accès asynchrone au support.
    texte = JSON.stringify({
      format: 'filoha-sauvegarde',
      version: VERSION_ETAT,
      resume,
      etat: { ...etat, version: VERSION_ETAT },
      rapports: rapports.slice(0, RAPPORTS_GARDES),
    });
    if (octets(texte) > TAILLE_MAX_SAUVEGARDE_OCTETS) return Promise.resolve(false);
  } catch {
    return Promise.resolve(false);
  }
  return ecrireEnSerie(cleSauvegarde(emplacement), texte);
}

function estResume(valeur: unknown): valeur is ResumeSauvegarde {
  if (typeof valeur !== 'object' || valeur === null) return false;
  const resume = valeur as Partial<ResumeSauvegarde>;
  return typeof resume.paysId === 'string' && typeof resume.nomPresident === 'string' &&
    typeof resume.tour === 'number' && typeof resume.dateReelle === 'string' &&
    typeof resume.dateJeu === 'object' && resume.dateJeu !== null &&
    Number.isInteger(resume.dateJeu.mois) && Number.isInteger(resume.dateJeu.annee);
}

async function parserSauvegarde(texte: string, emplacement: Emplacement): Promise<ResultatChargement> {
  try {
    const fichier: unknown = JSON.parse(texte);
    if (typeof fichier !== 'object' || fichier === null || Array.isArray(fichier)) {
      return { ok: false, raison: 'abimee' };
    }
    const contenu = fichier as Record<string, unknown>;
    if (contenu.format !== 'filoha-sauvegarde') return { ok: false, raison: 'abimee' };
    if (typeof contenu.version === 'number' && contenu.version > VERSION_ETAT) {
      return { ok: false, raison: 'trop_recente' };
    }
    const migration = migrerEtat(contenu.etat);
    if (!migration.ok) return { ok: false, raison: migration.raison };
    const resume = estResume(contenu.resume) ? contenu.resume : creerResume(emplacement, migration.etat);
    // Correction étape 08 : ignore chaque élément de « rapports » qui n'est
    // pas un objet (une sauvegarde abîmée peut contenir des valeurs invalides).
    const rapports = Array.isArray(contenu.rapports)
      ? contenu.rapports.filter(estObjet).slice(0, RAPPORTS_GARDES) as unknown as RapportMensuel[]
      : migration.rapports.slice(0, RAPPORTS_GARDES);
    return { ok: true, etat: migration.etat, rapports, resume: { ...resume, emplacement } };
  } catch {
    return { ok: false, raison: 'abimee' };
  }
}

/** Charge un emplacement ; une sauvegarde abîmée est copiée sans toucher à l'original. */
export async function charger(emplacement: Emplacement): Promise<ResultatChargement> {
  let texte: string | null;
  try {
    await fileEcritures;
    texte = await support.lire(cleSauvegarde(emplacement));
  } catch {
    return { ok: false, raison: 'abimee' };
  }
  if (texte === null) return { ok: false, raison: 'vide' };
  const resultat = await parserSauvegarde(texte, emplacement);
  if (!resultat.ok && resultat.raison === 'abimee') {
    try {
      await support.ecrire(CLE_SAUVEGARDE_CORROMPUE, texte);
    } catch {
      // La copie de diagnostic est facultative si le support refuse l'écriture.
    }
  }
  return resultat;
}

/** Valide un fichier importé sans le stocker ni lancer d'exception. */
export async function lireFichierSauvegarde(texte: string): Promise<ResultatChargement> {
  return parserSauvegarde(texte, 'auto');
}

export async function listerSauvegardes(): Promise<ResumeSauvegarde[]> {
  const resumes: ResumeSauvegarde[] = [];
  for (const emplacement of EMPLACEMENTS) {
    const resultat = await charger(emplacement);
    if (resultat.ok) {
      resumes.push(resultat.resume);
      continue;
    }
    if (resultat.raison === 'vide') continue;
    let resumeBrut: unknown;
    try {
      const texte = await exporterSauvegarde(emplacement);
      if (texte) {
        const fichier: unknown = JSON.parse(texte);
        if (typeof fichier === 'object' && fichier !== null) {
          resumeBrut = (fichier as Record<string, unknown>).resume;
        }
      }
    } catch {
      // Le fichier existe, mais son résumé aussi peut être corrompu.
    }
    const resume = estResume(resumeBrut)
      ? resumeBrut
      : {
          emplacement,
          paysId: '',
          nomPresident: '',
          dateJeu: { mois: 1, annee: 2026 },
          tour: 0,
          popularite: 0,
          dateReelle: '',
        };
    resumes.push({ ...resume, emplacement, erreur: resultat.raison });
  }
  return resumes;
}

export async function supprimer(emplacement: Emplacement): Promise<void> {
  try {
    await fileEcritures;
    await support.effacer(cleSauvegarde(emplacement));
  } catch {
    // Suppression best-effort : le composant peut rester ouvert sans plantage.
  }
}

export async function possedeSauvegarde(): Promise<boolean> {
  try {
    await fileEcritures;
    return (await support.lire(cleSauvegarde('auto'))) !== null;
  } catch {
    return false;
  }
}

export async function exporterSauvegarde(emplacement: Emplacement): Promise<string | null> {
  try {
    await fileEcritures;
    return await support.lire(cleSauvegarde(emplacement));
  } catch {
    return null;
  }
}
