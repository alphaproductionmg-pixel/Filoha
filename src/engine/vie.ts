/** Âge et mortalité OMS, plan étape 13 §§7–8. */
import { TABLES_VIE, TRANCHES_AGE } from "../data/tables_vie";
import { ELECTIONS } from "../data/elections";
import { creerGenerateur, melangerSeed, type GenerateurNombre } from "./random";
export const AGE_MAXIMAL = 100;
export function ageInitial(pays: string, age?: number): number {
  if (pays === "MAR") return 62;
  if (pays === "SAU") return 90;
  return age ?? 50;
}
export function ageMinimum(pays: string): number {
  return ELECTIONS[pays]?.seuilAge ?? 18;
}
export function ageValide(pays: string, age: number): boolean {
  return Number.isFinite(age) && age >= ageMinimum(pays) && age < AGE_MAXIMAL;
}
function trancheIndex(age: number): number {
  const cible = Math.max(30, Math.min(85, age));
  let index = 0;
  for (let i = 0; i < TRANCHES_AGE.length; i++) {
    if (TRANCHES_AGE[i] <= cible) index = i;
  }
  return index;
}
/** Probabilité exacte par mois : 1−(1−nqx)^(1/60), ou règle 85+ du §8. */
export function risqueMortMensuel(pays: string, age: number): number {
  const table = TABLES_VIE[pays];
  if (!table) return 0;
  const i = trancheIndex(age);
  if (age >= 85) return 1 / (12 * table.ex[11]);
  return 1 - Math.pow(1 - table.nqx[i], 1 / 60);
}
/** Âge + espérance de vie restante interpolée entre tranches (plan §8). */
export function finNaturelleAffichee(pays: string, age: number): number {
  const table = TABLES_VIE[pays];
  if (!table) return age;
  const x = Math.max(30, Math.min(85, age));
  const i = trancheIndex(x);
  const next = Math.min(i + 1, 11);
  const fraction =
    (x - TRANCHES_AGE[i]) / (TRANCHES_AGE[next] - TRANCHES_AGE[i] || 1);
  const ex = table.ex[i] + (table.ex[next] - table.ex[i]) * fraction;
  return age + ex;
}
export function tirageMort(
  seed: number,
  tour: number,
  pays: string,
  age: number,
  gen?: GenerateurNombre,
  multiplicateur = 1,
): boolean {
  const random = gen ?? creerGenerateur(melangerSeed(seed, "vie") + tour);
  return random.probabilite(Math.min(1, risqueMortMensuel(pays, age) * multiplicateur));
}
