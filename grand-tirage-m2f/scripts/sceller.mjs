#!/usr/bin/env node
// Effectue les 24 tirages en une fois et les SCELLE (chiffrement à verrou temporel).
// Aucun résultat n'est affiché ni écrit en clair : personne ne peut les connaître avant 13 h le jour J.
// Refuse d'écraser un fichier déjà scellé (un seul tirage officiel).
import fs from 'node:fs';
import path from 'node:path';
import { sealAll, SEALED_FILE, campaignDates } from './lib.mjs';

if (fs.existsSync(SEALED_FILE)) {
  console.error(`✖ ${path.relative(process.cwd(), SEALED_FILE)} existe déjà : les tirages officiels sont déjà scellés.`);
  console.error('  Pour des raisons d\'équité, ce script refuse de refaire les tirages.');
  process.exit(1);
}

const data = await sealAll();
fs.mkdirSync(path.dirname(SEALED_FILE), { recursive: true });
fs.writeFileSync(SEALED_FILE, JSON.stringify(data, null, 2) + '\n', { flag: 'wx' });
console.log(`🔒 ${data.days.length} journées tirées et scellées (${campaignDates()[0]} → ${campaignDates().at(-1)}).`);
console.log(`   Fichier : ${path.relative(process.cwd(), SEALED_FILE)}`);
console.log('   Aucun résultat n\'a été affiché. Ils se dévoileront chaque jour à 13 h (Europe/Paris).');
