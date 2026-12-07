import { useTranslation } from 'react-i18next';
import { X, FileText } from 'lucide-react';
import { formaterMilliards, formaterIndice } from '../utils/format';
import type { Langue, RapportMensuel } from '../engine/types';
import Card from './Card';
import Button from './Button';

interface ProprietesPanneauRapport12 {
  /** 12 derniers rapports (du plus récent au plus ancien). */
  rapports: RapportMensuel[];
  /** Langue de formatage. */
  langue: Langue;
  /** Action fermeture. */
  onFermer: () => void;
}

/**
 * Panneau Rapport des 12 derniers mois (Dossiers, corrections série 2,
 * point A4.3). Tableau de la date, du sondage, du solde et de la dette.
 */
export default function PanneauRapport12({ rapports, langue, onFermer }: ProprietesPanneauRapport12) {
  const { t } = useTranslation();
  const lignes = rapports.slice(0, 12);

  return (
    <Card className="flex max-h-[70vh] flex-col gap-3 overflow-y-auto">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-titre text-lg font-bold text-gold">
          <FileText size={18} aria-hidden />
          {t('panneaux.rapport12')}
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
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-slate-400">
              <th className="px-1 py-1 text-left font-semibold">{t('bande.date')}</th>
              <th className="px-1 py-1 text-right font-semibold">{t('sondage.titre')}</th>
              <th className="px-1 py-1 text-right font-semibold">{t('ecran.solde')}</th>
              <th className="px-1 py-1 text-right font-semibold">{t('indicateurs.dette')}</th>
            </tr>
          </thead>
          <tbody>
            {lignes.map((r) => (
              <tr key={`${r.date.annee}-${r.date.mois}`} className="border-t border-white/10">
                <td className="px-1 py-1 text-slate-200">
                  {String(r.date.mois).padStart(2, '0')}/{r.date.annee}
                </td>
                <td className="px-1 py-1 text-right text-light">
                  {formaterIndice(r.sondage.valeur, langue)}
                </td>
                <td
                  className={`px-1 py-1 text-right font-bold ${
                    r.finances.solde >= 0 ? 'text-up' : 'text-down'
                  }`}
                >
                  {formaterMilliards(r.finances.solde, langue)}
                </td>
                <td className="px-1 py-1 text-right text-light">
                  {formaterIndice(r.finances.dettePourcentPib, langue)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Button variante="secondaire" onClick={onFermer}>
        {t('panneau.fermer')}
      </Button>
    </Card>
  );
}
