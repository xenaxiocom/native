#!/usr/bin/env node
// xenaxio (step 151 C): the Rooms screens come from the XenRooms repository
// (xenaxiocom/xenrooms-mobile, package @xenaxio/rooms-native) as a copy in
// vendor/rooms-native/ — the same way the platform keeps vendor/xenacore. The
// copy is never edited here: change it in XenRooms, then copy it again.
//
//   node scripts/sync-rooms.mjs <tag or full commit> [--from <xenrooms-mobile checkout>]
//   node scripts/sync-rooms.mjs --check     the copy is what VENDOR.json says
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'vendor/rooms-native');
const META = path.join(OUT, 'VENDOR.json');
const REPO = 'https://github.com/xenaxiocom/xenrooms-mobile';
const PARTS = ['package.json', 'src', 'locales'];

function files(dir, rel = '') {
  return readdirSync(path.join(dir, rel))
    .sort()
    .flatMap((name) => {
      const r = rel ? `${rel}/${name}` : name;
      return statSync(path.join(dir, r)).isDirectory() ? files(dir, r) : [r];
    });
}

/** One hash over every copied file, its path included. */
export function treeHash(dir) {
  const hash = createHash('sha256');
  for (const rel of files(dir).filter((f) => f !== 'VENDOR.json')) {
    hash.update(`${rel}\0`);
    hash.update(readFileSync(path.join(dir, rel)));
    hash.update('\0');
  }
  return hash.digest('hex');
}

const args = process.argv.slice(2);
if (args.includes('--check')) {
  if (!existsSync(META)) {
    console.error('vendor/rooms-native/VENDOR.json is missing: run node scripts/sync-rooms.mjs <tag>');
    process.exit(1);
  }
  const meta = JSON.parse(readFileSync(META, 'utf8'));
  const now = treeHash(OUT);
  if (now !== meta.hash) {
    console.error(`vendor/rooms-native was changed by hand (hash ${now.slice(0, 12)}, expected ${meta.hash.slice(0, 12)}).\nChange it in ${REPO} and copy it again: node scripts/sync-rooms.mjs <tag>`);
    process.exit(1);
  }
  console.log(`vendor/rooms-native OK: @xenaxio/rooms-native ${meta.version} (${meta.ref}, ${meta.commit.slice(0, 7)})`);
  process.exit(0);
}

const ref = args.find((a) => !a.startsWith('--') && args[args.indexOf(a) - 1] !== '--from');
if (!ref) {
  console.error('Usage: node scripts/sync-rooms.mjs <tag or commit> [--from <xenrooms-mobile checkout>]');
  process.exit(1);
}
const fromAt = args.indexOf('--from');
let source = fromAt === -1 ? null : path.resolve(args[fromAt + 1]);
let temp = null;
const git = (cwd, ...a) => execFileSync('git', a, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim();
let commit = null;
if (source) {
  // A ref the checkout already has (a short commit too); else fetched from its origin.
  try {
    commit = git(source, 'rev-parse', '--verify', '--quiet', `${ref}^{commit}`);
  } catch {
    git(source, 'fetch', '--depth', '1', 'origin', ref);
  }
} else {
  temp = mkdtempSync(path.join(tmpdir(), 'rooms-native-'));
  git(temp, 'init', '-q');
  git(temp, 'fetch', '-q', '--depth', '1', REPO, ref);
  source = temp;
}
commit ??= git(source, 'rev-parse', 'FETCH_HEAD');
const tree = mkdtempSync(path.join(tmpdir(), 'rooms-native-tree-'));
execFileSync('sh', ['-c', `git archive ${commit} packages/rooms-native | tar -x -C "${tree}"`], { cwd: source, stdio: 'inherit' });
const pkg = path.join(tree, 'packages/rooms-native');

rmSync(OUT, { recursive: true, force: true });
for (const part of PARTS) cpSync(path.join(pkg, part), path.join(OUT, part), { recursive: true });
const version = JSON.parse(readFileSync(path.join(OUT, 'package.json'), 'utf8')).version;
writeFileSync(META, `${JSON.stringify({ source: REPO, path: 'packages/rooms-native', ref, commit, version, hash: treeHash(OUT) }, null, 2)}\n`);
rmSync(tree, { recursive: true, force: true });
if (temp) rmSync(temp, { recursive: true, force: true });
console.log(`Copied @xenaxio/rooms-native ${version} from ${ref} (${commit.slice(0, 7)}) to vendor/rooms-native`);
