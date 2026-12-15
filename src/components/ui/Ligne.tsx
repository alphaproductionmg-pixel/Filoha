import type { ReactNode } from 'react';

/**
 * Ligne du style V5 (classe .ligne de la maquette).
 * Ligne d'une liste : libellé à gauche, contenu à droite.
 */
type Props = {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
};

export default function Ligne({ children, className = '', onClick }: Props) {
  return (
    <div className={`ligne ${className}`.trim()} onClick={onClick}>
      {children}
    </div>
  );
}
