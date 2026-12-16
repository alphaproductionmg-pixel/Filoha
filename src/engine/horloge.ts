/** Horloge civile de la couche politique 09C, indépendante des tours mensuels. */
export interface Horloge {
  jour: number;
  heure: number;
}
export interface EcheanceHorloge {
  tour: number;
  jour: number;
}
export interface ResultatAvancementHorloge {
  horloge: Horloge;
  joursEcoules: number;
  toursEcoules: number;
}
export interface DateCalendrier {
  jour: number;
  mois: number;
  annee: number;
}

export const HORLOGE_DEPART: Horloge = { jour: 1, heure: 8 };

/** Ajoute un nombre entier d'heures et rend explicites les passages de mois. */
export function avancerHorloge(horloge: Horloge = HORLOGE_DEPART, heures = 1): ResultatAvancementHorloge {
  if (!Number.isInteger(heures) || heures < 0) throw new RangeError('Le nombre d’heures doit être un entier positif ou nul.');
  if (!Number.isInteger(horloge.jour) || horloge.jour < 1 || horloge.jour > 30 || !Number.isInteger(horloge.heure) || horloge.heure < 0 || horloge.heure > 23) throw new RangeError('Horloge hors limites (jour 1–30, heure 0–23).');
  const avant = (horloge.jour - 1) * 24 + horloge.heure;
  let total = avant + heures;
  const toursEcoules = Math.floor(total / (30 * 24));
  total %= 30 * 24;
  const jour = Math.floor(total / 24) + 1;
  const joursEcoules = toursEcoules * 30 + Math.floor(total / 24) - Math.floor(avant / 24);
  return { horloge: { jour, heure: total % 24 }, joursEcoules, toursEcoules }; 
}

/** Jour de la semaine à partir d'une date de calendrier réelle. */
export function jourDeLaSemaine(date: DateCalendrier): number {
  const valeur = new Date(Date.UTC(date.annee, date.mois - 1, date.jour));
  return valeur.getUTCDay(); // 0 dimanche ... 6 samedi
}

export function nomJourDeLaSemaine(date: DateCalendrier, langue: 'fr' | 'en' = 'fr'): string {
  const index = jourDeLaSemaine(date);
  const fr = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const en = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return (langue === 'fr' ? fr : en)[index];
}

/** Une échéance est atteinte au tour cible, au jour cible ou après. */
export function echeanceAtteinte(horloge: Horloge, tour: number, echeance: EcheanceHorloge): boolean {
  return tour > echeance.tour || (tour === echeance.tour && horloge.jour >= echeance.jour);
}
