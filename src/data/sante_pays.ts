/** Données médicales nationales reprises à l'identique du plan 13B §3. */
export interface DonneesSantePays {
  tabagismeHommes: number;
  medecinsPourMille: number;
  depensesSantePib: number;
}
export const SANTE_PAYS: Record<string, DonneesSantePays> = {
  MDG: { tabagismeHommes: 41.8, medecinsPourMille: 0.2, depensesSantePib: 3.4 },
  FRA: { tabagismeHommes: 35.9, medecinsPourMille: 3.3, depensesSantePib: 11.5 },
  USA: { tabagismeHommes: 20.0, medecinsPourMille: 3.7, depensesSantePib: 16.7 },
  CHN: { tabagismeHommes: 44.2, medecinsPourMille: 3.1, depensesSantePib: 5.9 },
  RUS: { tabagismeHommes: 35.4, medecinsPourMille: 5.1, depensesSantePib: 7.0 },
  BRA: { tabagismeHommes: 15.4, medecinsPourMille: 2.4, depensesSantePib: 9.7 },
  NGA: { tabagismeHommes: 5.8, medecinsPourMille: 0.4, depensesSantePib: 4.2 },
  IND: { tabagismeHommes: 35.6, medecinsPourMille: 0.7, depensesSantePib: 3.3 },
  DEU: { tabagismeHommes: 24.3, medecinsPourMille: 4.5, depensesSantePib: 12.3 },
  JPN: { tabagismeHommes: 26.2, medecinsPourMille: 2.6, depensesSantePib: 10.7 },
  ZAF: { tabagismeHommes: 39.0, medecinsPourMille: 0.8, depensesSantePib: 8.9 },
  MAR: { tabagismeHommes: 23.8, medecinsPourMille: 0.7, depensesSantePib: 6.1 },
  EGY: { tabagismeHommes: 49.6, medecinsPourMille: 0.7, depensesSantePib: 4.9 },
  SAU: { tabagismeHommes: 25.8, medecinsPourMille: 3.4, depensesSantePib: 5.7 },
  ARG: { tabagismeHommes: 27.1, medecinsPourMille: 5.1, depensesSantePib: 10.3 },
};
export const donneesSantePays = (id: string): DonneesSantePays => SANTE_PAYS[id] ?? { tabagismeHommes: 0, medecinsPourMille: 0, depensesSantePib: 0 };
