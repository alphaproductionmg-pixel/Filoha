import { useTranslation } from 'react-i18next';
import { Info } from 'lucide-react';
import Avatar from '../components/Avatar';
import Button from '../components/Button';
import Card from '../components/Card';
import Flag from '../components/Flag';
import type { Langue } from '../engine/types';
import { useJeuStore } from '../store/gameStore';

interface ProprietesPartieCreee {
  /** Action quand le joueur commence à gouverner (écran principal). */
  onCommencer: () => void;
  /** Action quand le joueur revient au menu principal. */
  onRetour: () => void;
}

/**
 * Écran de confirmation après la création de la partie (étape 02).
 * Il récapitule l'état de partie (GameState) initialisé dans le store ;
 * le tableau de bord complet arrivera à l'étape 04.
 */
export default function GameCreated({ onCommencer, onRetour }: ProprietesPartieCreee) {
  const { t, i18n } = useTranslation();
  const partie = useJeuStore((etat) => etat.partie);
  const langue: Langue = i18n.language.startsWith('en') ? 'en' : 'fr';

  // Ne devrait jamais arriver : cet écran n'est affiché qu'après le démarrage d'une partie.
  if (!partie) {
    return (
      <section className="flex w-full max-w-sm flex-col items-center gap-4 text-center">
        <Info size={40} className="text-gold" aria-hidden />
        <Button onClick={onRetour}>{t('partie.retour_menu')}</Button>
      </section>
    );
  }

  const dateDebut = `${String(partie.date.mois).padStart(2, '0')}/${partie.date.annee}`;

  return (
    <section className="flex w-full max-w-sm flex-col gap-6">
      <h1 className="text-center text-2xl font-bold text-gold">{t('partie.titre')}</h1>

      <Card>
        <dl className="flex flex-col gap-3 text-sm">
          <div className="flex items-center gap-3">
            <dt className="w-24 shrink-0 text-slate-400">{t('partie.pays')}</dt>
            <dd className="flex items-center gap-2 font-semibold text-light">
              <Flag pays={partie.pays} className="h-5 w-8" />
              {partie.pays.nom[langue]}
            </dd>
          </div>
          <div className="flex items-center gap-3">
            <dt className="w-24 shrink-0 text-slate-400">{t('partie.president')}</dt>
            <dd className="flex items-center gap-2 font-semibold text-light">
              <Avatar id={partie.president.avatar} taille={32} />
              {partie.president.nom}
            </dd>
          </div>
          <div className="flex items-center gap-3">
            <dt className="w-24 shrink-0 text-slate-400">{t('partie.parti')}</dt>
            <dd className="font-semibold text-light">{partie.president.parti}</dd>
          </div>
          <div className="flex items-center gap-3">
            <dt className="w-24 shrink-0 text-slate-400">{t('partie.ideologie')}</dt>
            <dd className="font-semibold text-light">
              {t(`president.ideologies.${partie.president.ideologie}`)}
            </dd>
          </div>
          <div className="flex items-center gap-3">
            <dt className="w-24 shrink-0 text-slate-400">{t('partie.date_debut')}</dt>
            <dd className="font-semibold text-light">{dateDebut}</dd>
          </div>
        </dl>
      </Card>

      <Button onClick={onCommencer}>{t('partie.commencer_jouer')}</Button>
      <Button variante="secondaire" onClick={onRetour}>
        {t('partie.retour_menu')}
      </Button>
    </section>
  );
}
