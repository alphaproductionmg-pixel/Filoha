import { useTranslation } from 'react-i18next';
import type { SondageMensuel } from '../engine/types';

interface ProprietesBarre {
  /** Sondage du mois : le chiffre affiché est le sondage, pas la valeur exacte. */
  sondage: SondageMensuel;
}

/**
 * Barre de popularité de l'écran principal (étape 04, point 5).
 * Affiche le CHIFFE du sondage (vraie popularité + erreur), avec la marge
 * d'erreur. Le joueur ne voit pas la popularité exacte (règle d'or du point 5).
 */
export default function BarrePopularite({ sondage }: ProprietesBarre) {
  const { t } = useTranslation();
  const { valeur, marge } = sondage;
  const largeur = `${Math.max(0, Math.min(100, valeur))}%`;
  const couleur = valeur >= 60 ? 'bg-up' : valeur >= 40 ? 'bg-gold' : 'bg-down';

  return (
    <div className="rounded-xl border border-white/10 bg-card p-3">
      <div className="mb-2 flex items-baseline justify-between">
        <span className="text-sm font-semibold text-slate-300">
          {t('indicateurs.popularite')}
        </span>
        <span className="text-sm font-bold text-light">
          {valeur.toFixed(1)}
          <span className="ml-1 text-xs font-normal text-slate-400">
            ±{marge}
          </span>
        </span>
      </div>
      <div className="h-3 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className={`h-full rounded-full transition-all ${couleur}`}
          style={{ width: largeur }}
        />
      </div>
    </div>
  );
}
