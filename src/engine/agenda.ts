import type { EtatSanteDirigeant, RythmeVie } from "./sante";
import type { ChangementStat, GameState } from "./types";
import { profilPaysParId } from "../data/profils";
const RYTHMES: Record<Exclude<RythmeVie, "personnalise">, { travail: number; repos: number; sport: number; famille: number }> = {
  equilibre: { travail: 6, repos: 2, sport: 1, famille: 1 },
  bourreau: { travail: 8, repos: 1, sport: 0, famille: 1 },
  crise: { travail: 9, repos: 1, sport: 0, famille: 0 },
  ressourcement: { travail: 5, repos: 3, sport: 1, famille: 1 },
};
export function criseGravePour(etat: GameState): boolean {
  return etat.statistiques.tensions >= 70 || (etat.evenements?.enCours ?? []).some((e) => /guerre|emeute|émeute|catastrophe|coup|revolution|révolution/i.test(String(e.id)));
}
export function heuresAgenda(etat: GameState & Partial<EtatSanteDirigeant>) {
  if (etat.rythme !== "personnalise") return RYTHMES[etat.rythme ?? "equilibre"];
  return { travail: etat.travailPersonnalise ?? 6, repos: etat.reposPersonnalise ?? 2, sport: etat.sportPersonnalise ?? 1, famille: etat.familleHeures ?? 1 };
}
export function rythmeAutorise(rythme: RythmeVie, criseGrave: boolean): boolean { return !(rythme === "ressourcement" && criseGrave); }
export function definirRythme<T extends GameState & Partial<EtatSanteDirigeant>>(etat: T, rythme: RythmeVie, criseGrave = false): T {
  if (!rythmeAutorise(rythme, criseGrave)) return etat;
  return { ...etat, rythme };
}
/** Effets permanents du rythme; tous les changements conservent une cause nommée. */
export function appliquerAgenda<T extends GameState & Partial<EtatSanteDirigeant>>(etat: T, criseGrave = false): { etat: T; changements: ChangementStat[] } {
  if (!etat.vieDetailleeActive) return { etat, changements: [] };
  const heures = heuresAgenda(etat);
  const minTravail = criseGrave ? 7 : 5;
  const capitalAvant = etat.capitalPolitique;
  const popAvant = etat.statistiques.popularite;
  const stressAvant = etat.stress ?? 30;
  const santeAvant = etat.santeDirigeant ?? 95;
  let stress = stressAvant, sante = santeAvant, capital = capitalAvant, popularite = popAvant;
  if (etat.rythme === "bourreau") { capital += 1; stress += 3; }
  if (etat.rythme === "crise") { capital += 2; stress += 5; }
  if (etat.rythme === "ressourcement") { stress -= 4; sante += 0.5; }
  if (heures.travail < minTravail) popularite -= 2;
  if (heures.sport >= 1 && etat.habitudes?.sportRegulier) sante += 0.2;
  if (etat.famille?.soutenue) stress -= 1;
  const vacances = etat.vacancesEnCours;
  if ((vacances?.moisRestants ?? 0) > 0 && vacances) {
    popularite -= criseGrave ? 8 : 0;
    const pauvrete = Number(profilPaysParId(etat.pays.id)?.indicateurs_realisme.pauvreté.valeur ?? 0);
    if ((vacances.lieu === "luxueuse" || vacances.lieu === "etranger") && pauvrete > 30) popularite -= 3;
    stress -= vacances.type === "longues" ? 25 : 10;
    if (vacances.type === "longues") sante += 2;
  }
  const stats = { ...etat.statistiques, popularite: Math.max(0, Math.min(100, popularite)) };
  const changements: ChangementStat[] = [];
  const nomRythme = etat.rythme === "crise" ? "Mode crise" : etat.rythme === "bourreau" ? "Bourreau de travail" : etat.rythme === "ressourcement" ? "Ressourcement" : etat.rythme === "equilibre" ? "Équilibré" : "Personnalisé";
  const ajouter = (cle: string, ancien: number, nouveau: number, cause: string) => {
    if (ancien === nouveau) return;
    changements.push({ cle, ancien, nouveau, delta: nouveau - ancien, causes: [{ statistique: cle, cause, valeur: nouveau - ancien }] });
  };
  ajouter("popularite", popAvant, stats.popularite, heures.travail < minTravail ? "Président absent" : criseGrave && vacances ? "Vacances pendant une crise" : `Rythme ${nomRythme}`);
  ajouter("capitalPolitique", capitalAvant, Math.min(100, capital), `Rythme ${nomRythme}`);
  ajouter("stress", stressAvant, stress, `Rythme ${nomRythme}`);
  ajouter("santeDirigeant", santeAvant, Math.max(0, Math.min(100, sante)), `Rythme ${nomRythme}`);
  const champVacances = vacances ? { vacancesEnCours: { ...vacances, moisRestants: Math.max(0, vacances.moisRestants - 1) } } : {};
  return { etat: { ...etat, statistiques: stats, capitalPolitique: Math.min(100, capital), stress: Math.max(0, Math.min(100, stress)), santeDirigeant: Math.max(0, Math.min(100, sante)),  ...champVacances } as T, changements };
}
