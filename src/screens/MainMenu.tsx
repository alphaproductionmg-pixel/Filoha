import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Crown, Play, PlayCircle, Settings } from 'lucide-react';
import Button from '../components/Button';
import { possedeSauvegarde } from '../utils/storage';

interface ProprietesMenu {
  /** Action quand le joueur lance une nouvelle partie (étape 02). */
  onNouvellePartie: () => void;
  /** Action quand le joueur ouvre les paramètres. */
  onOuvrirParametres: () => void;
}

/**
 * Écran Menu principal (étape 01) :
 * logo texte « FILOHA », sous-titre, boutons Nouvelle partie / Continuer / Paramètres.
 * Le bouton « Continuer » est grisé tant qu'aucune sauvegarde n'existe (étape 06).
 */
export default function MainMenu({ onNouvellePartie, onOuvrirParametres }: ProprietesMenu) {
  const { t } = useTranslation();
  // Vérifié une seule fois à l'affichage de l'écran.
  const [sauvegardePresente] = useState<boolean>(possedeSauvegarde);
  // Petit message « bientôt disponible » affiché après un clic sur Nouvelle partie.
  const [annonce, setAnnonce] = useState(false);

  const gererNouvellePartie = () => {
    onNouvellePartie();
    setAnnonce(true);
    window.setTimeout(() => setAnnonce(false), 3000);
  };

  return (
    <section className="flex w-full max-w-sm flex-col items-center gap-8 text-center">
      {/* Logo texte et sous-titre */}
      <div className="flex flex-col items-center gap-3">
        <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-gold/70 bg-card shadow-lg shadow-black/40">
          <Crown className="text-gold" size={40} aria-hidden />
        </div>
        <h1 className="text-5xl font-black tracking-[0.2em] text-gold">{t('app.titre')}</h1>
        <p className="text-lg font-semibold text-light">{t('app.sous_titre')}</p>
        <p className="text-xs text-slate-400">{t('app.slogan')}</p>
      </div>

      {/* Boutons principaux */}
      <div className="flex w-full flex-col gap-3">
        <Button onClick={gererNouvellePartie} icone={<Play size={20} aria-hidden />}>
          {t('menu.nouvelle_partie')}
        </Button>
        <Button
          variante="secondaire"
          disabled={!sauvegardePresente}
          icone={<PlayCircle size={20} aria-hidden />}
          title={sauvegardePresente ? undefined : t('menu.aucune_sauvegarde')}
        >
          {t('menu.continuer')}
        </Button>
        <Button
          variante="secondaire"
          onClick={onOuvrirParametres}
          icone={<Settings size={20} aria-hidden />}
        >
          {t('menu.parametres')}
        </Button>
      </div>

      {/* Messages sous les boutons */}
      {annonce && (
        <p className="text-sm text-gold" role="status">
          {t('menu.bientot')}
        </p>
      )}
      {!annonce && !sauvegardePresente && (
        <p className="text-xs text-slate-400">{t('menu.aucune_sauvegarde')}</p>
      )}
    </section>
  );
}
