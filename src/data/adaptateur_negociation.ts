import { CARTES_NEGOCIATION, type DonneesCarteNego, type ExprNego, type StatsNego } from './negociation_cartes';
import type { CarteNegociation, EffetsNegociation } from '../engine/negociation';

const evaluer = (valeur: number | ExprNego, v: number, stats: StatsNego): number =>
  typeof valeur === 'number' ? valeur : valeur(v, stats);

function effetsValeur(effets: Record<string, number | ExprNego> | undefined, v: number, stats: StatsNego): EffetsNegociation {
  return Object.fromEntries(Object.entries(effets ?? {}).map(([cle, expr]) => [cle, evaluer(expr, v, stats)]));
}

/** Adapte les définitions de référence sans toucher à leurs réglages ni à leurs expressions. */
export function adapterCarteNegociation(id: string, donnees: DonneesCarteNego, stats: StatsNego = {}): CarteNegociation {
  const minimum = evaluer(donnees.min, 0, stats);
  const maximum = donnees.max === undefined ? minimum + 20 : evaluer(donnees.max, 0, stats);
  const depart = evaluer(donnees.depart, 0, stats);
  const option = donnees.option;
  const effetsOk = { ...donnees.ok };
  const effetsOkValeur = donnees.okV
    ? (v: number, s: Readonly<Record<string, number>>) => effetsValeur(donnees.okV, v, s)
    : undefined;
  const effetsToujoursValeur = donnees.toujours
    ? (v: number, s: Readonly<Record<string, number>>) => effetsValeur(donnees.toujours, v, s)
    : undefined;
  const differes: Array<{ dansJours: number; effets: EffetsNegociation }> = [];
  if (donnees.diffOk) differes.push({ dansJours: donnees.diffOk[0] * 30, effets: { ...donnees.diffOk[1] } });

  return {
    id,
    type: donnees.type,
    min: minimum,
    max: maximum,
    pas: donnees.pas,
    depart,
    unite: donnees.unite,
    ...(donnees.plancher ? { plancher: (v, s) => donnees.plancher!(v, s) } : {}),
    ...(donnees.echelle !== undefined ? { echelle: donnees.echelle } : {}),
    ...(donnees.succes ? { succes: (v, s) => donnees.succes!(v, s) } : {}),
    ...(donnees.cout ? { cout: (v, s) => donnees.cout!(v, s) } : {}),
    ...(donnees.capCout ? { capCout: (v, s) => donnees.capCout!(v, s) } : {}),
    ...(option ? { effetOptionMinimum: option.effet, effetOptionCout: option.tresor ?? 0, bonusOption: option.bonus ? { ...option.bonus } : undefined } : {}),
    diplo: donnees.diplo,
    effetsOk,
    ...(effetsOkValeur ? { effetsOkValeur } : {}),
    effetsKo: { ...donnees.ko },
    ...(donnees.toujours ? { effetsToujoursValeur } : {}),
    ...(donnees.attente ? { effetsAttente: { ...donnees.attente } } : {}),
    ...(donnees.risque ? { risque: (v, s) => donnees.risque!(v, s) } : {}),
    ...(donnees.risqueEff ? { effetsRisque: { ...donnees.risqueEff } } : {}),
    ...(differes.length ? { effetsDifferes: differes } : {}),
    ...(donnees.diffOkTr ? { effetsDifferesValeur: (v, s) => [{ dansJours: donnees.diffOkTr![0] * 30, effets: { tresor: evaluer(donnees.diffOkTr![1], v, s) } }] } : {}),
    ...(donnees.koTresor !== undefined ? { koTresor: donnees.koTresor } : {}),
    ...(donnees.risqueSuite ? { risqueSuite: donnees.risqueSuite } : {}),
    ...(donnees.koSuite ? { koSuite: [...donnees.koSuite] as [string, number] } : {}),
    etal: donnees.etal,
  };
}

export function toutesCartesNegociation(stats: StatsNego = {}): Record<string, CarteNegociation> {
  return Object.fromEntries(Object.entries(CARTES_NEGOCIATION).map(([id, donnees]) => [id, adapterCarteNegociation(id, donnees, stats)]));
}

export function bornesCarteNegociation(id: string, stats: StatsNego = {}): { min: number; milieu: number; max: number; depart: number; pas: number } {
  const source = CARTES_NEGOCIATION[id];
  if (!source) throw new Error(`Carte de négociation inconnue : ${id}`);
  const carte = adapterCarteNegociation(id, source, stats);
  const pasIndex = Math.round(((carte.max - carte.min) / carte.pas) / 2);
  return {
    min: carte.min,
    milieu: Math.min(carte.max, carte.min + pasIndex * carte.pas),
    max: carte.max,
    depart: carte.depart,
    pas: carte.pas,
  };
}
