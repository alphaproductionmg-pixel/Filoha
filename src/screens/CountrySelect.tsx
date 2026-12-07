import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Search } from 'lucide-react';
import Badge from '../components/Badge';
import Flag from '../components/Flag';
import { PAYS } from '../data/countries';
import type { Continent, Country, Langue } from '../engine/types';
import { formaterPopulation, nomPays, normaliser } from '../utils/format';

/** Couleur du badge de difficulté d'un pays. */
function couleurDifficulte(difficulte: Country['difficulte']): 'vert' | 'or' | 'rouge' {
  if (difficulte === 'facile') return 'vert';
  if (difficulte === 'normal') return 'or';
  return 'rouge';
}

interface ProprietesChoixPays {
  /** Action quand le joueur choisit un pays. */
  onChoisir: (pays: Country) => void;
  /** Action quand le joueur revient au menu principal. */
  onRetour: () => void;
}

/**
 * Écran Choix du pays (étape 02) : liste des pays avec barre de recherche,
 * filtre par continent, drapeau, population, PIB, régime et difficulté.
 */
export default function CountrySelect({ onChoisir, onRetour }: ProprietesChoixPays) {
  const { t, i18n } = useTranslation();
  const langue: Langue = i18n.language.startsWith('en') ? 'en' : 'fr';
  const [recherche, setRecherche] = useState('');
  const [continentChoisi, setContinentChoisi] = useState<Continent | 'tous'>('tous');

  /** Continents présents dans les données (ordre stable garanti). */
  const continents = useMemo(() => [...new Set(PAYS.map((pays) => pays.continent))], []);

  /** Pays affichés, après filtres de recherche et de continent. */
  const paysAffiches = useMemo(() => {
    const texteRecherche = normaliser(recherche.trim());
    return PAYS.filter((pays) => {
      const continentOK = continentChoisi === 'tous' || pays.continent === continentChoisi;
      const rechercheOK =
        texteRecherche === '' ||
        normaliser(pays.nom.fr).includes(texteRecherche) ||
        normaliser(pays.nom.en).includes(texteRecherche);
      return continentOK && rechercheOK;
    });
  }, [recherche, continentChoisi]);

  return (
    <section className="flex w-full max-w-sm flex-col gap-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onRetour}
          aria-label={t('pays.retour_menu')}
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-card text-light hover:border-gold"
        >
          <ArrowLeft size={20} aria-hidden />
        </button>
        <h1 className="text-2xl font-bold text-gold">{t('ecrans.choix_pays')}</h1>
      </div>

      {/* Barre de recherche */}
      <div className="relative">
        <Search
          size={18}
          aria-hidden
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          type="search"
          value={recherche}
          onChange={(evenement) => setRecherche(evenement.target.value)}
          placeholder={t('pays.recherche')}
          aria-label={t('pays.recherche')}
          className="h-12 w-full rounded-xl border border-white/10 bg-card pl-10 pr-4 text-light placeholder:text-slate-500 focus:border-gold focus:outline-none"
        />
      </div>

      {/* Filtre par continent */}
      <div className="flex flex-wrap gap-2" role="group" aria-label={t('ecrans.choix_pays')}>
        {(['tous', ...continents] as const).map((continent) => (
          <button
            key={continent}
            type="button"
            aria-pressed={continentChoisi === continent}
            onClick={() => setContinentChoisi(continent)}
            className={`rounded-full border px-3 py-1.5 text-sm font-semibold transition ${
              continentChoisi === continent
                ? 'border-gold bg-gold text-night'
                : 'border-white/10 bg-card text-light hover:border-gold'
            }`}
          >
            {t(`continents.${continent}`)}
          </button>
        ))}
      </div>

      {/* Liste des pays */}
      <ul className="flex flex-col gap-3">
        {paysAffiches.map((pays) => (
          <li key={pays.id}>
            <button
              type="button"
              data-testid="carte-pays"
              onClick={() => onChoisir(pays)}
              className="w-full rounded-2xl border border-white/10 bg-card p-4 text-left transition hover:border-gold focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            >
              <div className="flex items-center gap-3">
                <Flag pays={pays} className="h-6 w-9" />
                <span className="flex-1 text-base font-bold text-light">{nomPays(pays, langue)}</span>
                <Badge couleur={couleurDifficulte(pays.difficulte)}>
                  {t(`difficultes.${pays.difficulte}`)}
                </Badge>
              </div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-300">
                <span>
                  {t('pays.population')} :{' '}
                  <strong className="text-light">
                    {formaterPopulation(pays.population * 1_000_000, langue)}
                  </strong>
                </span>
                <span>
                  {t('pays.pib')} :{' '}
                  <strong className="text-light">
                    {pays.pib_milliards} {t('pays.unite_pib')}
                  </strong>
                </span>
              </div>
              <div className="mt-1 text-sm text-slate-400">
                {t('pays.regime')} : {t(`regimes.${pays.regime}`)}
              </div>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
