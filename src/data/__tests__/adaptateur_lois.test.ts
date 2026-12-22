import { describe, expect, it } from 'vitest';
import { adopterCurseurLoi, preparerCurseurLoi, valeurLegalePays } from '../adaptateur_lois';
import { LOIS_VALEURS } from '../lois_valeurs';

describe('valeurs légales nationales IA3', () => {
  it('expose les trois valeurs réelles pour chacun des quinze pays', () => {
    expect(Object.keys(LOIS_VALEURS)).toHaveLength(15);
    for (const [code, pays] of Object.entries(LOIS_VALEURS)) {
      expect(pays.salaireMinimum, code).toBeDefined();
      expect(pays.ageRetraite, code).toBeDefined();
      expect(pays.dureeTravail, code).toBeDefined();
      expect(pays.monnaie, code).toMatch(/^[A-Z]{3}$/);
    }
  });

  it('préserve les cas sans salaire minimum national et les unités des valeurs', () => {
    expect(valeurLegalePays('CHN', 'salaire_minimum').valeur).toBeNull();
    expect(valeurLegalePays('MDG', 'age_retraite')).toMatchObject({ valeur: 60, unite: 'ans' });
    expect(valeurLegalePays('FRA', 'duree_travail')).toMatchObject({ valeur: 35, unite: 'h / semaine' });
  });

  it('prépare et adopte une proposition en conservant le point de départ légal (scénario P10)', () => {
    const proposition = preparerCurseurLoi('MDG', 'salaire_minimum', 350_000);
    expect(proposition).toMatchObject({ pays: 'MDG', loi: 'salaire_minimum', monnaie: 'MGA', proposition: 350_000 });
    expect(proposition.actuelle.valeur).toBe(315_000);
    expect(adopterCurseurLoi(proposition)).toMatchObject({ adoptee: true, proposition: 350_000 });
  });
});
