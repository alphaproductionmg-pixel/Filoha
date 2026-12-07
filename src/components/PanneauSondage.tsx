import { useTranslation } from 'react-i18next';
import { BarChart3 } from 'lucide-react';
import type { SondageMensuel, Statistiques } from '../engine/types';
import Card from './Card';
import Button from './Button';

interface ProprietesPanneauSondage {
  /** Sondage du mois. */
  sondage: SondageMensuel;
  /** Statistiques réelles (pour montrer le décalage d'affichage). */
  stats: Statistiques;
  /** Ferme le panneau. */
  onFermer: () => void;
}

/**
 * Panneau Sondages (étape 04, point 5).
 * Affiche le chiffre du sondage, la marge, et indique que la valeur réelle
 * est inconnue (le joueur ne voit pas la popularité exacte). Le décalage
 * entre la valeur réelle et le sondage est en partie caché (le sondage est
 * une estimation, pas la vérité).
 */
export default function PanneauSondage({ sondage, stats, onFermer }: ProprietesPanneauSondage) {
  const { t } = useTranslation();
  const { valeur, marge } = sondage;
  const ecart = Math.abs(valeur - stats.popularite);

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-lg font-bold text-gold">
          <BarChart3 size={18} aria-hidden />
          {t('sondage.titre')}
        </h2>
        <button
          type="button"
          onClick={onFermer}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-light"
          aria-label={t('panneau.fermer')}
        >
          ✕
        </button>
      </div>

      <div className="rounded-xl bg-white/5 p-3">
        <p className="text-xs text-slate-400">{t('sondage.chiffre')}</p>
        <p className="text-3xl font-bold text-light">
          {valeur.toFixed(1)} <span className="text-sm font-normal text-slate-400">%</span>
        </p>
        <p className="mt-1 text-xs text-slate-400">{t('sondage.marge', { marge })}</p>
      </div>

      <p className="text-xs text-slate-400">{t('sondage.explication')}</p>
      <p className="text-xs text-slate-500">
        {t('sondage.ecart', { ecart: ecart.toFixed(1) })}
      </p>

      <Button variante="secondaire" onClick={onFermer}>
        {t('panneau.fermer')}
      </Button>
    </Card>
  );
}
