/** Migration pure et défensive des sauvegardes (étape 06). */
import { budgetVide } from './budget';
import { VERSION_ETAT } from './constants';
import { initialiserPartie } from './simulation';
import { paysParId } from '../data/countries';
import { creerParlementPays, soutienParlementDepart } from './parlement';
import { profilPaysParId } from '../data/profils';
import { initialiserGroupes } from './groupes';
import { initialiserPiliers } from './piliers';
import { promesseInitiale } from './promesses';
import { rueInitiale } from './rue';
import type { GameState, ModeDepart, RapportMensuel } from './types';

export type RaisonMigration = 'abimee' | 'trop_recente';
export type ResultatMigration =
  | { ok: true; etat: GameState; rapports: RapportMensuel[] }
  | { ok: false; raison: RaisonMigration };

const estObjet = (valeur: unknown): valeur is Record<string, unknown> =>
  typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);

function dateValide(valeur: unknown): boolean {
  if (!estObjet(valeur)) return false;
  return Number.isInteger(valeur.mois) && Number(valeur.mois) >= 1 && Number(valeur.mois) <= 12 &&
    Number.isInteger(valeur.annee) && Number(valeur.annee) >= 1;
}

/** Convertit une sauvegarde vers la version courante. Ne lève jamais d'exception. */
export function migrerEtat(objet: unknown): ResultatMigration {
  try {
    if (!estObjet(objet)) return { ok: false, raison: 'abimee' };
    const source = objet;
    const version = Number(source.version);
    if (!Number.isInteger(version) || version < 1) return { ok: false, raison: 'abimee' };
    if (version > VERSION_ETAT) return { ok: false, raison: 'trop_recente' };

    if (
      !estObjet(source.pays) || typeof source.pays.id !== 'string' || !source.pays.id ||
      !estObjet(source.statistiques) || !Number.isFinite(source.seed) ||
      !Number.isInteger(source.tour) || !dateValide(source.date) ||
      !estObjet(source.president) || typeof source.president.nom !== 'string'
    ) return { ok: false, raison: 'abimee' };

    const pays = paysParId(source.pays.id) ?? source.pays;
    const modeDepart: ModeDepart = source.modeDepart === 'reel_2026' ? 'reel_2026' : 'classique';
    const valeursInitiales = initialiserPartie(pays as unknown as GameState['pays'], modeDepart);
    const statistiques = {
      ...valeursInitiales.statistiques,
      ...source.statistiques,
    } as GameState['statistiques'];
    const reperes = {
      ...valeursInitiales.reperes,
      ...(estObjet(source.reperes) ? source.reperes : {}),
    } as GameState['reperes'];
    const politiqueFiscale = {
      ...valeursInitiales.politiqueFiscale,
      ...(estObjet(source.politiqueFiscale) ? source.politiqueFiscale : {}),
    } as GameState['politiqueFiscale'];
    const paysId = (pays as unknown as { id: string }).id;
    const parlementInitial = creerParlementPays(paysId);
    const budgetSource = estObjet(source.budget) ? source.budget : undefined;
    const budgetReferenceHistorique = budgetSource && estObjet(budgetSource.variationsImpots) && estObjet(budgetSource.variationsPostes)
      ? { variationsImpots: budgetSource.variationsImpots, variationsPostes: budgetSource.variationsPostes }
      : parlementInitial?.budgetReference;
    const budgetReferenceBase = budgetReferenceHistorique ?? parlementInitial?.budgetReference;
    const budgetReferenceSource = estObjet(source.parlement) && estObjet(source.parlement.budgetReference)
      ? source.parlement.budgetReference : undefined;
    const budgetReferenceMigree = budgetReferenceBase ? {
      variationsImpots: { ...budgetReferenceBase.variationsImpots, ...(budgetReferenceSource && estObjet(budgetReferenceSource.variationsImpots) ? budgetReferenceSource.variationsImpots : {}) },
      variationsPostes: { ...budgetReferenceBase.variationsPostes, ...(budgetReferenceSource && estObjet(budgetReferenceSource.variationsPostes) ? budgetReferenceSource.variationsPostes : {}) },
    } : undefined;
    const parlement = estObjet(source.parlement) && parlementInitial
      ? {
          ...parlementInitial,
          ...source.parlement,
          budgetReference: budgetReferenceMigree,
          budgetMoisBloquesConsecutifs: source.parlement.budgetMoisBloquesConsecutifs ?? 0,
          budgetCause: source.parlement.budgetCause ?? null,
          effetsFiscauxLois: source.parlement.effetsFiscauxLois ?? {},
          vetosEnAttente: source.parlement.vetosEnAttente ?? [],
        }
      : version < VERSION_ETAT && parlementInitial
        ? { ...parlementInitial, budgetReference: budgetReferenceMigree ?? parlementInitial.budgetReference }
        : undefined;
    const soutienInitial = version < VERSION_ETAT && !estObjet(source.parlement)
      ? soutienParlementDepart(paysId)
      : undefined;
    if (soutienInitial !== undefined) statistiques.soutienParlement = soutienInitial;

    const profil = profilPaysParId(paysId);
    const loyautePolice = Number.isFinite(source.loyautePolice) ? Number(source.loyautePolice) : version < VERSION_ETAT ? (Number(profil?.indicateurs_realisme.loyaute_police.valeur) || 50) : undefined;
    const groupes = estObjet(source.groupes) ? source.groupes as unknown as GameState['groupes'] : version < VERSION_ETAT ? initialiserGroupes(paysId, statistiques) : undefined;
    const promesses = estObjet(source.promesses) ? source.promesses as unknown as GameState['promesses'] : version < VERSION_ETAT ? promesseInitiale(paysId, Number(source.tour) || 0, profil?.mentalite.confiance_institutions ?? 50) : undefined;
    const rue = estObjet(source.rue) ? source.rue as unknown as GameState['rue'] : version < VERSION_ETAT ? rueInitiale() : undefined;
    const piliers = estObjet(source.piliers) ? source.piliers as unknown as GameState['piliers'] : version < VERSION_ETAT && groupes ? initialiserPiliers({ pays: pays as GameState['pays'], statistiques, loyautePolice: loyautePolice ?? 50 }, groupes as NonNullable<GameState['groupes']>) : undefined;

    // Les valeurs déjà présentes restent intactes ; seuls les champs absents sont ajoutés.
    const etat = {
      ...source,
      version: VERSION_ETAT,
      pays,
      president: source.president,
      date: source.date,
      modeDepart,
      statistiques,
      reperes,
      politiqueFiscale,
      capitalPolitique: source.capitalPolitique ?? 30,
      dernierDiscoursMois: source.dernierDiscoursMois ?? -1,
      budget: source.budget ?? budgetVide(),
      chocsPrix: source.chocsPrix ?? [],
      chocPrixApplique: source.chocPrixApplique ?? 0,
      effetsDifferes: source.effetsDifferes ?? [],
      // Étape 07 : ajout du bloc événements (vide) + moteur activé. Une
      // sauvegarde ancienne n'a pas d'événements : on crée un état vide.
      evenements: estObjet(source.evenements)
        ? source.evenements
        : { enCours: [], historique: [], derniereApparition: {}, drapeaux: [] },
      evenementsActifs: source.evenementsActifs ?? true,
      ...(parlement ? { parlement } : {}),
      ...(groupes ? { groupes } : {}),
      ...(piliers ? { piliers } : {}),
      ...(loyautePolice !== undefined ? { loyautePolice } : {}),
      ...(promesses ? { promesses } : {}),
      ...(rue ? { rue } : {}),
    } as unknown as GameState;

    if (
      !Number.isFinite(etat.capitalPolitique) || !Number.isFinite(etat.dernierDiscoursMois) ||
      !Array.isArray(etat.effetsDifferes) || !Array.isArray(etat.chocsPrix)
    ) return { ok: false, raison: 'abimee' };

    const rapports = Array.isArray(source.rapports)
      ? source.rapports.filter(estObjet).slice(0, 12) as unknown as RapportMensuel[]
      : [];
    return { ok: true, etat, rapports };
  } catch {
    return { ok: false, raison: 'abimee' };
  }
}
