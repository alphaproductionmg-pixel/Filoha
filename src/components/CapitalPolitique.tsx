import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Megaphone, Lock } from 'lucide-react';
import {
  CAPITAL_MAX,
  COUTS_ACTIONS,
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
 * Jauge de capital + action « Discours à la nation » (coût 10). Le discours est
 * disponible dès le mois 1 (pas d'intervalle) tant que le capital suffit et
 * qu'il n'a pas déjà été donné. Si le bouton est verrouillé, un appui affiche
 * « Pas encore disponible » (pas de date, pas de promesse).
 * La jauge est bleue (pleine) à 100 et rouge en bas.
 */
export default function CapitalPolitique({ etat, onDiscours }: ProprietesCapital) {
  const { t } = useTranslation();
  const [messageVerrouille, setMessageVerrouille] = useState(false);
  const { capitalPolitique, dernierDiscoursMois } = etat;
  const cout = COUTS_ACTIONS[ACTION_DISCOURS_NATION] ?? 0;
  const pourcentage = Math.max(0, Math.min(100, capitalPolitique));
  const couleur = pourcentage >= 60 ? 'bg-up' : pourcentage >= 30 ? 'bg-gold' : 'bg-down';
  // Le discours est possible tant que : capital suffisant, et pas déjà donné
  // (le mois 0 n'existe pas : dernierDiscoursMois est initialisé à -1).
  const disponible = capitalPolitique >= cout && dernierDiscoursMois < 0;

  const handleDiscours = () => {
    if (!disponible) {
      setMessageVerrouille(true);
      return;
    }
    setMessageVerrouille(false);
    onDiscours();
  };

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-300">
          {t('capital.titre')}
        </h2>
        <span className="text-sm font-bold text-light">
          {capitalPolitique}/{CAPITAL_MAX}
        </span>
      </div>
      <div className="h-3 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className={`h-full rounded-full transition-all ${couleur}`}
          style={{ width: `${pourcentage}%` }}
        />
      </div>

      <Button
        icone={
          disponible ? (
            <Megaphone size={18} aria-hidden />
          ) : (
            <Lock size={18} aria-hidden />
          )
        }
        className={disponible ? '' : 'opacity-40'}
        aria-disabled={!disponible}
        onClick={handleDiscours}
      >
        {t('capital.discours', { cout })}
      </Button>
      {messageVerrouille && (
        <p className="text-xs font-semibold text-gold-clair">
          {t('panneau.pas_encore_disponible')}
        </p>
      )}
      {!disponible && !messageVerrouille && (
        <p className="text-xs text-slate-400">{t('capital.discours_verrouille')}</p>
      )}
    </Card>
  );
}
