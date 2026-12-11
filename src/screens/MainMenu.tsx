import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Crown, Play, PlayCircle, Settings, FolderOpen } from 'lucide-react';
import Button from '../components/Button';
import { possedeSauvegarde } from '../utils/storage';

interface ProprietesMenu {
  onNouvellePartie: () => void;
  onContinuer?: () => void;
  onChargerPartie?: () => void;
  onOuvrirParametres: () => void;
}

/** Menu principal du jeu. Les sauvegardes sont lues via storage.ts. */
export default function MainMenu({
  onNouvellePartie,
  onContinuer = () => undefined,
  onChargerPartie = () => undefined,
  onOuvrirParametres,
}: ProprietesMenu) {
  const { t } = useTranslation();
  const [sauvegardePresente, setSauvegardePresente] = useState(false);
  const [confirmeNouvelle, setConfirmeNouvelle] = useState(false);

  useEffect(() => {
    let actif = true;
    void possedeSauvegarde().then((presente) => {
      if (actif) setSauvegardePresente(presente);
    });
    return () => { actif = false; };
  }, []);

  const lancerNouvellePartie = () => {
    if (sauvegardePresente && !confirmeNouvelle) {
      setConfirmeNouvelle(true);
      return;
    }
    setConfirmeNouvelle(false);
    onNouvellePartie();
  };

  return (
    <section className="flex w-full max-w-sm flex-col items-center gap-8 text-center">
      <div className="flex flex-col items-center gap-3">
        <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-gold/70 bg-card shadow-lg shadow-black/40">
          <Crown className="text-gold" size={40} aria-hidden />
        </div>
        <h1 className="text-5xl font-black tracking-[0.2em] text-gold">{t('app.titre')}</h1>
        <p className="text-lg font-semibold text-light">{t('app.sous_titre')}</p>
        <p className="text-xs text-slate-400">{t('app.slogan')}</p>
      </div>

      <div className="flex w-full flex-col gap-3">
        <Button onClick={lancerNouvellePartie} icone={<Play size={20} aria-hidden />}>
          {t('menu.nouvelle_partie')}
        </Button>
        <Button
          variante="secondaire"
          disabled={!sauvegardePresente}
          onClick={onContinuer}
          icone={<PlayCircle size={20} aria-hidden />}
          title={sauvegardePresente ? undefined : t('menu.aucune_sauvegarde')}
        >
          {t('menu.continuer')}
        </Button>
        <Button variante="secondaire" onClick={onChargerPartie} icone={<FolderOpen size={20} aria-hidden />}>
          {t('sauvegarde.charger_une_partie')}
        </Button>
        <Button variante="secondaire" onClick={onOuvrirParametres} icone={<Settings size={20} aria-hidden />}>
          {t('menu.parametres')}
        </Button>
      </div>

      {confirmeNouvelle && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-gold/50 bg-card p-5 text-left">
            <p className="mb-4 text-light">{t('sauvegarde.confirmation_nouvelle')}</p>
            <div className="flex gap-3">
              <Button onClick={lancerNouvellePartie}>{t('commun.oui')}</Button>
              <Button variante="secondaire" onClick={() => setConfirmeNouvelle(false)}>{t('commun.non')}</Button>
            </div>
          </div>
        </div>
      )}
      {!sauvegardePresente && <p className="text-xs text-slate-400">{t('menu.aucune_sauvegarde')}</p>}
    </section>
  );
}
