import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import { formaterVariation } from '../utils/format';
import type { Langue } from '../engine/types';
import type { CauseStat } from '../engine/causes';
import Card from './Card';
import CausesListe from './CausesListe';

/** Une ligne d'indicateur dans un panneau. */
export interface LigneIndicateur {
  /** Clé de la statistique (ex. « croissance »). */
  cle: string;
  /** Clé i18n du libellé. */
  libelle: string;
  /** Valeur actuelle. */
  valeur: number;
  /** Variation du mois (si disponible). */
  delta?: number;
  /** Causes de la variation (si disponibles). */
  causes?: CauseStat[];
}

interface ProprietesPanneauIndicateurs {
  /** Titre du panneau. */
  titre: string;
  /** Lignes d'indicateurs. */
  lignes: LigneIndicateur[];
  /** Langue de formatage. */
  langue: Langue;
  /** Action fermeture. */
  onFermer: () => void;
}

/**
 * Panneau générique de statistiques (économiques ou sociales), lecture seule,
 * avec la variation du mois et les causes (étape 04, point 4 / corrections
 * série 2, point A2).
 */
export default function PanneauIndicateurs({ titre, lignes, langue, onFermer }: ProprietesPanneauIndicateurs) {
  const { t } = useTranslation();
  return (
    <Card className="flex max-h-[70vh] flex-col gap-3 overflow-y-auto">
      <div className="flex items-center justify-between">
        <h2 className="font-titre text-lg font-bold text-gold">{titre}</h2>
        <button
          type="button"
          onClick={onFermer}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-light"
          aria-label={t('panneau.fermer')}
        >
          <X size={18} aria-hidden />
        </button>
      </div>
      <div className="flex flex-col gap-2">
        {lignes.map((ligne) => (
          <div key={ligne.cle} className="rounded-xl bg-white/5 p-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-semibold text-slate-200">{t(ligne.libelle)}</span>
              <span className="flex items-baseline gap-2">
                <span className="font-titre text-sm font-bold text-light">{ligne.valeur}</span>
                {ligne.delta !== undefined && ligne.delta !== 0 && (
                  <span
                    className={`text-xs font-bold ${ligne.delta > 0 ? 'text-up' : 'text-down'}`}
                  >
                    {formaterVariation(ligne.delta, 2, langue)}
                  </span>
                )}
              </span>
            </div>
            {ligne.causes && ligne.causes.length > 0 && (
              <div className="mt-1">
                <CausesListe causes={ligne.causes} langue={langue} />
              </div>
            )}
          </div>
        ))}
      </div>
    </Card>
  );
}
