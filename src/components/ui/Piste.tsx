/**
 * Piste (curseur) du style V5 (classe .piste de la maquette).
 * Jauge 0–100 avec curseur déplacé selon la valeur.
 */
type Props = {
  /** Valeur 0–100. */
  valeur: number;
  /** Couleur de la piste (défaut : bleu). */
  couleur?: 'bleu' | 'vert' | 'violet' | 'orange' | 'rouge';
  className?: string;
  testId?: string;
};

export default function Piste({ valeur, couleur = 'bleu', className = '', testId }: Props) {
  const pct = Math.max(0, Math.min(100, valeur));
  return (
    <div
      data-testid={testId}
      className={`piste ${couleur} ${className}`.trim()}
      style={{ '--pct': `${pct}%` } as React.CSSProperties}
    >
      <span className="piste-curseur" style={{ left: `${pct}%` }} />
    </div>
  );
}
