import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Button from '../components/Button';
import Card from '../components/Card';
import Flag from '../components/Flag';
import type { GameState, RapportMensuel } from '../engine/types';
import { paysParId } from '../data/countries';
import {
  EMPLACEMENTS,
  charger,
  exporterSauvegarde,
  lireFichierSauvegarde,
  listerSauvegardes,
  supprimer,
} from '../utils/storage';
import type { Emplacement, ResumeSauvegarde } from '../utils/storage';

interface ProprietesChargerPartie {
  onCharger: (etat: GameState, rapports: RapportMensuel[]) => void;
  onRetour: () => void;
}

const DATE_FORMAT = (date: ResumeSauvegarde['dateJeu']) =>
  `${String(date.mois).padStart(2, '0')}/${date.annee}`;

/** Liste les quatre sauvegardes, les charge, les exporte, les supprime et importe un JSON. */
export default function ChargerPartie({ onCharger, onRetour }: ProprietesChargerPartie) {
  const { t, i18n } = useTranslation();
  const [resumes, setResumes] = useState<ResumeSauvegarde[]>([]);
  const [suppression, setSuppression] = useState<Emplacement | null>(null);
  const [erreur, setErreur] = useState('');
  const [chargement, setChargement] = useState<Emplacement | null>(null);
  const fichierRef = useRef<HTMLInputElement>(null);
  const langue = i18n.language.startsWith('en') ? 'en' : 'fr';

  const actualiser = () => {
    void listerSauvegardes().then(setResumes);
  };
  useEffect(() => { actualiser(); }, []);

  const parEmplacement = (emplacement: Emplacement) =>
    resumes.find((resume) => resume.emplacement === emplacement);

  const chargerEmplacement = async (emplacement: Emplacement) => {
    setErreur('');
    setChargement(emplacement);
    const resultat = await charger(emplacement);
    setChargement(null);
    if (resultat.ok) onCharger(resultat.etat, resultat.rapports);
    else setErreur(t(`sauvegarde.erreurs.${resultat.raison}`));
  };

  const exporter = async (emplacement: Emplacement) => {
    const texte = await exporterSauvegarde(emplacement);
    if (!texte) return;
    const url = URL.createObjectURL(new Blob([texte], { type: 'application/json' }));
    const lien = document.createElement('a');
    lien.href = url;
    const resume = parEmplacement(emplacement);
    lien.download = `filoha_${resume?.paysId ?? ''}_${emplacement}.json`;
    lien.click();
    URL.revokeObjectURL(url);
  };

  const confirmerSuppression = async () => {
    if (!suppression) return;
    await supprimer(suppression);
    setSuppression(null);
    actualiser();
  };

  const importer = async (fichier?: File) => {
    if (!fichier) return;
    setErreur('');
    try {
      const resultat = await lireFichierSauvegarde(await fichier.text());
      if (resultat.ok) onCharger(resultat.etat, resultat.rapports);
      else setErreur(t(`sauvegarde.erreurs.${resultat.raison}`));
    } catch {
      setErreur(t('sauvegarde.erreurs.abimee'));
    }
  };

  return (
    <section className="flex w-full max-w-sm flex-col gap-4">
      <h1 className="text-center font-titre text-2xl font-bold text-gold">{t('sauvegarde.charger_une_partie')}</h1>
      <div className="flex flex-col gap-3">
        {EMPLACEMENTS.map((emplacement, index) => {
          const resume = parEmplacement(emplacement);
          const pays = resume ? paysParId(resume.paysId) : undefined;
          const titre = emplacement === 'auto'
            ? t('sauvegarde.automatique')
            : t('sauvegarde.emplacement', { numero: index });
          return (
            <Card key={emplacement} className="flex flex-col gap-2">
              <div className="flex min-h-11 min-w-0 items-center gap-2">
                {pays && <Flag pays={pays} className="h-5 w-8 shrink-0" />}
                <div className="min-w-0 flex-1">
                  <p className="break-words font-semibold text-light">{titre}</p>
                  <p className="truncate text-xs text-slate-400">
                    {resume
                      ? resume.erreur
                        ? t(`sauvegarde.erreurs.${resume.erreur}`)
                        : `${pays?.nom[langue] ?? resume.paysId} · ${DATE_FORMAT(resume.dateJeu)}`
                      : t('sauvegarde.emplacement_vide')}
                  </p>
                </div>
              </div>
              {resume && !resume.erreur && (
                <>
                  <p className="truncate text-xs text-slate-300">
                    {resume.nomPresident} · {t('sauvegarde.tour', { tour: resume.tour })} · {t('sauvegarde.popularite', { valeur: resume.popularite })}
                  </p>
                  <p className="truncate text-xs text-slate-400">
                    {resume.dateReelle && t('sauvegarde.date_reelle', { date: new Date(resume.dateReelle).toLocaleDateString(langue === 'fr' ? 'fr-FR' : 'en-US') })}
                  </p>
                </>
              )}
              <div className="grid grid-cols-3 gap-1">
                <button type="button" aria-label={t('sauvegarde.aria_charger', { titre })} disabled={!resume || chargement === emplacement} onClick={() => void chargerEmplacement(emplacement)} className="min-h-11 rounded-lg px-1 text-center text-sm font-semibold text-gold disabled:opacity-40">
                  {t('sauvegarde.bouton_charger')}
                </button>
                <button type="button" aria-label={t('sauvegarde.aria_exporter', { titre })} disabled={!resume} onClick={() => void exporter(emplacement)} className="min-h-11 rounded-lg px-1 text-center text-sm font-semibold text-light disabled:opacity-40">
                  {t('sauvegarde.exporter')}
                </button>
                <button type="button" aria-label={t('sauvegarde.aria_supprimer', { titre })} disabled={!resume} onClick={() => setSuppression(emplacement)} className="min-h-11 rounded-lg px-1 text-center text-sm font-semibold text-down disabled:opacity-40">
                  {t('sauvegarde.supprimer')}
                </button>
              </div>
            </Card>
          );
        })}
      </div>
      {erreur && <p role="alert" className="text-center text-sm text-down">{erreur}</p>}
      <input
        ref={fichierRef}
        className="hidden"
        type="file"
        accept=".json,application/json"
        onChange={(event) => { void importer(event.currentTarget.files?.[0]); event.currentTarget.value = ''; }}
      />
      <Button variante="secondaire" onClick={() => fichierRef.current?.click()}>{t('sauvegarde.importer')}</Button>
      <Button variante="secondaire" onClick={onRetour}>{t('commun.retour')}</Button>

      {suppression && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-gold/50 bg-card p-5">
            <p className="mb-4 text-light">{t('sauvegarde.confirmation_suppression')}</p>
            <div className="flex gap-3">
              <Button onClick={() => void confirmerSuppression()}>{t('commun.oui')}</Button>
              <Button variante="secondaire" onClick={() => setSuppression(null)}>{t('commun.non')}</Button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
