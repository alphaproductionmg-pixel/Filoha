import type { ReactNode } from 'react';

/**
 * Fenêtre (toast / notification) du style V5 (classe .toast de la maquette).
 * Petite fenêtre crème qui apparaît au-dessus de l'écran.
 */
type Props = {
  children: ReactNode;
  className?: string;
  onFermer?: () => void;
};

export default function Fenetre({ children, className = '', onFermer }: Props) {
  return (
    <div className={`toast ${className}`.trim()} role="status">
      {children}
      {onFermer && (
        <button type="button" className="toast-fermer" onClick={onFermer} aria-label="Fermer">
          ✕
        </button>
      )}
    </div>
  );
}
