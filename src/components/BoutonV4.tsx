import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Lock } from 'lucide-react';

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
}

/**
 * Gros bouton de la disposition V4 (étape 04, corrections série 2).
 * Style « Cash Masters » : relief brillant, textes blancs à contour.
 * Bouton verrouillé : grisé + cadenas, MAIS cliquable (aria-disabled, pas
 * `disabled`) : au toucher affiche « Pas encore disponible » pendant 2 s
 * (pas de date, pas de promesse — règle de l'utilisateur, point A3).
 */
export default function BoutonV4({
  icone,
  libelle,
  verrouille = false,
  actif = false,
  onClick,
  pastille = false,
  majuscules = false,
}: ProprietesBoutonV4) {
  const { t } = useTranslation();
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
    'relative flex flex-col items-center justify-center gap-1 rounded-2xl px-2 py-3 text-center ' +
    'transition focus:outline-none focus-visible:ring-2 focus-visible:ring-gold ' +
    'shadow-lg shadow-black/40';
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
        aria-disabled={verrouille}
        aria-pressed={actif}
        className={`${styleBase} ${style} ${verrouille ? 'cursor-not-allowed' : ''}`}
      >
        {pastille && (
          <span className="absolute right-1 top-1 rounded-full bg-down px-1 text-[10px] font-bold text-white" aria-hidden>
            !
          </span>
        )}
        <span className="text-2xl" aria-hidden>
          {icone}
        </span>
        <span
          className={`font-titre text-[11px] font-semibold leading-tight ${
            majuscules ? 'uppercase tracking-wide' : ''
          }`}
        >
          {libelle}
        </span>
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
