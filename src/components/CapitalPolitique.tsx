import { useTranslation } from 'react-i18next';
import { Megaphone } from 'lucide-react';
import {
  CAPITAL_MAX,
  COUVERTS_ACTIONS,
  DISCOURS_INTERVALLE_MOIS,
} from '../engine/constants';
import { ACTION_DISCOURS_NATION } from '../engine/capital';
import type { GameState } from '../engine/types';
import Card from './Card';
import Button from './Button';

interface ProprietesCapital {
  /** État de partie (capital actuel, tour, dernier discours). */
  etat: GameState;
  /** Action après un discours à la nation (programme l'effet différé +
   *  met à jour le capital). Renvoie le résultat de la dépense. */
  onDiscours: () => void;
}

/**
 * Affichage du capital politique (étape 04, point 6).
 * Jauge de capital + action « Discours à la nation » (coût 10, 1×/3 mois).
 * La jauge est bleue (pleine) à 100 et rouge en bas.
 */
export default function CapitalPolitique({ etat, onDiscours }: ProprietesCapital) {
  const { t } = useTranslation();
  const { capitalPolitique, dernierDiscoursMois, tour } = etat;
  const cout = COUVERTS_ACTIONS[ACTION_DISCOURS_NATION] ?? 0;
  const pourcentage = Math.max(0, Math.min(100, capitalPolitique));
  const couleur = pourcentage >= 60 ? 'bg-up' : pourcentage >= 30 ? 'bg-gold' : 'bg-down';
  const ecart = tour - dernierDiscoursMois;
  const intervalleOk = ecart >= DISCOURS_INTERVALLE_MOIS;
  const capitalOk = capitalPolitique >= cout;

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-300">
          {t('capital.titre')}
        </h2>
        <span className="text-sm font-bold text-light">{capitalPolitique}/{CAPITAL_MAX}</span>
      </div>
      <div className="h-3 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className={`h-full rounded-full transition-all ${couleur}`}
          style={{ width: `${pourcentage}%` }}
        />
      </div>

      <Button
        icone={<Megaphone size={18} aria-hidden />}
        disabled={!intervalleOk || !capitalOk}
        onClick={onDiscours}
      >
        {t('capital.discours', { cout })}
      </Button>
      <p className="text-xs text-slate-400">
        {intervalleOk
          ? t('capital.discours_prevu', { mois: DISCOURS_INTERVALLE_MOIS })
          : t('capital.discours_attente', { mois: DISCOURS_INTERVALLE_MOIS - ecart })}
      </p>
    </Card>
  );
}
