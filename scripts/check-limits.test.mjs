import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { check, EXTS, ROOTS, IMPORTANT_EXTS } from './check-limits.mjs';

const ext = EXTS[0];
const lines = (n) => 'x\n'.repeat(n);
function fixture(files) {
  const root = mkdtempSync(join(tmpdir(), 'limits-'));
  for (const [name, body] of Object.entries(files)) {
    const p = join(root, ...name.split('/'));
    mkdirSync(join(p, '..'), { recursive: true });
    writeFileSync(p, body);
  }
  return root;
}

test('passes small files and 300-line files', () => {
  const root = fixture({ [`${ROOTS[0]}/a${ext}`]: lines(300) });
  assert.deepEqual(check(root), []);
  rmSync(root, { recursive: true });
});

test('fails files over 300 lines', () => {
  const root = fixture({ [`${ROOTS[0]}/big${ext}`]: lines(301) });
  assert.equal(check(root).length, 1);
  rmSync(root, { recursive: true });
});

test('exempts generated files', () => {
  const root = fixture({ [`${ROOTS[0]}/generated/big${ext}`]: lines(400) });
  assert.deepEqual(check(root), []);
  rmSync(root, { recursive: true });
});

test('flags important only for configured extensions', () => {
  const bad = IMPORTANT_EXTS[0];
  const root = fixture({ [`${ROOTS[0]}/s${bad}`]: 'a { color: red !' + 'important; }\n' });
  assert.equal(check(root).length, 1);
  rmSync(root, { recursive: true });
});

test('skips build output at repo root but scans source folders named build', () => {
  const root = fixture({
    ['build/big' + ext]: lines(400),
    [`${ROOTS[0]}/features/build/big${ext}`]: lines(400),
  });
  const problems = check(root);
  assert.equal(problems.length, 1);
  assert.match(problems[0], /features\/build\/big/);
  rmSync(root, { recursive: true });
});

test('skips obj and bin next to a csproj only', () => {
  const root = fixture({
    [`${ROOTS[0]}/App/App.csproj`]: '<Project/>',
    [`${ROOTS[0]}/App/obj/big${ext}`]: lines(400),
    [`${ROOTS[0]}/Other/bin/big${ext}`]: lines(400),
  });
  const problems = check(root);
  assert.equal(problems.length, 1);
  assert.match(problems[0], /Other\/bin/);
  rmSync(root, { recursive: true });
});

test('scans root-level files', () => {
  const root = fixture({ ['rootfile' + ext]: lines(301) });
  assert.equal(check(root).length, 1);
  rmSync(root, { recursive: true });
});

test('exempts .generated. names', () => {
  const root = fixture({ [`${ROOTS[0]}/api.generated${ext}`]: lines(400) });
  assert.deepEqual(check(root), []);
  rmSync(root, { recursive: true });
});

test('does not exempt .d.ts files', () => {
  const root = fixture({ [`${ROOTS[0]}/types.d.ts`]: lines(400) });
  assert.equal(check(root).length, 1);
  rmSync(root, { recursive: true });
});

test('flags important in .ts and scans e2e', () => {
  assert.ok(IMPORTANT_EXTS.includes('.ts'));
  assert.ok(ROOTS.includes('e2e'));
  const root = fixture({ 'e2e/x.ts': 'a = 1; // !' + 'important\n' });
' });
  assert.equal(check(root).length, 1);
  rmSync(root, { recursive: true });
});
