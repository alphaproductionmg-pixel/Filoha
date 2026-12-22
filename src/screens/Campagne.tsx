import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowLeft } from "lucide-react";
import Button from "../components/Button";
import Card from "../components/Card";
import BulleInfo from "../components/BulleInfo";
import { profilPaysParId } from "../data/profils";
import { formaterMilliards, formaterMilliardsLocal } from "../utils/format";
import { useJeuStore } from "../store/gameStore";
import type { Langue } from "../engine/types";

export default function Campagne({ onRetour }: { onRetour: () => void }) {
  const partie = useJeuStore((state) => state.partie);
  const rapport = useJeuStore((state) => state.rapport);
  const depenser = useJeuStore((state) => state.depenserCampagne);
  const meeting = useJeuStore((state) => state.faireMeeting);
  const debattre = useJeuStore((state) => state.choisirReponseDebat);
  const { t, i18n } = useTranslation();
  const [message, setMessage] = useState("");
  if (!partie) return null;
  const langue: Langue = i18n.language.startsWith("en") ? "en" : "fr";
  const campagne = partie.campagne ?? {
    depensePctPib: 0,
    meetings: 0,
    debat: 0,
    promesses: 0,
  };
  const montant = partie.statistiques.pibNominal * 0.0005;
  const montantLocal = formaterMilliardsLocal(
    montant,
    partie.pays.id,
    langue,
  );
  const coutFormate = `≈ ${formaterMilliards(montant, langue)}${
    montantLocal ? ` ≈ ${montantLocal}` : ""
  }`;
  const poll = rapport?.sondageElection;
  const contestation =
    profilPaysParId(partie.pays.id)?.mentalite.culture_contestation ?? 0;
  const effets = [
    partie.statistiques.popularite >= 50 ? 2 : -2,
    0,
    contestation >= 50 ? 2 : -2,
  ];
  const peutDebattre = ["FRA", "USA", "BRA", "ARG"].includes(partie.pays.id);
  const afficherResultat = (resultat: { ok: boolean; raison: string }) => {
    setMessage(resultat.ok ? "" : resultat.raison);
  };

  return (
    <section className="flex min-h-dvh w-full items-start justify-center overflow-y-auto bg-ciel-milieu px-4 py-6">
      <section className="flex w-full max-w-sm flex-col gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onRetour}
            aria-label={t("etape13.campagne.retour")}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-creme text-encre"
          >
            <ArrowLeft size={20} />
          </button>
          <h1 className="font-titre text-2xl font-bold text-or">
            {t("etape13.campagne.titre")}
          </h1>
        </div>
        <Card className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold text-encre">
            {t("etape13.campagne.poll")}
          </h2>
          <p className="text-lg font-bold text-or">
            {poll
              ? `${poll.valeur.toFixed(1)} % (±${poll.marge})`
              : t("etape13.campagne.aucun_sondage")}
          </p>
        </Card>
        <Card className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <Button
              disabled={
                campagne.depensePctPib >= 0.1 ||
                partie.statistiques.tresor < montant
              }
              onClick={() => afficherResultat(depenser(0.05))}
            >
              <span>{t("etape13.campagne.depense")}</span>
            </Button>
            <BulleInfo
              categorie="campagne"
              cle="depense"
              etat={partie}
              langue={langue}
              testId="bulle-campagne-depense"
            />
          </div>
          <p className="-mt-2 text-xs text-slate-200">
            {t("etape13.campagne.depense_effet", {
              cout: coutFormate,
            })}
          </p>
          <div className="flex items-center justify-between gap-2">
            <Button
              variante="secondaire"
              disabled={campagne.meetings >= 4 || partie.capitalPolitique < 5}
              onClick={() => afficherResultat(meeting())}
            >
              {t("etape13.campagne.meeting")}
            </Button>
            <BulleInfo
              categorie="campagne"
              cle="meeting"
              etat={partie}
              langue={langue}
              testId="bulle-campagne-meeting"
            />
          </div>
          <p className="-mt-2 text-xs text-slate-200">
            {t("etape13.campagne.meeting_effet")}
          </p>
          {peutDebattre && (
            <>
              <h2 className="pt-2 text-sm font-semibold text-or">
                {t("etape13.campagne.debat")}
              </h2>
              {(["debat_bilan", "debat_unite", "debat_attaque"] as const).map(
                (cle, index) => (
                  <div key={cle} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <Button
                        variante="secondaire"
                        disabled={!!campagne.debatUtilise}
                        onClick={() => afficherResultat(debattre(index))}
                      >
                        {t(`etape13.campagne.${cle}`)}
                      </Button>
                      <BulleInfo
                        categorie="campagne"
                        cle={cle}
                        etat={partie}
                        langue={langue}
                        testId={`bulle-campagne-${cle}`}
                      />
                    </div>
                    <p className="text-xs text-slate-200">
                      {t("etape13.campagne.debat_effet", {
                        effet:
                          effets[index] > 0
                            ? `+${effets[index]}`
                            : effets[index],
                      })}
                    </p>
                  </div>
                ),
              )}
            </>
          )}
          <p className="mt-1 text-xs text-slate-200">
            {t("etape13.campagne.campagne_restante", {
              pct: campagne.depensePctPib.toFixed(2),
              meetings: campagne.meetings,
            })}
          </p>
          {message && (
            <p role="alert" className="text-sm text-down">
              {t(`actions.${message}`, {
                defaultValue: t("etape13.campagne.deja_utilise"),
              })}
            </p>
          )}
        </Card>
        <Button variante="secondaire" onClick={onRetour}>
          {t("etape13.campagne.retour")}
        </Button>
      </section>
    </section>
  );
}
