/** Création reproductible des députés nominatifs avec le flux isolé `deputes`. */
import { donneesNomsPour } from '../data/noms';
import { PARLEMENTS_DEPART } from '../data/parlements';
import { DISCIPLINE_VOTE } from './parlement';
import { creerGenerateur, melangerSeed } from './random';
import type { GameState } from './types';
import type { CampDepute, DeputePolitique } from './politique_types';

const REGIONS_MDG = [
  'Analamanga', 'Vakinankaratra', 'Itasy', 'Bongolava', 'Haute Matsiatra', "Amoron'i Mania",
  'Vatovavy', 'Fitovinany', 'Ihorombe', 'Atsimo-Atsinanana', 'Atsinanana', 'Analanjirofo',
  'Alaotra-Mangoro', 'Boeny', 'Sofia', 'Betsiboka', 'Melaky', 'Atsimo-Andrefana', 'Androy',
  'Anosy', 'Menabe', 'Diana', 'Sava',
] as const;
const BONS_CAMP: Record<CampDepute, number> = {
  fidèle: 10, frondeur: -25, proche_gouvernement: 10, proche_opposition: -20,
  opposant: 0, ouvert: 20,
};
const borner = (n: number): number => Math.max(0, Math.min(100, n));

export function creerDeputes(etat: Pick<GameState, 'seed' | 'pays'>): DeputePolitique[] {
  const paysId = etat.pays.id;
  if (paysId === 'CHN' || paysId === 'SAU') return [];
  const parlement = PARLEMENTS_DEPART[paysId];
  if (!parlement) return [];
  const donnees = donneesNomsPour(paysId);
  const rng = creerGenerateur(melangerSeed(etat.seed, 'deputes'));
  const regions = paysId === 'MDG' ? REGIONS_MDG : undefined;
  const deputes: DeputePolitique[] = [];
  const discipline = DISCIPLINE_VOTE[paysId] ?? 0.85;
  const hasardNormal = (): number => (rng.nombre() + rng.nombre() + rng.nombre() - 1.5) * 2;
  for (const parti of parlement.chambres[0].partis) {
    for (let siege = 0; siege < parti.sieges; siege++) {
      const genre: 'f' | 'h' = rng.probabilite(0.25) ? 'f' : 'h';
      const prenoms = genre === 'f' ? donnees.prenomsFemmes : donnees.prenomsHommes;
      const prenom = prenoms[rng.entier(0, prenoms.length - 1)];
      const noms = donnees.noms ?? [];
      const nom = noms.length ? noms[rng.entier(0, noms.length - 1)] : `Depute ${siege + 1}`;
      const ecart = hasardNormal() * 12;
      const campDeParti = parti.camp;
      let vraiCamp: CampDepute;
      if (campDeParti === 'gouvernement') vraiCamp = rng.probabilite((1 - discipline) * 0.4) ? 'frondeur' : 'fidèle';
      else if (campDeParti === 'allie') vraiCamp = rng.probabilite(Math.min(1, (1 - discipline) * 1.33)) ? 'proche_opposition' : 'proche_gouvernement';
      else if (campDeParti === 'opposition_radicale') vraiCamp = rng.probabilite((1 - discipline) * 0.2) ? 'ouvert' : 'opposant';
      else vraiCamp = rng.probabilite((1 - discipline) * 0.5) ? 'ouvert' : 'opposant';
      const id = `${parti.id}-${siege + 1}`;
      deputes.push({
        id, prenom, nom, genre, parti: parti.id,
        region: regions ? regions[rng.entier(0, regions.length - 1)] : `Circonscription ${siege + 1}`,
        ecart, vraiCamp, intention: borner(50 + BONS_CAMP[vraiCamp] + ecart),
        corruptible: rng.entier(0, 100), peureux: rng.entier(0, 100), ambitieux: rng.entier(0, 100),
        dossier: rng.probabilite(0.2), connu: false, bonus: 0, force: null, poste: false,
      });
    }
  }
  return deputes;
}

export function bonusDuVraiCamp(camp: CampDepute): number {
  return BONS_CAMP[camp];
}
export function intentionVoteReelle(depute: DeputePolitique, soutienParti: number): number {
  return borner(soutienParti + bonusDuVraiCamp(depute.vraiCamp) + depute.ecart + depute.bonus);
}
export function intentionVoteEstimee(soutienParti: number): number {
  return borner(soutienParti);
}
