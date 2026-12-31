// Merging two copies of the same budget, record by record.
//
// Every record carries updatedAt; the newer copy of a record wins. Deleted
// records are tombstones, so a deletion travels like any other change and
// an older copy of the record cannot bring it back. Nothing is ever dropped:
// a record known on one side only is kept.
// The result does not depend on which side is called local and which remote:
// two devices merging the same pair end up with the same document.

import { COLLECTIONS, nowIso } from '../model.js';
import { canonical } from './hash.js';
import { isUntouched, occurrences } from '../schedule.js';
import { dayKey } from '../dates.js';

const STATUS_RANK = { done: 3, reserved: 2, cancelled: 1, planned: 0 };

function newer(a, b) {
  if ((a.updatedAt || '') > (b.updatedAt || '')) return a;
  if ((a.updatedAt || '') < (b.updatedAt || '')) return b;
  // Same timestamp, different content: pick by content so both sides agree.
  return canonical(a) >= canonical(b) ? a : b;
}

function laterDay(a, b) {
  if (!a) return b || null;
  if (!b) return a;
  return a > b ? a : b;
}

// Settings one by one: the later change of each wins, so a theme picked on
// one device and a reminder time on another both stay. Settings without a
// recorded change come from the newer copy as a whole, and on a device's
// first sync from the cloud: its own are only the defaults.
function mergeSettings(local, remote, firstSync) {
  const fallback = firstSync ? remote : newer(local, remote);
  const other = fallback === local ? remote : local;
  const out = {};
  const changedAt = {};
  new Set([...Object.keys(local), ...Object.keys(remote)]).forEach(key => {
    if (key === 'updatedAt' || key === 'changedAt') return;
    const base = (fallback.changedAt || {})[key] || '';
    const rival = (other.changedAt || {})[key] || '';
    const from = rival > base ? other : fallback;
    if (from[key] !== undefined) out[key] = from[key];
    if (base || rival) changedAt[key] = rival > base ? rival : base;
  });
  out.updatedAt = (local.updatedAt || '') > (remote.updatedAt || '') ? local.updatedAt : remote.updatedAt || nowIso();
  if (Object.keys(changedAt).length) out.changedAt = changedAt;
  return out;
}

// Payments a device created from an outdated copy of a recurring payment:
// it was deleted, or its schedule changed, on another device meanwhile.
// Nobody touched them, so they go.
export function dropStale(entries, templates, now = nowIso()) {
  const byId = new Map(templates.map(t => [t.id, t]));
  let removed = 0;
  const result = entries.map(e => {
    if (e.deleted || !e.templateId || !isUntouched(e)) return e;
    const t = byId.get(e.templateId);
    const day = e.occurrence || e.date;
    if (!t || !t.updatedAt || e.updatedAt >= t.updatedAt || day < dayKey(new Date(t.updatedAt))) return e;
    if (!t.deleted && !(e.id.startsWith('gen-') && !occurrences(t.schedule, day, day).length)) return e;
    removed++;
    return { ...e, deleted: true, updatedAt: now };
  });
  return { entries: result, removed };
}

// Two devices that generate the plan before they have synced create the same
// template occurrence twice (older versions gave them ids of their own).
// Keep the one that went furthest (done over reserved over planned), then
// one a person changed, then the older one; tombstone the rest. A payment
// deleted on one device does not come back as an untouched copy.
export function dedupeOccurrences(entries, now = nowIso()) {
  const groups = new Map();
  const deleted = new Set();
  entries.forEach((e, index) => {
    if (!e.templateId || !e.occurrence) return;
    const key = `${e.templateId}|${e.occurrence}`;
    if (e.deleted) { deleted.add(key); return; }
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(index);
  });
  const result = entries.slice();
  let removed = 0;
  groups.forEach((indexes, key) => {
    const gone = deleted.has(key) && indexes.every(i => isUntouched(entries[i]));
    if (indexes.length < 2 && !gone) return;
    const sorted = indexes.slice().sort((i, j) => {
      const a = entries[i];
      const b = entries[j];
      return (STATUS_RANK[b.status] || 0) - (STATUS_RANK[a.status] || 0)
        || Number(isUntouched(a)) - Number(isUntouched(b))
        || (a.createdAt || '').localeCompare(b.createdAt || '')
        || a.id.localeCompare(b.id);
    });
    sorted.slice(gone ? 0 : 1).forEach(i => {
      result[i] = { ...entries[i], deleted: true, updatedAt: now };
      removed++;
    });
  });
  return { entries: result, removed };
}

// `firstSync`: this device never saw the cloud file before.
export function mergeBudgets(local, remote, now = nowIso(), { firstSync = false } = {}) {
  let localChanged = false;
  let remoteChanged = false;
  const out = { ...local };

  COLLECTIONS.forEach(name => {
    const mine = local[name] || [];
    const theirs = new Map((remote[name] || []).map(r => [r.id, r]));
    const merged = [];
    const seen = new Set();

    mine.forEach(l => {
      seen.add(l.id);
      const r = theirs.get(l.id);
      if (!r) {
        merged.push(l);
        remoteChanged = true;
        return;
      }
      let rec = newer(l, r);
      if (name === 'templates') {
        // Generation bookkeeping travels separately from edits: whichever
        // device generated further ahead, nobody generates those days again.
        const through = laterDay(l.generatedThrough, r.generatedThrough);
        if (through !== rec.generatedThrough) rec = { ...rec, generatedThrough: through };
      }
      const recKey = canonical(rec);
      if (recKey !== canonical(l)) localChanged = true;
      if (recKey !== canonical(r)) remoteChanged = true;
      merged.push(rec);
    });
    (remote[name] || []).forEach(r => {
      if (seen.has(r.id)) return;
      merged.push(r);
      localChanged = true;
    });
    out[name] = merged;
  });

  const settings = mergeSettings(local.settings || {}, remote.settings || {}, firstSync);
  if (canonical(settings) !== canonical(local.settings || {})) localChanged = true;
  if (canonical(settings) !== canonical(remote.settings || {})) remoteChanged = true;
  out.settings = settings;
  out.schemaVersion = Math.max(local.schemaVersion || 1, remote.schemaVersion || 1);

  const fresh = dropStale(out.entries, out.templates, now);
  const deduped = dedupeOccurrences(fresh.entries, now);
  if (fresh.removed || deduped.removed) {
    out.entries = deduped.entries;
    localChanged = true;
    remoteChanged = true;
  }
  return { data: out, localChanged, remoteChanged };
}
