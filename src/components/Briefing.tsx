import { useTranslation } from 'react-i18next';
import { AlertTriangle, ChevronUp, ChevronDown } from 'lucide-react';
import { construireBriefing, étiquetteBriefing } from '../engine/briefing';
import type { RapportMensuel } from '../engine/types';
import Card from './Card';

interface ProprietesBriefing {
  /** Rapport du mois à résumer. */
  rapport: RapportMensuel;
}

/**
 * Briefing du chef de cabinet (étape 04, point 3).
 * À chaque mois, le chef de cabinet résume les alertes et les changements
 * significatifs. Aucune ligne si rien ne dépasse le seuil (briefing bref).
 */
export default function Briefing({ rapport }: ProprietesBriefing) {
  const { t } = useTranslation();
  const lignes = construireBriefing(rapport);

  return (
    <Card className="flex flex-col gap-2">
      <h2 className="text-sm font-semibold text-gold">{t('briefing.titre')}</h2>
      {lignes.length === 0 ? (
        <p className="text-sm text-slate-400">{t('briefing.rien')}</p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {lignes.map((ligne) => {
            const positif = ligne.delta > 0;
            return (
              <li
                key={ligne.cle}
                className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm ${
                  ligne.alerte ? 'bg-down/15' : 'bg-white/5'
                }`}
              >
                {ligne.alerte && <AlertTriangle size={14} className="shrink-0 text-down" aria-hidden />}
                <span className="flex-1 text-slate-200">
                  {étiquetteBriefing(ligne.cle) ? t(étiquetteBriefing(ligne.cle)!) : ligne.cle}
                </span>
                <span
                  className={`flex items-center gap-0.5 font-bold ${
                    positif ? 'text-up' : 'text-down'
                  }`}
                >
                  {positif ? <ChevronUp size={12} aria-hidden /> : <ChevronDown size={12} aria-hidden />}
                  {ligne.delta > 0 ? '+' : ''}
                  {ligne.delta.toFixed(2)}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
