import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { changerLangue as changerLangueI18n, i18n, type Langue } from '../i18n/i18n';
import { CONSEILLER_PAR_DEFAUT } from '../data/apparence';

/** Réglages du joueur (écran Paramètres, étape 09B §8). */
interface EtatParametres {
  /** Langue actuellement affichée. */
  langue: Langue;
  /** Conseiller qui guide le joueur (image §1, §4.5). */
  conseiller: string;
  /** Décor de la capitale affiché (image §1, §4.6). */
  decor: string;
  /** Tutoriel vu (§7C : ne le montrer qu'une fois, sauf « Revoir »). */
  tutorielVu: boolean;
  /** Change la langue de l'interface et l'enregistre. */
  changerLangue: (langue: Langue) => void;
  /** Choisit le conseiller et l'enregistre. */
  choisirConseiller: (id: string) => void;
  /** Choisit le décor de capitale et l'enregistre. */
  choisirDecor: (id: string) => void;
  /** Marque le tutoriel comme vu (§7C). */
  marquerTutorielVu: () => void;
}

/**
 * Store des paramètres (Zustand), enregistré automatiquement dans le
 * navigateur (clé « filoha:parametres ») pour retrouver le choix du joueur.
 */
export const useParametresStore = create<EtatParametres>()(
  persist(
    (set) => ({
      // Valeur de départ : la langue déjà détectée par i18next au démarrage.
      langue: i18n.language === 'en' ? 'en' : 'fr',
      conseiller: CONSEILLER_PAR_DEFAUT,
      decor: '',
      tutorielVu: false,
      changerLangue: (langue) => {
        void changerLangueI18n(langue); // met à jour i18next + le stockage local
        set({ langue });
      },
      choisirConseiller: (id) => set({ conseiller: id }),
      choisirDecor: (id) => set({ decor: id }),
      marquerTutorielVu: () => set({ tutorielVu: true }),
    }),
    { name: 'filoha:parametres' },
  ),
);
