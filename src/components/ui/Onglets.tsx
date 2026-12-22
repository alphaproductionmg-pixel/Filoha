/**
 * Onglets du style V5 (classe .onglets de la maquette).
 * Un seul onglet actif à la fois.
 */
export type Onglet = { id: string; libelle: string };

type Props = {
  onglets: Onglet[];
  actif: string;
  onChanger: (id: string) => void;
};

export default function Onglets({ onglets, actif, onChanger }: Props) {
  return (
    <div className="onglets" role="tablist">
      {onglets.map((o) => (
        <button
          key={o.id}
          type="button"
          role="tab"
          aria-selected={actif === o.id}
          className={`onglet ${actif === o.id ? 'actif' : ''}`}
          onClick={() => onChanger(o.id)}
        >
          {o.libelle}
        </button>
      ))}
    </div>
  );
}
