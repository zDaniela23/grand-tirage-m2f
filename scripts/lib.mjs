// Cœur du tirage : aléatoire cryptographique, fuseau Europe/Paris, scellement temporel.
import { randomInt as cryptoRandomInt } from 'node:crypto';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const tl = require('tlock-js');

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const SEALED_FILE = path.join(ROOT, 'docs', 'data', 'tirages-scelles.json');

export const TIME_ZONE = 'Europe/Paris';
export const CAMPAIGN = Object.freeze({ year: 2026, month: 12, firstDay: 1, lastDay: 24, drawHour: 13, drawMinute: 0 });
export const WINNERS_PER_DAY = 3;
export const RNG_LABEL = 'node:crypto.randomInt (CSPRNG)';
export const CHAIN = tl.defaultChainInfo; // drand quicknet (League of Entropy)

export const EXPECTED_IDS = Object.freeze([
  'danielle-alves-de-carvalho',
  'anas-bahlaoui',
  'karl-patrick-barnes',
  'erwann-battarel',
  'louis-bechu',
  'jordan-bonte',
  'anthony-bras',
  'loic-bronisz',
  'leila-chaib',
  'naima-chennafi',
  'florine-costes',
  'manuel-de-la-cotera',
  'louis-delanoe',
  'axel-desessard',
  'valentin-doudard',
  'philip-dubois-herat',
  'benjamin-dubuis-regal',
  'camille-forgeot',
  'radji-francillonne',
  'sebastien-girard',
  'julien-girodon',
  'xavier-goeman',
  'ludovic-gourdy',
  'benjamin-graff',
  'jerome-guiboux',
  'thomas-heurteur',
  'laure-jaillot',
  'ludovic-jaime',
  'sara-karim',
  'ali-koudri',
  'ludovic-kurpisz',
  'calixte-leduc',
  'loris-lerussi',
  'jean-liebaert',
  'severin-mathieu',
  'sarra-missaoui',
  'mustafa-mohamed-abdalla',
  'alexia-monbillard',
  'thibault-montigaud',
  'cecile-nussli',
  'fabrice-objois',
  'yann-philibert',
  'louis-popa',
  'manon-porte',
  'alexandre-potherat',
  'elea-routeau',
  'nawfel-toko',
  'thomas-veloso',
  'jean-baptiste-vivie',
  'pierre-vojnovic',
]);

// ---------- Fuseau horaire ----------
const fmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
});
export function parisParts(date) {
  const o = {};
  for (const p of fmt.formatToParts(date)) if (p.type !== 'literal') o[p.type] = Number(p.value);
  return o;
}
export const pad = (n) => String(n).padStart(2, '0');
export const isoDate = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
export function parisOffsetMinutes(date) {
  const p = parisParts(date);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  const t = date.getTime();
  return Math.round((asUtc - (t - (((t % 1000) + 1000) % 1000))) / 60000);
}
export function parisWallTimeToUtc(y, m, d, h = 0, mi = 0) {
  const wall = Date.UTC(y, m - 1, d, h, mi);
  let guess = wall;
  for (let i = 0; i < 3; i++) guess = wall - parisOffsetMinutes(new Date(guess)) * 60000;
  return new Date(guess);
}
export function formatParisIso(date) {
  const p = parisParts(date);
  const off = parisOffsetMinutes(date);
  const a = Math.abs(off);
  return `${isoDate(p.year, p.month, p.day)}T${pad(p.hour)}:${pad(p.minute)}:${pad(p.second)}${off >= 0 ? '+' : '-'}${pad(Math.floor(a / 60))}:${pad(a % 60)}`;
}

// ---------- Calendrier ----------
export function campaignDates() {
  const out = [];
  for (let d = CAMPAIGN.firstDay; d <= CAMPAIGN.lastDay; d++) out.push(isoDate(CAMPAIGN.year, CAMPAIGN.month, d));
  return out;
}
export function scheduledInstant(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return parisWallTimeToUtc(y, m, d, CAMPAIGN.drawHour, CAMPAIGN.drawMinute);
}

// ---------- drand : tour correspondant à une heure ----------
/** Premier tour drand publié à l'heure `ms` ou juste après (jamais avant). */
export function roundFor(ms) { return Math.ceil((ms / 1000 - CHAIN.genesis_time) / CHAIN.period) + 1; }
export function roundTime(round) { return (CHAIN.genesis_time + (round - 1) * CHAIN.period) * 1000; }

// ---------- Participants ----------
export function loadParticipants() {
  const file = path.join(ROOT, 'docs', 'js', 'participants.js');
  delete require.cache[file];
  return validateParticipants(require(file));
}
export function validateParticipants(list) {
  if (!Array.isArray(list)) throw new Error('Liste des participants invalide');
  const ids = list.map((p) => p.id);
  if (new Set(ids).size !== ids.length) throw new Error('Participant en double');
  if ([...ids].sort().join(',') !== [...EXPECTED_IDS].sort().join(',')) {
    throw new Error(`La liste doit contenir exactement les ${EXPECTED_IDS.length} participants prévus. Reçu : ${ids.join(', ')}`);
  }
  return list;
}

// ---------- Tirage ----------
/**
 * Tire `count` personnes distinctes dans un ordre aléatoire (Fisher-Yates partiel).
 * Position = numéro du calendrier. Chaque triplet ordonné a la probabilité 1/(n×(n−1)×(n−2)).
 */
export function drawWinners(ids, count = WINNERS_PER_DAY, randomInt = cryptoRandomInt) {
  if (ids.length < count) throw new Error('Pas assez de participants');
  const pool = [...ids];
  for (let i = 0; i < count; i++) {
    const j = i + randomInt(pool.length - i);
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

export function createDrawRecord(dateStr, participants, sealedAt, randomInt = cryptoRandomInt, chosenIds = null) {
  const byId = new Map(participants.map((p) => [p.id, p]));
  const chosen = chosenIds || drawWinners(participants.map((p) => p.id), WINNERS_PER_DAY, randomInt);
  return {
    schema: 2,
    date: dateStr,
    day: Number(dateStr.slice(8, 10)),
    unlockAt: formatParisIso(scheduledInstant(dateStr)),
    sealedAt: sealedAt.toISOString(),
    rng: RNG_LABEL,
    poolSize: participants.length,
    winners: chosen.map((id, i) => ({ calendar: i + 1, participantId: id, name: byId.get(id).name }))
  };
}

// Répartition de toute la campagne : chaque personne gagne au moins une fois sur les 24 jours.
// 72 places (24 × 3) pour n personnes : chacun une fois, puis les places restantes vont à des
// personnes différentes tirées au sort (personne ne dépasse 2 si 72 ≤ 2n). L'ordre des jours et
// le calendrier sont aléatoires : quelqu'un peut avoir 2 chocolats pendant qu'un autre attend encore le sien.
export function drawCampaign(ids, nDays, perDay = WINNERS_PER_DAY, randomInt = cryptoRandomInt) {
  const slots = nDays * perDay;
  if (ids.length > slots) throw new Error(`Trop de participants (${ids.length}) pour ${slots} places : impossible que tout le monde gagne`);
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const bag = [...ids];
  let extra = slots - ids.length;
  while (extra > 0) { const take = Math.min(extra, ids.length); bag.push(...shuffle([...ids]).slice(0, take)); extra -= take; }
  for (let tries = 0; tries < 100000; tries++) {
    shuffle(bag);
    const days = [];
    let ok = true;
    for (let d = 0; d < nDays && ok; d++) {
      const t = bag.slice(d * perDay, (d + 1) * perDay);
      if (new Set(t).size !== perDay) ok = false; else days.push(t);
    }
    if (ok) return days;
  }
  throw new Error('Répartition impossible');
}

export function validateDraw(record, participants, expectedDate) {
  const errors = [];
  const ids = new Set(participants.map((p) => p.id));
  if (!record || typeof record !== 'object') return ['contenu illisible'];
  if (expectedDate && record.date !== expectedDate) errors.push(`date ${record.date} ≠ ${expectedDate}`);
  if (!campaignDates().includes(record.date)) errors.push(`date hors campagne : ${record.date}`);
  if (!Array.isArray(record.winners) || record.winners.length !== 3) errors.push('il faut exactement 3 gagnants');
  else {
    const w = record.winners.map((x) => x.participantId);
    if (new Set(w).size !== 3) errors.push('gagnants non distincts');
    w.forEach((id) => { if (!ids.has(id)) errors.push(`participant inconnu : ${id}`); });
    if (record.winners.map((x) => x.calendar).join(',') !== '1,2,3') errors.push('calendriers attendus 1,2,3');
  }
  return errors;
}

// ---------- Scellement temporel ----------
function offlineClient() {
  const options = { disableBeaconVerification: false, noCache: true,
    chainVerificationParams: { chainHash: CHAIN.hash, publicKey: CHAIN.public_key } };
  return {
    options,
    chain: () => ({ baseUrl: 'offline', info: async () => CHAIN }),
    latest: async () => { throw new Error('hors ligne'); },
    get: async () => { throw new Error('hors ligne'); }
  };
}

/** Chiffre un texte pour qu'il ne soit lisible qu'à partir du tour drand `round`. */
export function sealForRound(round, text) {
  return tl.timelockEncrypt(round, tl.Buffer.from(text, 'utf8'), offlineClient());
}

/** Déchiffre avec une balise drand fournie (utilisé par les tests). La signature est vérifiée. */
export async function openWithBeacon(ciphertext, beacon) {
  const c = offlineClient();
  c.get = async () => beacon;
  c.latest = async () => beacon;
  const buf = await tl.timelockDecrypt(ciphertext, c);
  return buf.toString('utf8');
}

/** Tire et scelle les 24 journées. Ne renvoie que des données chiffrées. */
export async function sealAll({ participants = loadParticipants(), now = new Date(), randomInt = cryptoRandomInt } = {}) {
  validateParticipants(participants);
  const days = [];
  const dates = campaignDates();
  const plan = drawCampaign(participants.map((p) => p.id), dates.length, WINNERS_PER_DAY, randomInt);
  for (const [k, date] of dates.entries()) {
    const record = createDrawRecord(date, participants, now, randomInt, plan[k]);
    const errs = validateDraw(record, participants, date);
    if (errs.length) throw new Error(errs.join(', '));
    const unlock = scheduledInstant(date).getTime();
    const round = roundFor(unlock);
    days.push({
      date,
      day: record.day,
      unlockAt: record.unlockAt,
      round,
      ciphertext: await sealForRound(round, JSON.stringify(record))
    });
  }
  return {
    format: 'm2f-tirages-scelles/1',
    sealedAt: now.toISOString(),
    method: 'Tirages faits à l\'avance (crypto.randomInt), chacun gagne au moins une fois, puis chiffrés par verrou temporel drand (tlock). ' +
      'Chaque journée ne peut être déchiffrée qu\'à partir de 13 h, heure de Paris, quand le réseau drand publie la clé correspondante.',
    chain: { name: 'drand quicknet', hash: CHAIN.hash, genesis_time: CHAIN.genesis_time, period: CHAIN.period, public_key: CHAIN.public_key },
    days
  };
}
