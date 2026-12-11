import { useTranslation } from 'react-i18next';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { formaterVariation } from '../utils/format';
import type { Langue } from '../engine/types';
import type { CauseStat } from '../engine/causes';

interface ProprietesCausesListe {
  /** Causes du mois (déjà triées par importance). */
  causes: CauseStat[];
  /** Langue de formatage. */
  langue: Langue;
}

/**
 * Liste des causes d'un changement (étape 04, point 4 / corrections série 2,
 * point B3). Affiche **3 causes principales**, le reste regroupé en « autres ».
 * Une décimale, pas de 0.
 */
export default function CausesListe({ causes, langue }: ProprietesCausesListe) {
  const { t } = useTranslation();
  if (causes.length === 0) {
    return <p className="text-sm text-slate-400">{t('panneau.causes_vide')}</p>;
  }
  return (
    <ul className="flex flex-col gap-1.5">
      {causes.slice(0, 3).map((cause) => (
        <CauseLigne key={cause.cause} cause={cause} langue={langue} />
      ))}
      {causes.length > 3 && (
        <CauseLigne
          cause={{
            cause: 'autres',
            valeur: causes.slice(3).reduce((acc, c) => acc + c.valeur, 0),
            statistique: causes[0].statistique,
          }}
          langue={langue}
        />
      )}
    </ul>
  );
}

/** Une ligne de cause (cause + contribution formatée). */
function CauseLigne({ cause, langue }: { cause: CauseStat; langue: Langue }) {
  const { t } = useTranslation();
  const positif = cause.valeur >= 0;
  return (
    <li className="flex items-center justify-between gap-2 rounded-lg bg-white/5 px-2 py-1.5 text-sm">
      <span className="text-slate-200">{t(`causes.${cause.cause}`)}</span>
      <span className={`flex items-center gap-1 font-bold ${positif ? 'text-up' : 'text-down'}`}>
        {positif ? <TrendingUp size={12} aria-hidden /> : <TrendingDown size={12} aria-hidden />}
        {formaterVariation(cause.valeur, 2, langue)}
      </span>
    </li>
  );
}
