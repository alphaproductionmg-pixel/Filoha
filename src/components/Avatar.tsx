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
}

/**
 * Avatar du président : une simple forme ronde avec une icône.
 * Règle AGENTS.md : pas de vraies photos, formes libres de droits uniquement.
 */
export default function Avatar({ id, taille = 48 }: ProprietesAvatar) {
  const { Icône, fond } = avatarParId(id);
  return (
    <span
      className="inline-flex items-center justify-center rounded-full text-white"
      style={{ width: taille, height: taille, backgroundColor: fond }}
      aria-hidden
    >
      <Icône size={taille * 0.5} />
    </span>
  );
}
