import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { LANGUAGES } from '../src/i18n/languages.js';
import { releaseNotes } from '../src/update-popup.js';

const require = createRequire(import.meta.url);
const { problems, assetText, pageText } = require('../scripts/release-notes.cjs');
const { compareVersions, notesAsset, parseNotes, pickAsset } = require('../main/update-utils.cjs');

const codes = LANGUAGES.map(l => l.code);
const read = (file) => JSON.parse(readFileSync(`release-notes/${file}`, 'utf8'));

describe('release notes in every language', () => {
  it.each(readdirSync('release-notes'))('%s has all of them, line by line', (file) => {
    expect(problems(read(file), codes)).toEqual([]);
    expect(Object.keys(read(file)).sort()).toEqual([...codes].sort());
  });

  // Up to 2.1.0 the window knew only the English text of the release page.
  it('the version in package.json has its notes', () => {
    const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
    if (compareVersions(version, '2.1.0') > 0) expect(existsSync(`release-notes/${version}.json`)).toBe(true);
  });

  it('a missing, shorter or untranslated text is reported', () => {
    const notes = { en: ['- One', '- Two'], de: ['- Eins'], sk: ['- Jedna', '- Two'] };
    expect(problems(notes, ['en', 'de', 'sk', 'fr'])).toEqual([
      'de: not the same lines as in English', 'sk: a line is still in English', 'fr: no text'
    ]);
  });
});

describe('the update window', () => {
  const notes = { en: ['- **New.** One'], ru: ['- **Novoe.** Odin'] };
  const localNotes = parseNotes(assetText('9.1.0', notes), '9.1.0');
  const result = { notes: pageText('9.1.0', notes), localNotes };

  it('shows the language of the app, and English when a release lacks it', () => {
    expect(releaseNotes(result, 'ru')).toBe('- **Novoe.** Odin');
    expect(releaseNotes(result, 'fr')).toBe('- **New.** One');
    expect(releaseNotes({ notes: result.notes }, 'ru')).toBe('- **New.** One');
    expect(releaseNotes(null, 'ru')).toBe('');
  });

  it('takes no notes of another version or a broken file', () => {
    expect(parseNotes(assetText('9.0.0', notes), '9.1.0')).toEqual({});
    expect(parseNotes('<html>', '9.1.0')).toEqual({});
    expect(parseNotes('null', '9.1.0')).toEqual({});
    expect(parseNotes('{"version":"9.1.0","notes":{"ru":5,"en":" ","../x":"y"}}', '9.1.0')).toEqual({});
  });

  it('the notes file is found and never taken for an installer', () => {
    const file = { name: 'release-notes.json', browser_download_url: 'https://example.com/release-notes.json' };
    expect(notesAsset([file])).toBe(file);
    expect(notesAsset([])).toBeNull();
    ['darwin', 'win32'].forEach(os => expect(pickAsset([file], os, 'x64')).toEqual({ install: null, manual: null }));
  });
});
