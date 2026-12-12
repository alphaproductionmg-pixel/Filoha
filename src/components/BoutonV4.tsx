import { useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import BulleVerrou from './BulleVerrou';
import IconeImage from './IconeImage';

interface ProprietesBoutonV4 {
  /** Icône (emoji, via le registre d'icônes). */
  icone: string;
  /** Libellé affiché sous l'icône (MAJUSCULES pour les petits boutons). */
  libelle: string;
  /** true si le bouton est verrouillé (gris + cadenas, toucher = message). */
  verrouille?: boolean;
  /** true si le bouton est actif (sélectionné). */
  actif?: boolean;
  /** Appelé au toucher (ne s'exécute pas si verrouillé). */
  onClick?: () => void;
  /** Pastille rouge « ! » affichée en haut à droite (seulement si nouveau). */
  pastille?: boolean;
  /** Libellés en majuscules (petits boutons du bas). */
  majuscules?: boolean;
  /** Forme du gros bouton : rond (3 boutons) ou carré (le 4e). */
  forme?: 'rond' | 'carre';
  /** Bouton compact (colonne droite : largeur de la colonne, icône 24 px,
   *  nom 10 px, carré). */
  compact?: boolean;
  /** Réduit l'icône et le libellé quand la case est inférieure à 84 px de haut. */
  compactVertical?: boolean;
  /** Place le cadenas dans le coin supérieur droit. */
  verrouEnHaut?: boolean;
}

/**
 * Bouton de la disposition V4 (corrections série 3, point B5).
 * Style « Cash Masters » : relief brillant, textes blancs à contour.
 * Bouton verrouillé : grisé + cadenas, MAIS cliquable (aria-disabled, pas
 * `disabled`) : au toucher affiche « Pas encore disponible » dans une petite
 * bulle FLOTTANTE (position fixe, bas de l'écran) qui ne déplace rien et
 * disparaît après 2 s (point A2 — pas de date, pas de promesse).
 */
export default function BoutonV4({
  icone,
  libelle,
  verrouille = false,
  actif = false,
  onClick,
  pastille = false,
  majuscules = false,
  forme = 'carre',
  compact = false,
  compactVertical = false,
  verrouEnHaut = false,
}: ProprietesBoutonV4) {
  const [messageVerrouille, setMessageVerrouille] = useState(false);

  // Le message « Pas encore disponible » disparaît après 2 s (point A3).
  useEffect(() => {
    if (!messageVerrouille) return;
    const timer = setTimeout(() => setMessageVerrouille(false), 2000);
    return () => clearTimeout(timer);
  }, [messageVerrouille]);

  const handleClick = () => {
    if (verrouille) {
      setMessageVerrouille(true);
      return;
    }
    onClick?.();
  };

  const styleBase =
    'relative flex w-full h-full min-h-0 overflow-hidden flex-col items-center justify-center gap-0.5 px-1 py-1 text-center ' +
    'transition focus:outline-none focus-visible:ring-2 focus-visible:ring-gold ' +
    'shadow-lg shadow-black/40';
  const style = verrouille
    ? 'bg-slate-600/50 text-slate-300 border border-white/10'
    : actif
      ? 'bg-gold text-night border border-gold-clair hover:bg-gold-clair'
      : 'bg-card text-light border border-gold/60 hover:border-gold';
  const styleArrondi = forme === 'rond' ? 'rounded-full' : compact ? 'rounded-xl' : 'rounded-2xl';

  return (
    <div className={`relative flex h-full min-h-0 w-full flex-col ${compactVertical ? 'bouton-v4-hauteur' : ''}`}>
      <button
        type="button"
        onClick={handleClick}
        aria-disabled={verrouille}
        aria-pressed={actif}
        aria-label={libelle}
        className={`${styleBase} ${styleArrondi} ${style} ${verrouille ? 'cursor-not-allowed' : ''}`}
      >
        {pastille && (
          <span className="absolute right-1 top-1 rounded-full bg-down px-1 text-[10px] font-bold text-white" aria-hidden>
            !
          </span>
        )}
        <IconeImage nom={icone} taille={majuscules ? 28 : compact ? 38 : 40} className={compactVertical ? 'bouton-v4-image-reductible' : ''} />
        <span
          className={`bouton-v4-libelle font-titre font-semibold leading-tight whitespace-nowrap ${
            majuscules ? 'text-[9px] uppercase tracking-tight' : compact ? 'text-[10px]' : 'text-[11px]'
          }`}
        >
          {libelle}
        </span>
        {verrouille && (
          <Lock
            size={10}
            aria-hidden
            data-testid="cadenas"
            className={`absolute ${verrouEnHaut || majuscules ? 'right-1 top-1' : forme === 'rond' ? 'bottom-1.5 left-1/2 -translate-x-1/2' : 'bottom-1 right-1'}`}
          />
        )}
      </button>
      <BulleVerrou activé={messageVerrouille && verrouille} />
    </div>
  );
}
