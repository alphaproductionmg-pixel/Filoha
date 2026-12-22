import type { ReactNode } from 'react';

/**
 * Pastille du style V5 (classe .pastille de la maquette).
 * Petit badge rond/pill pour un indicateur (compte, alerte…).
 */
type Props = {
  /** Couleur : violet (capital), rouge (alerte), or… */
  couleur?: 'violet' | 'rouge' | 'or' | 'vert';
  children: ReactNode;
  className?: string;
};

export default function Pastille({ couleur = 'violet', children, className = '' }: Props) {
  return (
    <span className={`pastille ${couleur} ${className}`.trim()}>{children}</span>
  );
}
