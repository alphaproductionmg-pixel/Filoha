import { useTranslation } from 'react-i18next';

/**
 * Écran de chargement (style V5, étape 09B §4.1).
 * Logo couronne + barre de chargement animée. Ne contient pas de logique
 * de jeu : il s'affiche pendant le démarrage avant le menu.
 */
export default function LoadingScreen() {
  const { t } = useTranslation();
  return (
    <section className="tel flex h-dvh flex-col items-center justify-center gap-6 overflow-hidden">
      <div className="logo-chargement" aria-hidden>
        <span className="couronne" />
      </div>
      <h1 className="titre-chargement">{t('chargement.titre')}</h1>
      <div className="barre2" role="progressbar" aria-label={t('chargement.progress')}>
        <span className="barre2-fill" />
      </div>
      <p className="charge">{t('chargement.texte')}</p>
    </section>
  );
}
