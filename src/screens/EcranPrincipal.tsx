import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Avatar from '../components/Avatar';
import Flag from '../components/Flag';
import Briefing from '../components/Briefing';
import BudgetPanneau from '../components/BudgetPanneau';
import CarteEvenement from '../components/CarteEvenement';
import ControleTemps, { type ModeTemps } from '../components/ControleTemps';
import CapitalPolitique from '../components/CapitalPolitique';
import SanteDirigeant from './SanteDirigeant';
import PanneauDate from '../components/PanneauDate';
import PanneauEconomie from '../components/PanneauEconomie';
import PanneauSociete from '../components/PanneauSociete';
import PanneauSondage from '../components/PanneauSondage';
import PanneauTresor from '../components/PanneauTresor';
import PanneauRapport12 from '../components/PanneauRapport12';
import PanneauReglages from '../components/PanneauReglages';
import PanneauSauvegarde from '../components/PanneauSauvegarde';
import TuileStat from '../components/ui/TuileStat';
import Pastille from '../components/ui/Pastille';
import Etiquette from '../components/ui/Etiquette';
import IconeImage from '../components/IconeImage';
import BulleInfo from '../components/BulleInfo';
import Tutoriel from '../tutoriel/Tutoriel';
import Card from '../components/Card';
import BoutonV4 from '../components/BoutonV4';
import Lois from './Lois';
import Parlement from './Parlement';
import EcranMinistres from './Ministres';
import { BOUTONS, boutonsPourZone } from '../ui/disposition';
import { iconeBouton } from '../ui/icones';
import { BRIEFING_ALERTES_TRESOR_MOIS } from '../engine/constants';
import { recupererEvenement } from '../engine/events';
import type { RapportMensuel } from '../engine/types';
import { useJeuStore } from '../store/gameStore';
import { useParametresStore } from '../store/settingsStore';
import { decorParId, conseillerParId } from '../data/apparence';
import { texteEcheance } from '../data/echeances';
import { conseilsDuMois } from '../ui/conseils';

interface ProprietesEcranPrincipal {
  onChargerPartie?: () => void;
  onMenuPrincipal?: () => void;
  onOuvrirCampagne?: () => void;
}

/**
 * Écran principal de la partie (style illustré V5, étape 09B).
 * UN SEUL écran FIXE : le conteneur racine est `h-dvh` avec `overflow-hidden`,
 * organisé selon la disposition V5 (src/ui/disposition.ts) : haut · tuiles ·
 * ville · coteVille · evenement · cartesBas · navigation · plus.
 * Aucun défilement dans l'écran principal (§5). Les panneaux s'ouvrent en
 * fenêtre **plein écran** (§7A). Pause automatique en cas d'alerte.
 */
export default function EcranPrincipal({ onChargerPartie = () => undefined, onMenuPrincipal = () => undefined, onOuvrirCampagne = () => undefined }: ProprietesEcranPrincipal) {
  const { t, i18n } = useTranslation();
  const langue = i18n.language.startsWith('en') ? 'en' : 'fr';
  const partie = useJeuStore((etat) => etat.partie);
  const rapport = useJeuStore((etat) => etat.rapport);
  const rapports = useJeuStore((etat) => etat.rapports);
  const faireDiscours = useJeuStore((etat) => etat.faireDiscours);
  const validerBudgetStore = useJeuStore((etat) => etat.validerBudget);
  const faireChoixEvenement = useJeuStore((etat) => etat.faireChoixEvenement);
  const sauvegarderAuto = useJeuStore((etat) => etat.sauvegarderAuto);
  const avancerTour = useJeuStore((etat) => etat.avancerTour);
  const conseillerId = useParametresStore((etat) => etat.conseiller);
  const decorId = useParametresStore((etat) => etat.decor);
  const tutorielVu = useParametresStore((etat) => etat.tutorielVu);
  const [modeTemps, setModeTemps] = useState<ModeTemps>('pause');
  const modeAvantReglages = useRef<ModeTemps>('pause');
  const [panneau, setPanneau] = useState<string | null>(null);
  const [sauvegardeReussie, setSauvegardeReussie] = useState(false);
  const [confirmMois, setConfirmMois] = useState(false);
  const effacerMessageSauvegarde = useCallback(() => setSauvegardeReussie(false), []);
  const briefingLu = useRef(false);

  // Changement du mois pour un indicateur (du rapport).
  const changementPour = useMemo(() => {
    const map = new Map<string, RapportMensuel['changements'][number]>();
    for (const c of rapport?.changements ?? []) map.set(c.cle, c);
    return map;
  }, [rapport]);

  // Sondage du rapport précédent (pour la variation du sondage en briefing).
  const sondagePrecedent = useMemo(
    () => rapports[rapports.length - 2]?.sondage ?? null,
    [rapports],
  );

  // Alerte active : alerte rouge (briefing), risque coup d'État/révolution,
  // ou Trésor sous 1 mois de dépenses (pause automatique).
  const alerteActive = useMemo(() => {
    if (!rapport) return false;
    const tresor = changementPour.get('tresor');
    const tresorSous =
      tresor !== undefined &&
      rapport.finances.depenses > 0 &&
      tresor.nouveau < rapport.finances.depenses * BRIEFING_ALERTES_TRESOR_MOIS;
    return (
      rapport.risques.coupDetat ||
      rapport.risques.revolution ||
      rapport.finances.criseMarches ||
      tresorSous
    );
  }, [rapport, changementPour]);

  // Événement en attente de choix (étape 07) : la carte s'ouvre en pause (§8).
  // Étape 08, points 3–4 : événements forcés (scandale / chiffres truqués).
  const evenementEnAttente = useMemo(() => {
    const enCours = partie?.evenements?.enCours ?? [];
    for (const e of enCours) {
      const ev = recupererEvenement(e.id);
      if (!ev) continue;
      if (ev.phases && ev.phases.length > 0) {
        const phase = ev.phases[e.phaseIndex];
        if (phase?.choix && e.choix === null) return { ev, phase, enCoursId: e.id, nomMinistre: e.nomMinistre };
      } else if ((ev.choix?.length ?? 0) > 0 && e.choix === null) {
        return { ev, phase: undefined, enCoursId: e.id, nomMinistre: e.nomMinistre };
      }
    }
    return null;
  }, [partie]);

  // Événement étendu pour la carte (nom du ministre pour les événements forcés).
  const evenementAffichage = useMemo(() => {
    if (!evenementEnAttente?.nomMinistre) return evenementEnAttente?.ev;
    const ev = evenementEnAttente.ev;
    const nom = evenementEnAttente.nomMinistre;
    if (evenementEnAttente.enCoursId === 'scandale_ministre') {
      return {
        ...ev,
        titre: { fr: t('evenements_forces.scandale_titre', { nom }), en: t('evenements_forces.scandale_titre', { nom }) },
        texte: { fr: t('evenements_forces.scandale_texte', { nom }), en: t('evenements_forces.scandale_texte', { nom }) },
      };
    }
    if (evenementEnAttente.enCoursId === 'chiffres_truques_ministre') {
      return {
        ...ev,
        titre: { fr: t('evenements_forces.chiffres_titre', { nom }), en: t('evenements_forces.chiffres_titre', { nom }) },
        texte: { fr: t('evenements_forces.chiffres_texte', { nom }), en: t('evenements_forces.chiffres_texte', { nom }) },
      };
    }
    return ev;
  }, [evenementEnAttente, langue]);

  // Pause automatique + briefing ouvert en cas d'alerte ; réinitialisation du
  // marqueur « briefing lu » à chaque nouveau rapport.
  useEffect(() => {
    if (!rapport) return;
    briefingLu.current = false;
    if (alerteActive) {
      setModeTemps('pause');
      setPanneau('briefing');
    }
  }, [rapport, alerteActive]);

  // Événement en attente : la carte s'ouvre en pause (règle de l'étape 04).
  useEffect(() => {
    if (evenementEnAttente) {
      setModeTemps('pause');
      setPanneau('evenement');
    } else {
      setPanneau((cur) => (cur === 'evenement' ? null : cur));
    }
  }, [evenementEnAttente]);

  // Une motion adoptée impose au joueur de nommer un Premier ministre simple.
  useEffect(() => {
    if (partie?.parlement?.nominationRequise) {
      setModeTemps('pause');
      setPanneau('parlement');
    }
  }, [partie?.parlement?.nominationRequise]);

  // Au démarrage : le briefing s'ouvre (mois 1) — mais PAS pendant le tutoriel
  // de première partie (il masquerait le jeu une fois le tutoriel fermé).
  useEffect(() => {
    if (rapport && !briefingLu.current && tutorielVu) {
      setPanneau((cur) => cur ?? 'briefing');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Point 2 : Escape ferme le panneau ouvert (pratique et utilisé par le
  // vérin d'écran pour refermer chaque panneau entre deux boutons).
  useEffect(() => {
    const fermerSurEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && panneau) setPanneau(null);
    };
    window.addEventListener('keydown', fermerSurEscape);
    return () => window.removeEventListener('keydown', fermerSurEscape);
  }, [panneau]);

  if (!partie || !rapport) {
    return null;
  }

  // Bandeau « Élection dans N mois » (étape 13) : prochaine élection à venir.
  const dateCourante = partie.date.annee * 12 + partie.date.mois;
  const prochaineElection = (partie.calendrierElections ?? [])
    .map((election) => {
      const [annee, mois] = election.date.split('-').map(Number);
      return { election, distance: annee * 12 + mois - dateCourante };
    })
    .filter(({ distance }) => distance >= 0)
    .sort((a, b) => a.distance - b.distance)[0];
  const afficherBandeauElection = Boolean(
    partie.electionsActives &&
      !partie.fin &&
      !partie.finMandatEnAttente &&
      prochaineElection &&
      prochaineElection.distance <= 6,
  );

  const stats = partie.statistiques;
  const zone = (z: string) => boutonsPourZone(z as never);

  // Formate une valeur décimale avec la virgule française (rendu V5).
  const formater = (n: number) =>
    Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ',');
  const haut = zone('haut');
  const tuiles = zone('tuiles');
  const navigation = zone('navigation');
  const plus = zone('plus');
  const gauche = [BOUTONS.find((b) => b.id === 'gauche_age')!];

  // Ouvre le panneau d'un bouton (ou ferme si déjà ouvert).
  const ouvrirPanneau = (panneauCible: string | null) => {
    if (panneauCible === null) return; // verrouillé ou sans panneau
    setPanneau((cur) => (cur === panneauCible ? null : panneauCible));
  };

  // Toucher Dossiers : marque le briefing comme lu (pastille disparaît).
  const ouvrirDossiers = () => {
    briefingLu.current = true;
    setPanneau((cur) => (cur === 'dossiers' ? null : 'dossiers'));
  };

  const changerLangue = (l: 'fr' | 'en') => i18n.changeLanguage(l);
  const ouvrirReglages = () => {
    modeAvantReglages.current = modeTemps;
    setModeTemps('pause');
    setPanneau('regler');
  };
  const reprendreJeu = () => {
    setPanneau(null);
    setModeTemps(modeAvantReglages.current);
  };

  useEffect(() => {
    const gererVisibilite = () => {
      if (document.visibilityState !== 'hidden') return;
      setModeTemps('pause');
      void sauvegarderAuto();
    };
    document.addEventListener('visibilitychange', gererVisibilite);
    return () => document.removeEventListener('visibilitychange', gererVisibilite);
  }, [sauvegarderAuto]);

  // Pastille « ! » rouge sur Actus : briefing à lire (pas d'alerte ouverte).
  const pastilleDossiers = !briefingLu.current && !alerteActive;

  // Humeur de la rue (tensions 0–100).
  const humeurRue = (() => {
    if (stats.tensions < 35) return t('ville.humeur_calme');
    if (stats.tensions <= 65) return t('ville.humeur_tendue');
    return t('ville.humeur_explosive');
  })();

  const conseiller = conseillerParId(conseillerId ?? '');
  const decor = decorParId(decorId ?? '');

  // « À faire ce mois-ci » (§7C) : conseils du mois, fonction pure.
  const conseils = useMemo(() => conseilsDuMois(partie, rapport), [partie, rapport]);

  // Navigation « Plus » = fenêtre des 12 tuiles.
  const ouverture = (id: string) => {
    const bouton = plus.find((b) => b.id === id);
    if (bouton?.panneau === 'sauvegarde') {
      setPanneau('sauvegarde');
    } else {
      ouvrirPanneau(bouton?.panneau ?? null);
    }
  };

  return (
    <div
      data-testid="ecran"
      className="tel flex h-dvh w-full flex-col overflow-hidden"
    >
      {/* 1. HAUT : avatar/drapeau/pays, badge, pastille Capital, date, temps. */}
      <div className="haut">
        <div className="pays">
          <div className="mini-av haut-av">
            <Avatar id={partie.president.avatar} taille={40} />
          </div>
          <div className="drapeau">
            <Flag pays={partie.pays} className="h-full w-full" />
          </div>
          <div className="nompays">
            <span className="nom">{partie.pays.nom[langue] ?? partie.pays.nom.fr}</span>
            <small>{t(`regimes.${partie.pays.regime}`)}</small>
          </div>
        </div>
        <button
          type="button"
          data-testid="haut-capital"
          className="pastille violet"
          onClick={() => ouvrirPanneau(haut.find((b) => b.id === 'haut_capital')?.panneau ?? null)}
        >
          {t('barre.capital')} {Math.round(partie.capitalPolitique)}
        </button>
        <div className="date">
          <span className="date-principal">
            {t('mois.' + partie.date.mois)} <span className="annee">{partie.date.annee}</span>
            <span className="mois-numero" style={{ display: 'none' }}>{t('date.mois_n', { n: partie.date.mois })}</span>
          </span>
          <span className="date-courant" data-testid="date-courant" style={{ display: 'none' }}>
            {String(partie.date.mois).padStart(2, '0')}/{partie.date.annee}
          </span>
        </div>
        <button
          type="button"
          className="mois-suivant"
          onClick={() => setConfirmMois(true)}
          aria-label={t('mois.suivant')}
        >
          {t('mois.suivant')}
        </button>
        <ControleTemps mode={modeTemps} onChanger={setModeTemps} />
      </div>

      {/* Point 5 : « Ton but » + alerte budget en une seule petite ligne (pas
          2 gros bandeaux). Le bandeau élection (étape 13) reste un bouton fin. */}
      <div className="ligne-mission" data-tuto="mission" data-testid="bandeau-mission">
        <span className="ico" aria-hidden><IconeImage nom={iconeBouton('capital')} taille={18} /></span>
        <span className="mission-but">{t('mission.texte')}</span>
        {conseils.some((c) => c.id === 'budget_annee') && (
          <button
            type="button"
            className="alerte-budget"
            onClick={() => ouvrirPanneau('budget')}
          >
            {t('mois.budget_non_valide')}
          </button>
        )}
      </div>

      {/* Bandeau « Élection dans N mois » (étape 13) : bouton fin, ouvre la campagne. */}
      {afficherBandeauElection && prochaineElection && (
        <button
          type="button"
          onClick={onOuvrirCampagne}
          className="election-bandeau"
        >
          {t('etape13.election_dans', {
            count: prochaineElection.distance,
            valeur: rapport.sondageElection?.valeur.toFixed(1) ?? '—',
            marge: rapport.sondageElection?.marge ?? 0,
          })}
        </button>
      )}

      {/* « À faire ce mois-ci » (§7C) : autres conseils, lignes compactes. */}
      <div className="conseils-mois" data-testid="conseils-mois">
        {conseils
          .filter((c) => c.id !== 'budget_annee')
          .slice(0, 2)
          .map((c) => (
            <div key={c.id} className="conseil-mois">
              <span>{c.texte[langue]}</span>
              {c.ouvre && (
                <button type="button" onClick={() => ouvrirPanneau(c.ouvre)}>
                  {t('conseils.ouvrir')}
                </button>
              )}
            </div>
          ))}
      </div>

      {/* 2. TUILES : 4 tuiles stat. */}
      <div className="stats">
        {tuiles.map((b) => {
          if (b.id === 'tuile_tresor') {
            const dette = stats.dette;
            return (
              <span key={b.id} className="tuile-wrap">
                <TuileStat
                  couleur="s1"
                  libelle={t(b.libelle)}
                  valeur={formater(stats.tresor)}
                  variation={t('tuile.dette', { v: formater(dette) })}
                  actif={panneau === b.panneau}
                  onClick={() => ouvrirPanneau(b.panneau)}
                />
                <BulleInfo categorie="stats" cle="tresor" etat={partie} langue={langue} petite testId={`bulle-tuile-tresor`} />
              </span>
            );
          }
          if (b.id === 'tuile_popularite') {
            const c = changementPour.get('popularite');
            return (
              <span key={b.id} className="tuile-wrap">
                <TuileStat
                  couleur="s2"
                  libelle={t(b.libelle)}
                  valeur={`${Math.round(stats.popularite)}%`}
                  variation={c ? `${c.delta >= 0 ? '▲' : '▼'} ${Math.abs(c.delta)}` : undefined}
                  actif={panneau === b.panneau}
                  onClick={() => ouvrirPanneau(b.panneau)}
                />
                <BulleInfo categorie="stats" cle="popularite" etat={partie} langue={langue} petite testId={`bulle-tuile-popularite`} />
              </span>
            );
          }
          if (b.id === 'tuile_stabilite') {
            return (
              <span key={b.id} className="tuile-wrap">
                <TuileStat
                  couleur="s3"
                  libelle={t(b.libelle)}
                  valeur={formater(stats.stabilite)}
                  variation={t('tuile.tensions', { n: formater(stats.tensions) })}
                  actif={panneau === b.panneau}
                  onClick={() => ouvrirPanneau(b.panneau)}
                />
                <BulleInfo categorie="stats" cle="stabilite" etat={partie} langue={langue} petite testId={`bulle-tuile-stabilite`} />
              </span>
            );
          }
          // croissance
          return (
            <span key={b.id} className="tuile-wrap">
              <TuileStat
                couleur="s4"
                libelle={t(b.libelle)}
                valeur={`${formater(stats.croissance)}%`}
                variation={t('tuile.infl', { v: formater(stats.inflation) })}
                actif={panneau === b.panneau}
                onClick={() => ouvrirPanneau(b.panneau)}
              />
              <BulleInfo categorie="stats" cle="croissance" etat={partie} langue={langue} petite testId={`bulle-tuile-croissance`} />
            </span>
          );
        })}
      </div>

      {/* Milieu : colonne gauche + ville côte à côte (maquette V5). */}
      <div className="milieu">
      {/* Colonne gauche (main) : Âge (verrouillé), PAR MOIS, cadre ⏸▶⏩. */}
      <div data-testid="colonne-gauche" className="colonne-gauche flex min-h-0 flex-col gap-[6px]">
        {gauche.map((b) => (
          <BoutonV4
            key={b.id}
            icone={iconeBouton(b.iconeCle)}
            libelle={b.id === 'gauche_age' ? `${t(b.libelle)} ${partie.age ?? partie.president.age ?? 50}` : t(b.libelle)}
            verrouille={b.statut === 'verrouille'}
            actif={panneau === b.panneau}
            onClick={() => ouvrirPanneau(b.panneau)}
          />
        ))}
      </div>

      {/* 3. VILLE : image du décor + étiquettes + humeur de la rue. */}
      <div className="ville">
        {decor && <img src={decor.image} alt={decor.nomFr} className="h-full w-full" />}
        <div className="cotes">
          <Etiquette position="haut">{t('ville.palais')}</Etiquette>
          <Etiquette position="bas">{t('ville.marche')}</Etiquette>
        </div>
        <div className="tension">
          <span className="label">{t('ville.humeur')}</span>
          <span className="jauge">
            <span className="fill" style={{ width: `${Math.max(0, Math.min(100, stats.tensions))}%` }} />
          </span>
          <span className="val">{humeurRue}</span>
        </div>
        {/* Point 3 : 3 ronds (44 px) en colonne, posés sur l'image, à droite. */}
        <div className="ville-rondes">
          <button
            type="button"
            className="btn-rond ville-rond"
            onClick={() => ouvrirReglages()}
            aria-label={t('bande.regler')}
          >
            <IconeImage nom={iconeBouton('bande_regler')} taille={18} />
            <span className="libe-ronde">{t('bande.regler')}</span>
          </button>
          <button
            type="button"
            className="btn-rond ville-rond"
            disabled
            aria-label={t('droite.presse')}
          >
            <IconeImage nom={iconeBouton('droite_presse')} taille={18} />
            <span className="libe-ronde">{t('droite.presse')}</span>
          </button>
          <button
            type="button"
            className="btn-rond ville-rond"
            disabled
            aria-label={t('cote.succes')}
          >
            <IconeImage nom={iconeBouton('cote_succes')} taille={18} />
            <span className="libe-ronde">{t('cote.succes')}</span>
          </button>
        </div>
      </div>
      </div>

      {/* 5. EVENEMENT en cours (ou bulle conseiller + Dossiers). */}
      <div className="evt">
        {evenementEnAttente && panneau !== 'evenement' && (
          <CarteEvenement
            evenement={evenementAffichage ?? evenementEnAttente.ev}
            etat={partie}
            phase={evenementEnAttente.phase}
            langue={langue}
            onChoisir={(choixIndex) => faireChoixEvenement(evenementEnAttente.enCoursId, choixIndex)}
            onFermer={() => setPanneau(null)}
          />
        )}
        {(!evenementEnAttente || panneau === 'evenement') && (
          <div className="panneau bulle-conseiller">
            {conseiller && (
              <img src={conseiller.image} alt={conseiller.nom} className="mini-av" />
            )}
            <div>
              <p className="texte">{t('evenement.aucun')}</p>
              <button type="button" className="suivant" onClick={ouvrirDossiers}>
                {t('gros.dossiers', { n: 0 })}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 6. CARTES BAS : budget (gauche) + prochaine échéance (droite). */}
      <div className="cartes-bas">
        <button
          type="button"
          data-testid="carte-budget"
          className="carte budget"
          onClick={() => ouvrirPanneau('budget')}
        >
          <span className="obj">{t('carte.budget')}</span>
          <span className="line">
            {t('carte.recettes')} {Math.round(rapport.finances.recettes)}% ·{' '}
            {t('carte.depenses')} {Math.round(rapport.finances.depenses)}%
          </span>
        </button>
        <div className="carte echeance">
          <span className="obj">{t('carte.echeance')}</span>
          <span className="line">{texteEcheance(partie.pays.id, langue)}</span>
        </div>
      </div>

      {/* 7. NAVIGATION : 6 boutons. */}
      <div className="nav">
        {navigation.map((b) => (
          <button
            key={b.id}
            type="button"
            data-testid={`nav-${b.id}`}
            className={`stat nav-btn ${b.id === 'nav_accueil' ? 's1' : b.id === 'nav_budget' ? 's4' : b.id === 'nav_actus' ? 's2' : b.id === 'nav_lois' ? 's3' : b.id === 'nav_societe' ? 's1' : 's4'}`}
            onClick={() => {
              if (b.id === 'nav_accueil') {
                setPanneau(null);
              } else if (b.id === 'nav_plus') {
                setPanneau((cur) => (cur === 'plus' ? null : 'plus'));
              } else {
                ouvrirPanneau(b.panneau);
              }
            }}
          >
            <IconeImage nom={iconeBouton(b.iconeCle)} taille={22} />
            <span className="lib">{t(b.libelle)}</span>
            {b.id === 'nav_actus' && pastilleDossiers && <Pastille couleur="rouge">!</Pastille>}
          </button>
        ))}
      </div>

      {/* Bas de l'écran : titre dirigeant + sauvegarde. */}
      <div className="pied">
        <span>{partie.president.nom} · {t(`niveaux.${partie.niveauDeJeu}`)}</span>
        <span>● {t('pied.sauvegardee')}</span>
      </div>

      {/* Panneau ouvert : fenêtre PLEIN ECRAN (§7A). */}
      {panneau && (
        <div
          data-testid="panneau"
          className="fixed inset-0 z-30 flex items-center justify-center bg-black/50 p-3"
        >
          <div className="ecran vu max-h-[90dvh] w-full max-w-sm overflow-y-auto" role="dialog" aria-modal="true">
            {panneau === 'plus' && (
              <Card className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-titre text-lg font-bold text-or">{t('nav.plus')}</h2>
                  <button
                    type="button"
                    onClick={() => setPanneau(null)}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-encre"
                    aria-label={t('panneau.fermer')}
                  >
                    ✕
                  </button>
                </div>
                <div className="tuiles" data-testid="tuiles-plus">
                  {plus.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      data-testid={`tuile-${b.id}`}
                      className={`tuile ${b.statut === 'verrouille' ? 'verrou' : ''}`}
                      onClick={() => ouverture(b.id)}
                    >
                      <IconeImage nom={iconeBouton(b.iconeCle)} taille={28} className="ic" />
                      <span className="lib">{t(b.libelle)}</span>
                    </button>
                  ))}
                </div>
              </Card>
            )}
            {panneau === 'tresor' && (
              <PanneauTresor
                finances={rapport.finances}
                changementDette={changementPour.get('dette')}
                langue={langue}
                onFermer={() => setPanneau(null)}
              />
            )}
            {panneau === 'capital' && (
              <Card className="flex flex-col gap-3">
                <div className="flex items-center justify-end">
                  <button type="button" onClick={() => setPanneau(null)} className="fermer" aria-label={t('panneau.fermer')}>✕</button>
                </div>
                <CapitalPolitique etat={partie} onDiscours={faireDiscours} />
              </Card>
            )}
            {panneau === 'sondage' && (
              <PanneauSondage sondage={rapport.sondage} historique={rapports.map((r) => r.sondage)} langue={langue} onFermer={() => setPanneau(null)} />
            )}
            {panneau === 'economie' && (
              <PanneauEconomie stats={stats} changements={rapport.changements} langue={langue} onFermer={() => setPanneau(null)} />
            )}
            {panneau === 'societe' && (
              <PanneauSociete stats={stats} changements={rapport.changements} ministres={partie.ministres} niveauDeJeu={partie.niveauDeJeu} langue={langue} onFermer={() => setPanneau(null)} />
            )}
            {panneau === 'ministres' && <EcranMinistres langue={langue} onFermer={() => setPanneau(null)} />}
            {panneau === 'budget' && (
              <BudgetPanneau
                etat={partie}
                langue={langue}
                onValider={(budget) => { const res = validerBudgetStore(budget); if (res.accepte) setPanneau(null); }}
                onAnnuler={() => undefined}
                onFermer={() => setPanneau(null)}
              />
            )}
            {panneau === 'dossiers' && (
              <div className="flex flex-col gap-3">
                <CapitalPolitique etat={partie} onDiscours={faireDiscours} />
                <PanneauRapport12 rapports={rapports} langue={langue} onFermer={() => setPanneau(null)} />
              </div>
            )}
            {panneau === 'briefing' && (
              <Briefing rapport={rapport} paysId={partie.pays.id} langue={langue} sondagePrecedent={sondagePrecedent} onFermer={() => setPanneau(null)} />
            )}
            {panneau === 'age' && <SanteDirigeant onFermer={() => setPanneau(null)} />}
            {panneau === 'date' && (
              <PanneauDate date={partie.date} dureeMandat={partie.pays.duree_mandat} tour={partie.tour} onFermer={() => setPanneau(null)} />
            )}
            {panneau === 'regler' && (
              <PanneauReglages
                langue={langue}
                onChangerLangue={changerLangue}
                onReprendre={reprendreJeu}
                onSauvegarder={() => setPanneau('sauvegarder')}
                onCharger={onChargerPartie}
                onMenuPrincipal={onMenuPrincipal}
                sauvegardeReussie={sauvegardeReussie}
                onEffacerMessageSauvegarde={effacerMessageSauvegarde}
                onFermer={() => setPanneau(null)}
              />
            )}
            {panneau === 'lois' && <Lois onFermer={() => setPanneau(null)} />}
            {panneau === 'parlement' && <Parlement onFermer={() => setPanneau(null)} />}
            {panneau === 'evenement' && evenementEnAttente && (
              <CarteEvenement
                evenement={evenementAffichage ?? evenementEnAttente.ev}
                etat={partie}
                phase={evenementEnAttente.phase}
                langue={langue}
                onChoisir={(choixIndex) => faireChoixEvenement(evenementEnAttente.enCoursId, choixIndex)}
                onFermer={() => setPanneau(null)}
              />
            )}
            {panneau === 'sauvegarde' && (
              <PanneauSauvegarde
                onFermer={() => setPanneau('regler')}
                onSucces={() => { setSauvegardeReussie(true); setPanneau('regler'); }}
              />
            )}
          </div>
        </div>
      )}

      {/* Panneau de confirmation « Mois suivant » : ouvre un calque avant de
          passer au mois suivant (vérin : tout bouton doit ouvrir un panneau). */}
      {confirmMois && (
        <div data-testid="panneau" className="calque">
          <div className="calque-contenu">
            <h3 className="font-titre text-lg font-bold text-or">
              {t('mois.confirm_titre')}
            </h3>
            <p className="texte">{t('mois.confirm_texte')}</p>
            <div className="flex gap-2">
              <button
                type="button"
                className="btn-or"
                onClick={() => {
                  avancerTour();
                  setConfirmMois(false);
                }}
              >
                {t('mois.confirmer')}
              </button>
              <button
                type="button"
                className="fermer"
                onClick={() => setConfirmMois(false)}
              >
                {t('panneau.fermer')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tutoriel (§7C) : affiché la première fois (tutorielVu non vu). À sa
          fin (ou « Passer »), il ferme aussi tout panneau ouvert pour que le
          calque ne masque pas le jeu (correction IA2, point 1). */}
      {!tutorielVu && (
        <Tutoriel
          paysId={partie.pays.id}
          etat={partie}
          onTerminer={() => setPanneau(null)}
        />
      )}
    </div>
  );
}
