/** Compte Flouze indépendant d'une partie; fonctions pures, sans persistance. */
export type SourceGainFlouze = 'connexion' | 'missions' | 'gouverner' | 'mini_jeux' | 'roue' | 'publicite' | 'succes' | 'defi_semaine' | 'fin_mandat';
export type SourcePlafonneeFlouze = 'connexion' | 'missions' | 'gouverner' | 'mini_jeux' | 'roue' | 'publicite';
export type ArticleBoutique = 'capital_10' | 'capital_25' | 'tour_roue' | 'rapport_secret';
export interface EntreeFlouze { raison: string; source: SourceGainFlouze | 'reserve' | 'achat'; montant: number; horodatageMs: number }
export interface CompteFlouze {
  solde: number;
  reserve: number;
  horodatageMs: number;
  jourLocal: string;
  gagneAujourdHui: number;
  gainsParSource: Partial<Record<SourcePlafonneeFlouze, number>>;
  verseReserveAujourdHui: number;
  perduAujourdHui: number;
  perteCumulee: number;
  achatsAujourdHui: Partial<Record<ArticleBoutique, number>>;
  connexionReclameeAujourdHui: boolean;
  niveauxAgents: Record<string, number>;
  entrees: EntreeFlouze[];
}
export interface ResultatGainFlouze { compte: CompteFlouze; accordeDirect: number; verseReserve: number; perdu: number }
export interface ResultatAchat { ok: boolean; raison?: 'flouze_insuffisant' | 'niveau_maximum' | 'agent_non_debloque' | 'limite_journaliere'; compte: CompteFlouze; prix: number }
export interface MissionDuJour { id: string; faite: boolean }
export interface EtatMissionsDuJour { missions: MissionDuJour[]; bonusTroisMissionsReclame: boolean }
export interface ResultatMissionDuJour { etat: EtatMissionsDuJour; compte: CompteFlouze; gains: ResultatGainFlouze[] }

export const REGLAGES_FLOUZE = {
  plafondJournalier: 400, // réglage de jeu, validé simulation_decisions 16/12/2026; plafond non confirmé par le propriétaire
  plafondParSource: { connexion: 100, missions: 130, gouverner: 120, mini_jeux: 75, roue: 10, publicite: 100 },
  plafondVersementReserve: 120,
  reserveSources: ['succes', 'defi_semaine', 'fin_mandat'] as const,
  serieConnexion: [20, 25, 30, 35, 40, 45, 100],
  missionDuJour: { nombreTire: 3, nombreDisponibles: 9, recompenseParMission: 30, bonusTroisMissions: 40 },
  defiSemaine: 200,
  multiplicateurDifficulte: { decouverte: 1, realiste: 1.25, impitoyable: 1.5 },
  coutsNiveauAgent: { 2: 130, 3: 260, 4: 390, 5: 520 },
  niveauAgentMaximum: 5,
  boutique: {
    capital_10: { prix: 60, limite: 3, capital: 10 },
    capital_25: { prix: 130, limite: 1, capital: 25 },
    tour_roue: { prix: 30, limite: 3 },
    rapport_secret: { prix: 80, limite: 1 },
  },
} as const; // réglage de jeu, validé simulation_decisions 16/12/2026

function jourJeuLocal(horodatageMs: number): string {
  const date = new Date(horodatageMs);
  if (date.getHours() < 6) date.setDate(date.getDate() - 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
function compterParJour(compte: CompteFlouze, horodatageMs: number): CompteFlouze {
  const jourLocal = jourJeuLocal(horodatageMs);
  if (jourLocal === compte.jourLocal) return { ...compte, horodatageMs };
  return { ...compte, horodatageMs, jourLocal, gagneAujourdHui: 0, gainsParSource: {}, verseReserveAujourdHui: 0, perduAujourdHui: 0, achatsAujourdHui: {}, connexionReclameeAujourdHui: false };
}
function ajouterEntree(compte: CompteFlouze, entree: EntreeFlouze): EntreeFlouze[] {
  return [...compte.entrees, entree].slice(-100);
}

export function creerCompteFlouze(soldeInitial: number, horodatageMs: number, niveauxAgents: Record<string, number> = {}): CompteFlouze {
  return { solde: Math.max(0, soldeInitial), reserve: 0, horodatageMs, jourLocal: jourJeuLocal(horodatageMs), gagneAujourdHui: 0, gainsParSource: {}, verseReserveAujourdHui: 0, perduAujourdHui: 0, perteCumulee: 0, achatsAujourdHui: {}, connexionReclameeAujourdHui: false, niveauxAgents: { ...niveauxAgents }, entrees: [] };
}

/** Applique les plafonds source + journalier; les sources de réserve y déposent d'abord. */
export function gagnerFlouze(etat: CompteFlouze, source: SourceGainFlouze, montant: number, raison: string): ResultatGainFlouze {
  if (!Number.isFinite(montant) || montant < 0) throw new RangeError('Le gain de Flouze doit être un nombre positif ou nul.');
  let compte = compterParJour(etat, etat.horodatageMs);
  const entier = Math.floor(montant);
  const estReserve = (REGLAGES_FLOUZE.reserveSources as readonly string[]).includes(source);
  let accordeDirect = 0;
  let perdu = 0;
  if (estReserve) {
    compte = { ...compte, reserve: compte.reserve + entier, entrees: ajouterEntree(compte, { raison, source, montant: entier, horodatageMs: compte.horodatageMs }) };
  } else {
    const sourceActuelle = compte.gainsParSource[source as SourcePlafonneeFlouze] ?? 0;
    const restantSource = Math.max(0, REGLAGES_FLOUZE.plafondParSource[source as SourcePlafonneeFlouze] - sourceActuelle);
    const restantJour = Math.max(0, REGLAGES_FLOUZE.plafondJournalier - compte.gagneAujourdHui);
    accordeDirect = Math.min(entier, restantSource, restantJour);
    perdu = entier - accordeDirect;
    compte = {
      ...compte,
      solde: compte.solde + accordeDirect,
      gagneAujourdHui: compte.gagneAujourdHui + accordeDirect,
      gainsParSource: { ...compte.gainsParSource, [source]: sourceActuelle + accordeDirect },
      perduAujourdHui: compte.perduAujourdHui + perdu,
      perteCumulee: compte.perteCumulee + perdu,
      entrees: ajouterEntree(compte, { raison, source, montant: accordeDirect, horodatageMs: compte.horodatageMs }),
    };
  }
  const placeJournalier = Math.max(0, REGLAGES_FLOUZE.plafondJournalier - compte.gagneAujourdHui);
  const placeReserve = Math.max(0, REGLAGES_FLOUZE.plafondVersementReserve - compte.verseReserveAujourdHui);
  const verseReserve = Math.min(compte.reserve, placeJournalier, placeReserve);
  if (verseReserve > 0) {
    compte = { ...compte, solde: compte.solde + verseReserve, reserve: compte.reserve - verseReserve, gagneAujourdHui: compte.gagneAujourdHui + verseReserve, verseReserveAujourdHui: compte.verseReserveAujourdHui + verseReserve, entrees: ajouterEntree(compte, { raison: 'Versement quotidien depuis la réserve', source: 'reserve', montant: verseReserve, horodatageMs: compte.horodatageMs }) };
  }
  return { compte, accordeDirect, verseReserve, perdu };
}

/** Actualise la journée de jeu (le changement intervient à 06:00 heure locale). */
export function actualiserJourFlouze(etat: CompteFlouze, horodatageMs: number): CompteFlouze {
  return compterParJour(etat, horodatageMs);
}

export function recompenseConnexion(joursConsecutifs: number): number {
  const index = ((Math.max(1, Math.floor(joursConsecutifs)) - 1) % REGLAGES_FLOUZE.serieConnexion.length);
  return REGLAGES_FLOUZE.serieConnexion[index];
}
export function recompenseGouverner(base: number, difficulte: keyof typeof REGLAGES_FLOUZE.multiplicateurDifficulte): number {
  return Math.floor(base * REGLAGES_FLOUZE.multiplicateurDifficulte[difficulte]);
}

/** Tire trois identifiants distincts avec le générateur fourni par l'appelant. */
export function tirerMissionsDuJour(entierAleatoire: (min: number, max: number) => number): string[] {
  const ids = Array.from({ length: REGLAGES_FLOUZE.missionDuJour.nombreDisponibles }, (_, i) => `mission_${i + 1}`);
  for (let index = ids.length - 1; index > 0; index--) {
    const tirage = Math.max(0, Math.min(index, entierAleatoire(0, index)));
    [ids[index], ids[tirage]] = [ids[tirage], ids[index]];
  }
  return ids.slice(0, REGLAGES_FLOUZE.missionDuJour.nombreTire);
}

export function creerEtatMissionsDuJour(entierAleatoire: (min: number, max: number) => number): EtatMissionsDuJour {
  return { missions: tirerMissionsDuJour(entierAleatoire).map((id) => ({ id, faite: false })), bonusTroisMissionsReclame: false };
}

/** Valide une mission une seule fois; les 3 réussites donnent 40 F en plus. */
export function validerMissionDuJour(compteInitial: CompteFlouze, etatInitial: EtatMissionsDuJour, missionId: string): ResultatMissionDuJour {
  const mission = etatInitial.missions.find((m) => m.id === missionId);
  if (!mission || mission.faite) return { etat: etatInitial, compte: compteInitial, gains: [] };
  let compte = compteInitial;
  const gains: ResultatGainFlouze[] = [];
  let gain = gagnerFlouze(compte, 'missions', REGLAGES_FLOUZE.missionDuJour.recompenseParMission, `Mission du jour: ${missionId}`);
  compte = gain.compte;
  gains.push(gain);
  const missions = etatInitial.missions.map((m) => m.id === missionId ? { ...m, faite: true } : m);
  const bonusTroisMissionsReclame = etatInitial.bonusTroisMissionsReclame || missions.every((m) => m.faite);
  if (bonusTroisMissionsReclame && !etatInitial.bonusTroisMissionsReclame) {
    gain = gagnerFlouze(compte, 'missions', REGLAGES_FLOUZE.missionDuJour.bonusTroisMissions, 'Bonus des trois missions quotidiennes');
    compte = gain.compte;
    gains.push(gain);
  }
  return { etat: { missions, bonusTroisMissionsReclame }, compte, gains };
}

export function reclamerConnexion(compte: CompteFlouze, joursConsecutifs: number): { ok: boolean; compte: CompteFlouze; gain?: ResultatGainFlouze } {
  if (compte.connexionReclameeAujourdHui) return { ok: false, compte };
  const gain = gagnerFlouze(compte, 'connexion', recompenseConnexion(joursConsecutifs), `Connexion jour ${joursConsecutifs}`);
  return { ok: true, compte: { ...gain.compte, connexionReclameeAujourdHui: true }, gain };
}

export function reclamerDefiSemaine(compte: CompteFlouze): ResultatGainFlouze {
  return gagnerFlouze(compte, 'defi_semaine', REGLAGES_FLOUZE.defiSemaine, 'Défi de la semaine');
}

export function prixAmeliorationAgent(niveauActuel: number): number | null {
  const prochain = niveauActuel + 1;
  return prochain in REGLAGES_FLOUZE.coutsNiveauAgent ? REGLAGES_FLOUZE.coutsNiveauAgent[prochain as 2 | 3 | 4 | 5] : null;
}
export function ameliorerAgentFlouze(etat: CompteFlouze, agentId: string, debloque: boolean): ResultatAchat {
  const niveau = etat.niveauxAgents[agentId] ?? 1;
  const prix = prixAmeliorationAgent(niveau);
  if (!debloque) return { ok: false, raison: 'agent_non_debloque', compte: etat, prix: prix ?? 0 };
  if (niveau >= REGLAGES_FLOUZE.niveauAgentMaximum || prix === null) return { ok: false, raison: 'niveau_maximum', compte: etat, prix: 0 };
  if (etat.solde < prix) return { ok: false, raison: 'flouze_insuffisant', compte: etat, prix };
  return { ok: true, compte: { ...etat, solde: etat.solde - prix, niveauxAgents: { ...etat.niveauxAgents, [agentId]: niveau + 1 } }, prix };
}
export function acheterBoutiqueFlouze(etat: CompteFlouze, article: ArticleBoutique): ResultatAchat & { bonusCapital: number; toursRoue: number; rapportSecret: boolean } {
  const configuration = REGLAGES_FLOUZE.boutique[article];
  const nombre = etat.achatsAujourdHui[article] ?? 0;
  const bonus = { bonusCapital: article === 'capital_10' ? 10 : article === 'capital_25' ? 25 : 0, toursRoue: article === 'tour_roue' ? 1 : 0, rapportSecret: article === 'rapport_secret' };
  if (nombre >= configuration.limite) return { ok: false, raison: 'limite_journaliere', compte: etat, prix: configuration.prix, ...bonus };
  if (etat.solde < configuration.prix) return { ok: false, raison: 'flouze_insuffisant', compte: etat, prix: configuration.prix, ...bonus };
  return { ok: true, compte: { ...etat, solde: etat.solde - configuration.prix, achatsAujourdHui: { ...etat.achatsAujourdHui, [article]: nombre + 1 }, entrees: ajouterEntree(etat, { raison: `Achat boutique: ${article}`, source: 'achat', montant: -configuration.prix, horodatageMs: etat.horodatageMs }) }, prix: configuration.prix, ...bonus };
}
