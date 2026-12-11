import { useTranslation } from 'react-i18next';
import { ChevronUp, ChevronDown, X } from 'lucide-react';
import {
  formaterIndice,
  formaterMilliards,
  formaterPourcent,
  formaterVariation,
  formaterVariationMilliards,
} from '../utils/format';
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
  /** Forme de la valeur affichée (défaut « indice »). */
  formatage?: 'indice' | 'pourcent' | 'milliards';
  /** Texte de la valeur déjà formate (remplace `formatage` ; ex. dette). */
  texteValeur?: string;
  /** Forme de la variation (défaut « indice »). */
  uniteVariation?: 'milliards' | 'indice';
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

/** Formate la valeur d'une ligne selon son `formatage`. */
function formaterValeurLigne(ligne: LigneIndicateur, langue: Langue): string {
  if (ligne.texteValeur !== undefined) return ligne.texteValeur;
  switch (ligne.formatage) {
    case 'pourcent':
      return formaterPourcent(ligne.valeur, langue);
    case 'milliards':
      return formaterMilliards(ligne.valeur, langue);
    case 'indice':
    default:
      return formaterIndice(ligne.valeur, langue);
  }
}

/**
 * Panneau générique de statistiques (économiques ou sociales), lecture seule,
 * avec la variation du mois (flèche + signe, en points ou en milliards) et
 * les causes (étape 04, point 4 / corrections série 3, points A3/A4).
 * Aucun nombre brut : toutes les valeurs passent par `format.ts` (virgule,
 * unités, 1 décimale pour les indices, 2 pour les milliards).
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
                <span className="font-titre text-sm font-bold text-light">
                  {formaterValeurLigne(ligne, langue)}
                </span>
                {ligne.delta !== undefined && ligne.delta !== 0 && (
                  <span
                    className={`flex items-center gap-0.5 text-xs font-bold ${
                      ligne.delta > 0 ? 'text-up' : 'text-down'
                    }`}
                  >
                    {ligne.delta > 0 ? (
                      <ChevronUp size={12} aria-hidden />
                    ) : (
                      <ChevronDown size={12} aria-hidden />
                    )}
                    {ligne.uniteVariation === 'milliards'
                      ? formaterVariationMilliards(ligne.delta, langue)
                      : formaterVariation(ligne.delta, 1, langue)}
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
