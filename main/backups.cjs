// The backup copies next to the budget file: which file names are copies,
// what each one is and when it was made. Kept apart from Electron so tests
// can run it.

// daily: once a day, before the first change; replace: before the whole
// budget was replaced; premerge and cloud: both originals of a sync merge.
// Copies of a damaged file are left out, there is nothing to restore in them.
const NAMES = [
  { kind: 'daily', re: /^we-budget-data-(\d{4}-\d{2}-\d{2})\.json$/ },
  { kind: 'replace', re: /^we-budget-data-before-replace-(\d{4}-\d{2}-\d{2})_(\d{2})-(\d{2})-(\d{2})\.json$/ },
  { kind: 'premerge', re: /^we-budget-data-premerge-(\d{4}-\d{2}-\d{2})_(\d{2})-(\d{2})-(\d{2})\.json$/ },
  { kind: 'cloud', re: /^we-budget-data-cloud-(\d{4}-\d{2}-\d{2})_(\d{2})-(\d{2})-(\d{2})\.json$/ }
];

// The day and time are local, as written in the name.
function parseBackupName(name) {
  for (const { kind, re } of NAMES) {
    const m = re.exec(String(name || ''));
    if (m) return { name: m[0], kind, day: m[1], time: m[2] ? `${m[2]}:${m[3]}` : null, order: `${m[1]} ${m[2] || '00'}${m[3] || '00'}${m[4] || '00'}` };
  }
  return null;
}

// Newest first: every daily copy and the latest of the others.
function listBackups(names, { others = 12 } = {}) {
  const all = names.map(parseBackupName).filter(Boolean).sort((a, b) => (a.order < b.order ? 1 : -1));
  let left = others;
  return all.filter(b => b.kind === 'daily' || left-- > 0).map(({ name, kind, day, time }) => ({ name, kind, day, time }));
}

module.exports = { parseBackupName, listBackups };
