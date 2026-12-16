import { useTranslation } from 'react-i18next';
import { X, CalendarDays } from 'lucide-react';
import type { DateJeu } from '../engine/types';
import Card from './Card';
import Button from './Button';

interface ProprietesPanneauDate {
  /** Date actuelle du jeu. */
  date: DateJeu;
  /** Durée du mandat en années (0 = pas d'élections). */
  dureeMandat: number;
  /** Tour actuel (utilisé comme repli sans nouvelle investiture). */
  tour: number;
  /** Mois du mandat calculé depuis l'investiture la plus récente. */
  moisMandat?: number;
  /** Action fermeture. */
  onFermer: () => void;
}

/**
 * Panneau Date (bande, corrections série 2, point A4.5). Affiche la date du
 * jour et le mois du mandat. Ouvert en touchant la date dans le bandeau.
 */
export default function PanneauDate({
  date,
  dureeMandat,
  tour,
  moisMandat,
  onFermer,
}: ProprietesPanneauDate) {
  const { t } = useTranslation();
  const dateDuJour = `${String(date.mois).padStart(2, '0')}/${date.annee}`;
  const moisDuMandat =
    dureeMandat > 0
      ? t('bande.mois_mandat', { mois: moisMandat ?? tour + 1 })
      : t('bande.pas_mandat');

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-titre text-lg font-bold text-gold">
          <CalendarDays size={18} aria-hidden />
          {t('bande.date')}
        </h2>
        <button
          type="button"
          onClick={onFermer}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-light"
          aria-label={t('panneau.fermer')}
        >
          <X size={18} aria-hidden />
        </button>
      </div>
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between rounded-xl bg-white/5 p-2">
          <span className="text-sm font-semibold text-slate-200">{t('bande.date_du_jour')}</span>
          <span className="font-titre text-sm font-bold text-light">{dateDuJour}</span>
        </div>
        <div className="flex items-center justify-between rounded-xl bg-white/5 p-2">
          <span className="text-sm font-semibold text-slate-200">{t('bande.mois_mandat_titre')}</span>
          <span className="font-titre text-sm font-bold text-light">{moisDuMandat}</span>
        </div>
      </div>
      <Button variante="secondaire" onClick={onFermer}>
        {t('panneau.fermer')}
      </Button>
    </Card>
  );
}
