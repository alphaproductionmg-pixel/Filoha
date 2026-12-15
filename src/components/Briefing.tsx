import { useTranslation } from "react-i18next";
import { AlertTriangle, ChevronUp, ChevronDown, X } from "lucide-react";
import { construireBriefing } from "../engine/briefing";
import { formaterIndice, formaterVariation } from "../utils/format";
import type { Langue, RapportMensuel, SondageMensuel } from "../engine/types";
import Card from "./Card";

interface ProprietesBriefing {
  /** Rapport du mois à résumer. */
  rapport: RapportMensuel;
  /** Identifiant du pays (pour la trajectoire FMI de l'inflation). */
  paysId: string;
  /** Langue de formatage. */
  langue: Langue;
  /** Sondage du mois précédent (null au mois 1 : la ligne affiche alors le
   *  sondage entier ; à partir du mois 2 : sa variation en points, point A6). */
  sondagePrecedent?: SondageMensuel | null;
  /** Messages moteur à présenter au joueur en français ou anglais. */
  messagesEtape13?: Array<{ cle: string; fr: string; en: string }>;
  /** Ferme le panneau Briefing. */
  onFermer?: () => void;
}

/**
 * Briefing du chef de cabinet (étape 04, point 3 / corrections série 3,
 * point A6). À chaque mois, le chef de cabinet résume les alertes et les
 * changements significatifs. Aucune ligne si rien ne dépasse le seuil
 * (briefing bref). Chaque note porte sa cause principale (le mécanisme de
 * plus grande valeur).
 * Ligne du sondage : au mois 1 « Sondage du mois : 54,2 % (±8) » ; à partir
 * du mois 2 « Sondage : +1,2 point » (une variation de pourcentage s'écrit
 * en POINTS, pas en %).
 */
function formaterVariationPopulation(valeur: number, langue: Langue): string {
  const signe = valeur > 0 ? "+" : valeur < 0 ? "−" : "";
  const nombre = new Intl.NumberFormat(langue === "fr" ? "fr-FR" : "en-US", {
    maximumFractionDigits: 0,
  })
    .format(Math.abs(valeur))
    .replace(/[\u00a0\u202f]/g, " ");
  return `${signe}${nombre}`;
}

export default function Briefing({
  rapport,
  paysId,
  langue,
  sondagePrecedent,
  messagesEtape13,
  onFermer,
}: ProprietesBriefing) {
  const { t } = useTranslation();
  const lignes = construireBriefing(rapport, paysId);

  // Ligne du sondage : texte selon le mois (point A6).
  const sondage = rapport.sondage;
  const ligneSondage = lignes.find((l) => l.type === "sondage");
  let texteSondage: string | undefined;
  if (ligneSondage) {
    if (!sondagePrecedent) {
      // Mois 1 : le sondage entier avec sa marge.
      texteSondage = t("briefing.sondage_mois1", {
        valeur: formaterIndice(sondage.valeur, langue),
        marge: formaterIndice(sondage.marge, langue),
      });
    } else {
      // Mois ≥ 2 : variation mensuelle du sondage, en points.
      const variation = sondage.valeur - sondagePrecedent.valeur;
      texteSondage = t("briefing.sondage_variation", {
        variation: formaterVariation(variation, 1, langue),
        point:
          Math.abs(variation) === 1
            ? t("briefing.sondage_point")
            : t("briefing.sondage_points"),
      });
    }
  }

  return (
    <Card className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h2 className="font-titre text-sm font-bold text-gold">
          {t("briefing.titre")}
        </h2>
        {onFermer && (
          <button
            type="button"
            onClick={onFermer}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-light"
            aria-label={t("panneau.fermer")}
          >
            <X size={18} aria-hidden />
          </button>
        )}
      </div>
      {lignes.length === 0 && !rapport.messages?.length ? (
        <p className="text-sm text-slate-400">{t("briefing.rien")}</p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {/* Étape 08, points 4/5 : messages événementiels (crise de coalition,
              départ du technocrate IND) — causes nommées, avant les notes. */}
          {(rapport.messages ?? []).map((msg, i) => (
            <li
              key={`msg-${i}`}
              className="flex items-center gap-2 rounded-lg bg-gold/10 px-2 py-1.5 text-sm text-gold"
            >
              <span className="flex-1">{t(msg.cle, msg.nom ? { nom: msg.nom } : undefined)}</span>
            </li>
          ))}
          {lignes.map((ligne) => {
            const positif = ligne.delta > 0;
            const estSondage = ligne.type === "sondage";
            const texte = estSondage
              ? texteSondage
              : ligne.type === "alerte" && ligne.cle === "coup_detat"
                ? t("briefing.alerte_coup_detat")
                : ligne.type === "alerte" && ligne.cle === "revolution"
                  ? t("briefing.alerte_revolution")
                  : ligne.type === "alerte" && ligne.cle === "crise_marches"
                    ? t("briefing.alerte_crise_marches")
                    : t(ligne.libelle);
            return (
              <li
                key={ligne.cle}
                className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm ${
                  ligne.alerte ? "bg-down/15" : "bg-white/5"
                }`}
              >
                {ligne.alerte && (
                  <AlertTriangle
                    size={14}
                    className="shrink-0 text-down"
                    aria-hidden
                  />
                )}
                <span className="flex-1 text-slate-200">{texte}</span>
                {!estSondage &&
                  ligne.cle !== "budget_en_vigueur" &&
                  (ligne.type !== "alerte" || ligne.delta !== 0) && (
                    <span
                      className={`flex items-center gap-0.5 font-bold ${
                        positif ? "text-up" : "text-down"
                      }`}
                    >
                      {ligne.type === "sondage" ? (
                        ""
                      ) : positif ? (
                        <ChevronUp size={12} aria-hidden />
                      ) : (
                        <ChevronDown size={12} aria-hidden />
                      )}
                      {ligne.cle === "population"
                        ? formaterVariationPopulation(ligne.delta, langue)
                        : formaterVariation(ligne.delta)}
                    </span>
                  )}
              </li>
            );
          })}
        </ul>
      )}
      {!!messagesEtape13?.length && (
        <div className="mt-2 flex flex-col gap-1.5">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-gold">
            {t("etape13.briefing_messages")}
          </h3>
          {messagesEtape13.map((message, index) => (
            <p
              key={`${message.cle}-${index}`}
              className="rounded-lg bg-gold/10 px-3 py-2 text-sm text-light"
            >
              {message[langue]}
            </p>
          ))}
        </div>
      )}
    </Card>
  );
}
