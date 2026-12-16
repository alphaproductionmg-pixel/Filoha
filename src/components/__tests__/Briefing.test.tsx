import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { etatPour } from '../../engine/__tests__/helpers';
import { budgetVide } from '../../engine/budget';
import { construireBriefing } from '../../engine/briefing';
import { nextTurn, rapportDepart, validerBudget } from '../../engine/simulation';
import { i18n } from '../../i18n/i18n';
import Briefing from '../Briefing';

afterEach(cleanup);

describe('Briefing — traduction et variation de population', () => {
  it('annonce le nouveau budget au rapport du tour suivant, pas au tour d’après', async () => {
    await i18n.changeLanguage('fr');
    const etat = etatPour('MDG', { tour: 3 });
    const budget = budgetVide();
    budget.variationsImpots.tva = 10;
    const validation = validerBudget(etat, budget);
    expect(validation.accepte).toBe(true);

    const tour4 = nextTurn(validation.etat!);
    const tour5 = nextTurn(tour4.etat);
    const notesTour4 = construireBriefing(tour4.rapport, 'MDG').filter((ligne) => ligne.type === 'note');
    expect(notesTour4[0]).toMatchObject({ cle: 'budget_en_vigueur', libelle: 'budget.en_vigueur', delta: 0 });
    const vue = render(<Briefing rapport={tour4.rapport} paysId="MDG" langue="fr" />);
    expect(screen.getByText('Nouveau budget en vigueur')).toBeInTheDocument();
    vue.rerender(<Briefing rapport={tour5.rapport} paysId="MDG" langue="fr" />);
    expect(screen.queryByText('Nouveau budget en vigueur')).not.toBeInTheDocument();
  });

  it('traduit les indicateurs et regroupe les milliers de population', () => {
    const etat = etatPour('MDG');
    const rapport = rapportDepart(etat);
    const population = rapport.changements.find((changement) => changement.cle === 'population')!;
    population.ancien = 939_665;
    population.nouveau = 1_000_000;
    population.delta = 60_335;

    render(<Briefing rapport={rapport} paysId="MDG" langue="fr" />);
    expect(screen.queryByText(/indicateurs\./)).not.toBeInTheDocument();
    expect(screen.getByText('Population')).toBeInTheDocument();
    expect(screen.getByText('+60 335')).toBeInTheDocument();
  });
});
