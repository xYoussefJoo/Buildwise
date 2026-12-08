// Builds exercise specs: one JSON file per exercise that the web app can load.
//
// Input:  private/exercise-keys.mjs, the answer keys (bugs, anchors, why/fix/test). Private.
// Output: private/exercise-specs/<id>.json, keys + code read from git + resolved line numbers. Private.
//
// A bug is pinned to code with an anchor (a snippet that appears exactly once in the file),
// not a line number, so specs stay correct when code moves. Run:
//   node tools/exercise-spec/build.mjs
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const CATEGORIES = ['security', 'data', 'design', 'testing', 'debugging', 'performance', 'tooling', 'communication'];
export const KINDS = ['daily-diff', 'placement', 'incident'];
export const TRACKS = ['ts', 'dotnet'];
export const LEVELS = ['junior', 'mid'];

const SKIP = /(^|\/)(node_modules|bin|obj|Properties)\/|package-lock\.json$|appsettings[^/]*\.json$|\.gitignore$/;

/** Lines (1-based) spanned by `start` and an optional `end` anchor; each must occur exactly once. */
export function locate(text, start, end) {
  const find = (needle, from = 0) => {
    const at = text.indexOf(needle, from);
    if (at === -1) throw new Error(`anchor not found: ${needle}`);
    const again = text.indexOf(needle, at + 1);
    if (from === 0 && again !== -1) {
      let count = 0;
      for (let i = text.indexOf(needle); i !== -1; i = text.indexOf(needle, i + 1)) count++;
      throw new Error(`anchor appears ${count} times: ${needle}`);
    }
    return at;
  };
  const lineOf = (offset) => text.slice(0, offset).split('\n').length;
  const s = find(start);
  if (end === undefined) return { from: lineOf(s), to: lineOf(s + start.length - 1) };
  const e = text.indexOf(end, s);
  if (e === -1) throw new Error(`end anchor not found after start: ${end}`);
  return { from: lineOf(s), to: lineOf(e + end.length - 1) };
}

export function validateKey(key) {
  const need = (cond, msg) => { if (!cond) throw new Error(`${key.id ?? '?'}: ${msg}`); };
  for (const f of ['id', 'kind', 'track', 'level', 'title', 'source']) need(key[f], `missing ${f}`);
  need(KINDS.includes(key.kind), `kind must be one of ${KINDS}`);
  need(TRACKS.includes(key.track), `track must be one of ${TRACKS}`);
  need(LEVELS.includes(key.level), `level must be one of ${LEVELS}`);
  need(key.source.repo && key.source.head, 'source needs repo and head');
  need(Array.isArray(key.expectedMinutes) && key.expectedMinutes.length === 2, 'expectedMinutes is [min, max]');
  need(Array.isArray(key.bugs) && key.bugs.length > 0, 'at least one bug');
  for (const b of key.bugs) {
    for (const f of ['id', 'title', 'category', 'file', 'start', 'why', 'fix']) need(b[f], `bug ${b.id ?? '?'} missing ${f}`);
    need(CATEGORIES.includes(b.category), `bug ${b.id}: category must be one of ${CATEGORIES}`);
    for (const c of b.alsoAccept ?? []) need(CATEGORIES.includes(c), `bug ${b.id}: alsoAccept category ${c}`);
  }
}

const git = (repo, ...args) =>
  execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });

/** Reads the exercise's code from git and resolves every anchor. */
export function buildSpec(key, root) {
  validateKey(key);
  const repo = path.resolve(root, key.source.repo);
  const prefix = key.source.path ? `${key.source.path}/` : '';
  const { head, base } = key.source;
  const show = (ref, file) => git(repo, 'show', `${ref}:${prefix}${file}`).replace(/\r\n/g, '\n');
  const rel = (p) => p.slice(prefix.length);

  const paths = base
    ? git(repo, 'diff', '--name-only', base, head, '--', prefix || '.').split('\n').filter(Boolean)
    : git(repo, 'ls-tree', '-r', '--name-only', head, '--', prefix || '.').split('\n').filter(Boolean);
  const include = key.source.include; // optional: only these sub-folders (relative to path)
  const files = paths.filter((p) => !SKIP.test(p) && (!include || include.some((i) => rel(p).startsWith(i)))).map((p) => {
    const file = rel(p);
    const headText = (() => { try { return show(head, file); } catch { return null; } })();
    const baseText = base ? (() => { try { return show(base, file); } catch { return null; } })() : undefined;
    return { path: file, head: headText, ...(base ? { base: baseText } : {}) };
  });

  const pin = (item) => ({ ...item, lines: locate(show(head, item.file), item.start, item.end) });
  return {
    id: key.id,
    kind: key.kind,
    track: key.track,
    level: key.level,
    title: key.title,
    expectedMinutes: key.expectedMinutes,
    context: (() => { for (const f of ['README.md', 'brief.md']) { try { return show(head, f); } catch { /* next */ } } return null; })(),
    source: key.source,
    diff: base ? git(repo, 'diff', base, head, '--', prefix || '.').replace(/\r\n/g, '\n') : null,
    files,
    bugs: key.bugs.map(pin),
    notBugs: (key.notBugs ?? []).map(pin),
    ...(key.evidence ? { evidence: key.evidence.map(pin) } : {}),
    ...(key.redHerrings ? { redHerrings: key.redHerrings } : {}),
  };
}

// CLI: build every key into private/exercise-specs/
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
  const keysFile = path.join(root, 'private/exercise-keys.mjs');
  if (!existsSync(keysFile)) { console.error('private/exercise-keys.mjs not found'); process.exit(2); }
  const { KEYS } = await import(pathToFileURL(keysFile).href);
  const out = path.join(root, 'private/exercise-specs');
  mkdirSync(out, { recursive: true });
  for (const key of KEYS) {
    const spec = buildSpec(key, root);
    writeFileSync(path.join(out, `${key.id}.json`), JSON.stringify(spec, null, 2) + '\n');
    console.log(`${key.id}: ${spec.bugs.length} bugs, ${spec.files.length} files, lines ${spec.bugs.map((b) => `${b.lines.from}-${b.lines.to}`).join(' ')}`);
  }
}
