#!/usr/bin/env node
// VERSION DÉMO : tirages fictifs scellés toutes les 10 minutes (même mécanisme que la vraie version).
// Usage : node scripts/sceller-demo.mjs [début "YYYY-MM-DDTHH:MM" heure de Paris] [fin]
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, CHAIN, loadParticipants, drawWinners, parisWallTimeToUtc, roundFor, sealForRound, formatParisIso } from './lib.mjs';

const STEP = 10 * 60 * 1000;
function parse(s) { const m = s.match(/^(\d+)-(\d+)-(\d+)T(\d+):(\d+)$/); return parisWallTimeToUtc(+m[1], +m[2], +m[3], +m[4], +m[5]).getTime(); }
const now = Date.now();
const from = process.argv[2] ? parse(process.argv[2]) : Math.ceil(now / STEP) * STEP;
const to = process.argv[3] ? parse(process.argv[3]) : parse('2026-11-30T23:50');
const P = loadParticipants();
const byId = new Map(P.map((p) => [p.id, p.name]));
const slots = [];
for (let t = from; t <= to; t += STEP) {
  const w = drawWinners(P.map((p) => p.id));
  const record = { demo: true, slot: formatParisIso(new Date(t)), winners: w.map((id, i) => ({ calendar: i + 1, participantId: id, name: byId.get(id) })) };
  const round = roundFor(t);
  slots.push({ t, round, ciphertext: await sealForRound(round, JSON.stringify(record)) });
}
const out = path.join(ROOT, 'docs', 'demo', 'data', 'demo-scelles.json');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify({ format: 'm2f-demo-scelles/1', step: STEP, chain: { hash: CHAIN.hash }, slots }));
console.log(`🔒 ${slots.length} créneaux de démo scellés, de ${formatParisIso(new Date(from))} à ${formatParisIso(new Date(to))}`);
