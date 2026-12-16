import type { ReactNode } from 'react';

/**
 * Carte blanche du style V5 (classes .carte / .loi / .ministre de la maquette).
 * Fond blanc, bordure #dbe7f5 2 px.
 */
type Props = {
  children: ReactNode;
  /** Variante « loi » (carte de loi) ou « ministre ». */
  variante?: 'loi' | 'ministre';
  className?: string;
};

export default function CarteBlanche({ children, variante, className = '' }: Props) {
  const classes = `carte ${variante ?? ''} ${className}`.trim();
  return <div className={classes}>{children}</div>;
}
