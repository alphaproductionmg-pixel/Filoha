import { useTranslation } from 'react-i18next';
import { formaterIndice } from '../utils/format';
import type { Langue, SondageMensuel } from '../engine/types';

interface ProprietesBarre {
  /** Sondage du mois : le chiffre affiché est le sondage, pas la valeur exacte. */
  sondage: SondageMensuel;
  /** true si le panneau Sondages est ouvert (barre sélectionnée). */
  actif?: boolean;
  /** Appelé au toucher. */
  onClick?: () => void;
  /** Langue de formatage. */
  langue: Langue;
}

/**
 * Barre de popularité de l'écran principal (étape 04, point 5).
 * Affiche le CHIFFE du sondage (vraie popularité + erreur), avec la marge
 * d'erreur. Le joueur ne voit pas la popularité exacte (règle d'or du point 5).
 * Toucher ouvre le panneau Sondages.
 */
export default function BarrePopularite({ sondage, actif = false, onClick, langue }: ProprietesBarre) {
  const { t } = useTranslation();
  const { valeur, marge } = sondage;
  const largeur = `${Math.max(0, Math.min(100, valeur))}%`;
  const couleur = valeur >= 60 ? 'bg-up' : valeur >= 40 ? 'bg-gold' : 'bg-down';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={actif}
      className={`flex w-full flex-col gap-1 rounded-xl border p-2 text-left transition ${
        actif
          ? 'border-gold-clair bg-card shadow-lg shadow-black/30'
          : 'border-gold/40 bg-card shadow-lg shadow-black/30 hover:border-gold'
      }`}
    >
      <div className="flex items-center justify-between gap-1">
        <span className="flex items-center gap-1 text-[11px] font-semibold text-slate-300">
          <span aria-hidden>😊</span>
          {t('barre.popularite')}
        </span>
        <span className="font-titre text-[11px] font-bold text-light">
          {formaterIndice(valeur, langue)}
          <span className="ml-1 text-[10px] font-normal text-slate-400">
            ±{formaterIndice(marge, langue)}
          </span>
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className={`h-full rounded-full transition-all ${couleur}`}
          style={{ width: largeur }}
        />
      </div>
    </button>
  );
}
