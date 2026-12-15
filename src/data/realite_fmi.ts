// Prévisions FMI (World Economic Outlook, DataMapper), 2026–2031. Téléchargées le 14/12/2026 par le vérificateur.
// null = pas de prévision FMI.
export const ANNEES_FMI_PREVISION = [2026, 2027, 2028, 2029, 2030, 2031] as const;
export const REALITE_FMI: Record<string, { croissance: (number | null)[]; inflation: (number | null)[]; chomage: (number | null)[]; dettePctPib: (number | null)[] }> = {
  MDG: { croissance: [3.8, 4.5, 4.6, 4.7, 4.8, 4.8], inflation: [8.4, 8, 6.5, 6, 5.5, 5], chomage: [null, null, null, null, null, null], dettePctPib: [49.8, 50.6, 50.9, 50.9, 49.9, 49.7] },
  FRA: { croissance: [0.4, 0.7, 1.2, 1.1, 1.1, 1.1], inflation: [2.4, 2.2, 1.9, 1.9, 1.9, 1.8], chomage: [8.4, 8.3, 7.9, 7.7, 7.6, 7.5], dettePctPib: [118.5, 120.4, 121.7, 122.6, 123.2, 123.6] },
  USA: { croissance: [2.3, 2.3, 2.1, 1.9, 1.8, 1.8], inflation: [3.6, 2.8, 2.1, 1.9, 1.9, 1.9], chomage: [4.2, 4, 4, 3.9, 3.9, 3.9], dettePctPib: [126.8, 128.7, 132.3, 136.4, 140.7, 145] },
  CHN: { croissance: [4.5, 4, 4, 3.7, 3.3, 3.3], inflation: [1, 1.4, 1.6, 1.9, 2, 2], chomage: [5.1, 5.1, 5.1, 5.1, 5.1, 5.1], dettePctPib: [104.4, 109.1, 113.2, 116.4, 119.5, 122.1] },
  RUS: { croissance: [0.9, 0.9, 1, 1, 1, 1], inflation: [6.1, 4.8, 4, 4, 4, 4], chomage: [2.2, 2.4, 3.3, 3.6, 3.8, 4], dettePctPib: [19.3, 22.2, 24.8, 27.2, 29.1, 30.7] },
  BRA: { croissance: [2.2, 1.9, 2.4, 2.5, 2.5, 2.5], inflation: [4.4, 4.1, 3.1, 3, 3, 3], chomage: [6.2, 6.8, 7.2, 7.4, 7.4, 7.4], dettePctPib: [97, 99.3, 101.3, 103.2, 104.5, 105.3] },
  NGA: { croissance: [4.2, 4.3, 4.1, 4.2, 4.2, 4.2], inflation: [15.6, 14.7, 13.3, 11.5, 10.5, 10], chomage: [null, null, null, null, null, null], dettePctPib: [34.6, 32.8, 32.9, 32.5, 32.2, 31.9] },
  IND: { croissance: [7, 7, 6.9, 6.9, 6.8, 6.8], inflation: [5, 4.4, 3.9, 4, 4, 4], chomage: [5, 5, 5, 5, 5, 5], dettePctPib: [83.1, 81.3, 79.8, 78.4, 77, 75.1] },
  DEU: { croissance: [1.3, 1.1, 1.1, 0.9, 0.7, 0.6], inflation: [2.7, 3.1, 2, 2.1, 2.1, 2.1], chomage: [4, 3.7, 3.3, 3, 2.9, 2.9], dettePctPib: [64.6, 66.9, 69.3, 71.5, 73.6, 75.6] },
  JPN: { croissance: [0.7, 0.7, 0.6, 0.6, 0.6, 0.6], inflation: [2, 2.6, 2, 2, 2, 2], chomage: [2.5, 2.5, 2.5, 2.5, 2.5, 2.5], dettePctPib: [199.4, 196.4, 193.8, 191.5, 190.1, 188.9] },
  ZAF: { croissance: [1, 1.3, 1.5, 1.7, 1.8, 1.8], inflation: [4.4, 3.9, 3.3, 3, 3, 3], chomage: [33.2, 33, 32.7, 32.4, 32, 31.9], dettePctPib: [78, 78.1, 78.8, 79.5, 79.7, 79.8] },
  MAR: { croissance: [4.5, 4.2, 4.4, 4.4, 4.1, 4], inflation: [0.9, 1.4, 1.7, 2, 2, 2], chomage: [12.2, 11.3, 11, 11, 11, 11], dettePctPib: [66.6, 66.2, 65.3, 63.9, 62.6, 61.6] },
  EGY: { croissance: [5.1, 4.7, 5, 5.5, 4.8, 4.8], inflation: [13.3, 14.8, 8.9, 6.5, 5.8, 5.4], chomage: [null, null, null, null, null, null], dettePctPib: [84, 82.9, 81.4, 78, 75, 71.5] },
  SAU: { croissance: [-3.3, 7.9, 4.8, 3.4, 3.5, 3.6], inflation: [1.9, 2.2, 2, 2, 2, 2], chomage: [null, null, null, null, null, null], dettePctPib: [35.4, 37.3, 40.2, 43.1, 45.9, 48.7] },
  ARG: { croissance: [2.1, 3.5, 4.2, 3.8, 3.3, 3], inflation: [32.5, 21.2, 14.8, 9.6, 7.5, 7.5], chomage: [7.6, 7.1, 6.5, 6.5, 6.5, 6.5], dettePctPib: [69.3, 70.4, 65.6, 60.3, 56.7, 53.9] },
};
