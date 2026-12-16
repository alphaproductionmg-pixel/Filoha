import { describe, expect, it } from 'vitest';
import { avancerHorloge, echeanceAtteinte, jourDeLaSemaine, nomJourDeLaSemaine } from '../horloge';

describe('horloge 09C', () => {
  it('avance les heures, jours et tours de 30 jours', () => {
    expect(avancerHorloge({ jour: 1, heure: 8 }, 16)).toEqual({ horloge: { jour: 2, heure: 0 }, joursEcoules: 1, toursEcoules: 0 });
    expect(avancerHorloge({ jour: 30, heure: 23 }, 2)).toEqual({ horloge: { jour: 1, heure: 1 }, joursEcoules: 1, toursEcoules: 1 });
  });

  it('calcule le vrai jour de semaine sur le calendrier grégorien', () => {
    expect(nomJourDeLaSemaine({ jour: 14, mois: 4, annee: 2026 })).toBe('mardi');
    expect(jourDeLaSemaine({ jour: 14, mois: 4, annee: 2026 })).toBe(2);
    expect(nomJourDeLaSemaine({ jour: 14, mois: 4, annee: 2026 }, 'en')).toBe('Tuesday');
  });

  it('traite une échéance comme atteinte au jour cible, jamais avant', () => {
    const due = { tour: 4, jour: 12 };
    expect(echeanceAtteinte({ jour: 11, heure: 23 }, 4, due)).toBe(false);
    expect(echeanceAtteinte({ jour: 12, heure: 0 }, 4, due)).toBe(true);
    expect(echeanceAtteinte({ jour: 1, heure: 0 }, 5, due)).toBe(true);
  });
});
