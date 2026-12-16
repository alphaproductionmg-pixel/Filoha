import type { ButtonHTMLAttributes, ReactNode } from 'react';

/**
 * Bouton « bleu » du style V5 (classes .btn-rond / .date de la maquette).
 * Dégradé #2d7fe0 → #1755ad, ombre basse #0d3c80. S'enfonce au toucher.
 */
type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  /** Variante « date » (badge date). */
  varianteDate?: boolean;
};

export default function BoutonBleu({ children, varianteDate, className = '', ...reste }: Props) {
  const classes = `btn-rond ${varianteDate ? 'date' : ''} ${className}`.trim();
  return (
    <button type="button" className={classes} {...reste}>
      {children}
    </button>
  );
}
