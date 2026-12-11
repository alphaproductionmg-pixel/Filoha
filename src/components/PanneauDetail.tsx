import { useTranslation } from 'react-i18next';
import { TrendingUp, TrendingDown, Minus, X } from 'lucide-react';
import type { ChangementStat } from '../engine/types';
import type { CauseStat } from '../engine/causes';
import Card from './Card';
import Button from './Button';
import type { IndicateurMeta } from '../ui/icones';

interface ProprietesPanneau {
  /** Métadonnées du indicateur affiché. */
  meta: IndicateurMeta;
  /** Changement du mois pour cette statistique (peut être absent). */
  changement?: ChangementStat;
  /** Action fermeture. */
  onFermer: () => void;
}

/**
 * Panneau détail d'un indicateur (étape 04, point 7).
 * Affiche la valeur actuelle, la variation du mois et le rapport « pourquoi » :
 * la liste des causes du changement, triées par importance. Si la somme des
 * causes n'explique pas tout, le reste est « retour à la normale » (AGENTS.md).
 */
export default function PanneauDetail({ meta, changement, onFermer }: ProprietesPanneau) {
  const { t } = useTranslation();
  const delta = changement?.delta ?? 0;
  const variation = delta !== 0;

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="font-titre text-lg font-bold text-gold">{t(meta.étiquette)}</h2>
        <button
          type="button"
          onClick={onFermer}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-light"
          aria-label={t('panneau.fermer')}
        >
          <X size={18} aria-hidden />
        </button>
      </div>

      <div className="flex items-baseline gap-3">
        <span className="text-3xl font-bold text-light">
          {changement ? changement.nouveau : t('panneau.aucun')}
        </span>
        {variation && (
          <span
            className={`flex items-center gap-1 text-sm font-bold ${
              delta > 0 ? 'text-up' : 'text-down'
            }`}
          >
            {delta > 0 ? <TrendingUp size={14} aria-hidden /> : <TrendingDown size={14} aria-hidden />}
            {delta > 0 ? '+' : ''}
            {delta.toFixed(2)}
          </span>
        )}
      </div>

      <div className="border-t border-white/10 pt-2">
        <h3 className="mb-2 text-sm font-semibold text-slate-300">
          {t('panneau.causes')}
        </h3>
        {!changement || changement.causes.length === 0 ? (
          <p className="text-sm text-slate-400">{t('panneau.causes_vide')}</p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {/* B3 : 3 causes principales affichées, le reste regroupé en « autres ». */}
            {changement.causes.slice(0, 3).map((cause: CauseStat) => (
              <CauseLigne key={cause.cause} cause={cause} />
            ))}
            {changement.causes.length > 3 && (
              <CauseLigne
                cause={{
                  cause: 'autres',
                  valeur: changement.causes.slice(3).reduce((acc, c) => acc + c.valeur, 0),
                  statistique: changement.cle,
                }}
              />
            )}
          </ul>
        )}
      </div>

      <Button variante="secondaire" onClick={onFermer}>
        {t('panneau.fermer')}
      </Button>
    </Card>
  );
}

/** Une ligne du rapport « pourquoi » (cause + contribution). */
function CauseLigne({ cause }: { cause: CauseStat }) {
  const { t } = useTranslation();
  const positif = cause.valeur >= 0;
  return (
    <li className="flex items-center justify-between gap-2 rounded-lg bg-white/5 px-2 py-1.5 text-sm">
      <span className="text-slate-200">{t(`causes.${cause.cause}`)}</span>
      <span className={`flex items-center gap-1 font-bold ${positif ? 'text-up' : 'text-down'}`}>
        {positif ? <TrendingUp size={12} aria-hidden /> : <TrendingDown size={12} aria-hidden />}
        {cause.valeur > 0 ? '+' : ''}
        {cause.valeur.toFixed(3)}
      </span>
    </li>
  );
}

/** Icône de variation neutre (pour les causes près de 0). */
export { Minus };
