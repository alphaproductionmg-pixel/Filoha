import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import Button from './Button';
import Card from './Card';
import { paysParId } from '../data/countries';
import { listerSauvegardes } from '../utils/storage';
import type { ResumeSauvegarde } from '../utils/storage';
import { useJeuStore } from '../store/gameStore';

interface ProprietesPanneauSauvegarde {
  onFermer: () => void;
  onSucces?: () => void;
}
const dateCourte = (date: ResumeSauvegarde['dateJeu']) => `${String(date.mois).padStart(2, '0')}/${date.annee}`;

/** Choix d'un des trois emplacements manuels, avec confirmation de remplacement. */
export default function PanneauSauvegarde({ onFermer, onSucces }: ProprietesPanneauSauvegarde) {
  const { t, i18n } = useTranslation();
  const sauvegarderDans = useJeuStore((state) => state.sauvegarderDans);
  const [resumes, setResumes] = useState<ResumeSauvegarde[]>([]);
  const [enAttente, setEnAttente] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [succes, setSucces] = useState(false);
  const langue = i18n.language.startsWith('en') ? 'en' : 'fr';

  useEffect(() => { void listerSauvegardes().then(setResumes); }, []);
  useEffect(() => {
    if (!succes) return undefined;
    const minuterie = window.setTimeout(() => setSucces(false), 2000);
    return () => window.clearTimeout(minuterie);
  }, [succes]);
  const emplacement = (numero: number): 'slot1' | 'slot2' | 'slot3' =>
    numero === 1 ? 'slot1' : numero === 2 ? 'slot2' : 'slot3';
  const resumePour = (numero: number) => resumes.find((r) => r.emplacement === emplacement(numero));

  const enregistrer = async (numero: number) => {
    const ok = await sauvegarderDans(emplacement(numero));
    if (ok) {
      setMessage('');
      setSucces(true);
      onSucces?.();
    } else {
      setSucces(false);
      setMessage(t('sauvegarde.erreur_ecriture'));
    }
  };

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="font-titre text-lg font-bold text-gold">{t('sauvegarde.sauvegarder')}</h2>
        <button type="button" onClick={onFermer} className="flex h-11 w-11 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10" aria-label={t('panneau.fermer')}><X size={18} aria-hidden /></button>
      </div>
      {[1, 2, 3].map((numero) => {
        const resume = resumePour(numero);
        const pays = resume ? paysParId(resume.paysId) : undefined;
        return (
          <button
            key={numero}
            type="button"
            onClick={() => resume ? setEnAttente(numero) : void enregistrer(numero)}
            className="flex min-h-14 w-full flex-col items-start justify-center rounded-xl border border-gold/40 bg-white/5 px-3 text-left hover:bg-white/10"
          >
            <span className="text-sm font-semibold text-light">{t('sauvegarde.emplacement', { numero })}</span>
            <span className="max-w-full truncate text-xs text-slate-400">
              {resume ? `${pays?.nom[langue] ?? resume.paysId} · ${dateCourte(resume.dateJeu)}` : t('sauvegarde.emplacement_vide')}
            </span>
          </button>
        );
      })}
      {message && <p role="alert" className="text-sm text-down">{message}</p>}
      {succes && <p role="status" className="text-sm text-up">{t('sauvegarde.succes')}</p>}
      {enAttente !== null && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-gold/50 bg-card p-5">
            <p className="mb-4 text-light">
              {t('sauvegarde.confirmation_remplacement', {
                pays: paysParId(resumePour(enAttente)?.paysId ?? '')?.nom[langue] ?? resumePour(enAttente)?.paysId,
                date: resumePour(enAttente) ? dateCourte(resumePour(enAttente)!.dateJeu) : '',
              })}
            </p>
            <div className="flex gap-3">
              <Button onClick={() => { const numero = enAttente; setEnAttente(null); void enregistrer(numero); }}>{t('commun.oui')}</Button>
              <Button variante="secondaire" onClick={() => setEnAttente(null)}>{t('commun.non')}</Button>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
