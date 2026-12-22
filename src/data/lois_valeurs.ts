// src/data/lois_valeurs.ts — étape 09C §4a
// Valeurs RÉELLES actuelles (situation au 1er décembre 2026) des 3 lois à curseur, pour les 15 pays.
// Fourni par le vérificateur : NE PAS MODIFIER les valeurs. Une valeur qui semble fausse → a_verifier.md.
//
// salaireMinimum.valeur = montant MENSUEL BRUT en monnaie locale (null = pas de salaire minimum national unique :
//   la loi devient « Créer un salaire minimum », curseur à partir de 0 — plan 09C §4a).
//   Quand la loi fixe un taux horaire, le mensuel = taux × heures indiquées dans `base` (calcul fait ici, une fois).
// ageRetraite.valeur = âge légal de départ (années, décimales = mois : 62,75 = 62 ans 9 mois) pour un homme partant en 2026.
// dureeTravail.valeur = durée légale hebdomadaire (heures).
// verifie : "web-2026-12" = vérifié en ligne le 16/12/2026 (source citée) ;
//           "texte-loi"   = valeur stable tirée du texte de loi cité, non revérifiée en ligne ce jour.

export type IdLoiValeur = 'salaire_minimum' | 'age_retraite' | 'duree_travail';

export interface ValeurReelle {
  valeur: number | null;
  unite: string;
  depuis?: string;          // date d'entrée en vigueur (AAAA-MM-JJ)
  base?: string;            // comment le mensuel est calculé
  source: string;
  url?: string;
  verifie: 'web-2026-12' | 'texte-loi';
  note?: string;
}

export interface LoisValeursPays {
  monnaie: string;          // code ISO 4217
  salaireMinimum: ValeurReelle;
  ageRetraite: ValeurReelle;
  dureeTravail: ValeurReelle;
}

export const LOIS_VALEURS: Record<string, LoisValeursPays> = {
  MDG: {
    monnaie: 'MGA',
    salaireMinimum: { valeur: 315000, unite: 'Ar / mois', depuis: '2026-10-01', base: 'SME non agricole, mensuel',
      source: 'Décret n° 2026-1358 du 2 juin 2026', verifie: 'web-2026-12',
      note: 'Secteur privé non agricole. Environ 90 % des emplois sont informels.' },
    ageRetraite: { valeur: 60, unite: 'ans', source: 'CNaPS (régime général des salariés)', verifie: 'texte-loi' },
    dureeTravail: { valeur: 40, unite: 'h / semaine', source: 'Code du travail (loi n° 2024-014), 173,33 h par mois', verifie: 'texte-loi' },
  },
  FRA: {
    monnaie: 'EUR',
    salaireMinimum: { valeur: 1897.35, unite: '€ brut / mois', depuis: '2026-12-01', base: '12,51 € × 151,67 h (35 h)',
      source: 'Décret n° 2026-1082 du 25 novembre 2026 (JORF du 26/11/2026)',
      url: 'https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000055143987', verifie: 'web-2026-12' },
    ageRetraite: { valeur: 62.75, unite: 'ans', source: 'Suspension de la réforme 2023 (départs à partir du 1er septembre 2026) : 62 ans 9 mois pour les générations 1963–mars 1965',
      url: 'https://www.toutsurmesfinances.com/retraite/age-legal-depart-retraite.html', verifie: 'web-2026-12',
      note: 'Suspension jusqu\'au 1er janvier 2028 ; cible de la loi de 2023 : 64 ans.' },
    dureeTravail: { valeur: 35, unite: 'h / semaine', source: 'Code du travail, art. L3121-27', verifie: 'texte-loi' },
  },
  USA: {
    monnaie: 'USD',
    salaireMinimum: { valeur: 1256.67, unite: '$ / mois', depuis: '2009-07-24', base: '7,25 $ × 2 080 h ÷ 12',
      source: 'Fair Labor Standards Act (salaire minimum fédéral)', verifie: 'texte-loi',
      note: 'Beaucoup d\'États ont un minimum plus élevé ; le jeu utilise le minimum fédéral.' },
    ageRetraite: { valeur: 67, unite: 'ans', source: 'Social Security, « full retirement age » (nés en 1960 et après)', verifie: 'texte-loi' },
    dureeTravail: { valeur: 40, unite: 'h / semaine', source: 'Fair Labor Standards Act (heures supplémentaires au-delà de 40 h)', verifie: 'texte-loi' },
  },
  CHN: {
    monnaie: 'CNY',
    salaireMinimum: { valeur: null, unite: '¥ / mois', source: 'Dispositions sur le salaire minimum (2004) : montants fixés par chaque province',
      url: 'https://rsj.sh.gov.cn/tzcjd_17352_17352/20250714/t0035_1434105.html', verifie: 'web-2026-12',
      note: 'Pas de montant national unique. Exemple : Shanghai 2 740 ¥ / mois depuis le 1er juillet 2025 (le plus élevé).' },
    ageRetraite: { valeur: 60, unite: 'ans', source: 'Décision de l\'ANP (sept. 2024) : relèvement progressif de 60 à 63 ans (hommes) à partir de 2025',
      verifie: 'texte-loi', note: '+1 mois tous les 4 mois : environ 60 ans 5 mois pour un départ fin 2026. Femmes : 50/55 ans vers 55/58.' },
    dureeTravail: { valeur: 40, unite: 'h / semaine', source: 'Règlement du Conseil des affaires d\'État sur la durée du travail (1995)', verifie: 'texte-loi' },
  },
  RUS: {
    monnaie: 'RUB',
    salaireMinimum: { valeur: 27093, unite: '₽ / mois', depuis: '2026-01-01', base: 'MROT fédéral, mensuel',
      source: 'Loi fédérale n° 82-FZ, modifiée par la loi n° 429-FZ du 28/11/2025',
      url: 'https://www.consultant.ru/law/ref/mrot/2026/', verifie: 'web-2026-12',
      note: 'Les régions peuvent fixer plus (Moscou 39 730 ₽).' },
    ageRetraite: { valeur: 64, unite: 'ans', source: 'Loi n° 350-FZ (2018) : passage progressif à 65 ans (hommes) / 60 ans (femmes) d\'ici 2028',
      verifie: 'texte-loi', note: 'En 2026 : 64 ans hommes, 59 ans femmes.' },
    dureeTravail: { valeur: 40, unite: 'h / semaine', source: 'Code du travail, art. 91', verifie: 'texte-loi' },
  },
  BRA: {
    monnaie: 'BRL',
    salaireMinimum: { valeur: 1621, unite: 'R$ / mois', depuis: '2026-01-01', base: 'mensuel (220 h)',
      source: 'Décret n° 12.797 du 23/12/2025',
      url: 'https://valor.globo.com/brasil/noticia/2025/12/24/decreto-fixa-valor-do-salario-minimo-em-r-1621-a-partir-de-1o-de-janeiro-de-2026.ghtml', verifie: 'web-2026-12' },
    ageRetraite: { valeur: 65, unite: 'ans', source: 'Amendement constitutionnel n° 103/2019 (65 ans hommes, 62 ans femmes)', verifie: 'texte-loi' },
    dureeTravail: { valeur: 44, unite: 'h / semaine', source: 'Constitution, art. 7, XIII', verifie: 'texte-loi' },
  },
  NGA: {
    monnaie: 'NGN',
    salaireMinimum: { valeur: 70000, unite: '₦ / mois', depuis: '2024-07-29', base: 'mensuel',
      source: 'National Minimum Wage (Amendment) Act 2024',
      url: 'https://www.thisdaylive.com/2026/10/16/minimum-wage-review-due-in-june-2027-fg-tells-labour/', verifie: 'web-2026-12',
      note: 'Révision prévue le 1er juin 2027 (le syndicat NLC demande plus tôt). Entreprises de 25 salariés et plus.' },
    ageRetraite: { valeur: 60, unite: 'ans', source: 'Public Service Rules (60 ans ou 35 ans de service)', verifie: 'texte-loi' },
    dureeTravail: { valeur: 40, unite: 'h / semaine', source: 'Labour Act (pratique légale 8 h × 5 jours)', verifie: 'texte-loi' },
  },
  IND: {
    monnaie: 'INR',
    salaireMinimum: { valeur: null, unite: '₹ / mois', source: 'Code on Wages 2019, art. 9 ; règles centrales du 8 mai 2026 : plancher national pas encore fixé',
      url: 'https://kredily.com/minimum-wages-india/', verifie: 'web-2026-12',
      note: 'Montants fixés par chaque État (ex. Delhi, non qualifié : 18 456 ₹ / mois). Ancien plancher indicatif : 176–178 ₹ / jour, sans force légale.' },
    ageRetraite: { valeur: 60, unite: 'ans', source: 'Fonction publique centrale (FR 56) ; EPFO : pension à 58 ans', verifie: 'texte-loi' },
    dureeTravail: { valeur: 48, unite: 'h / semaine', source: 'Occupational Safety, Health and Working Conditions Code 2020', verifie: 'texte-loi' },
  },
  DEU: {
    monnaie: 'EUR',
    salaireMinimum: { valeur: 2409.33, unite: '€ brut / mois', depuis: '2026-01-01', base: '13,90 € × 40 h × 52 ÷ 12',
      source: '5e règlement d\'adaptation du salaire minimum (Bundeskabinett, 29/10/2025)',
      url: 'https://www.bmas.de/DE/Service/Presse/Pressemitteilungen/2025/mindestlohn-steigt-zum-ersten-januar-2026.html', verifie: 'web-2026-12',
      note: 'Déjà décidé : 14,60 € de l\'heure au 1er janvier 2027.' },
    ageRetraite: { valeur: 66.33, unite: 'ans', source: 'SGB VI § 235 : 66 ans 4 mois pour les nés en 1960 (passage à 67 ans)', verifie: 'texte-loi' },
    dureeTravail: { valeur: 48, unite: 'h / semaine', source: 'Arbeitszeitgesetz § 3 (8 h × 6 jours ouvrables)', verifie: 'texte-loi',
      note: 'Maximum légal ; la durée habituelle des conventions est plus basse (≈ 38 h).' },
  },
  JPN: {
    monnaie: 'JPY',
    salaireMinimum: { valeur: 204013, unite: '¥ / mois', depuis: '2026-10-01', base: '1 177 ¥ (moyenne nationale pondérée) × 40 h × 52 ÷ 12',
      source: 'Ministère de la Santé, du Travail et des Affaires sociales : minima régionaux 2026 (moyenne pondérée 1 177 ¥ / h)',
      url: 'https://www.mhlw.go.jp/stf/newpage_75950.html', verifie: 'web-2026-12',
      note: 'Fixé par préfecture (de 1 085 à 1 280 ¥ / h).' },
    ageRetraite: { valeur: 65, unite: 'ans', source: 'Pension nationale (kosei nenkin), âge normal 65 ans', verifie: 'texte-loi' },
    dureeTravail: { valeur: 40, unite: 'h / semaine', source: 'Loi sur les normes du travail, art. 32', verifie: 'texte-loi' },
  },
  ZAF: {
    monnaie: 'ZAR',
    salaireMinimum: { valeur: 5894.85, unite: 'R / mois', depuis: '2026-03-01', base: '30,23 R × 45 h × 52 ÷ 12',
      source: 'National Minimum Wage, Government Gazette n° 54075 (3/02/2026)',
      url: 'https://www.sanews.gov.za/south-africa/national-minimum-wage-rise-r3023-hour-march', verifie: 'web-2026-12' },
    ageRetraite: { valeur: 60, unite: 'ans', source: 'Social Assistance Act (pension de vieillesse dès 60 ans)', verifie: 'texte-loi',
      note: 'Pas d\'âge légal de retraite dans le privé.' },
    dureeTravail: { valeur: 45, unite: 'h / semaine', source: 'Basic Conditions of Employment Act, art. 9', verifie: 'texte-loi' },
  },
  MAR: {
    monnaie: 'MAD',
    salaireMinimum: { valeur: 3422.72, unite: 'DH brut / mois', depuis: '2026-01-01', base: '17,92 DH × 191 h',
      source: 'Décret n° 2.25.983 du 29/12/2025 (BO n° 7469)',
      url: 'https://wafir.ma/fr/guide/smig-smag-maroc-2026-revalorisation-secteurs', verifie: 'web-2026-12',
      note: 'SMIG (activités non agricoles). Agriculture (SMAG) : ≈ 97,44 DH / jour.' },
    ageRetraite: { valeur: 60, unite: 'ans', source: 'CNSS (secteur privé) ; fonctionnaires : 63 ans depuis la réforme de 2016', verifie: 'texte-loi' },
    dureeTravail: { valeur: 44, unite: 'h / semaine', source: 'Code du travail, art. 184 (2 288 h / an)', verifie: 'web-2026-12' },
  },
  EGY: {
    monnaie: 'EGP',
    salaireMinimum: { valeur: 7000, unite: 'E£ / mois', depuis: '2025-03-01', base: 'mensuel, secteur privé',
      source: 'Conseil national des salaires (décision de février 2025)',
      url: 'https://lawzana.com/article/employment-law/egypt-minimum-wage-2027-private-sector-floor-rises-to-egp-8500-489', verifie: 'web-2026-12',
      note: 'Déjà décidé le 15/11/2026 : 8 500 E£ au 1er janvier 2027.' },
    ageRetraite: { valeur: 60, unite: 'ans', source: 'Loi n° 148/2019 sur les assurances sociales (60 ans, vers 65 ans d\'ici 2040)', verifie: 'texte-loi' },
    dureeTravail: { valeur: 48, unite: 'h / semaine', source: 'Loi du travail (8 h × 6 jours)', verifie: 'texte-loi' },
  },
  SAU: {
    monnaie: 'SAR',
    salaireMinimum: { valeur: null, unite: 'SR / mois', source: 'Pas de salaire minimum légal général',
      verifie: 'texte-loi', note: 'Règle Nitaqat : un Saoudien compte pleinement à partir de 4 000 SR / mois. Rien pour les travailleurs étrangers.' },
    ageRetraite: { valeur: 58, unite: 'ans', source: 'Ancienne loi (60 ans hégiriens ≈ 58 ans) pour les cotisants actuels ; nouvelle loi du 3/07/2024 : 65 ans pour les nouveaux',
      url: 'https://global.lockton.com/us/en/news-insights/saudi-arabia-introduces-new-social-insurance-reforms', verifie: 'web-2026-12' },
    dureeTravail: { valeur: 48, unite: 'h / semaine', source: 'Loi du travail, art. 98', verifie: 'texte-loi' },
  },
  ARG: {
    monnaie: 'ARS',
    salaireMinimum: { valeur: 406400, unite: '$ / mois', depuis: '2026-12-01', base: 'SMVM mensuel, journée complète',
      source: 'Résolution 4/2026 du Conseil national de l\'emploi (BO du 2/09/2026)',
      url: 'https://www.argentina.gob.ar/trabajo/consejodelsalario', verifie: 'web-2026-12',
      note: 'Augmente chaque mois (391 200 en octobre, 398 800 en novembre).' },
    ageRetraite: { valeur: 65, unite: 'ans', source: 'Loi n° 24.241 (65 ans hommes, 60 ans femmes)', verifie: 'texte-loi' },
    dureeTravail: { valeur: 48, unite: 'h / semaine', source: 'Loi n° 11.544', verifie: 'texte-loi' },
  },
};
