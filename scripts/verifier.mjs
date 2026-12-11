#!/usr/bin/env node
/**
 * Filoha - verification complete AVANT de dire « fait » (regle AGENTS 23).
 * Outil ecrit par le verificateur : ne pas le modifier sans demande.
 *
 * Utilisation :
 *   npm run verifier                      -> tous les controles
 *   npm run verifier -- --nouvelle-reference
 *        -> SEULEMENT si le plan de l'etape dit que les resultats « sans action »
 *           changent : remplace docs/verification/audit_reference.txt et l'ecrit
 *           dans le resume (a expliquer dans JOURNAL.md).
 *
 * Resultat : un tableau OK / ECHEC / ATTENTION. Code de sortie 1 s'il y a un ECHEC.
 * Colle le tableau final dans JOURNAL.md et dans la description de la PR.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const RACINE = process.cwd();
const NOUVELLE_REFERENCE = process.argv.includes('--nouvelle-reference');
const DOSSIER_VERIF = join(RACINE, 'docs', 'verification');
const REFERENCE_AUDIT = join(DOSSIER_VERIF, 'audit_reference.txt');
const AUDIT_ACTUEL = join(DOSSIER_VERIF, 'audit_actuel.txt');
const FICHIERS_PROTEGES = join(DOSSIER_VERIF, 'fichiers_proteges.sha256');

/** Resultats : { nom, statut: 'OK'|'ECHEC'|'ATTENTION', detail } */
const resultats = [];
function noter(nom, statut, detail = '') {
  resultats.push({ nom, statut, detail });
  const signe = statut === 'OK' ? '[OK]' : statut === 'ECHEC' ? '[ECHEC]' : '[ATTENTION]';
  console.log(`${signe} ${nom}${detail ? ' - ' + detail : ''}`);
}

function lancer(commande, args, env = {}) {
  const r = spawnSync(commande, args, {
    cwd: RACINE,
    encoding: 'utf8',
    shell: process.platform === 'win32',
    env: { ...process.env, FORCE_COLOR: '0', NO_COLOR: '1', ...env },
    maxBuffer: 64 * 1024 * 1024,
  });
  return { code: r.status ?? 1, sortie: `${r.stdout ?? ''}\n${r.stderr ?? ''}` };
}

function dernieresLignes(texte, n = 25) {
  return texte.split('\n').filter((l) => l.trim() !== '').slice(-n).join('\n');
}

/** Liste recursive des fichiers d'un dossier. */
function fichiers(dossier) {
  if (!existsSync(dossier)) return [];
  const res = [];
  for (const nom of readdirSync(dossier)) {
    const chemin = join(dossier, nom);
    if (statSync(chemin).isDirectory()) res.push(...fichiers(chemin));
    else res.push(chemin);
  }
  return res;
}

const estTest = (f) => /__tests__|\.test\.(ts|tsx)$/.test(f);
const estCode = (f) => /\.(ts|tsx)$/.test(f);

/** Toutes les cles d'un objet JSON imbrique, sous forme « a.b.c ». */
function cles(objet, prefixe = '') {
  const res = [];
  for (const [k, v] of Object.entries(objet)) {
    const c = prefixe ? `${prefixe}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) res.push(...cles(v, c));
    else res.push(c);
  }
  return res;
}

console.log('=== FILOHA : verification complete ===\n');

// 1. TypeScript
{
  const r = lancer('npx', ['tsc', '--noEmit']);
  const nb = (r.sortie.match(/error TS/g) ?? []).length;
  if (r.code === 0) noter('1. TypeScript (tsc --noEmit)', 'OK', '0 erreur');
  else noter('1. TypeScript (tsc --noEmit)', 'ECHEC', `${nb} erreur(s)\n${dernieresLignes(r.sortie, 15)}`);
}

// 2. Tests x3 (detecte les tests instables)
{
  const comptes = [];
  let echec = '';
  for (let i = 1; i <= 3; i += 1) {
    const r = lancer('npx', ['vitest', 'run']);
    const m = r.sortie.match(/Tests\s+(?:(\d+)\s+failed\s+\|\s+)?(\d+)\s+passed\s+\((\d+)\)/);
    if (r.code !== 0 || !m || m[1]) {
      echec = `passage ${i} : tests en echec\n${dernieresLignes(r.sortie, 25)}`;
      break;
    }
    comptes.push(Number(m[3]));
  }
  if (echec) noter('2. Tests (vitest x3)', 'ECHEC', echec);
  else if (new Set(comptes).size !== 1) noter('2. Tests (vitest x3)', 'ECHEC', `nombre de tests different selon les passages : ${comptes.join(' / ')}`);
  else noter('2. Tests (vitest x3)', 'OK', `${comptes[0]} tests verts, 3 fois de suite`);
}

// 3. Build
{
  const r = lancer('npm', ['run', 'build']);
  if (r.code === 0) noter('3. Build (npm run build)', 'OK');
  else noter('3. Build (npm run build)', 'ECHEC', dernieresLignes(r.sortie, 15));
}

// 4. Audit 15 pays x 10 ans (regle 21) compare a la reference
{
  const r = lancer('npx', ['vitest', 'run', '--config', 'scripts/audit/vitest.audit.config.ts']);
  const debut = r.sortie.indexOf('DEBUT_AUDIT');
  const fin = r.sortie.indexOf('FIN_AUDIT');
  if (r.code !== 0 || debut < 0 || fin < 0) {
    noter('4. Audit 15 pays x 10 ans', 'ECHEC', `l'audit n'a pas tourne\n${dernieresLignes(r.sortie, 15)}`);
  } else {
    const audit = r.sortie.slice(debut + 'DEBUT_AUDIT'.length, fin).trim() + '\n';
    writeFileSync(AUDIT_ACTUEL, audit, 'utf8');
    const extraireAlertes = (texte) => {
      const lignes = texte.split('\n');
      const i = lignes.findIndex((l) => l.startsWith('=== ALERTES A'));
      const j = lignes.findIndex((l, k) => k > i && l.startsWith('=== B.'));
      return i < 0 ? [] : lignes.slice(i + 1, j < 0 ? undefined : j).filter((l) => l.trim() !== '');
    };
    const alertesA = extraireAlertes(audit);
    // Alertes deja connues et expliquees (presentes dans la reference) : USA armee = 100
    // (donnee reelle), ARG inflation qui suit la trajectoire du FMI.
    const alertesConnues = new Set(existsSync(REFERENCE_AUDIT) ? extraireAlertes(readFileSync(REFERENCE_AUDIT, 'utf8')) : []);
    if (NOUVELLE_REFERENCE) {
      writeFileSync(REFERENCE_AUDIT, audit, 'utf8');
      noter('4. Audit 15 pays x 10 ans', 'ATTENTION', 'NOUVELLE REFERENCE ecrite : a justifier dans JOURNAL.md (le plan doit le prevoir)');
    } else if (!existsSync(REFERENCE_AUDIT)) {
      noter('4. Audit 15 pays x 10 ans', 'ECHEC', 'docs/verification/audit_reference.txt manquant');
    } else {
      const ref = readFileSync(REFERENCE_AUDIT, 'utf8').split('\n');
      const act = audit.split('\n');
      const diffs = [];
      for (let k = 0; k < Math.max(ref.length, act.length); k += 1) {
        if ((ref[k] ?? '') !== (act[k] ?? '')) diffs.push(`ligne ${k + 1}\n  avant : ${ref[k] ?? '(rien)'}\n  apres : ${act[k] ?? '(rien)'}`);
      }
      if (diffs.length === 0) noter('4. Audit 15 pays x 10 ans', 'OK', 'IDENTIQUE a la reference');
      else noter('4. Audit 15 pays x 10 ans', 'ECHEC', `${diffs.length} ligne(s) differente(s) de la reference (voir docs/verification/audit_actuel.txt) :\n${diffs.slice(0, 12).join('\n')}`);
    }
    const nouvelles = alertesA.filter((l) => !alertesConnues.has(l));
    if (nouvelles.length > 0) noter('4b. Alertes de realisme (audit A)', 'ATTENTION', `${nouvelles.length} NOUVELLE(S) alerte(s) : a expliquer dans JOURNAL.md et a signaler au proprietaire\n${nouvelles.slice(0, 10).join('\n')}`);
    else noter('4b. Alertes de realisme (audit A)', 'OK', `aucune nouvelle alerte (${alertesA.length} deja connue(s))`);
  }
}

// 5. Fichiers proteges (ecrits par le verificateur, ne doivent pas changer)
{
  if (!existsSync(FICHIERS_PROTEGES)) {
    noter('5. Fichiers proteges', 'OK', 'aucun fichier protege pour le moment');
  } else {
    const erreurs = [];
    let nb = 0;
    for (const ligne of readFileSync(FICHIERS_PROTEGES, 'utf8').split('\n')) {
      const m = ligne.trim().match(/^([0-9a-f]{64})\s+\*?(.+)$/);
      if (!m) continue;
      nb += 1;
      const chemin = join(RACINE, m[2]);
      if (!existsSync(chemin)) { erreurs.push(`manquant : ${m[2]}`); continue; }
      const sha = createHash('sha256').update(readFileSync(chemin)).digest('hex');
      if (sha !== m[1]) erreurs.push(`MODIFIE : ${m[2]}`);
    }
    if (erreurs.length === 0) noter('5. Fichiers proteges', 'OK', `${nb} fichier(s) intact(s)`);
    else noter('5. Fichiers proteges', 'ECHEC', erreurs.join('\n'));
  }
}

// 6. Regles du code
{
  const src = fichiers(join(RACINE, 'src')).filter((f) => estCode(f) && !estTest(f));
  const lire = (f) => readFileSync(f, 'utf8');
  const rel = (f) => relative(RACINE, f);
  const problemes = [];

  // 6a. Moteur deterministe : pas de Math.random dans src/engine (utiliser le generateur nomme).
  for (const f of src.filter((x) => rel(x).startsWith(join('src', 'engine')))) {
    if (/Math\.random\s*\(/.test(lire(f))) problemes.push(`${rel(f)} : Math.random interdit dans le moteur (utiliser le generateur de hasard nomme)`);
  }
  // 6b. Pas de console.log / console.debug oublies.
  for (const f of src) {
    if (/console\.(log|debug)\s*\(/.test(lire(f))) problemes.push(`${rel(f)} : console.log oublie`);
  }
  // 6c. Icones = images (pas d'emoji dans l'interface). Les commentaires et le
  //     signe de fermeture « x » (U+2715) sont autorises.
  const emoji = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}]/u;
  const commentaire = /^\s*(\/\/|\/\*|\*|\{\s*\/\*)/;
  for (const f of src.filter((x) => /^src[\\/](components|screens|ui)[\\/]/.test(rel(x)))) {
    lire(f).split('\n').forEach((l, i) => {
      if (emoji.test(l) && !commentaire.test(l)) problemes.push(`${rel(f)}:${i + 1} : emoji dans l'interface (les icones doivent etre des images)`);
    });
  }
  // 6d. Le navigateur du joueur n'est pas le serveur : pas de localhost.
  for (const f of src) {
    if (/localhost|127\.0\.0\.1/.test(lire(f))) problemes.push(`${rel(f)} : adresse localhost interdite`);
  }
  if (problemes.length === 0) noter('6. Regles du code', 'OK', 'hasard, console, emoji, localhost');
  else noter('6. Regles du code', 'ECHEC', problemes.slice(0, 20).join('\n'));
}

// 7. Traductions : memes cles en francais et en anglais
{
  const fr = join(RACINE, 'src', 'i18n', 'fr.json');
  const en = join(RACINE, 'src', 'i18n', 'en.json');
  if (!existsSync(fr) || !existsSync(en)) {
    noter('7. Traductions FR / EN', 'ECHEC', 'fr.json ou en.json manquant');
  } else {
    const cfr = new Set(cles(JSON.parse(readFileSync(fr, 'utf8'))));
    const cen = new Set(cles(JSON.parse(readFileSync(en, 'utf8'))));
    const manqueEn = [...cfr].filter((c) => !cen.has(c));
    const manqueFr = [...cen].filter((c) => !cfr.has(c));
    if (manqueEn.length + manqueFr.length === 0) noter('7. Traductions FR / EN', 'OK', `${cfr.size} cles identiques`);
    else noter('7. Traductions FR / EN', 'ECHEC', [...manqueEn.map((c) => `manque en anglais : ${c}`), ...manqueFr.map((c) => `manque en francais : ${c}`)].slice(0, 20).join('\n'));
  }
}

// 8. Git : branche a jour avec main, rien d'oublie
{
  lancer('git', ['fetch', '--quiet', 'origin', 'main']);
  const anc = lancer('git', ['merge-base', '--is-ancestor', 'origin/main', 'HEAD']);
  if (anc.code === 0) noter('8a. Branche a jour avec main', 'OK');
  else noter('8a. Branche a jour avec main', 'ATTENTION', 'faire « git merge origin/main » puis relancer la verification');
  const st = lancer('git', ['status', '--porcelain']);
  const lignes = st.sortie.split('\n').filter((l) => l.trim() !== '' && !l.includes('docs/verification/audit_actuel.txt'));
  if (lignes.length === 0) noter('8b. Tout est commite', 'OK');
  else noter('8b. Tout est commite', 'ATTENTION', `${lignes.length} fichier(s) non commite(s) :\n${lignes.slice(0, 10).join('\n')}`);
}

// Resume
const nbEchec = resultats.filter((r) => r.statut === 'ECHEC').length;
const nbAttention = resultats.filter((r) => r.statut === 'ATTENTION').length;
const commit = lancer('git', ['rev-parse', '--short', 'HEAD']).sortie.trim().split('\n')[0];
console.log('\n=== RESUME (a coller dans JOURNAL.md et dans la PR) ===');
console.log(`Verification Filoha - commit ${commit} - ${new Date().toISOString().slice(0, 10)}`);
console.log('| Controle | Resultat |');
console.log('|---|---|');
for (const r of resultats) console.log(`| ${r.nom} | ${r.statut}${r.statut === 'OK' && r.detail ? ' (' + r.detail.split('\n')[0] + ')' : ''} |`);
console.log(nbEchec === 0
  ? `\nTOUT EST OK (${nbAttention} point(s) ATTENTION a lire). Tu peux pousser et ouvrir la PR.`
  : `\n${nbEchec} ECHEC : corrige, puis relance « npm run verifier ». Ne dis PAS « fait ».`);
process.exit(nbEchec === 0 ? 0 : 1);
