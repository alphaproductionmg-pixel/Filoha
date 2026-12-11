import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import '@testing-library/jest-dom/vitest';
import '../../i18n/i18n';
import { etatPour } from '../../engine/__tests__/helpers';
import { rapportDepart } from '../../engine/simulation';
import Briefing from '../Briefing';

afterEach(cleanup);

describe('Briefing — traduction et variation de population', () => {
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
