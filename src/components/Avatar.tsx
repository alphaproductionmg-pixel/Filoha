import { Briefcase, Crown, Globe, Landmark, Shield, Star, type LucideIcon } from 'lucide-react';

/** Les 6 avatars « formes simples » proposés au joueur à la création du président. */
export interface AvatarVariante {
  /** Identifiant enregistré dans le President (données du joueur). */
  id: string;
  Icône: LucideIcon;
  /** Couleur de fond du cercle (palette bleu nuit / doré du jeu). */
  fond: string;
}

export const AVATARS: AvatarVariante[] = [
  { id: 'couronne', Icône: Crown, fond: '#1e4976' },
  { id: 'etoile', Icône: Star, fond: '#7e22ce' },
  { id: 'globe', Icône: Globe, fond: '#0e7490' },
  { id: 'palais', Icône: Landmark, fond: '#15803d' },
  { id: 'bouclier', Icône: Shield, fond: '#b91c1c' },
  { id: 'mallette', Icône: Briefcase, fond: '#b45309' },
];

/** Retrouve une variante d'avatar par son identifiant (avec repli prudent). */
export function avatarParId(id: string): AvatarVariante {
  return AVATARS.find((avatar) => avatar.id === id) ?? AVATARS[0];
}

interface ProprietesAvatar {
  /** Identifiant de la variante d'avatar. */
  id: string;
  /** Taille du cercle en pixels. */
  taille?: number;
  /** Taille du cercle en pourcentage de la largeur du conteneur
   *  (point B2 : l'avatar du président est grand — 60 % du centre). */
  taillePourcent?: number;
}

/**
 * Avatar du président : une simple forme ronde avec une icône.
 * Règle AGENTS.md : pas de vraies photos, formes libres de droits uniquement.
 */
export default function Avatar({ id, taille = 48, taillePourcent }: ProprietesAvatar) {
  const { Icône, fond } = avatarParId(id);
  // Mode pourcentage : une hauteur en % sans hauteur fixe du parent vaut
  // « auto » en CSS et écrase le rond (point 2). On utilise aspect-ratio
  // pour que le cercle reste rond quelle que soit la taille de l'écran.
  const styleCercle =
    taillePourcent !== undefined
      ? { width: `${taillePourcent}%`, aspectRatio: '1 / 1', maxHeight: '100%', backgroundColor: fond }
      : { width: taille, height: taille, backgroundColor: fond };
  const tailleIcone =
    taillePourcent !== undefined ? '50%' : `${taille * 0.5}px`;
  return (
    <span
      className="inline-flex items-center justify-center rounded-full text-white"
      style={styleCercle}
      aria-hidden
    >
      <Icône style={{ width: tailleIcone, height: tailleIcone }} />
    </span>
  );
}
