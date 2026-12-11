#!/usr/bin/env node
// IMD Christmas Tree operator toolkit check. Node built-ins only; Foundry for contract tests.
// Usage: node operator/tools/check.mjs <seed|snapshot|judges|oracle|workflow|acceptance>
// Env: IMD_SOLC=/path/to/solc-0.8.30 to pin a local compiler (passed to forge --use).
import { readFileSync, readdirSync, statSync, existsSync, mkdtempSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { join, dirname, resolve, relative } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PHASES = ['seed', 'snapshot', 'judges', 'oracle', 'workflow', 'acceptance'];
const FORGE_PHASES = { oracle: 'test/oracle/**', acceptance: 'test/**' };
// Modules that wrap viem / x402. They are adapters: checks never load them; install per README.md.
export const ADAPTERS = new Set(['service/src/payment.mjs', 'service/src/owner.mjs', 'service/src/chain.mjs', 'service/src/attestation.mjs']);

let failures = 0;
const ok = (m) => console.log(`ok   ${m}`);
const fail = (m) => { failures++; console.log(`FAIL ${m}`); };

function walk(dir, filter, out = []) {
  if (!existsSync(dir)) return out;
  for (const n of readdirSync(dir).sort()) {
    if (n === 'node_modules' || n === 'lib' || n === 'out' || n === 'cache') continue;
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walk(p, filter, out); else if (filter(p)) out.push(p);
  }
  return out;
}

function checkSource() {
  const src = JSON.parse(readFileSync(join(ROOT, 'SOURCE.json'), 'utf8'));
  if (!/^[0-9a-f]{40}$/.test(src.revision)) fail('SOURCE.json revision');
  const entries = Object.entries(src.files ?? {});
  if (!entries.length) return fail('SOURCE.json lists no files');
  let bad = 0;
  for (const [f, h] of entries) {
    const p = join(ROOT, f);
    if (!existsSync(p)) { bad++; fail(`missing imported file ${f}`); continue; }
    const got = createHash('sha256').update(readFileSync(p)).digest('hex');
    if (got !== h) { bad++; fail(`sha256 mismatch ${f}`); }
  }
  if (!bad) ok(`SOURCE.json: ${entries.length} files match baseline ${src.revision.slice(0, 12)}`);
}

function checkImports() {
  let n = 0, bad = 0;
  const specRe = /(?:^|[;\s])(?:import|export)\s+(?:[^'"]*?\sfrom\s+)?['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/gm;
  for (const file of walk(ROOT, (p) => p.endsWith('.mjs') || p.endsWith('.js'))) {
    const rel = relative(ROOT, file).split('\\').join('/');
    const text = readFileSync(file, 'utf8');
    for (const m of text.matchAll(specRe)) {
      const spec = m[1] ?? m[2]; n++;
      if (spec.startsWith('.')) {
        if (!existsSync(resolve(dirname(file), spec))) { bad++; fail(`${rel}: unresolved ${spec}`); }
      } else if (!spec.startsWith('node:') && !ADAPTERS.has(rel) && !rel.startsWith('service/test/')) {
        bad++; fail(`${rel}: bare import ${spec} outside adapter modules`);
      }
    }
  }
  for (const file of walk(join(ROOT, 'contracts'), (p) => p.endsWith('.sol'))) {
    const text = readFileSync(file, 'utf8');
    for (const m of text.matchAll(/^\s*import\s+(?:[^"]*from\s+)?"([^"]+)"/gm)) {
      n++;
      const spec = m[1];
      const p = spec.startsWith('.') ? resolve(dirname(file), spec)
        : spec.startsWith('forge-std/') ? join(ROOT, 'contracts/lib/forge-std/src', spec.slice(10)) : join(ROOT, 'contracts', spec);
      if (!existsSync(p)) { bad++; fail(`${relative(ROOT, file)}: unresolved ${spec}`); }
    }
  }
  if (!bad) ok(`imports: ${n} specifiers resolve`);
}

function forge(matchPath) {
  const tmp = mkdtempSync(join(tmpdir(), 'imd-forge-'));
  const args = ['test', '--match-path', matchPath, '--out', join(tmp, 'out'), '--cache-path', join(tmp, 'cache')];
  if (process.env.IMD_SOLC) args.push('--use', process.env.IMD_SOLC);
  const r = spawnSync('forge', args, { cwd: join(ROOT, 'contracts'), encoding: 'utf8', env: { ...process.env, FOUNDRY_OUT: join(tmp, 'out'), FOUNDRY_CACHE_PATH: join(tmp, 'cache') } });
  const out = `${r.stdout ?? ''}${r.stderr ?? ''}`;
  if (r.error) return fail(`forge ${matchPath}: ${r.error.message}`);
  const s = out.match(/(\d+) tests passed, (\d+) failed, (\d+) skipped/);
  const passed = s ? +s[1] : 0, skipped = s ? +s[3] : 0;
  if (r.status !== 0 || !s || passed === 0 || skipped > 0) { console.log(out.split('\n').slice(-25).join('\n')); return fail(`forge ${matchPath}: exit ${r.status}, ${s ? s[0] : 'no tests ran'}`); }
  ok(`forge ${matchPath}: ${s[0]}`);
}

function nodeTests(phase) {
  const dir = join(ROOT, 'test', phase);
  const files = walk(dir, (p) => /\.test\.m?js$/.test(p));
  if (!files.length) return fail(`test/${phase}/ has no *.test.mjs files`);
  const r = spawnSync(process.execPath, ['--test', '--test-reporter=tap', ...files], { cwd: ROOT, encoding: 'utf8' });
  const out = `${r.stdout ?? ''}${r.stderr ?? ''}`;
  const num = (k) => +((out.match(new RegExp(`^# ${k} (\\d+)`, 'm')) ?? [])[1] ?? 0);
  const pass = num('pass'), skip = num('skip'), todo = num('todo'), fl = num('fail');
  if (r.status !== 0 || pass === 0 || skip || todo || fl) { console.log(out.split('\n').slice(-40).join('\n')); return fail(`node test/${phase}: exit ${r.status}, pass ${pass} fail ${fl} skip ${skip} todo ${todo}`); }
  ok(`node test/${phase}: ${pass} passed`);
}

const phase = process.argv[2];
if (!PHASES.includes(phase)) { console.error(`usage: check.mjs <${PHASES.join('|')}>`); process.exit(2); }
if (phase === 'seed') { checkSource(); checkImports(); forge('test/Runtime.t.sol'); }
else { nodeTests(phase); if (FORGE_PHASES[phase]) forge(FORGE_PHASES[phase]); }
console.log(failures ? `check ${phase}: ${failures} failure(s)` : `check ${phase}: passed`);
process.exit(failures ? 1 : 0);
