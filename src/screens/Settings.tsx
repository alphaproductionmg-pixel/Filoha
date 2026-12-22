import { Check, Languages, Undo2, GraduationCap, ImageIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from '../components/Button';
import Panneau from '../components/ui/Panneau';
import { LANGUES } from '../i18n/i18n';
import { useParametresStore } from '../store/settingsStore';
import { CONSEILLERS, DECORS } from '../data/apparence';

interface ProprietesParametres {
  /** Action quand le joueur revient au menu principal. */
  onRetour: () => void;
}

/**
 * Écran Paramètres (étape 09B §8) : langue, conseiller, décor et tutoriel.
 * Tous les changements sont immédiats et enregistrés (settingsStore persisté).
 */
export default function Settings({ onRetour }: ProprietesParametres) {
  const { t, i18n } = useTranslation();
  const langue = useParametresStore((etat) => etat.langue);
  const changerLangue = useParametresStore((etat) => etat.changerLangue);
  const conseiller = useParametresStore((etat) => etat.conseiller);
  const decor = useParametresStore((etat) => etat.decor);
  const tutorielVu = useParametresStore((etat) => etat.tutorielVu);
  const choisirConseiller = useParametresStore((etat) => etat.choisirConseiller);
  const choisirDecor = useParametresStore((etat) => etat.choisirDecor);
  const marquerTutorielVu = useParametresStore((etat) => etat.marquerTutorielVu);
  const langActuel: 'fr' | 'en' = i18n.language.startsWith('en') ? 'en' : 'fr';

  return (
    <section className="tel flex h-dvh flex-col overflow-hidden gap-4">
      <h1 className="titre text-center">{t('parametres.titre')}</h1>

      <Panneau>
        <div className="mb-3 flex items-center gap-2 text-encre">
          <Languages size={20} aria-hidden />
          <span className="font-semibold">{t('parametres.langue')}</span>
        </div>
        <div className="flex flex-col gap-3">
          {LANGUES.map((code) => (
            <Button
              key={code}
              variante={langue === code ? 'primaire' : 'secondaire'}
              icone={langue === code ? <Check size={18} aria-hidden /> : undefined}
              aria-pressed={langue === code}
              onClick={() => changerLangue(code)}
            >
              {t(`langues.${code}`)}
            </Button>
          ))}
        </div>
      </Panneau>

      {/* Conseiller (§8) */}
      <Panneau>
        <div className="mb-3 flex items-center gap-2 text-encre">
          <GraduationCap size={20} aria-hidden />
          <span className="font-semibold">{t('parametres.conseiller')}</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {CONSEILLERS.map((c) => {
            const actif = conseiller === c.id;
            return (
              <button
                key={c.id}
                type="button"
                data-testid={`param-conseiller-${c.id}`}
                aria-pressed={actif}
                onClick={() => choisirConseiller(c.id)}
                className={`carte conseiller ${actif ? 'on' : ''}`}
              >
                <img src={c.image} alt={c.nom} className="av" />
                <span className="nomc">{c.nom}</span>
              </button>
            );
          })}
        </div>
      </Panneau>

      {/* Décor (§8) */}
      <Panneau>
        <div className="mb-3 flex items-center gap-2 text-encre">
          <ImageIcon size={20} aria-hidden />
          <span className="font-semibold">{t('parametres.decor')}</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {DECORS.map((d) => {
            const actif = decor === d.id;
            return (
              <button
                key={d.id}
                type="button"
                data-testid={`param-decor-${d.id}`}
                aria-pressed={actif}
                onClick={() => choisirDecor(d.id)}
                className={`carte decor-carte ${actif ? 'on' : ''}`}
              >
                <img src={d.image} alt={d.nomFr} className="decor-img" />
                <span className="nomc">{langActuel === 'en' ? d.nomEn : d.nomFr}</span>
              </button>
            );
          })}
        </div>
      </Panneau>

      {/* Tutoriel (§7C) : revoir */}
      <Panneau>
        <Button
          variante="secondaire"
          onClick={() => marquerTutorielVu()}
          disabled={!tutorielVu}
        >
          {t('parametres.revoir_tutoriel')}
        </Button>
        {tutorielVu && (
          <p className="mt-2 text-xs text-gris-texte">{t('parametres.tutoriel_vu')}</p>
        )}
      </Panneau>

      <Button variante="secondaire" onClick={onRetour} icone={<Undo2 size={20} aria-hidden />}>
        {t('parametres.retour')}
      </Button>
    </section>
  );
}
