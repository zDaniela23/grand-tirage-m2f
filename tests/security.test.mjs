// Tests de sécurité : le site publié (docs/) est en lecture seule, sans tirage ni fonction de test.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../scripts/lib.mjs';

const DOCS = path.join(ROOT, 'docs');
function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
}

test('le dossier publié ne contient pas l\'environnement de test', () => {
  const files = walk(DOCS).map((f) => path.relative(DOCS, f));
  assert.ok(files.includes('index.html'));
  assert.ok(!files.some((f) => /test/i.test(f)), files.join(', '));
  const own = walk(DOCS).filter((f) => /\.(html|js|css|json)$/.test(f) && !f.includes('vendor')).map((f) => fs.readFileSync(f, 'utf8')).join('\n');
  assert.ok(!/forceJerome|AQM_TEST|test-panel/i.test(own), 'aucune fonction de forçage en production');
});

test('le code du site ne tire jamais au sort et n\'écrit nulle part', () => {
  for (const f of walk(path.join(DOCS, 'js')).filter((f) => f.endsWith('.js') && !f.includes('vendor'))) {
    const src = fs.readFileSync(f, 'utf8');
    assert.ok(!/method\s*:\s*['"](POST|PUT|PATCH|DELETE)/i.test(src), `${f} : écriture interdite`);
    assert.ok(!/drawWinners|randomInt|getRandomValues|\.encrypt\(/.test(src), `${f} : aucun tirage côté navigateur`);
    src.split('\n').filter((l) => l.includes('Math.random')).forEach((l) => {
      assert.ok(/(effects|sound)\.js$/.test(f) || /visuel/.test(l), 'Math.random hors effet visuel : ' + l.trim());
    });
  }
});

test('aucun résultat en clair dans le site publié', () => {
  const dataDir = path.join(DOCS, 'data');
  if (!fs.existsSync(dataDir)) return;
  for (const f of walk(dataDir)) {
    const txt = fs.readFileSync(f, 'utf8');
    assert.ok(!/"winners"|"participantId"/.test(txt), f + ' contient des résultats en clair');
  }
});
