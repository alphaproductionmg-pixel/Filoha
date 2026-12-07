import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Lock } from 'lucide-react';

interface ProprietesBoutonV4 {
  /** Icône (emoji provisoire selon le registre d'icônes). */
  icone: string;
  /** Libellé affiché sous l'icône. */
  libelle: string;
  /** true si le bouton est verrouillé (gris + cadenas, toucher = message). */
  verrouille?: boolean;
  /** true si le bouton est actif (sélectionné). */
  actif?: boolean;
  /** Appelé au toucher (ne s'exécute pas si verrouillé). */
  onClick?: () => void;
  /** Icône de pastille (🔔) affichée en haut à droite. */
  pastille?: boolean;
}

/**
 * Gros bouton de la disposition V4 (étape 04, point 1).
 * Style « Cash Masters » : relief brillant, textes blancs à contour.
 * Bouton verrouillé : grisé + cadenas ; au toucher affiche « Pas encore
 * disponible » (pas de date, pas de promesse — règle de l'utilisateur).
 */
export default function BoutonV4({
  icone,
  libelle,
  verrouille = false,
  actif = false,
  onClick,
  pastille = false,
}: ProprietesBoutonV4) {
  const { t } = useTranslation();
  const [messageVerrouille, setMessageVerrouille] = useState(false);

  const handleClick = () => {
    if (verrouille) {
      setMessageVerrouille(true);
      return;
    }
    onClick?.();
  };

  const styleBase =
    'relative flex flex-col items-center justify-center gap-1 rounded-2xl px-2 py-3 text-center ' +
    'transition focus:outline-none focus-visible:ring-2 focus-visible:ring-gold ' +
    'shadow-lg shadow-black/40';
  // Relief brillant : doré sur bouton actif, gris sur verrouillé.
  const style = verrouille
    ? 'bg-slate-600/50 text-slate-300 border border-white/10'
    : actif
      ? 'bg-gold text-night border border-gold-clair hover:bg-gold-clair'
      : 'bg-card text-light border border-gold/60 hover:border-gold';

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        onClick={handleClick}
        className={`${styleBase} ${style} ${verrouille ? 'cursor-not-allowed' : ''}`}
        aria-disabled={verrouille}
        aria-pressed={actif}
      >
        {pastille && (
          <span className="absolute right-1 top-1 text-sm" aria-hidden>
            🔔
          </span>
        )}
        <span className="font-titre text-2xl" aria-hidden>
          {icone}
        </span>
        <span className="font-titre text-[11px] font-semibold leading-tight">{libelle}</span>
        {verrouille && <Lock size={12} aria-hidden />}
      </button>
      {messageVerrouille && verrouille && (
        <span className="text-[10px] font-semibold text-gold-clair">
          {t('panneau.pas_encore_disponible')}
        </span>
      )}
    </div>
  );
}
