import { describe, expect, it } from 'vitest';
import en from '../en.json';
import fr from '../fr.json';

/**
 * Glob Vite en mode texte (`?raw` : le contenu des fichiers, sans exécuter le
 * code). Tous les fichiers .ts/.tsx de src/. On filtrera les tests
 * (chemin contenant « __tests__ »), qui ne sont pas du code applicatif.
 */
const modules = import.meta.glob('../../**/*.{ts,tsx}', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

/** Liste toutes les clés d'un objet de traduction, y compris imbriquées. */
function cles(objet: unknown, prefixe = ''): string[] {
  return Object.entries(objet as Record<string, unknown>).flatMap(([cle, valeur]) => {
    const chemin = prefixe ? `${prefixe}.${cle}` : cle;
    return valeur && typeof valeur === 'object' ? cles(valeur, chemin) : [chemin];
  });
}

/**
 * Extrait les clés de traduction passées à t('…'), t("…") ou t(`…`) dans src/.
 * On ignore les clés dynamiques (template literals avec `${…}`) et les
 * fichiers de test (chemin contenant « __tests__ »).
 */
function clesUtilisees(): string[] {
  const clesRecues = new Set<string>();
  for (const [chemin, contenu] of Object.entries(modules)) {
    if (chemin.includes('__tests__')) continue;
    // t('a.b') ou t("a.b")
    for (const m of contenu.matchAll(/\bt\(\s*(['"])([a-zA-Z0-9_.]+)\1\s*\)/g)) {
      clesRecues.add(m[2]);
    }
    // t(`a.b`) statique (pas de ${…})
    for (const m of contenu.matchAll(/\bt\(\s*(`)([a-zA-Z0-9_.]+)\1\s*\)/g)) {
      clesRecues.add(m[2]);
    }
  }
  return [...clesRecues];
}

describe("Clés i18n (point C1, corrections série 2)", () => {
  it("toutes les clés utilisées par t(...) existent en français et en anglais", () => {
    const clesFr = new Set(cles(fr));
    const clesEn = new Set(cles(en));
    const manquantesFr = clesUtilisees().filter((k) => !clesFr.has(k));
    const manquantesEn = clesUtilisees().filter((k) => !clesEn.has(k));
    expect(manquantesFr, `clés manquantes en fr : ${manquantesFr.join(', ')}`).toEqual([]);
    expect(manquantesEn, `clés manquantes en en : ${manquantesEn.join(', ')}`).toEqual([]);
  });
});
