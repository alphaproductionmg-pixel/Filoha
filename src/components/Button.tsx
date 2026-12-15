import type { ButtonHTMLAttributes, ReactNode } from 'react';

/** Variantes visuelles du bouton. */
type Variante = 'primaire' | 'secondaire';

interface ProprietesBouton extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Style du bouton : doré (primaire) ou carte bleu nuit bordée d'or (secondaire). */
  variante?: Variante;
  /** Petite icône affichée devant le texte (lucide-react). */
  icone?: ReactNode;
}

/**
 * Bouton réutilisable du jeu.
 * Règle AGENTS.md : hauteur d'au moins 44 px pour le tactile (ici 48 px).
 */
export default function Button({
  variante = 'primaire',
  icone,
  className = '',
  children,
  disabled,
  ...autres
}: ProprietesBouton) {
  const styleBase =
    'inline-flex h-12 w-full select-none items-center justify-center gap-2 rounded-xl px-4 text-base font-semibold transition ' +
    'focus:outline-none focus-visible:ring-2 focus-visible:ring-gold';
  const styleVariante =
    variante === 'primaire'
      ? 'bg-or text-encre shadow-md shadow-black/40 hover:bg-or-clair active:bg-or'
      : 'bg-creme text-encre border border-or/60 hover:border-or active:bg-white/5';
  const styleDesactive = disabled ? 'opacity-40 cursor-not-allowed' : '';

  return (
    <button
      className={`${styleBase} ${styleVariante} ${styleDesactive} ${className}`}
      disabled={disabled}
      {...autres}
    >
      {icone}
      <span>{children}</span>
    </button>
  );
}
