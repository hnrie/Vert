import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const prepare = fileURLToPath(new URL('../../scripts/prepare-native.mjs', import.meta.url));
const config = fileURLToPath(new URL('../../capacitor.config.js', import.meta.url));

function run(args, cwd, target) {
  const env = { ...process.env, VERT_APP_URL: target };
  return spawnSync(process.execPath, args, { cwd, env, encoding: 'utf8' });
}

function readconfig(cwd, target) {
  return run(['-e', 'console.log(JSON.stringify(require(process.argv[1])))', config], cwd, target);
}

async function temp(t) {
  const dir = await mkdtemp(join(tmpdir(), 'vert-native-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}

test('blank target builds an offline page with visible content in the body', async (t) => {
  const dir = await temp(t);
  const result = run([prepare], dir, '   ');
  assert.equal(result.status, 0, result.stderr);
  const html = await readFile(join(dir, 'www/index.html'), 'utf8');
  assert.match(html, /<body>[\s\S]*<h1>Vert<\/h1>[\s\S]*<\/body>/);
  assert.doesNotMatch(html, /http-equiv="refresh"/);
  assert.equal(JSON.parse(readconfig(dir, '  ').stdout).server, undefined);
});

test('Capacitor and the launcher use the same normalized deployment URL', async (t) => {
  const dir = await temp(t);
  const target = '  HTTP://LOCALHOST:3000/a path?x=1&y=2  ';
  const actual = JSON.parse(readconfig(dir, target).stdout);
  assert.equal(actual.server.url, 'http://localhost:3000/a%20path?x=1&y=2');
  assert.equal(actual.server.cleartext, true);
  const result = run([prepare], dir, target);
  assert.equal(result.status, 0, result.stderr);
  const html = await readFile(join(dir, 'www/index.html'), 'utf8');
  assert.match(html, /href="http:\/\/localhost:3000\/a%20path\?x=1&amp;y=2"/);
});

test('invalid deployment targets fail preparation instead of producing a broken package', async (t) => {
  const dir = await temp(t);
  for (const target of ['not a URL', 'file:///tmp/app.html']) {
    for (const result of [run([prepare], dir, target), readconfig(dir, target)]) {
      assert.notEqual(result.status, 0);
      assert.match(result.stderr, /VERT_APP_URL/);
    }
  }
  await assert.rejects(readFile(join(dir, 'www/index.html')), { code: 'ENOENT' });
});
