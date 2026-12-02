# 📜 Memorizing the Constitution

[![Latest release](https://img.shields.io/github/v/release/jackindisguise/memorizing-the-constitution)](https://github.com/jackindisguise/memorizing-the-constitution/releases/latest)
![Notes](https://img.shields.io/static/v1?label=notes&message=139&color=brightgreen) ![Cards](https://img.shields.io/static/v1?label=cards&message=2950&color=orange)
[![AnkiWeb](https://img.shields.io/static/v1?label=AnkiWeb&message=Shared%20deck&color=0a6cff)](https://ankiweb.net/shared/info/264697221) ![Node](https://img.shields.io/static/v1?label=node&message=%E2%89%A522.12&color=339933)

**An Anki deck for learning the wording of the United States Constitution by heart, one blank at a time.**
This project holds everything needed to generate the deck's data and package.

---

## See also

### Understanding the Constitution
The companion deck on what each clause does, in plain English.

[![Latest release](https://img.shields.io/github/v/release/jackindisguise/understanding-the-constitution)](https://github.com/jackindisguise/understanding-the-constitution/releases/latest) [![AnkiWeb](https://img.shields.io/static/v1?label=AnkiWeb&message=Shared%20deck&color=0a6cff)](https://ankiweb.net/shared/info/2006476325) [![Source](https://img.shields.io/static/v1?label=source&message=GitHub&logo=github&color=181717)](https://github.com/jackindisguise/understanding-the-constitution)

---

## The deck

- **Covers:** the Preamble, Articles I–VII and all 27 amendments.
- **Notes:** one *Constitution Cloze w/ Section* note per clause, 139 in all, in the order they appear in the document.
- **Cards:** one per blank, 2,950 in all. Every major word is blanked in turn: numbers and amounts, offices, bodies, legal terms and other content words. Words like *the*, *of* and *shall* stay visible.
- **Front of the card:** the clause with one blank, its reference at the top, and the neighbouring clauses above and below, blurred so they cannot give an answer away.
- **Back of the card:** the blank filled in, the neighbouring clauses still blurred, plus an *Extra* box with the clause's short title, its section's name, an amendment's ratification date and, where it applies, how a later amendment changed it.
- **Long clauses** shrink to fit the screen.
- **Sub-decks:**

| Sub-deck | Notes | Cards |
|---|---:|---:|
| 00. Preamble | 1 | 25 |
| 01. Article I - Legislative Branch | 53 | 911 |
| 02. Article II - Executive Branch | 13 | 379 |
| 03. Article III - Judicial Branch | 6 | 152 |
| 04. Article IV - The States | 7 | 126 |
| 05. Article V - Amendments | 1 | 55 |
| 06. Article VI - Supremacy and Oaths | 3 | 58 |
| 07. Article VII - Ratification | 1 | 9 |
| 08. Amendments (one sub-deck per amendment, 27 in all) | 54 | 1,235 |

### Studying it

Turn on **Bury new siblings** and **Bury review siblings** in the deck options (under *Burying*). Anki then shows at most one card from a clause per day, so one blank does not give away the next.

---

## Examples

Screenshots rendered from the card templates with `npm run examples`, inside a mock Anki window and phone screen.

### Desktop

**A blank** (Article I, Section 8, Clause 3), with the neighbouring clauses around it.

<img src="docs/images/cloze.png" alt="A cloze card: front and back" width="100%">

**A clause changed by an amendment** (Article I, Section 3, Clause 1): the *Extra* box says what changed.

<img src="docs/images/amended.png" alt="A clause with a later amendment: front and back" width="100%">

**An amendment** (Amendment I): the *Extra* box gives the date it was ratified.

<img src="docs/images/amendment.png" alt="An amendment card: front and back" width="100%">

**A long clause** (Article II, Section 1, Clause 3): the text shrinks to fit.

<img src="docs/images/long.png" alt="A long clause: front and back" width="100%">

### Phone

<table>
<tr><td align="center">A blank</td><td align="center">Changed by an amendment</td></tr>
<tr><td><img src="docs/images/phone-cloze.png" alt="A cloze card on a phone: front and back" width="420"></td><td><img src="docs/images/phone-amended.png" alt="A clause with a later amendment on a phone: front and back" width="420"></td></tr>
</table>

---

## What this project does

- **Parses the text:** splits the National Archives transcriptions into articles, amendments, sections and clauses (`data/sections.json`), and checks the section counts.
- **Chooses the blanks:** proposes the cloze deletions by rule and keeps them in `data/clozes.json`, where they can be edited by hand.
- **Builds the records:** merges the text, the blanks and each clause's title into `data/records.json`, adding the neighbouring text each card shows. The build fails if an edited entry no longer matches the Constitution's wording.
- **Writes the note file:** an Anki-importable CSV, `build/notes.csv`, with one row per clause.
- **Builds the package:** bundles the notes and card templates into an `.apkg`, with a description on each deck.
- **Makes example images:** renders card screenshots into `docs/images/`.
- **Keeps the card design:** stores the card templates and CSS in `templates/`.

---

## Layout

- `scripts/`: the build pipeline (run everything from the package root).
- `data/`: committed inputs and derived data. The source pages are in `data/raw/`; then `sections.json`, `clozes.json`, `clause-meta.json`, `records.json` and `deck-descriptions.json`.
- `templates/`: the card templates (`cloze/front.html`, `cloze/back.html`) and `style.css`.
- `docs/`: the AnkiWeb page (`ankiweb.md`) and the example images.
- `build/`: generated output, including `notes.csv` and the `.apkg`.

---

## Usage

Requires Node.js 22.12 or newer.

```
npm install
```

### Build the deck

```
npm run build
npm run apkg
```

The first writes `data/records.json` and `build/notes.csv`. The second writes `build/memorizing-the-constitution-<version>.apkg`, ready to import into Anki, and adds the deck descriptions.

When updating a copy you already study, turn on **Merge note types** in Anki's import dialog if the note type's fields have changed.

### Edit the blanks

Each entry in `data/clozes.json` is a clause with `{{c1::word}}` markup. Change, add or remove deletions, then rebuild. Each distinct number makes one card.

```
npm run clozes
```

This fills in missing entries and keeps existing ones. To start over, discarding hand edits:

```
node scripts/generate-clozes.js --force
node scripts/generate-clozes.js --force --per-card=3
```

`--per-card` sets how many blanks each card hides (default 1). More blanks per card means fewer cards.

### Re-read the source text

```
npm run parse
```

Rebuilds `data/sections.json` from the cached pages in `data/raw/`.

### Titles and amendment notes

```
npm run meta
```

Copies the clause titles and amendment notes into `data/clause-meta.json` from the sibling *Understanding* project (`../understanding`). The copy is committed, so this is only needed when they change there.

### Example images

```
npm run examples
```

Writes the screenshots into `docs/images/`. It needs Edge or Chrome, and `data/records.json` from `npm run build`. The cards shown are listed in `EXAMPLES` in `scripts/build-examples.js`.

---

## Dependencies

- `anki-apkg-export`: writes the `.apkg` package (custom note type, decks and tags).
- `jszip` and `sql.js`: edit the finished package to add the deck descriptions.

---

## Data sources

- **Text:** National Archives transcriptions of [the Constitution](https://www.archives.gov/founding-docs/constitution-transcript), [the Bill of Rights](https://www.archives.gov/founding-docs/bill-of-rights-transcript) and [Amendments 11–27](https://www.archives.gov/founding-docs/amendments-11-27). The original spelling and punctuation are kept (*chuse*, *defence*). The transcribers' brackets and asterisks around superseded words are removed.
- **Clause titles and amendment notes:** written for these decks. They are study aids, not official text.

---

## Releases

`.github/workflows/release.yml` automates releases with [release-please](https://github.com/googleapis/release-please) once the project is on GitHub:

1. Commit to `main` with [conventional commit](https://www.conventionalcommits.org) titles (`feat:`, `fix:`, `docs:` and so on).
2. release-please keeps a release pull request open that bumps the version in `package.json` and the version badge in `docs/ankiweb.md`, and updates `CHANGELOG.md`.
3. Merging that pull request creates the GitHub release and the `v<version>` tag. The workflow then builds the deck and attaches the `.apkg` to the release.
