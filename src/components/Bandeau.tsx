import { useTranslation } from 'react-i18next';
import type { Langue } from '../engine/types';
import Avatar from './Avatar';
import Button from './Button';
import Flag from './Flag';

interface ProprietesBandeau {
  /** Partie en cours. */
  partie: {
    president: { nom: string; avatar: string };
    pays: { nom: NomTraduit; id: string };
    date: { mois: number; annee: number };
  };
  /** Ouvre le panneau Sondages. */
  onOuvrirSondages: () => void;
  /** Ouvre le menu (retour). */
  onRetour?: () => void;
}

interface NomTraduit {
  fr: string;
  en: string;
}

/**
 * Bandeau de l'écran principal (étape 04, point 1) : chef d'État, pays,
 * date du mois, et bouton Sondages.
 */
export default function Bandeau({ partie, onOuvrirSondages }: ProprietesBandeau) {
  const { t, i18n } = useTranslation();
  const langue: Langue = i18n.language.startsWith('en') ? 'en' : 'fr';
  const date = `${String(partie.date.mois).padStart(2, '0')}/${partie.date.annee}`;

  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-gold/40 bg-card p-3">
      <div className="flex items-center gap-3">
        <Avatar id={partie.president.avatar} taille={40} />
        <div className="flex flex-col">
          <span className="font-titre font-bold text-light">{partie.president.nom}</span>
          <span className="flex items-center gap-1.5 text-xs text-slate-400">
            <Flag pays={partie.pays as never} className="h-4 w-6" />
            {partie.pays.nom[langue]}
          </span>
        </div>
      </div>
      <div className="flex flex-col items-end gap-1.5">
        <span className="text-sm font-semibold text-gold">{date}</span>
        <Button icone={undefined} onClick={onOuvrirSondages} className="h-9 w-auto px-3 text-sm">
          {t('bandeau.sondages')}
        </Button>
      </div>
    </div>
  );
}
