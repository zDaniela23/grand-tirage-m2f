import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as L from '../scripts/lib.mjs';

const P = L.loadParticipants();

// Vraie balise drand quicknet publiée le 28/11/2026 à 11:00 (Paris). Sa signature est vérifiée
// cryptographiquement par tlock contre la clé publique du réseau : impossible à contrefaire.
const BEACON = { round: 34352212, randomness: '3038b4f5fd6dc9a53b44181d692b911d902c0960c2c1a26b9d63acf050e8e101',
  signature: '850eb14236a886023596ced7c1fde6b4de6a9cccc88c6d4a9f2a79db4e91ff27e2788b7b28e536cd6eee443a12513d07' };

test('exactement les 50 participants prévus', () => {
  assert.equal(P.length, 50);
  assert.throws(() => L.validateParticipants([...P, { id: 'intrus', name: 'Intrus' }]));
  assert.throws(() => L.validateParticipants(P.slice(1)));
  assert.throws(() => L.validateParticipants([...P.slice(1), P[1]]));
});

test('fuseau Europe/Paris : 13 h = 12:00 UTC en hiver ; changement d\'heure géré', () => {
  assert.equal(L.scheduledInstant('2026-12-01').toISOString(), '2026-12-01T12:00:00.000Z');
  assert.equal(L.parisWallTimeToUtc(2026, 7, 1, 9).toISOString(), '2026-07-01T07:00:00.000Z');
  assert.equal(L.parisWallTimeToUtc(2026, 3, 29, 9).toISOString(), '2026-03-29T07:00:00.000Z');
  assert.equal(L.parisWallTimeToUtc(2026, 10, 25, 9).toISOString(), '2026-10-25T08:00:00.000Z');
});

test('le tour drand de chaque journée tombe à 13 h (jamais avant, au plus 3 s après)', () => {
  assert.equal(L.roundTime(BEACON.round), Date.parse('2026-11-28T10:00:00Z'));
  for (const d of L.campaignDates()) {
    const t = L.scheduledInstant(d).getTime();
    const r = L.roundFor(t);
    assert.ok(L.roundTime(r) >= t, d + ' : déverrouillage avant 13 h !');
    assert.ok(L.roundTime(r) - t < 3000, d + ' : déverrouillage trop tardif');
    assert.ok(L.roundTime(r - 1) < t);
  }
});

test('trois gagnants distincts, calendriers 1-2-3, parmi les 50', () => {
  for (let i = 0; i < 3000; i++) {
    const r = L.createDrawRecord('2026-12-05', P, new Date());
    assert.deepEqual(L.validateDraw(r, P, '2026-12-05'), []);
  }
});

test('équité : chaque personne ~3/50, chaque calendrier ~1/50 (test du χ²)', () => {
  const N = 200000;
  const total = Object.fromEntries(P.map((p) => [p.id, 0]));
  const perCal = [0, 1, 2].map(() => Object.fromEntries(P.map((p) => [p.id, 0])));
  for (let i = 0; i < N; i++) L.drawWinners(P.map((p) => p.id)).forEach((id, c) => { total[id]++; perCal[c][id]++; });
  const chi = (obs, exp) => Object.values(obs).reduce((s, o) => s + (o - exp) ** 2 / exp, 0);
  assert.ok(chi(total, (N * 3) / 50) < 110, 'répartition globale non uniforme');
  perCal.forEach((c) => assert.ok(chi(c, N / 50) < 110, 'répartition par calendrier non uniforme'));
});

test('le tirage n\'utilise ni historique ni Math.random', () => {
  const src = fs.readFileSync(path.join(L.ROOT, 'scripts', 'lib.mjs'), 'utf8');
  const fn = src.slice(src.indexOf('export function drawWinners'), src.indexOf('export function createDrawRecord'));
  assert.ok(!/stats|history|Math\.random/.test(fn));
  assert.ok(!/Math\.random\(/.test(src));
});

test('scellement : chiffré pour 13 h, illisible sans la clé du jour, lisible avec', async () => {
  const rec = L.createDrawRecord('2026-12-01', P, new Date());
  const ct = await L.sealForRound(BEACON.round, JSON.stringify(rec));
  assert.ok(!ct.includes('winners') && !ct.includes(rec.winners[0].name));
  assert.deepEqual(JSON.parse(await L.openWithBeacon(ct, BEACON)), rec);
  // Une fausse clé est rejetée
  const fake = { ...BEACON, signature: BEACON.signature.replace(/^85/, '86') };
  await assert.rejects(L.openWithBeacon(ct, fake));
  // La clé d'un autre jour ne fonctionne pas
  const ct2 = await L.sealForRound(BEACON.round + 1, 'demain');
  await assert.rejects(L.openWithBeacon(ct2, BEACON));
});

test('sealAll : 24 journées, une par date, aucune donnée en clair', async () => {
  const data = await L.sealAll({ participants: P, now: new Date('2026-11-28T11:00:00Z') });
  assert.equal(data.days.length, 24);
  assert.deepEqual(data.days.map((d) => d.date), L.campaignDates());
  data.days.forEach((d) => assert.equal(d.round, L.roundFor(L.scheduledInstant(d.date).getTime())));
  const txt = JSON.stringify(data);
  for (const p of P) assert.ok(!txt.includes(`"${p.id}"`) && !txt.includes(p.name), 'nom en clair : ' + p.name);
});

test('le fichier officiel scellé est valide et complet', () => {
  if (!fs.existsSync(L.SEALED_FILE)) return;
  const data = JSON.parse(fs.readFileSync(L.SEALED_FILE, 'utf8'));
  assert.equal(data.format, 'm2f-tirages-scelles/1');
  assert.equal(data.chain.hash, L.CHAIN.hash);
  assert.deepEqual(data.days.map((d) => d.date), L.campaignDates());
  data.days.forEach((d) => {
    assert.equal(d.round, L.roundFor(L.scheduledInstant(d.date).getTime()));
    assert.match(d.ciphertext, /^-----BEGIN AGE ENCRYPTED FILE-----/);
  });
  const txt = JSON.stringify(data);
  for (const p of P) assert.ok(!txt.includes(p.name), 'nom en clair dans le fichier officiel');
});

test('campagne : tout le monde gagne au moins une fois, au plus 2, 3 personnes différentes par jour', async () => {
  const { drawCampaign } = await import('../scripts/lib.mjs');
  const ids = P.map((p) => p.id);
  for (let r = 0; r < 200; r++) {
    const days = drawCampaign(ids, 24);
    assert.equal(days.length, 24);
    const count = new Map();
    days.forEach((t) => { assert.equal(new Set(t).size, 3); t.forEach((id) => count.set(id, (count.get(id) || 0) + 1)); });
    assert.equal(count.size, ids.length);
    for (const c of count.values()) assert.ok(c >= 1 && c <= 2);
  }
});
