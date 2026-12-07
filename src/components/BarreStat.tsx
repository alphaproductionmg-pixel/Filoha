import { useTranslation } from 'react-i18next';
import { Lock } from 'lucide-react';
import { formaterIndice, formaterMilliards } from '../utils/format';
import type { Langue } from '../engine/types';

interface ProprietesBarreStat {
  /** Icône (emoji) de la barre. */
  icone: string;
  /** Libellé (clé i18n ou texte). */
  libelle: string;
  /** Valeur à afficher. */
  valeur: number;
  /** Forme de la valeur : 'indice' (sur 100) ou 'milliards'. */
  unite: 'indice' | 'milliards';
  /** Variation du mois (affichée en petit, si disponible). */
  delta?: number;
  /** true si la barre est grisée et verrouillée (ne s'ouvre pas). */
  verrouille?: boolean;
  /** true si la barre est pleine (couleur positive). */
  positif?: boolean;
  /** Largeur de la barre en pourcentage (0-100). */
  largeur?: number;
  /** Langue de formatage. */
  langue: Langue;
}

/**
 * Barre de statistique du haut de l'écran (disposition V4, point 1).
 * Style « Cash Masters » : relief brillant, textes blancs à contour.
 * Barre verrouillée : grisée + cadenas (SANTÉ à l'étape 04).
 */
export default function BarreStat({
  icone,
  libelle,
  valeur,
  unite,
  delta,
  verrouille = false,
  positif = false,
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

  return (
    <div
      className={`flex flex-col gap-1 rounded-xl border p-2 ${
        verrouille
          ? 'border-white/5 bg-slate-800/50'
          : 'border-gold/40 bg-card shadow-lg shadow-black/30'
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
      {delta !== undefined && !verrouille && (
        <span
          className={`text-[10px] font-bold ${delta >= 0 ? 'text-up' : 'text-down'}`}
        >
          {delta > 0 ? '+' : ''}
          {delta.toFixed(1)}
        </span>
      )}
    </div>
  );
}
