// Point d'entrée du module de déverrouillage temporel (compilé dans docs/js/vendor/tlock.js).
import { timelockDecrypt, timelockEncrypt, defaultChainInfo, Buffer, roundTime } from 'tlock-js';

export const chain = defaultChainInfo; // réseau drand « quicknet » (League of Entropy)
const RELAYS = ['https://api.drand.sh', 'https://api2.drand.sh', 'https://api3.drand.sh', 'https://drand.cloudflare.com'];

async function getJSON(path) {
  let last;
  for (const r of RELAYS) {
    try {
      const res = await fetch(`${r}/${chain.hash}${path}`, { cache: 'no-store' });
      if (res.ok) return await res.json();
      last = new Error('HTTP ' + res.status);
    } catch (e) { last = e; }
  }
  throw last || new Error('drand injoignable');
}

function client() {
  const options = { disableBeaconVerification: false, noCache: true,
    chainVerificationParams: { chainHash: chain.hash, publicKey: chain.public_key } };
  return {
    options,
    chain: () => ({ baseUrl: RELAYS[0] + '/' + chain.hash, info: async () => chain }),
    latest: () => getJSON('/public/latest'),
    get: (round) => getJSON('/public/' + round)
  };
}

/** Premier tour drand dont l'heure est >= ms. */
export function roundFor(ms) { return Math.ceil((ms / 1000 - chain.genesis_time) / chain.period) + 1; }
export function timeOf(round) { return roundTime(chain, round); }
export async function decrypt(ciphertext) {
  const buf = await timelockDecrypt(ciphertext, client());
  return new TextDecoder().decode(buf);
}
export async function encrypt(round, text) { return timelockEncrypt(round, Buffer.from(text, 'utf8'), client()); }
