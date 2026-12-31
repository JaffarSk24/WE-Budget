// The texts of a release from release-notes/<version>.json, which holds what
// is new in every language of the app as lines of Markdown:
//   release-notes.json  goes with the release, the update window reads it
//   release-notes.md    the English text for the release page
// Usage: node scripts/release-notes.cjs <version> <output folder>

const fs = require('fs');
const path = require('path');
const { NOTES_ASSET } = require('../main/update-utils.cjs');

const shape = (lines) => lines.map(l => (/^- /.test(l) ? 'item' : /^\*\*[^*]+\*\*$/.test(l) ? 'heading' : l ? 'text' : 'gap')).join(' ');

// What is wrong with the notes: a language missing or with other lines than
// the English text.
function problems(notes, languages) {
  const en = notes.en || [];
  if (!en.length) return ['en: no text'];
  return languages.flatMap(code => {
    const lines = notes[code];
    if (!Array.isArray(lines) || !lines.length) return [`${code}: no text`];
    if (shape(lines) !== shape(en)) return [`${code}: not the same lines as in English`];
    return code !== 'en' && lines.some((l, i) => l && l === en[i]) ? [`${code}: a line is still in English`] : [];
  });
}

function assetText(version, notes) {
  const texts = Object.fromEntries(Object.entries(notes).map(([code, lines]) => [code, lines.join('\n')]));
  return JSON.stringify({ version, notes: texts }, null, 2) + '\n';
}

function pageText(version, notes) {
  return `${notes.en.join('\n')}

**Downloads**

- macOS, Apple silicon: \`WE-Budget-${version}-mac-arm64.dmg\`
- macOS, Intel: \`WE-Budget-${version}-mac-x64.dmg\`
- Windows: \`WE-Budget-${version}-win-x64.exe\`

The zip, yml and json files are used by the in-app updater. First install on macOS: after dragging WE Budget to Applications, run \`xattr -cr "/Applications/WE Budget.app"\` once in Terminal. First install on Windows: if SmartScreen shows "Windows protected your PC", choose More info, then Run anyway. Updates from within the app need neither.
`;
}

if (require.main === module) {
  const [version, out] = process.argv.slice(2);
  if (!version || !out) {
    console.error('Usage: node scripts/release-notes.cjs <version> <output folder>');
    process.exit(1);
  }
  const notes = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'release-notes', `${version}.json`), 'utf8'));
  fs.writeFileSync(path.join(out, NOTES_ASSET), assetText(version, notes));
  fs.writeFileSync(path.join(out, 'release-notes.md'), pageText(version, notes));
}

module.exports = { problems, assetText, pageText };
