import type { ReactNode } from 'react';

type CouleurBadge = 'vert' | 'or' | 'rouge';

const CLASSES_COULEUR: Record<CouleurBadge, string> = {
  vert: 'border-up/60 bg-up/15 text-up',
  or: 'border-gold/60 bg-gold/15 text-gold',
  rouge: 'border-down/60 bg-down/15 text-down',
};

interface ProprietesBadge {
  couleur: CouleurBadge;
  children: ReactNode;
}

/** Petite étiquette colorée (difficulté, état…). */
export default function Badge({ couleur, children }: ProprietesBadge) {
  return (
    <span
      className={`inline-block rounded-full border px-2 py-0.5 text-xs font-semibold ${CLASSES_COULEUR[couleur]}`}
    >
      {children}
    </span>
  );
}
