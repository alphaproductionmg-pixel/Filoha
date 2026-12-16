import { describe, expect, it } from 'vitest';
import { PAYS } from '../../data/countries';
import { creerDeputes, intentionVoteEstimee, intentionVoteReelle } from '../deputes';

describe('députés déterministes', () => {
  const mdg = PAYS.find((pays) => pays.id === 'MDG')!;
  it('recrée les mêmes identités, partis, régions et camps pour une graine donnée', () => {
    const a = creerDeputes({ seed: 17, pays: mdg });
    const b = creerDeputes({ seed: 17, pays: mdg });
    expect(a).toEqual(b);
    expect(a).toHaveLength(163);
    expect(new Set(a.map((d) => d.region)).size).toBe(23);
  });

  it('respecte les effectifs MDG officiels du réglage', () => {
    const counts = creerDeputes({ seed: 2, pays: mdg }).reduce<Record<string, number>>((total, depute) => {
      total[depute.parti] = (total[depute.parti] ?? 0) + 1;
      return total;
    }, {});
    expect(counts.IRMAR).toBe(84);
    expect(counts.independants).toBe(50);
    expect(counts.Firaisankina).toBe(22);
    expect(counts.autres).toBe(7);
  });

  it('garde les frondeurs IRMAR entre 5 % et 20 % sur un ensemble de graines', () => {
    let frondeurs = 0;
    for (let seed = 1; seed <= 50; seed++) frondeurs += creerDeputes({ seed, pays: mdg }).filter((d) => d.parti === 'IRMAR' && d.vraiCamp === 'frondeur').length;
    const proportion = frondeurs / (84 * 50);
    expect(proportion).toBeGreaterThanOrEqual(0.05);
    expect(proportion).toBeLessThanOrEqual(0.2);
  });

  it('affiche estimation du parti aux inconnus et le vrai camp après enquête', () => {
    const depute = creerDeputes({ seed: 19, pays: mdg })[0];
    expect(intentionVoteEstimee(50)).toBe(50);
    expect(intentionVoteReelle(depute, 50)).toBe(Math.max(0, Math.min(100, 50 + (depute.vraiCamp === 'fidèle' ? 10 : depute.vraiCamp === 'frondeur' ? -25 : 0) + depute.ecart)));
  });

  it('n’utilise pas de députés nominatifs en Chine ni en Arabie saoudite', () => {
    expect(creerDeputes({ seed: 1, pays: PAYS.find((p) => p.id === 'CHN')! })).toEqual([]);
    expect(creerDeputes({ seed: 1, pays: PAYS.find((p) => p.id === 'SAU')! })).toEqual([]);
  });
});
