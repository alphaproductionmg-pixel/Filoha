import type { ReactNode } from 'react';

/**
 * Étiquette du style V5 (classe .etiquette de la maquette).
 * Petit badge blanc sur une image (Palais, Marché…).
 */
type Props = {
  children: ReactNode;
  /** Position sur l'image (en haut/en bas). */
  position?: 'haut' | 'bas' | 'centre';
  className?: string;
};

export default function Etiquette({ children, position = 'bas', className = '' }: Props) {
  return (
    <span className={`etiquette ${position} ${className}`.trim()}>{children}</span>
  );
}
