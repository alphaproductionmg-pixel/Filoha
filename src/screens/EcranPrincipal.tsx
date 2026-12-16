import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Avatar from '../components/Avatar';
import BarreStat from '../components/BarreStat';
import BarrePopularite from '../components/BarrePopularite';
import Bandeau from '../components/Bandeau';
import Briefing from '../components/Briefing';
import CapitalPolitique from '../components/CapitalPolitique';
import ControleTemps, { type ModeTemps } from '../components/ControleTemps';
import BoutonV4 from '../components/BoutonV4';
import Card from '../components/Card';
import BudgetPanneau from '../components/BudgetPanneau';
import CarteEvenement from '../components/CarteEvenement';
import Lois from './Lois';
import Parlement from './Parlement';
import SanteDirigeant from './SanteDirigeant';
import PanneauDate from '../components/PanneauDate';
import PanneauEconomie from '../components/PanneauEconomie';
import PanneauSociete from '../components/PanneauSociete';
import PanneauSondage from '../components/PanneauSondage';
import PanneauTresor from '../components/PanneauTresor';
import PanneauRapport12 from '../components/PanneauRapport12';
import PanneauReglages from '../components/PanneauReglages';
import PanneauSauvegarde from '../components/PanneauSauvegarde';
import EcranMinistres from './Ministres';
import Succession from './Succession';
import iconeSuccession from '../assets/icones/succession.svg';
import { boutonsPourZone } from '../ui/disposition';
import { iconeBouton } from '../ui/icones';
import { BRIEFING_ALERTES_TRESOR_MOIS } from '../engine/constants';
import { recupererEvenement } from '../engine/events';
import { calculerMoisMandat } from '../engine/elections';
import type { RapportMensuel } from '../engine/types';
import { indicateurAffiché } from '../engine/ministres';
import { useJeuStore } from '../store/gameStore';

interface ProprietesEcranPrincipal {
  onChargerPartie?: () => void;
  onMenuPrincipal?: () => void;
  onOuvrirCampagne?: () => void;
}

/**
 * Écran principal de la partie (disposition V4, corrections série 3, point B).
 * UN SEUL écran FIXE : le conteneur racine est `h-dvh` avec `overflow-hidden`
 * et une grille de 5 lignes de hauteurs fixes : barre du haut (52 px) · bande
 * (56 px) · zone du milieu (le reste, 1fr) · gros boutons (76 px) · petits
 * boutons (64 px). Aucun `overflow-y-auto` dans l'écran principal (seulement
 * dans les fenêtres des panneaux).
 * La zone du milieu est une grille de 3 colonnes sur la même ligne :
 * gauche 22 % (Âge, PAR MOIS, ⏸▶⏩), centre 56 % (Avatar grand + nom),
 * droite 22 % (Presse, Sondages, Parlement).
 * Les panneaux s'ouvrent en fenêtre par-dessus l'écran (avec ✕). Pause
 * automatique en cas d'alerte.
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
  const [modeTemps, setModeTemps] = useState<ModeTemps>('pause');
  const modeAvantReglages = useRef<ModeTemps>('pause');
  const [panneau, setPanneau] = useState<string | null>(null);
  const [sauvegardeReussie, setSauvegardeReussie] = useState(false);
  const effacerMessageSauvegarde = useCallback(() => setSauvegardeReussie(false), []);
  const briefingLu = useRef(false);

  useEffect(() => {
    const exigenceEnAttente = (partie?.exigences ?? []).some((e) => !e.resolue);
    if ((exigenceEnAttente || partie?.demandeAncienEnCours) && panneau !== 'succession' && panneau !== 'plus') {
      setModeTemps('pause');
      setPanneau('succession');
    }
  }, [partie?.exigences, partie?.demandeAncienEnCours, panneau]);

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
  // Étape 08, points 3–4 : si l'événement est forcé (scandale / chiffres
  // truqués), `nomMinistre` permet de personnaliser titre et texte.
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

  // Événement étendu pour la carte : le titre et le texte intègrent le nom
  // du ministre pour les événements forcés (point 4 : scandale avec nom).
  const evenementAffichage = useMemo(() => {
    if (!evenementEnAttente?.nomMinistre) return evenementEnAttente?.ev;
    const ev = evenementEnAttente.ev;
    const nom = evenementEnAttente.nomMinistre;
    if (evenementEnAttente.enCoursId === 'scandale_ministre') {
      return {
        ...ev,
        titre: { fr: t('evenements_forces.scandale_titre', { nom }), en: t('evenements_forces.scandale_titre', { nom }) },
        texte: {
          fr: t('evenements_forces.scandale_texte', { nom }),
          en: t('evenements_forces.scandale_texte', { nom }),
        },
      };
    }
    if (evenementEnAttente.enCoursId === 'chiffres_truques_ministre') {
      return {
        ...ev,
        titre: { fr: t('evenements_forces.chiffres_titre', { nom }), en: t('evenements_forces.chiffres_titre', { nom }) },
        texte: {
          fr: t('evenements_forces.chiffres_texte', { nom }),
          en: t('evenements_forces.chiffres_texte', { nom }),
        },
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
  // Quand l'événement est résolu (choix enregistré), la carte se ferme :
  // on ferme aussi le panneau (vide) pour ne pas bloquer le contrôle temps.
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

  // Au démarrage : le briefing s'ouvre (mois 1).
  useEffect(() => {
    if (rapport && !briefingLu.current) {
      setPanneau((cur) => cur ?? 'briefing');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!partie || !rapport) {
    return null;
  }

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
  const barres = zone('barreHaut');
  const droite = zone('colonneDroite');
  const gauche = zone('colonneGauche');
  const gros = zone('basGrosBoutons');
  const petits = zone('basPetitsBoutons');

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

  // Pastille « ! » rouge sur Dossiers : briefing à lire (pas d'alerte ouverte).
  const pastilleDossiers = !briefingLu.current && !alerteActive;

  // Forme des gros boutons (point B5 : 3 ronds, 1 carré — dans l'ordre d'affichage).
  const formeGros: Record<string, 'rond' | 'carre'> = {
    gros_dossiers: 'rond',
    gros_budget: 'rond',
    gros_lois: 'rond',
    gros_diplomatie: 'carre',
  };

  return (
    <div
      data-testid="ecran"
      className="flex h-dvh w-full flex-col overflow-hidden bg-night"
    >
      {/* Conteneur principal : grille de 5 lignes de hauteurs fixes. */}
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-[6px] overflow-hidden px-2 py-2">
        {/* 1. Barre du haut : 4 barres sur une seule ligne (52 px). */}
        <div className="grid h-[52px] grid-cols-4 gap-1.5">
          {barres.map((b) => {
            if (b.id === 'barre_tresor') {
              const c = changementPour.get('tresor');
              return (
                <BarreStat
                  key={b.id}
                  icone={iconeBouton(b.iconeCle)}
                  libelle={b.libelle}
                  valeur={stats.tresor}
                  unite="milliards"
                  positif={(c?.delta ?? 0) >= 0}
                  actif={panneau === 'tresor'}
                  onClick={() => ouvrirPanneau(b.panneau)}
                  largeur={(stats.tresor / stats.pibNominal) * 100}
                  langue={langue}
                />
              );
            }
            if (b.id === 'barre_sante') {
              return (
                <BarreStat
                  key={b.id}
                  icone={iconeBouton(b.iconeCle)}
                  libelle={b.libelle}
                  valeur={indicateurAffiché(partie.ministres, 'sante', stats.sante, partie.niveauDeJeu)}
                  unite="indice"
                  verrouille
                  langue={langue}
                />
              );
            }
            if (b.id === 'barre_popularite') {
              return (
                <BarrePopularite
                  key={b.id}
                  sondage={rapport.sondage}
                  actif={panneau === 'sondage'}
                  onClick={() => ouvrirPanneau(b.panneau)}
                />
              );
            }
            // Capital politique.
            return (
              <BarreStat
                key={b.id}
                icone={iconeBouton(b.iconeCle)}
                libelle={b.libelle}
                valeur={partie.capitalPolitique}
                unite="indice"
                positif
                actif={panneau === 'capital'}
                onClick={() => ouvrirPanneau(b.panneau)}
                largeur={partie.capitalPolitique}
                langue={langue}
              />
            );
          })}
        </div>

        {/* 2. Bande : une ligne (56 px). */}
        <Bandeau
          partie={{
            president: partie.president,
            pays: partie.pays,
            date: partie.date,
            tour: partie.tour,
            mandatsEffectues: partie.mandatsEffectues,
            resultatsElections: partie.resultatsElections,
          }}
          dureeMandat={partie.pays.duree_mandat}
          regime={partie.pays.regime}
          onOuvrirDate={() => setPanneau('date')}
          onOuvrirReglages={ouvrirReglages}
        />
        {afficherBandeauElection && prochaineElection && (
          <button
            type="button"
            onClick={onOuvrirCampagne}
            className="flex min-h-9 items-center justify-center gap-1 rounded-xl border border-gold/50 bg-gold/10 px-2 text-center text-xs font-semibold text-gold"
          >
            {t('etape13.election_dans', {
              count: prochaineElection.distance,
              valeur: rapport.sondageElection?.valeur.toFixed(1) ?? '—',
              marge: rapport.sondageElection?.marge ?? 0,
            })}
          </button>
        )}

        {/* 3. Zone du milieu : 3 colonnes sur la même ligne.
            Point 3 : `fr` (minmax(0, …)) et non `%` : 22+56+22 % + les 12 px
            des gaps dépassaient la largeur de l'écran. */}
        <div
          data-testid="zone-milieu"
          className="grid min-h-0 flex-1 grid-cols-[minmax(0,22fr)_minmax(0,56fr)_minmax(0,22fr)] gap-[6px]"
        >
          {/* Colonne gauche : Âge (verrouillé), PAR MOIS, cadre ⏸▶⏩. */}
          <div data-testid="colonne-gauche" className="flex min-h-0 flex-col gap-[6px]">
            {gauche.map((b) => (
              <BoutonV4
                key={b.id}
                icone={iconeBouton(b.iconeCle)}
                libelle={b.id === 'gauche_age' ? `${t(b.libelle)} ${partie.age ?? partie.president.age ?? 50}` : t(b.libelle)}
                verrouille={b.statut === 'verrouille'}
                actif={panneau === b.panneau}
                compactVertical
                onClick={() => ouvrirPanneau(b.panneau)}
              />
            ))}
            <BoutonV4
              icone={iconeBouton('gauche_parmois')}
              libelle={t('gauche.parmois')}
              actif={panneau === 'tresor'}
              compactVertical
              onClick={() => ouvrirPanneau('tresor')}
            />
            <ControleTemps mode={modeTemps} onChanger={setModeTemps} />
          </div>

          {/* Centre : Avatar grand (60 % de la colonne) + nom, sans carte. */}
          <div
            data-testid="centre"
            className="flex min-h-0 flex-col items-center justify-center gap-2 p-1"
          >
            <div data-testid="avatar-president" className="flex w-full justify-center">
              <Avatar id={partie.president.avatar} taillePourcent={60} />
            </div>
            <span className="font-titre text-sm font-bold text-light">{partie.president.nom}</span>
          </div>

          {/* Colonne droite : Presse, Sondages, Parlement (boutons compacts). */}
          <div data-testid="colonne-droite" className="flex min-h-0 flex-col gap-[6px]">
            {droite.map((b) => (
              <BoutonV4
                key={b.id}
                icone={iconeBouton(b.iconeCle)}
                libelle={t(b.libelle)}
                verrouille={b.statut === 'verrouille'}
                actif={panneau === b.panneau}
                compact
                onClick={() => ouvrirPanneau(b.panneau)}
              />
            ))}
          </div>
        </div>

        {/* 4. Gros boutons : 4 sur une ligne (76 px). */}
        <div className="grid h-[76px] grid-cols-4 gap-1.5">
          {gros.map((b) => (
            <BoutonV4
              key={b.id}
              icone={iconeBouton(b.iconeCle)}
              libelle={t(b.libelle)}
              verrouille={b.statut === 'verrouille'}
              actif={panneau === b.panneau}
              forme={formeGros[b.id] ?? 'carre'}
              verrouEnHaut={b.id === 'gros_lois' || b.id === 'gros_diplomatie'}
              pastille={b.id === 'gros_dossiers' && pastilleDossiers}
              onClick={b.id === 'gros_dossiers' ? ouvrirDossiers : () => ouvrirPanneau(b.panneau)}
            />
          ))}
        </div>

        {/* 5. Petits boutons : 6 sur une ligne (64 px), MAJUSCULES 9 px. */}
        <div className="grid h-[64px] grid-cols-6 gap-1">
          {petits.map((b) => (
            <BoutonV4
              key={b.id}
              icone={iconeBouton(b.iconeCle)}
              libelle={t(b.libelle)}
              verrouille={b.statut === 'verrouille'}
              actif={panneau === b.panneau}
              majuscules
              onClick={() => ouvrirPanneau(b.panneau)}
            />
          ))}
        </div>
      </div>

      {/* Panneau ouvert : fenêtre par-dessus l'écran (avec ✕). */}
      {panneau && (
        <div
          data-testid="panneau"
          className="fixed inset-0 z-20 flex items-center justify-center bg-black/60 p-3"
        >
          <div className="w-full max-w-sm">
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
                  <button
                    type="button"
                    onClick={() => setPanneau(null)}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-light"
                    aria-label={t('panneau.fermer')}
                  >
                    ✕
                  </button>
                </div>
                <CapitalPolitique etat={partie} onDiscours={faireDiscours} />
              </Card>
            )}
            {panneau === 'sondage' && (
              <PanneauSondage
                sondage={rapport.sondage}
                historique={rapports.map((r) => r.sondage)}
                langue={langue}
                onFermer={() => setPanneau(null)}
              />
            )}
            {panneau === 'economie' && (
              <PanneauEconomie
                stats={stats}
                changements={rapport.changements}
                langue={langue}
                onFermer={() => setPanneau(null)}
              />
            )}
            {panneau === 'societe' && (
              <PanneauSociete
                stats={stats}
                changements={rapport.changements}
                ministres={partie.ministres}
                niveauDeJeu={partie.niveauDeJeu}
                langue={langue}
                onFermer={() => setPanneau(null)}
              />
            )}
            {panneau === 'ministres' && (
              <EcranMinistres langue={langue} onFermer={() => setPanneau(null)} />
            )}
            {panneau === 'budget' && (
              <BudgetPanneau
                etat={partie}
                langue={langue}
                onValider={(budget) => {
                  const res = validerBudgetStore(budget);
                  if (res.accepte) setPanneau(null);
                }}
                onAnnuler={() => undefined}
                onFermer={() => setPanneau(null)}
              />
            )}
            {panneau === 'dossiers' && (
              <div className="flex flex-col gap-3">
                <CapitalPolitique etat={partie} onDiscours={faireDiscours} />
                <PanneauRapport12
                  rapports={rapports}
                  langue={langue}
                  onFermer={() => setPanneau(null)}
                />
                <button type="button" onClick={() => { setModeTemps('pause'); setPanneau('plus'); }} className="flex min-h-11 items-center gap-3 rounded-xl border border-gold/40 bg-white/5 px-3 text-left text-sm font-semibold text-gold">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gold/10"><img src={iconeSuccession} alt="" className="h-5 w-5" /></span>
                  {langue === 'en' ? 'Succession' : 'Succession'}
                </button>
              </div>
            )}
            {panneau === 'plus' && <Succession langue={langue} onFermer={() => setPanneau('dossiers')} />}
            {panneau === 'succession' && <Succession langue={langue} onFermer={() => setPanneau(null)} />}
            {panneau === 'briefing' && (
              <Briefing
                rapport={rapport}
                paysId={partie.pays.id}
                langue={langue}
                sondagePrecedent={sondagePrecedent}
                messagesEtape13={rapport.messagesEtape13}
                onFermer={() => setPanneau(null)}
              />
            )}
            {panneau === 'age' && <SanteDirigeant onFermer={() => setPanneau(null)} />}
            {panneau === 'date' && (
              <PanneauDate
                date={partie.date}
                dureeMandat={partie.pays.duree_mandat}
                tour={partie.tour}
                moisMandat={calculerMoisMandat(
                  partie.date,
                  partie.pays.id,
                  partie.tour,
                  partie.resultatsElections,
                )}
                onFermer={() => setPanneau(null)}
              />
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
            {panneau === 'sauvegarder' && (
              <PanneauSauvegarde
                onFermer={() => setPanneau('regler')}
                onSucces={() => { setSauvegardeReussie(true); setPanneau('regler'); }}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
