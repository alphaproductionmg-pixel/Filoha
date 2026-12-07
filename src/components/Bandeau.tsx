import { useTranslation } from 'react-i18next';
import type { Country, Langue, President, Regime } from '../engine/types';
import Avatar from './Avatar';
import Flag from './Flag';

interface ProprietesBandeau {
  /** Président, pays, date actuelle. */
  partie: {
    president: President;
    pays: Country;
    date: { mois: number; annee: number };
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
 * Bandeau de l'écran principal (disposition V4, corrections série 2).
 * ⚙️ (réglages), nom du président, drapeau, « Mandat 1 · Mois X / Y » (si
 * durée de mandat > 0) ou le type de régime, et la date dans un cadre à
 * droite (toucher la date ouvre le panneau Date).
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
          numero: 1,
          mois: partie.date.mois,
          total: dureeMandat * 12,
        })
      : t(`regimes.${regime}`);

  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-gold/40 bg-card p-3">
      <button
        type="button"
        onClick={onOuvrirReglages}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-lg hover:bg-white/10"
        aria-label={t('bande.regler')}
      >
        ⚙️
      </button>
      <div className="flex items-center gap-2">
        <Avatar id={partie.president.avatar} taille={36} />
        <div className="flex flex-col">
          <span className="font-titre text-sm font-bold text-light">{partie.president.nom}</span>
          <span className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <Flag pays={partie.pays} className="h-4 w-6" />
            {partie.pays.nom[langue]}
          </span>
        </div>
      </div>
      <div className="flex flex-col items-end gap-1">
        <span className="text-[11px] font-semibold text-gold">{mandat}</span>
        <button
          type="button"
          onClick={onOuvrirDate}
          className="rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-xs font-semibold text-light hover:bg-white/10"
          aria-label={t('bande.date')}
        >
          {date}
        </button>
      </div>
    </div>
  );
}
