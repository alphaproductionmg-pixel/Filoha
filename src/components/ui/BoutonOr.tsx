import type { ButtonHTMLAttributes, ReactNode } from 'react';

/**
 * Bouton « or » du style V5 (classes .btn-or / .suivant de la maquette).
 * Dégradé #ffe27a → #ffbf2e, ombre intérieure basse or-f, texte #5a3500.
 * S'enfonce de 2 px au toucher (règle §2.2).
 */
type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  /** Variante « suivant » (bouton d'action principal). */
  varianteSuivant?: boolean;
};

export default function BoutonOr({ children, varianteSuivant, className = '', ...reste }: Props) {
  const classes = `btn-or ${varianteSuivant ? 'suivant' : ''} ${className}`.trim();
  return (
    <button type="button" className={classes} {...reste}>
      {children}
    </button>
  );
}
