import type { ReactNode } from 'react';

/**
 * Carte réutilisable : bloc arrondi bleu nuit utilisé partout dans l'interface,
 * dans le style « tableau de bord présidentiel ».
 */
export default function Card({
  children,
  className = '',
  'data-testid': testId,
}: {
  children: ReactNode;
  className?: string;
  'data-testid'?: string;
}) {
  return (
    <div
      data-testid={testId}
      className={`rounded-2xl border border-white/10 bg-card p-4 ${className}`}
    >
      {children}
    </div>
  );
}
