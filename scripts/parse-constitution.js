// Parses data/raw/archives-constitution.html (National Archives transcription) into data/sections.json.
// One record per section; sections hold their clauses (the <p> paragraphs) in order.
// Articles without sections (V, VI, VII) get a single section with `section: null`.
// Clauses that contain a link are text later changed by an amendment; the link target is kept in `amendedBy`.
// Usage: node scripts/parse-constitution.js
import fs from 'node:fs';

const html = fs.readFileSync('data/raw/archives-constitution.html', 'utf8');
const ROMAN = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7 };
const ENT = { '&nbsp;': ' ', '&amp;': '&', '&quot;': '"', '&#39;': "'", '&rsquo;': '’', '&lsquo;': '‘', '&ldquo;': '“', '&rdquo;': '”' };
const text = (s) => s.replace(/<[^>]+>/g, '').replace(/&[#\w]+;/g, (e) => ENT[e] ?? e).replace(/\s+/g, ' ').trim();

const start = html.indexOf('<span class="larger">');
const end = html.indexOf('The Word, "the," being interlined'); // the scribe's erasure note, attestation and signatures follow Article VII
if (start < 0 || end < 0) throw new Error('Could not find the Preamble or the signature block');
const body = html.slice(start, end);

const articles = [];
let article = null, section = null;
const pre = body.match(/<span class="larger">([\s\S]*?)<\/span>/);
const preamble = text(pre[1]);
const tokens = body.matchAll(/<(h2|h3|p)\b[^>]*>([\s\S]*?)<\/\1>/g);
for (const [, tag, inner] of tokens) {
  const t = text(inner);
  if (!t) continue;
  if (tag === 'h2') {
    const roman = t.replace(/^Article\.?\s*/i, '').replace(/\.$/, '');
    article = { article: ROMAN[roman], roman, sections: [] };
    articles.push(article);
    section = null;
  } else if (tag === 'h3') {
    section = { section: Number(t.match(/\d+/)[0]), clauses: [] };
    article.sections.push(section);
  } else if (article) {
    if (!section) { section = { section: null, clauses: [] }; article.sections.push(section); } // sectionless article
    const link = inner.match(/href="[^"]*amendments[^"]*#toc-amendment-([a-z-]+)"/);
    section.clauses.push({ text: t, ...(link ? { amendedBy: link[1] } : {}) });
  }
}
const records = [{ id: 'preamble', article: 0, roman: '', section: null, clauses: [{ text: preamble }] }];
for (const a of articles) for (const s of a.sections) {
  records.push({ id: `a${a.article}${s.section ? `s${s.section}` : ''}`, article: a.article, roman: a.roman, section: s.section, clauses: s.clauses });
}
fs.writeFileSync('data/sections.json', JSON.stringify(records, null, 1));

// Sanity checks against the known shape of the document.
const counts = Object.fromEntries(articles.map((a) => [a.roman, a.sections.length]));
const expected = { I: 10, II: 4, III: 3, IV: 4, V: 1, VI: 1, VII: 1 };
for (const [k, n] of Object.entries(expected)) if (counts[k] !== n) throw new Error(`Article ${k}: expected ${n} sections, got ${counts[k]}`);
const words = (r) => r.clauses.reduce((n, c) => n + c.text.split(' ').length, 0);
console.log(`wrote data/sections.json: ${records.length} sections`);
for (const r of records) console.log(r.id.padEnd(8), String(r.clauses.length).padStart(2), 'clauses', String(words(r)).padStart(4), 'words', r.clauses.some((c) => c.amendedBy) ? '(amended)' : '');
