import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  Briefcase,
  Gavel,
  Scale,
  Users,
  type LucideIcon,
} from "lucide-react";
import Avatar, { AVATARS } from "../components/Avatar";
import Button from "../components/Button";
import Flag from "../components/Flag";
import type {
  Country,
  Genre,
  Ideologie,
  ModeDepart,
  President,
} from "../engine/types";
import { ageInitial, ageMinimum, finNaturelleAffichee } from "../engine/vie";
import { nomPays } from "../utils/format";
import { HABITUDES_PAR_DEFAUT, type HabitudesVie, type FamilleDirigeant } from "../engine/sante";

/** Icône de chaque idéologie. */
const ICONES_IDEOLOGIE: Record<Ideologie, LucideIcon> = {
  gauche: Users,
  centre: Scale,
  droite: Briefcase,
  autoritaire: Gavel,
};

interface ProprietesCreation {
  /** Pays choisi à l'écran précédent (affiché pour confirmation). */
  pays: Country;
  /** Action quand le joueur termine la création du président (mode de départ inclus). */
  onCreer: (president: President, modeDepart: ModeDepart) => void;
  /** Action quand le joueur revient au choix du pays. */
  onRetour: () => void;
}

/**
 * Écran Création du président (étape 02) :
 * nom, genre, avatar (formes simples), parti (nom libre), idéologie.
 */
export default function PresidentCreate({
  pays,
  onCreer,
  onRetour,
}: ProprietesCreation) {
  const { t, i18n } = useTranslation();
  const langue = i18n.language.startsWith("en")
    ? ("en" as const)
    : ("fr" as const);

  const [nom, setNom] = useState("");
  const [genre, setGenre] = useState<Genre>("masculin");
  const [avatar, setAvatar] = useState<string>("couronne");
  const [parti, setParti] = useState("");
  const [ideologie, setIdeologie] = useState<Ideologie>("centre");
  const ageForce = pays.id === "MAR" || pays.id === "SAU";
  const ageMin = ageMinimum(pays.id);
  const [age, setAge] = useState(ageInitial(pays.id, 50));
  // Situation de départ : classique (équilibrée) ou situation réelle de 2026.
  const [modeDepart, setModeDepart] = useState<ModeDepart>("classique");
  const [habitudes, setHabitudes] = useState<HabitudesVie>({ ...HABITUDES_PAR_DEFAUT });
  const [conjoint, setConjoint] = useState(true);
  const [enfants, setEnfants] = useState(2);
  const [traitFamille, setTraitFamille] = useState<FamilleDirigeant["trait"]>("soutien");

  const formulaireValide = nom.trim().length > 0 && parti.trim().length > 0;

  const classesChoix = (choisi: boolean): string =>
    `rounded-xl border p-3 text-left transition ${
      choisi
        ? "border-gold bg-gold/10 text-light"
        : "border-white/10 bg-card text-light hover:border-gold"
    }`;

  return (
    <section className="flex w-full max-w-sm flex-col gap-5">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onRetour}
          aria-label={t("president.retour_choix_pays")}
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-card text-light hover:border-gold"
        >
          <ArrowLeft size={20} aria-hidden />
        </button>
        <h1 className="text-2xl font-bold text-gold">
          {t("ecrans.creation_president")}
        </h1>
      </div>

      {/* Rappel du pays choisi */}
      <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-card px-4 py-3">
        <Flag pays={pays} className="h-6 w-9" />
        <span className="font-semibold text-light">
          {nomPays(pays, langue)}
        </span>
      </div>

      {/* Nom */}
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="nom-president"
          className="text-sm font-semibold text-light"
        >
          {t("president.nom")}
        </label>
        <input
          id="nom-president"
          type="text"
          value={nom}
          maxLength={40}
          onChange={(evenement) => setNom(evenement.target.value)}
          placeholder={t("president.nom_placeholder")}
          className="h-12 w-full rounded-xl border border-white/10 bg-card px-4 text-light placeholder:text-slate-500 focus:border-gold focus:outline-none"
        />
      </div>

      {/* Âge du personnage : seuil constitutionnel, sauf âge monarchique fixé. */}
      <div className="flex flex-col gap-2">
        <label
          htmlFor="age-president"
          className="text-sm font-semibold text-light"
        >
          {t("etape13.creation_age")}
        </label>
        <div className="flex gap-2">
          <input
            id="age-president"
            type="number"
            min={ageMin}
            max={75}
            value={age}
            readOnly={ageForce}
            disabled={ageForce}
            onChange={(evenement) => {
              const valeur = Number(evenement.target.value);
              if (Number.isFinite(valeur))
                setAge(Math.max(ageMin, Math.min(75, valeur)));
            }}
            className="h-12 min-w-0 flex-1 rounded-xl border border-white/10 bg-card px-4 text-light disabled:opacity-70"
          />
          {!ageForce && (
            <Button
              type="button"
              variante="secondaire"
              className="w-auto"
              onClick={() =>
                setAge(ageMin + Math.floor(Math.random() * (76 - ageMin)))
              }
            >
              {t("etape13.age_hasard")}
            </Button>
          )}
        </div>
        {ageForce && (
          <p className="text-xs text-slate-400">{t("etape13.age_force")}</p>
        )}
        <p className="text-xs text-slate-400">
          {t("etape13.fin_naturelle", {
            age: Math.round(finNaturelleAffichee(pays.id, age)),
          })}
        </p>
      </div>

      {/* Étape 13B — hygiène de vie et famille */}
      <section className="flex flex-col gap-2 rounded-xl border border-white/10 bg-card p-3">
        <h2 className="font-semibold text-gold">{langue === "fr" ? "Hygiène de vie et famille" : "Lifestyle and family"}</h2>
        {([
          ["fumeur", "Fumeur", "Smoker", "Risque de décès × 2,8 par rapport à un non-fumeur (Jha, NEJM 2013)."],
          ["poidsNormal", "Poids normal", "Healthy weight", "Participe à la réduction progressive du risque de décès."],
          ["sportRegulier", "Sport régulier", "Regular exercise", "Compte comme activité physique après 12 mois de suite."],
          ["alimentationSaine", "Alimentation saine", "Healthy diet", "Réduit le risque avec les autres habitudes favorables."],
          ["alcoolModere", "Alcool modéré", "Moderate alcohol", "Fait partie des cinq habitudes favorables étudiées."],
        ] as const).map(([cle, fr, en, detail]) => (
          <label key={cle} className="text-sm"><input type="checkbox" checked={habitudes[cle]} onChange={(e) => setHabitudes((h) => ({ ...h, [cle]: e.target.checked }))} /> <span className="ml-2">{langue === "fr" ? fr : en}</span><small className="block pl-6 text-slate-400">{langue === "fr" ? detail : "This choice gradually affects health and life expectancy; changes take effect after 12 consecutive months."}</small></label>
        ))}
        <label className="text-sm"><input type="checkbox" checked={conjoint} onChange={(e) => setConjoint(e.target.checked)} /> <span className="ml-2">{langue === "fr" ? "Conjoint" : "Spouse"}</span><small className="block pl-6 text-slate-400">{langue === "fr" ? "Choix familial initial." : "Initial family setting."}</small></label>
        <label className="text-sm">{langue === "fr" ? "Enfants (0 à 4)" : "Children (0 to 4)"} <select aria-label={langue === "fr" ? "Nombre d'enfants" : "Number of children"} className="ml-2 rounded bg-slate-800 p-1" value={enfants} onChange={(e) => setEnfants(Number(e.target.value))}>{[0,1,2,3,4].map((n) => <option key={n} value={n}>{n}</option>)}</select><small className="block text-slate-400">{langue === "fr" ? "La famille peut soutenir le dirigeant, mais aussi entraîner des événements." : "Family can support the leader, but may also trigger events."}</small></label>
        <label className="text-sm">{langue === "fr" ? "Trait familial" : "Family trait"} <select className="ml-2 rounded bg-slate-800 p-1" value={traitFamille} onChange={(e) => setTraitFamille(e.target.value as FamilleDirigeant["trait"])}><option value="soutien">{langue === "fr" ? "Soutien" : "Supportive"}</option><option value="ambition">{langue === "fr" ? "Ambition" : "Ambitious"}</option><option value="discretion">{langue === "fr" ? "Discrétion" : "Discreet"}</option></select><small className="block text-slate-400">{langue === "fr" ? "Influe sur les événements familiaux possibles." : "Affects possible family events."}</small></label>
      </section>

      {/* Genre */}
      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-light">
          {t("president.genre")}
        </span>
        <div className="grid grid-cols-2 gap-3">
          {(["feminin", "masculin"] as const).map((choix) => (
            <button
              key={choix}
              type="button"
              aria-pressed={genre === choix}
              onClick={() => setGenre(choix)}
              className={`h-12 rounded-xl text-base font-semibold transition ${classesChoix(genre === choix)}`}
            >
              {t(`president.${choix}`)}
            </button>
          ))}
        </div>
      </div>

      {/* Avatar (formes simples, libres de droits) */}
      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-light">
          {t("president.avatar")}
        </span>
        <div className="grid grid-cols-6 gap-2">
          {AVATARS.map((variante) => (
            <button
              key={variante.id}
              type="button"
              aria-label={t(`president.avatars.${variante.id}`)}
              aria-pressed={avatar === variante.id}
              onClick={() => setAvatar(variante.id)}
              className={`flex items-center justify-center rounded-full border-2 p-0.5 transition ${
                avatar === variante.id ? "border-gold" : "border-transparent"
              }`}
            >
              <Avatar id={variante.id} taille={40} />
            </button>
          ))}
        </div>
      </div>

      {/* Parti */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="nom-parti" className="text-sm font-semibold text-light">
          {t("president.parti")}
        </label>
        <input
          id="nom-parti"
          type="text"
          value={parti}
          maxLength={40}
          onChange={(evenement) => setParti(evenement.target.value)}
          placeholder={t("president.parti_placeholder")}
          className="h-12 w-full rounded-xl border border-white/10 bg-card px-4 text-light placeholder:text-slate-500 focus:border-gold focus:outline-none"
        />
      </div>

      {/* Idéologie */}
      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-light">
          {t("president.ideologie")}
        </span>
        <div className="grid grid-cols-2 gap-3">
          {(["gauche", "centre", "droite", "autoritaire"] as const).map(
            (choix) => {
              const Icône = ICONES_IDEOLOGIE[choix];
              return (
                <button
                  key={choix}
                  type="button"
                  aria-pressed={ideologie === choix}
                  onClick={() => setIdeologie(choix)}
                  className={classesChoix(ideologie === choix)}
                >
                  <span className="flex items-center gap-2 font-semibold">
                    <Icône size={18} aria-hidden />
                    {t(`president.ideologies.${choix}`)}
                  </span>
                  <span className="mt-1 block text-xs text-slate-400">
                    {t(`president.descriptions.${choix}`)}
                  </span>
                </button>
              );
            },
          )}
        </div>
      </div>

      {/* Mode de départ : classique ou situation réelle du pays en 2026 */}
      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-light">
          {t("president.mode_depart")}
        </span>
        <div className="flex flex-col gap-3">
          {(
            [
              {
                id: "reel_2026",
                titre: "president.mode_depart_reel",
                description: "president.mode_depart_reel_desc",
              },
              {
                id: "classique",
                titre: "president.mode_depart_classique",
                description: "president.mode_depart_classique_desc",
              },
            ] as const
          ).map((choix) => (
            <button
              key={choix.id}
              type="button"
              aria-pressed={modeDepart === choix.id}
              onClick={() => setModeDepart(choix.id)}
              className={classesChoix(modeDepart === choix.id)}
            >
              <span className="font-semibold">{t(choix.titre)}</span>
              <span className="mt-1 block text-xs text-slate-400">
                {t(choix.description)}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Bouton de validation */}
      {!formulaireValide && (
        <p className="text-xs text-slate-400">{t("president.champs_requis")}</p>
      )}
      <Button
        disabled={!formulaireValide}
        onClick={() => {
          if (!formulaireValide) return;
          onCreer(
            {
              nom: nom.trim(),
              genre,
              avatar,
              parti: parti.trim(),
              ideologie,
              age,
              habitudesInitiales: habitudes,
              familleInitiale: { conjoint, enfants, trait: traitFamille, soutenue: traitFamille === "soutien" },
            },
            modeDepart,
          );
        }}
      >
        {t("president.commencer")}
      </Button>
    </section>
  );
}
