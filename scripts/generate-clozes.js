// Proposes cloze deletions for every clause and writes them to data/clozes.json (note ID -> text with {{c1::...}} markup).
// Every "major" word is blanked: numbers and amounts, capitalised terms (offices, bodies, legal terms) and every other
// content word. Only function words stay visible (the, of, shall, may, which, ...).
// The blanks are then spread over several cards per clause: card k hides every m-th blank, so each card hides about
// --per-card blanks, far apart from one another (default 1: every blank is its own card). A smaller number means more cards that each hide less.
// Edit data/clozes.json by hand to change any note; existing entries are kept, so edits survive a rerun.
// Usage: node scripts/generate-clozes.js [--force] [--per-card=1]   (--force rewrites every entry)
import fs from 'node:fs';

const FORCE = process.argv.includes('--force');
const PER_CARD = Number((process.argv.find((a) => a.startsWith('--per-card=')) || '').split('=')[1]) || 1;
const sections = JSON.parse(fs.readFileSync('data/sections.json', 'utf8'));
const OUT = 'data/clozes.json';
const existing = !FORCE && fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const NUMBERS = new Set('one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty twenty-one thirty forty forty-eight fifty hundred thousand'.split(' '));
const FRACTIONS = new Set('half thirds two-thirds three-fourths fourths fifths'.split(' '));
const UNITS = new Set('year years day days month months'.split(' '));
// Function words: never blanked, whatever their capitalisation.
const STOP = new Set(`the a an and or but nor of in on at by for from to with without within upon under over into onto than then there thereof
  therefor thereby therein thereon thereupon thereafter herein hereof hereby shall may will would should can could must be been being is are was were am do does did
  have has had having not no any all each every some such other same both either neither its it's it he him his she her they them their theirs
  we us our ours you your who whom whose which what that this these those as if unless until when whenever where while whether so also only
  between among through throughout before after during against above out up off per via yet too very more most less least else`.split(/\s+/));

// Splits a clause into tokens: { raw, core, pre, post }, where core is the word without surrounding punctuation.
const tokenize = (text) => text.split(' ').map((raw) => {
  const m = raw.match(/^([^A-Za-z0-9]*)(.*?)([^A-Za-z0-9]*)$/);
  return { raw, pre: m[1], core: m[2], post: m[3] };
});
const isStop = (t) => STOP.has(t.core.toLowerCase());
const isCapWord = (t) => /^[A-Z]/.test(t.core) && !isStop(t);
const isNum = (t) => NUMBERS.has(t.core.toLowerCase()) || FRACTIONS.has(t.core.toLowerCase());

// Finds the spans to blank, as [start, end] token indexes (inclusive). Numbers with their units ("twenty five Years",
// "two thirds") and runs of capitalised words ("Chief Justice", "House of Representatives") each count as one blank.
const spansOf = (tokens) => {
  const spans = [];
  let i = 0;
  while (i < tokens.length) {
    const t = tokens[i];
    let j = i;
    const extend = (ok) => { while (j + 1 < tokens.length && !/[,;:.]/.test(tokens[j].post) && !/["(]/.test(tokens[j + 1].pre) && ok(tokens[j + 1], j + 1)) j++; };
    if (!t.core) { i++; continue; }
    if (isNum(t)) {
      extend((n) => isNum(n) || UNITS.has(n.core.toLowerCase()));
      spans.push([i, j]);
    } else if (isCapWord(t)) {
      extend((n, k) => isCapWord(n) || (n.core === 'of' && k + 1 < tokens.length && isCapWord(tokens[k + 1])));
      spans.push([i, j]);
    } else if (!isStop(t)) {
      spans.push([i, i]); // any other content word is a blank of its own
    }
    i = j + 1;
  }
  return spans;
};

const clozeText = (text) => {
  const tokens = tokenize(text);
  const spans = spansOf(tokens);
  // m cards (at least two when there is anything to spread): blank k belongs to card (k mod m) + 1.
  const m = Math.max(Math.min(spans.length, 2), Math.ceil(spans.length / PER_CARD));
  const byStart = new Map(spans.map(([a, b], k) => [a, { a, b, n: (k % m) + 1 }]));
  const out = [];
  for (let i = 0; i < tokens.length; i++) {
    const s = byStart.get(i);
    if (!s) { out.push(esc(tokens[i].raw)); continue; }
    const first = tokens[s.a], last = tokens[s.b];
    // Punctuation stays outside the deletion: the first word's leading punctuation and the last word's trailing.
    const body = tokens.slice(s.a, s.b + 1).map((t, k, a) => (k === 0 ? t.core + (a.length > 1 ? t.post : '') : k === a.length - 1 ? t.pre + t.core : t.raw)).join(' ');
    out.push(`${esc(first.pre)}{{c${s.n}::${esc(body)}}}${esc(last.post)}`);
    i = s.b;
  }
  return out.join(' ');
};

const out = {};
let made = 0, kept = 0, cards = 0, blanks = 0;
for (const s of sections) {
  s.clauses.forEach((c, i) => {
    const id = s.clauses.length > 1 ? `${s.id}c${i + 1}` : s.id;
    if (existing[id]) { out[id] = existing[id]; kept++; } else { out[id] = clozeText(c.text); made++; }
    cards += new Set([...out[id].matchAll(/\{\{c(\d+)::/g)].map((m) => m[1])).size;
    blanks += (out[id].match(/\{\{c\d+::/g) || []).length;
  });
}
fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
console.log(`wrote ${OUT}: ${made} generated, ${kept} kept; ${blanks} blanks on ${cards} cards in total`);
