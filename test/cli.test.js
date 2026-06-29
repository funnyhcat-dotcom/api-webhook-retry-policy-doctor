import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

const cli = new URL('../bin/api-webhook-retry-policy-doctor.js', import.meta.url).pathname;

test('cli passes good docs', () => {
  const result = spawnSync(process.execPath, [cli, 'examples/good.md', '--min-score', '90'], { encoding: 'utf8' });
  assert.equal(result.status, 0);
  assert.match(result.stdout, /api-webhook-retry-policy-doctor score/);
});

test('cli supports json output', () => {
  const result = spawnSync(process.execPath, [cli, 'examples/good.md', '--json'], { encoding: 'utf8' });
  assert.equal(result.status, 0);
  assert.ok(JSON.parse(result.stdout).score >= 95);
});

test('cli expect-fail inverts failure for fixtures', () => {
  const result = spawnSync(process.execPath, [cli, 'examples/bad.md', '--min-score', '90', '--expect-fail'], { encoding: 'utf8' });
  assert.equal(result.status, 0);
});

test('cli rejects missing file', () => {
  const result = spawnSync(process.execPath, [cli], { encoding: 'utf8' });
  assert.equal(result.status, 2);
  assert.match(result.stderr, /Missing file/);
});
