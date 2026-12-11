import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Lock } from 'lucide-react';
import {
  formaterIndice,
  formaterMilliards,
} from '../utils/format';
import type { Langue } from '../engine/types';
import BulleVerrou from './BulleVerrou';
import IconeImage from './IconeImage';

interface ProprietesBarreStat {
  /** Icône (emoji) de la barre. */
  icone: string;
  /** Libellé (clé i18n) — affiché en aria-label, pas dans le texte visible. */
  libelle: string;
  /** Valeur à afficher. */
  valeur: number;
  /** Forme de la valeur : 'indice' (sur 100) ou 'milliards'. */
  unite: 'indice' | 'milliards';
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
 * Barre de statistique du haut de l'écran (disposition V4, point B4).
 * Style « Cash Masters » : relief brillant, textes blancs à contour.
 * Chaque barre affiche : icône à gauche, la VALEUR UNIQUEMENT (12 px, sans
 * le nom) puis la jauge. Le nom (« Trésor »…) reste en aria-label (pas de
 * texte visible, pas d'overflow).
 * Barre verrouillée (Santé à l'étape 04) : montre seulement l'icône et le
 * cadenas, sans chiffre ni jauge ; au toucher affiche « Pas encore
 * disponible » dans une bulle flottante (point A1/A2).
 */
export default function BarreStat({
  icone,
  libelle,
  valeur,
  unite,
  verrouille = false,
  positif = false,
  actif = false,
  onClick,
  largeur,
  langue,
}: ProprietesBarreStat) {
  const { t } = useTranslation();
  const [messageVerrouille, setMessageVerrouille] = useState(false);

  useEffect(() => {
    if (!messageVerrouille) return;
    const timer = setTimeout(() => setMessageVerrouille(false), 2000);
    return () => clearTimeout(timer);
  }, [messageVerrouille]);

  const texteValeur =
    unite === 'milliards'
      ? formaterMilliards(valeur, langue)
      : formaterIndice(valeur, langue);
  const largeurCss = largeur !== undefined ? `${Math.max(0, Math.min(100, largeur))}%` : '100%';
  const couleur = verrouille ? 'bg-slate-600' : positif ? 'bg-up' : 'bg-down';

  const handleClick = () => {
    if (verrouille) {
      setMessageVerrouille(true);
      return;
    }
    onClick?.();
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-disabled={verrouille}
      aria-pressed={actif}
      aria-label={t(libelle)}
      className={`flex w-full flex-col gap-1 rounded-xl border p-2 text-left transition ${
        verrouille
          ? 'border-white/5 bg-slate-800/50 cursor-not-allowed'
          : 'border-gold/40 bg-card shadow-lg shadow-black/30 hover:border-gold'
      }`}
    >
      <div className="flex items-center justify-between gap-1">
        <span className="flex items-center gap-1 text-[11px] font-semibold text-slate-300">
          <IconeImage nom={icone} taille={18} />
          {verrouille && <Lock size={11} aria-hidden />}
        </span>
        {!verrouille && (
          <span className="whitespace-nowrap font-titre text-[11px] font-bold text-light min-[360px]:text-[12px]">{texteValeur}</span>
        )}
      </div>
      {!verrouille && (
        <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
          <div className={`h-full rounded-full ${couleur}`} style={{ width: largeurCss }} />
        </div>
      )}
      <BulleVerrou activé={messageVerrouille && verrouille} />
    </button>
  );
}
