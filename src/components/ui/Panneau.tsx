import type { ReactNode } from 'react';

/**
 * Panneau du style V5 (classe .panneau de la maquette).
 * Fond crème, bordure #f2d48a 3 px, rayon 18 px (§2.2).
 */
export default function Panneau({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`panneau ${className}`.trim()}>{children}</div>;
}
