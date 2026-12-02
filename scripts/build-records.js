// Merges data/sections.json (the text), data/clozes.json (the deletions) and data/clause-meta.json (titles and notes)
// into data/records.json: one record per clause, in document order, holding the exact note field values.
// Fails if a hand-edited cloze entry no longer matches the Constitution's wording.
// Usage: node scripts/build-records.js
import fs from 'node:fs';

const sections = JSON.parse(fs.readFileSync('data/sections.json', 'utf8'));
const clozes = JSON.parse(fs.readFileSync('data/clozes.json', 'utf8'));
const meta = JSON.parse(fs.readFileSync('data/clause-meta.json', 'utf8'));
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const ARTICLES = {
  1: 'Article I - Legislative Branch', 2: 'Article II - Executive Branch', 3: 'Article III - Judicial Branch',
  4: 'Article IV - The States', 5: 'Article V - Amendments', 6: 'Article VI - Supremacy and Oaths', 7: 'Article VII - Ratification',
};
// Short topic of each amendment, in order, for its sub-deck name.
const AMENDMENTS = [
  'Religion and Expression', 'Right to Bear Arms', 'Quartering Soldiers', 'Search and Seizure', 'Due Process', 'Criminal Trials', 'Civil Jury Trials', 'Bail and Punishment', 'Unlisted Rights', 'Reserved Powers', 'Suits Against States', 'Electing the President', 'Abolition of Slavery', 'Citizenship and Equal Protection', 'Voting and Race', 'Income Tax', 'Election of Senators', 'Prohibition', "Women's Suffrage", 'Terms and Succession', 'Repeal of Prohibition', 'Presidential Term Limits', 'Electors for D.C.', 'Poll Taxes', 'Succession and Disability', 'Voting Age', 'Congressional Pay',
];
const pad = (n) => String(n).padStart(2, '0');
const deck = (s) => {
  if (s.amendment) return `08. Amendments::${pad(s.amendment)}. Amendment ${s.roman} - ${AMENDMENTS[s.amendment - 1]}`;
  return s.article === 0 ? '00. Preamble' : `${pad(s.article)}. ${ARTICLES[s.article]}`;
};

// "Article I, Section 3, Clause 6"; the section and clause parts are left out where they do not exist or are the only one.
const reference = (s, n) => {
  if (s.article === 0) return 'Preamble';
  const parts = [s.amendment ? `Amendment ${s.roman}` : `Article ${s.roman}`];
  if (s.section) parts.push(`Section ${s.section}`);
  if (s.clauses.length > 1) parts.push(`Clause ${n}`);
  return parts.join(', ');
};
// The text with the cloze markup removed, to check it against the original wording.
const plain = (t) => t.replace(/\{\{c\d+::(.*?)(?:::.*?)?\}\}/g, '$1');

const records = [];
for (const s of sections) {
  s.clauses.forEach((c, i) => {
    const n = i + 1, id = s.clauses.length > 1 ? `${s.id}c${n}` : s.id;
    const m = meta[id], z = clozes[id];
    if (!m) throw new Error(`No title for ${id} (run npm run meta)`);
    if (!z) throw new Error(`No cloze text for ${id} (run npm run clozes)`);
    if (plain(z) !== esc(c.text)) throw new Error(`${id}: the cloze text does not match the Constitution's wording`);
    if (!/\{\{c1::/.test(z)) throw new Error(`${id}: no deletions`);
    // Fields follow the "Cloze w/ Section" note type: the reference goes in the Section pill above the text, and the
    // clause title, section name, an amendment's ratification date and any later change go in Back Extra (shown below the text on the back only).
    const extra = [`<b>${esc(m.title)}</b>`];
    if (m.section !== m.title) extra.push(esc(m.section));
    if (s.ratified) extra.push(`Ratified ${s.ratified}`);
    if (m.notes) extra.push(`<i>Later changes:</i> ${esc(m.notes)}`);
    records.push({
      Text: z,
      'Back Extra': extra.join('<br>'),
      Section: reference(s, n),
      ID: id,
      Deck: deck(s),
    });
  });
}
if (new Set(records.map((r) => r.ID)).size !== records.length) throw new Error('Duplicate note IDs');

// Before and After: the neighbouring clauses, which the card shows fading out above and below the current one.
const CONTEXT_WORDS = 150; // how much neighbouring text to carry on each side; the card shows only what fits
const texts = records.map((r) => plain(r.Text));
// The clauses next to note i in one direction (-1 before, +1 after) until there are enough words; the furthest is cut short.
const neighbours = (i, step) => {
  const out = [];
  let left = CONTEXT_WORDS;
  for (let k = i + step; left > 0 && k >= 0 && k < texts.length; k += step) {
    const words = texts[k].split(' ');
    out.push((step < 0 ? words.slice(-left) : words.slice(0, left)).join(' '));
    left -= words.length;
  }
  if (step < 0) out.reverse(); // back into document order
  return out.map((t) => `<p>${t}</p>`).join('');
};
records.forEach((r, i) => Object.assign(r, { Before: neighbours(i, -1), After: neighbours(i, 1) }));
fs.writeFileSync('data/records.json', JSON.stringify(records, null, 1));
console.log(`wrote data/records.json: ${records.length} records`);
