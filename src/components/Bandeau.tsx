import { useTranslation } from 'react-i18next';
import type { Country, Langue, President, Regime } from '../engine/types';
import { calculerMoisMandat } from '../engine/elections';
import type { ResultatElection } from '../engine/elections';
import IconeImage from './IconeImage';
import { iconeBouton } from '../ui/icones';
import Flag from './Flag';

interface ProprietesBandeau {
  /** Président, pays, date actuelle (l'avatar n'est plus dans la bande —
   *  il est déjà affiché au centre, point B3). */
  partie: {
    president: President;
    pays: Country;
    date: { mois: number; annee: number };
    tour?: number;
    mandatsEffectues?: number;
    resultatsElections?: ResultatElection[];
  };
  /** Durée du mandat en années (0 = pas d'élections). */
  dureeMandat: number;
  /** Régime du pays (si pas de mandat). */
  regime: Regime;
  /** Ouvre le panneau Date (date du jour, mois du mandat). */
  onOuvrirDate: () => void;
  /** Ouvre les réglages (⚙️). */
  onOuvrirReglages: () => void;
}

/**
 * Bandeau de l'écran principal (disposition V4, corrections série 3,
 * point B3). Une seule ligne de 56 px : ⚙️ (réglages) · drapeau · nom ·
 * « Mandat 1 · Mois 1 / 60 » (taille 11 px, coupé avec « … » si trop long)
 * · date dans un cadre à droite. L'avatar du président est retiré de la
 * bande : il est déjà affiché au centre (le nom n'apparaît pas deux fois).
 */
export default function Bandeau({
  partie,
  dureeMandat,
  regime,
  onOuvrirDate,
  onOuvrirReglages,
}: ProprietesBandeau) {
  const { t, i18n } = useTranslation();
  const langue: Langue = i18n.language.startsWith('en') ? 'en' : 'fr';
  const date = `${String(partie.date.mois).padStart(2, '0')}/${partie.date.annee}`;
  const mandat =
    dureeMandat > 0
      ? t('bande.mandat', {
          numero: partie.mandatsEffectues ?? 1,
          mois: calculerMoisMandat(
            partie.date,
            partie.pays.id,
            partie.tour ?? 0,
            partie.resultatsElections,
          ),
          total: dureeMandat * 12,
        })
      : t(`regimes.${regime}`);

  return (
    <div
      data-testid="bande"
      className="flex h-14 items-center gap-1 overflow-hidden rounded-xl border border-gold/40 bg-card px-1 py-1.5"
    >
      <button
        type="button"
        onClick={onOuvrirReglages}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-lg hover:bg-white/10"
        aria-label={t('bande.regler')}
      >
        <IconeImage nom={iconeBouton('bande_regler')} taille={26} />
      </button>
      <span role="img" aria-label={partie.pays.nom[langue]} className="flex shrink-0">
        <Flag pays={partie.pays} className="h-4 w-6 shrink-0" />
      </span>
      <div className="flex min-w-0 flex-1 items-center gap-1 text-[10px] font-semibold text-slate-200 min-[360px]:text-[11px]">
        <span className="truncate text-gold" data-testid="mois-mandat">{mandat}</span>
      </div>
      <button
        type="button"
        onClick={onOuvrirDate}
        className="group flex h-11 min-w-11 shrink-0 items-center justify-center"
        aria-label={t('bande.date')}
      >
        <span className="flex h-9 items-center rounded-lg border border-white/10 bg-white/5 px-1.5 text-xs font-semibold text-light group-hover:bg-white/10" data-testid="date-courant">
          {date}
        </span>
      </button>
    </div>
  );
}
