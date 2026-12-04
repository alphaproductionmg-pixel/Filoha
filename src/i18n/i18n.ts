import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from './en.json';
import fr from './fr.json';

/** Instance i18next partagée (utile notamment au store des paramètres). */
export { i18n };

/** Langues disponibles dans le jeu (le malgache sera ajouté à l'étape 19). */
export const LANGUES = ['fr', 'en'] as const;
export type Langue = (typeof LANGUES)[number];

/** Clé du choix de langue enregistré dans le stockage local du navigateur. */
export const CLE_LANGUE = 'filoha:langue';

/** Textes du jeu en français et en anglais. */
const ressources = {
  fr: { translation: fr },
  en: { translation: en },
};

/**
 * Détecte la langue au démarrage, dans cet ordre :
 * 1. le choix enregistré par le joueur (stockage local) ;
 * 2. la langue du navigateur (français si elle commence par « fr ») ;
 * 3. le français par défaut.
 */
export function detecterLangue(
  lire: (cle: string) => string | null = (cle) => localStorage.getItem(cle),
  langueNavigateur: string | undefined = typeof navigator === 'undefined'
    ? undefined
    : navigator.language,
): Langue {
  const enregistree = lire(CLE_LANGUE);
  if (enregistree === 'fr' || enregistree === 'en') return enregistree;
  if (langueNavigateur && langueNavigateur.toLowerCase().startsWith('fr')) return 'fr';
  return 'en';
}

// Initialisation d'i18next (une seule fois par page).
if (!i18n.isInitialized) {
  i18n.use(initReactI18next).init({
    resources: ressources,
    lng: detecterLangue(),
    fallbackLng: 'fr',
    interpolation: { escapeValue: false },
    returnNull: false,
  });
}

/** Change la langue de l'interface et l'enregistre pour les prochaines visites. */
export async function changerLangue(langue: Langue): Promise<void> {
  try {
    localStorage.setItem(CLE_LANGUE, langue);
  } catch {
    /* stockage indisponible : la langue change seulement pour cette session */
  }
  await i18n.changeLanguage(langue);
}
