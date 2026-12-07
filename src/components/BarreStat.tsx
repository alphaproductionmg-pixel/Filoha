import { useTranslation } from 'react-i18next';
import { Lock } from 'lucide-react';
import {
  formaterIndice,
  formaterMilliards,
  formaterVariation,
  formaterVariationMilliards,
} from '../utils/format';
import type { Langue } from '../engine/types';

interface ProprietesBarreStat {
  /** Icône (emoji) de la barre. */
  icone: string;
  /** Libellé (clé i18n). */
  libelle: string;
  /** Valeur à afficher. */
  valeur: number;
  /** Forme de la valeur : 'indice' (sur 100) ou 'milliards'. */
  unite: 'indice' | 'milliards';
  /** Variation du mois (affichée en petit, si disponible). */
  delta?: number;
  /** Forme de la variation : 'milliards' (avec unité) ou 'indice'. */
  uniteVariation?: 'milliards' | 'indice';
  /** true si la barre est grisée et verrouillée (ne s'ouvre pas). */
  verrouille?: boolean;
  /** true si la barre est pleine (couleur positive). */
  positif?: boolean;
  /** true si la barre est sélectionnée (panneau ouvert). */
  actif?: boolean;
  /** Appelé au toucher (pas si verrouillée). */
  onClick?: () => void;
  /** Largeur de la barre en pourcentage (0-100). */
  largeur?: number;
  /** Langue de formatage. */
  langue: Langue;
}

/**
 * Barre de statistique du haut de l'écran (disposition V4, point B2).
 * Style « Cash Masters » : relief brillant, textes blancs à contour.
 * Barre verrouillée : grisée + cadenas (SANTÉ à l'étape 04). Barre active :
 * toucher ouvre son panneau.
 */
export default function BarreStat({
  icone,
  libelle,
  valeur,
  unite,
  delta,
  uniteVariation = 'indice',
  verrouille = false,
  positif = false,
  actif = false,
  onClick,
  largeur,
  langue,
}: ProprietesBarreStat) {
  const { t } = useTranslation();
  const texteValeur =
    unite === 'milliards'
      ? formaterMilliards(valeur, langue)
      : formaterIndice(valeur, langue);
  const largeurCss = largeur !== undefined ? `${Math.max(0, Math.min(100, largeur))}%` : '100%';
  const couleur = verrouille ? 'bg-slate-600' : positif ? 'bg-up' : 'bg-down';
  const texteDelta =
    delta !== undefined && !verrouille
      ? uniteVariation === 'milliards'
        ? formaterVariationMilliards(delta, langue)
        : formaterVariation(delta, 1, langue)
      : undefined;

  const handleClick = () => {
    if (verrouille) return;
    onClick?.();
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-disabled={verrouille}
      aria-pressed={actif}
      className={`flex flex-col gap-1 rounded-xl border p-2 text-left transition ${
        verrouille
          ? 'border-white/5 bg-slate-800/50 cursor-not-allowed'
          : 'border-gold/40 bg-card shadow-lg shadow-black/30 hover:border-gold'
      }`}
    >
      <div className="flex items-center justify-between gap-1">
        <span className="flex items-center gap-1 text-[11px] font-semibold text-slate-300">
          <span aria-hidden>{icone}</span>
          {t(libelle)}
          {verrouille && <Lock size={11} aria-hidden />}
        </span>
        <span className="font-titre text-[11px] font-bold text-light">{texteValeur}</span>
      </div>
      {!verrouille && (
        <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
          <div className={`h-full rounded-full ${couleur}`} style={{ width: largeurCss }} />
        </div>
      )}
      {texteDelta && (
        <span
          className={`font-titre text-[10px] font-bold ${(delta ?? 0) >= 0 ? 'text-up' : 'text-down'}`}
        >
          {texteDelta}
        </span>
      )}
    </button>
  );
}
