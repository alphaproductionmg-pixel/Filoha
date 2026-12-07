import { useTranslation } from 'react-i18next';
import { AlertTriangle, ChevronUp, ChevronDown, X } from 'lucide-react';
import { construireBriefing } from '../engine/briefing';
import { formaterVariation } from '../utils/format';
import type { RapportMensuel } from '../engine/types';
import Card from './Card';

interface ProprietesBriefing {
  /** Rapport du mois à résumer. */
  rapport: RapportMensuel;
  /** Identifiant du pays (pour la trajectoire FMI de l'inflation). */
  paysId: string;
  /** Ferme le panneau Briefing. */
  onFermer?: () => void;
}

/**
 * Briefing du chef de cabinet (étape 04, point 3).
 * À chaque mois, le chef de cabinet résume les alertes et les changements
 * significatifs. Aucune ligne si rien ne dépasse le seuil (briefing bref).
 * Chaque note porte sa cause principale (le mécanisme de plus grande valeur).
 */
export default function Briefing({ rapport, paysId, onFermer }: ProprietesBriefing) {
  const { t } = useTranslation();
  const lignes = construireBriefing(rapport, paysId);

  return (
    <Card className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h2 className="font-titre text-sm font-bold text-gold">{t('briefing.titre')}</h2>
        {onFermer && (
          <button
            type="button"
            onClick={onFermer}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-light"
            aria-label={t('panneau.fermer')}
          >
            <X size={18} aria-hidden />
          </button>
        )}
      </div>
      {lignes.length === 0 ? (
        <p className="text-sm text-slate-400">{t('briefing.rien')}</p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {lignes.map((ligne) => {
            const positif = ligne.delta > 0;
            const texte =
              ligne.type === 'sondage'
                ? `${formaterVariation(ligne.delta)} %`
                : ligne.type === 'alerte' && ligne.cle === 'coup_detat'
                  ? t('briefing.alerte_coup_detat')
                  : ligne.type === 'alerte' && ligne.cle === 'revolution'
                    ? t('briefing.alerte_revolution')
                    : ligne.type === 'alerte' && ligne.cle === 'crise_marches'
                      ? t('briefing.alerte_crise_marches')
                      : ligne.libelle;
            return (
              <li
                key={ligne.cle}
                className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm ${
                  ligne.alerte ? 'bg-down/15' : 'bg-white/5'
                }`}
              >
                {ligne.alerte && <AlertTriangle size={14} className="shrink-0 text-down" aria-hidden />}
                <span className="flex-1 text-slate-200">{texte}</span>
                {ligne.type !== 'alerte' || ligne.delta !== 0 ? (
                  <span
                    className={`flex items-center gap-0.5 font-bold ${
                      positif ? 'text-up' : 'text-down'
                    }`}
                  >
                    {ligne.type === 'sondage' ? '' : positif ? <ChevronUp size={12} aria-hidden /> : <ChevronDown size={12} aria-hidden />}
                    {formaterVariation(ligne.delta)}
                  </span>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
