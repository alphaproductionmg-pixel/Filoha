/** Calendrier réel et paramètres électoraux du plan étape 13 §§3–5. */
export type ModeScrutin =
  | "direct_2_tours"
  | "argentine"
  | "direct_1_tour"
  | "grands_electeurs"
  | "proportionnelle"
  | "majoritaire"
  | "mixte"
  | "parti_unique"
  | "controle"
  | "monarchie";
export interface ElectionCalendrier {
  date: string;
  periodiciteAns: number;
  type: "dirigeant" | "legislative" | "mi_mandat" | "congres_parti";
  investiture?: string;
  mode: ModeScrutin;
}
export interface RegleElection {
  mandatAns: number;
  limiteMandats: "2_a_vie" | "2_consecutifs" | "illimite";
  mode: ModeScrutin;
  seuilAge: number;
  calendrier: ElectionCalendrier[];
}
const r = (
  mandatAns: number,
  limiteMandats: RegleElection["limiteMandats"],
  mode: ModeScrutin,
  seuilAge: number,
  calendrier: ElectionCalendrier[],
): RegleElection => ({ mandatAns, limiteMandats, mode, seuilAge, calendrier });
export const ELECTIONS: Record<string, RegleElection> = {
  MDG: r(5, "2_a_vie", "direct_2_tours", 35, [
    {
      date: "2027-09",
      periodiciteAns: 5,
      type: "dirigeant",
      investiture: "2027-10",
      mode: "direct_2_tours",
    },
  ]),
  FRA: r(5, "2_consecutifs", "direct_2_tours", 18, [
    {
      date: "2027-04",
      periodiciteAns: 5,
      type: "dirigeant",
      investiture: "2027-05",
      mode: "direct_2_tours",
    },
  ]),
  USA: r(4, "2_a_vie", "grands_electeurs", 35, [
    {
      date: "2026-11",
      periodiciteAns: 4,
      type: "mi_mandat",
      mode: "grands_electeurs",
    },
    {
      date: "2028-11",
      periodiciteAns: 4,
      type: "dirigeant",
      investiture: "2029-01",
      mode: "grands_electeurs",
    },
  ]),
  CHN: r(5, "illimite", "parti_unique", 45, [
    {
      date: "2027-10",
      periodiciteAns: 5,
      type: "congres_parti",
      mode: "parti_unique",
    },
    {
      date: "2028-03",
      periodiciteAns: 5,
      type: "dirigeant",
      mode: "parti_unique",
    },
  ]),
  RUS: r(6, "2_a_vie", "controle", 35, [
    {
      date: "2026-09",
      periodiciteAns: 5,
      type: "legislative",
      mode: "proportionnelle",
    },
    {
      date: "2030-03",
      periodiciteAns: 6,
      type: "dirigeant",
      investiture: "2030-05",
      mode: "controle",
    },
  ]),
  BRA: r(4, "2_consecutifs", "direct_2_tours", 35, [
    {
      date: "2026-10",
      periodiciteAns: 4,
      type: "dirigeant",
      investiture: "2027-01-05",
      mode: "direct_2_tours",
    },
  ]),
  NGA: r(4, "2_a_vie", "direct_1_tour", 35, [
    {
      date: "2027-01",
      periodiciteAns: 4,
      type: "dirigeant",
      investiture: "2027-05-29",
      mode: "direct_1_tour",
    },
  ]),
  IND: r(5, "illimite", "majoritaire", 25, [
    {
      date: "2029-04",
      periodiciteAns: 5,
      type: "dirigeant",
      investiture: "2029-05",
      mode: "majoritaire",
    },
  ]),
  DEU: r(4, "illimite", "proportionnelle", 18, [
    {
      date: "2029-02",
      periodiciteAns: 4,
      type: "dirigeant",
      mode: "proportionnelle",
    },
  ]),
  JPN: r(4, "illimite", "mixte", 25, [
    { date: "2028-07", periodiciteAns: 3, type: "legislative", mode: "mixte" },
    { date: "2030-02", periodiciteAns: 4, type: "dirigeant", mode: "mixte" },
  ]),
  ZAF: r(5, "2_a_vie", "proportionnelle", 18, [
    {
      date: "2029-05",
      periodiciteAns: 5,
      type: "dirigeant",
      investiture: "2029-06",
      mode: "proportionnelle",
    },
  ]),
  MAR: r(0, "illimite", "monarchie", 0, [
    {
      date: "2026-09",
      periodiciteAns: 5,
      type: "legislative",
      mode: "proportionnelle",
    },
  ]),
  EGY: r(6, "2_a_vie", "controle", 40, [
    {
      date: "2029-12",
      periodiciteAns: 6,
      type: "dirigeant",
      investiture: "2030-04",
      mode: "controle",
    },
  ]),
  SAU: r(0, "illimite", "monarchie", 0, []),
  ARG: r(4, "2_consecutifs", "argentine", 30, [
    {
      date: "2027-10",
      periodiciteAns: 4,
      type: "dirigeant",
      investiture: "2027-12-10",
      mode: "argentine",
    },
    {
      date: "2029-10",
      periodiciteAns: 4,
      type: "mi_mandat",
      mode: "proportionnelle",
    },
  ]),
};
export const ELECTIONS_PAR_DEFAUT = true;
export const AGE_PAR_DEFAUT = true;
export function calendrierInitial(pays: string): ElectionCalendrier[] {
  return (ELECTIONS[pays]?.calendrier ?? []).map((e) => ({ ...e }));
}
