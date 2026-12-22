import { LOIS_VALEURS, type IdLoiValeur, type LoisValeursPays, type ValeurReelle } from './lois_valeurs';

export interface CurseurLoiPays {
  pays: string;
  loi: IdLoiValeur;
  monnaie: string;
  actuelle: ValeurReelle;
  proposition: number;
}

/** Retourne la référence légale du pays sans convertir ni altérer les données source. */
export function valeurLegalePays(codePays: string, loi: IdLoiValeur): ValeurReelle {
  const pays: LoisValeursPays | undefined = LOIS_VALEURS[codePays];
  if (!pays) throw new Error(`Valeurs légales absentes pour le pays ${codePays}.`);
  return pays[loi === 'salaire_minimum' ? 'salaireMinimum' : loi === 'age_retraite' ? 'ageRetraite' : 'dureeTravail'];
}

/** Prépare un curseur avec l'unité et la valeur nationale exactes; ne fait aucun effet économique implicite. */
export function preparerCurseurLoi(codePays: string, loi: IdLoiValeur, proposition: number): CurseurLoiPays {
  if (!Number.isFinite(proposition)) throw new RangeError('La proposition de loi doit être finie.');
  const pays = LOIS_VALEURS[codePays];
  if (!pays) throw new Error(`Valeurs légales absentes pour le pays ${codePays}.`);
  return { pays: codePays, loi, monnaie: pays.monnaie, actuelle: valeurLegalePays(codePays, loi), proposition };
}

/** Confirme l'adoption en conservant explicitement la valeur antérieure et la source. */
export function adopterCurseurLoi(curseur: CurseurLoiPays): CurseurLoiPays & { adoptee: true } {
  return { ...curseur, adoptee: true };
}
