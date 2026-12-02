// Copies each clause's title, section name and "later changes" note from the sibling Understanding project
// into data/clause-meta.json, keyed by the same note IDs (a1s3c6, a5, ...), so the cards can show a short context cue.
// The Understanding project is the source of truth for these; run this again if its summaries change.
// Usage: node scripts/import-meta.js [path to understanding/data/summaries.json]
import fs from 'node:fs';

const src = process.argv[2] || '../understanding/data/summaries.json';
const summaries = JSON.parse(fs.readFileSync(src, 'utf8'));
const sections = JSON.parse(fs.readFileSync('data/sections.json', 'utf8'));
const meta = {};
for (const s of sections) {
  const m = summaries[s.id];
  if (!m || m.clauses.length !== s.clauses.length) throw new Error(`${s.id}: summaries do not match the text`);
  m.clauses.forEach((c, i) => {
    meta[s.clauses.length > 1 ? `${s.id}c${i + 1}` : s.id] = { section: m.section, title: c.title, ...(c.notes ? { notes: c.notes } : {}) };
  });
}
fs.writeFileSync('data/clause-meta.json', JSON.stringify(meta, null, 1));
console.log(`wrote data/clause-meta.json: ${Object.keys(meta).length} clauses`);
