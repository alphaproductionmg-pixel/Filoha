import type { ReactNode } from 'react';

/**
 * Carte réutilisable : bloc arrondi bleu nuit utilisé partout dans l'interface,
 * dans le style « tableau de bord présidentiel ».
 */
export default function Card({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-2xl border border-white/10 bg-creme p-4 ${className}`}>
      {children}
    </div>
  );
}
