// WE Budget state store: the single place that mutates the budget document.
//
// Persistence goes through window.weStorage (the Electron preload bridge to a
// JSON file in userData). Plain localStorage is only a fallback for the
// browser dev mode. If the stored document cannot be read, saving is blocked:
// an unreadable file must never be overwritten with an empty budget.

import {
  COLLECTIONS, defaultCategories, emptyData, hasAnyData, live, makeAccount, makeEntry,
  makeGoal, makeTemplate, normalizeData, nowIso
} from './model.js';
import { accountSummaries, goalContribution, saveAheadDeadline, saveAheadRoll, suggestedContribution } from './ledger.js';
import { generationHorizon, pendingGeneration, futureOpenEntries, amountFor, occurrences, schedulePeriod } from './schedule.js';
import { buildAllocation } from './allocation.js';
import { buildReconciliation } from './reconcile.js';
import { todayKey, addDays, dayKey } from './dates.js';
import { fitSplits } from './splits.js';

export const STORAGE_KEY = 'we_budget_data';
export const MERGE_COPIES = ['we-budget-copy-premerge', 'we-budget-copy-cloud'];

export function browserAdapter() {
  const bridge = typeof window !== 'undefined' ? window.weStorage : null;
  if (bridge) {
    return { load: () => bridge.load(), save: (json) => bridge.save(json), kind: 'file' };
  }
  return {
    load: () => localStorage.getItem(STORAGE_KEY),
    save: (json) => {
      try {
        localStorage.setItem(STORAGE_KEY, json);
      } catch (e) {
        // Out of space: the budget goes before the copies kept of a merge.
        MERGE_COPIES.forEach(key => localStorage.removeItem(key));
        localStorage.setItem(STORAGE_KEY, json);
      }
    },
    kind: 'localStorage'
  };
}

export function memoryAdapter(initial = null) {
  let stored = initial;
  return { load: () => stored, save: (json) => { stored = json; }, kind: 'memory', peek: () => stored };
}

export class Store {
  constructor(adapter, { today = todayKey } = {}) {
    this.adapter = adapter;
    this.today = today;
    this.listeners = [];
    // The change journal (journal-log.js), when one is attached, and the
    // source of the changes being made right now (see withSource).
    this.journal = null;
    this.source = null;
    this.loadError = null;
    this.needsSave = false;
    // Called when a change could not be written (the browser is full).
    this.onSaveError = null;
    this.data = this.load();
    if (!this.loadError && this.repairTransit()) this.needsSave = true;
    if (!this.loadError && this.repairFunding()) this.needsSave = true;
    // A file written before datasets existed gets its id once and keeps it;
    // a fresh id on every start would look like a new budget to sync.
    if (this.needsSave && !this.loadError) this.save();
  }

  load() {
    let raw;
    try {
      raw = this.adapter.load();
    } catch (e) {
      this.loadError = e;
      return emptyData();
    }
    if (raw === null || raw === undefined || raw === '') return emptyData();
    try {
      const parsed = JSON.parse(raw);
      if (!parsed.datasetId) this.needsSave = true;
      return normalizeData(parsed);
    } catch (e) {
      console.error('Budget data could not be parsed; saving is blocked', e);
      this.loadError = e;
      return emptyData();
    }
  }

  save() {
    if (this.loadError) return false;
    try {
      this.adapter.save(JSON.stringify(this.data));
    } catch (e) {
      console.error('Budget could not be saved', e);
      if (this.onSaveError) this.onSaveError(e);
      return false;
    }
    return true;
  }

  // Another tab of the same browser saved the budget: this one goes on
  // from there instead of writing its older copy over it.
  adopt(raw) {
    let parsed;
    try { parsed = JSON.parse(raw); } catch (e) { return false; }
    this.data = normalizeData(parsed);
    this.loadError = null;
    if (this.journal) this.journal.tracker.reset(this.data);
    this.emit();
    return true;
  }

  subscribe(fn) {
    this.listeners.push(fn);
    return () => { this.listeners = this.listeners.filter(l => l !== fn); };
  }

  emit() {
    this.listeners.forEach(fn => {
      try { fn(this.data); } catch (e) { console.error(e); }
    });
  }

  // Every change goes through here: mutate, persist, notify. `source` tells
  // the change journal where the change came from ('import', 'restore',
  // ...); a person's own click is 'local'.
  commit(mutator, { source = null } = {}) {
    const result = mutator(this.data);
    this.changed(source);
    this.save();
    this.emit();
    return result;
  }

  // Only a note to the journal: it compares the records once the current
  // action is over, so a click costs no copying here.
  changed(source = null) {
    if (this.journal) this.journal.touch(source || this.source || 'local');
  }

  // Runs `fn` with every change in it marked as coming from `source`.
  withSource(source, fn) {
    const outer = this.source;
    this.source = source;
    try {
      return fn();
    } finally {
      this.source = outer;
    }
  }

  // ---------- reading ----------

  get settings() {
    return this.data.settings;
  }

  list(collection) {
    return live(this.data[collection]);
  }

  find(collection, id) {
    return (this.data[collection] || []).find(r => r.id === id && !r.deleted) || null;
  }

  isEmpty() {
    return !hasAnyData(this.data);
  }

  // ---------- generic writes ----------

  add(collection, record) {
    return this.commit(data => {
      data[collection].push(record);
      return record;
    });
  }

  addMany(collection, records) {
    if (!records.length) return [];
    return this.commit(data => {
      data[collection].push(...records);
      return records;
    });
  }

  update(collection, id, patch) {
    return this.commit(data => {
      const rec = data[collection].find(r => r.id === id);
      if (!rec) return null;
      const now = nowIso();
      const before = { ...rec };
      Object.assign(rec, patch, { updatedAt: now });
      if (collection === 'entries') {
        // A new amount on a split payment carries its parts along.
        Object.assign(rec, fitSplits(rec));
        this.syncFunding(data, rec, before, now);
      }
      return rec;
    });
  }

  // What the entry dialog saves: any fields and a status together. The
  // status goes the same way as the buttons in the row (switchStatus).
  saveEntry(id, patch) {
    const result = this.commit(data => {
      const e = data.entries.find(x => x.id === id);
      if (!e) return null;
      const now = nowIso();
      const before = { ...e };
      const { status, ...fields } = patch;
      // A date typed by hand is the entry's date from now on.
      if (fields.date && fields.date !== e.date) fields.movedFrom = null;
      Object.assign(e, fields, { updatedAt: now });
      Object.assign(e, fitSplits(e));
      if (status && status !== e.status) this.switchStatus(e, status, now, this.today());
      this.syncFunding(data, e, before, now);
      return e;
    });
    this.followSaveAhead();
    return result;
  }

  addEntry(entry) {
    const result = this.commit(data => {
      const now = nowIso();
      data.entries.push(entry);
      if (entry.status === 'done') Store.settle(entry, this.today());
      this.syncFunding(data, entry, null, now);
      return entry;
    });
    this.followSaveAhead();
    return result;
  }

  remove(collection, id) {
    if (collection === 'entries') {
      return this.commit(data => {
        const e = data.entries.find(x => x.id === id);
        if (!e) return null;
        const now = nowIso();
        const before = { ...e };
        Object.assign(e, { deleted: true, updatedAt: now });
        this.syncFunding(data, e, before, now);
        return e;
      });
    }
    return this.update(collection, id, { deleted: true });
  }

  updateSettings(patch) {
    return this.commit(data => {
      Object.assign(data.settings, patch);
      Store.stampSettings(data.settings, Object.keys(patch));
      return data.settings;
    });
  }

  // When each setting was last changed: two devices that changed different
  // settings both keep their change (sync/merge.js).
  static stampSettings(settings, keys, now = nowIso()) {
    const changedAt = { ...settings.changedAt };
    keys.forEach(key => { changedAt[key] = now; });
    Object.assign(settings, { changedAt, updatedAt: now });
  }

  // ---------- undo ----------

  // A deep copy of the whole document. Small enough (a few hundred KB even
  // with years of history) to take before any destructive action.
  snapshot() {
    return JSON.parse(JSON.stringify(this.data));
  }

  // Call right after an action that began with `snap`: gives the function
  // that undoes exactly that action. Only the records and settings the
  // action changed go back; what was added or arrived from another device
  // in the meantime stays.
  undoSince(snap) {
    const now = this.data;
    const changes = [];
    COLLECTIONS.forEach(name => {
      const before = new Map((snap[name] || []).map(r => [r.id, r]));
      (now[name] || []).forEach(rec => {
        const old = before.get(rec.id);
        if (!old || JSON.stringify(old) !== JSON.stringify(rec)) changes.push({ name, id: rec.id, old: old || null });
        before.delete(rec.id);
      });
      before.forEach((old, id) => changes.push({ name, id, old }));
    });
    const settings = {};
    new Set([...Object.keys(snap.settings || {}), ...Object.keys(now.settings || {})]).forEach(key => {
      if (key !== 'updatedAt' && key !== 'changedAt' && JSON.stringify(snap.settings[key]) !== JSON.stringify(now.settings[key])) settings[key] = snap.settings[key];
    });
    return () => this.commit(data => {
      const at = nowIso();
      changes.forEach(({ name, id, old }) => {
        const idx = (data[name] || []).findIndex(r => r.id === id);
        if (old) {
          const back = { ...old, updatedAt: at };
          if (idx === -1) data[name].push(back);
          else data[name][idx] = back;
        } else if (idx !== -1 && !data[name][idx].deleted) {
          data[name][idx] = { ...data[name][idx], deleted: true, updatedAt: at };
        }
      });
      if (Object.keys(settings).length) {
        Object.assign(data.settings, settings);
        Store.stampSettings(data.settings, Object.keys(settings), at);
      }
    }, { source: 'restore' });
  }

  // Writes whole records as they are given (a change taken back from the
  // journal): each replaces the record with its id, or is added.
  applyPatches(patches, { source = 'restore' } = {}) {
    if (!patches.length) return 0;
    return this.commit(data => {
      const touched = [];
      patches.forEach(({ collection, id, record }) => {
        if (!Array.isArray(data[collection])) data[collection] = [];
        const idx = data[collection].findIndex(r => r.id === id);
        const before = idx === -1 ? null : data[collection][idx];
        if (idx === -1) data[collection].push(record);
        else data[collection][idx] = record;
        if (collection === 'entries') touched.push([record, before]);
        if (collection === 'templates') Store.reviveTemplate(data, record, before, this.today());
      });
      // Money set aside follows the payment, unless its transfer is itself
      // among the records taken back.
      const own = new Set(patches.map(p => p.id));
      const now = nowIso();
      touched.forEach(([record, before]) => {
        if (!own.has(`fund-${record.id}`)) this.syncFunding(data, record, before, now);
      });
      return patches.length;
    }, { source });
  }

  // ---------- first run ----------

  setupFresh({ language = 'ru', accounts = [], trackingStart = null } = {}) {
    return this.commit(data => {
      data.settings.language = language;
      data.settings.trackingStart = trackingStart || todayKey();
      data.settings.onboarded = true;
      data.settings.updatedAt = nowIso();
      if (!live(data.categories).length) data.categories.push(...defaultCategories(language));
      accounts.forEach(a => data.accounts.push(makeAccount(a)));
      if (!data.settings.defaultIncomeAccountId && data.accounts.length) {
        data.settings.defaultIncomeAccountId = data.accounts[0].id;
      }
    });
  }

  // Replaces the budget's content (restore from a backup, import, demo,
  // reset) as one change like any other: what the new content brings is the
  // newest version of each record, and records it does not have become
  // tombstones. Sync then carries the replacement to the other devices
  // record by record, instead of one copy replacing the other.
  replaceAll(raw, { source = 'import' } = {}) {
    const next = normalizeData(raw);
    const now = nowIso();
    COLLECTIONS.forEach(name => {
      const incoming = (next[name] || []).map(r => ({ ...r, updatedAt: now }));
      const ids = new Set(incoming.map(r => r.id));
      const gone = (this.loadError ? [] : (this.data[name] || []))
        .filter(r => !ids.has(r.id))
        .map(r => (r.deleted ? r : { ...r, deleted: true, updatedAt: now }));
      next[name] = [...incoming, ...gone];
    });
    next.settings = { ...next.settings, updatedAt: now };
    // Settings from a backup are chosen by the person; those of the demo or
    // of an empty budget are nobody's choice.
    if (source === 'restore') {
      Store.stampSettings(next.settings, Object.keys(next.settings).filter(k => k !== 'updatedAt' && k !== 'changedAt'), now);
    }
    if (!this.loadError && this.data.datasetId) {
      next.datasetId = this.data.datasetId;
      next.datasetAt = this.data.datasetAt || next.datasetAt;
    }
    this.loadError = null;
    this.data = next;
    this.changed(source);
    this.save();
    this.emit();
    return next;
  }

  // The budget file is damaged and a copy takes its place. Unlike a restore
  // someone chooses over a working budget, the records keep their own times:
  // the next sync then merges them with the cloud and the newer ones win.
  recover(raw) {
    this.data = normalizeData(raw);
    this.loadError = null;
    this.changed('restore');
    this.save();
    this.emit();
    return this.data;
  }

  // Takes a document that came from sync as it is, keeping its dataset.
  applySynced(raw) {
    const next = normalizeData(raw);
    this.loadError = null;
    this.data = next;
    this.changed('sync');
    this.save();
    this.emit();
    return next;
  }

  // ---------- templates and generation ----------

  // Creates entries for every template up to the planning horizon. Nobody
  // clicked for these: the journal marks them as automatic.
  generate(today = this.today()) {
    return this.withSource('auto', () => this.generateNow(today));
  }

  generateNow(today) {
    const horizon = generationHorizon(today, this.data.settings.forecastMonths || 3);
    const { entries, marks } = pendingGeneration(this.data, today, horizon);
    const changed = marks.some(m => {
      const t = this.find('templates', m.id);
      return t && t.generatedThrough !== m.generatedThrough;
    });
    if (!entries.length && !changed) {
      this.followSaveAhead(today);
      return 0;
    }
    this.commit(data => {
      const places = new Map(data.entries.map((e, i) => [e.id, i]));
      entries.forEach(e => {
        // A changed schedule let go of the payment that had this id.
        const at = places.get(e.id);
        if (at === undefined) data.entries.push(e);
        else {
          const now = nowIso();
          data.entries[at] = { ...e, createdAt: now, updatedAt: now };
        }
      });
      // generatedThrough is bookkeeping, not an edit: updatedAt stays as it
      // is, so generating ahead never outvotes a real change made to the
      // same template on another device. Sync keeps the later of the two.
      marks.forEach(m => {
        const t = data.templates.find(x => x.id === m.id);
        if (t) t.generatedThrough = m.generatedThrough;
      });
    });
    this.followSaveAhead(today);
    return entries.length;
  }

  // ---------- saving ahead ----------

  // Saving ahead for a payment that does not come every month: a goal on
  // the chosen account (target the payment, deadline its next occurrence),
  // the goal's monthly contribution from `fromAccountId`, and the payment
  // itself paid from the goal's account from now on. That is where the money
  // for it lies, frozen for the goal; paid from there, it is not taken out
  // of the budget a second time.
  startSaveAhead(templateId, { accountId, fromAccountId, day, amount, name, contributionTitle }) {
    const today = this.today();
    const template = this.find('templates', templateId);
    if (!template || !accountId) return null;
    const deadline = saveAheadDeadline(this.data, template, today);
    if (!deadline) return null;
    const goal = this.add('goals', makeGoal({
      name: name || template.title,
      targetAmount: template.amount,
      accountId,
      deadline,
      templateId,
      templateAccountId: template.accountId
    }));
    if (amount > 0 && fromAccountId) {
      this.saveTemplate(makeTemplate({
        title: contributionTitle || goal.name,
        type: 'transfer',
        amount,
        accountId: fromAccountId,
        toAccountId: accountId,
        goalId: goal.id,
        schedule: { freq: 'monthly', day, startDate: today, endDate: deadline }
      }), { applyToFuture: false });
    }
    this.saveTemplate({ ...this.find('templates', templateId), accountId }, { applyToFuture: true });
    return goal;
  }

  // Stops saving ahead: the payment goes back to the account it was paid
  // from, the monthly contribution ends and the goal is archived (or
  // deleted with `remove`). The goal's record and its history stay.
  stopSaveAhead(goalId, { remove = false } = {}) {
    const goal = this.find('goals', goalId);
    if (!goal) return;
    const contribution = goalContribution(this.data, goal);
    const template = goal.templateId ? this.find('templates', goal.templateId) : null;
    const back = goal.templateAccountId || (contribution && contribution.accountId);
    if (template && back && template.accountId === goal.accountId && this.find('accounts', back)) {
      this.saveTemplate({ ...template, accountId: back }, { applyToFuture: true });
    }
    if (contribution) this.removeTemplate(contribution.id, { removeFuture: true });
    this.update('goals', goalId, remove ? { deleted: true } : { archived: true });
  }

  // An archived saving-ahead goal taken back from the archive pays the
  // payment from its account again (its contribution is added anew on the
  // goal's card).
  resumeSaveAhead(goalId) {
    const goal = this.find('goals', goalId);
    if (!goal) return;
    const template = goal.templateId ? this.find('templates', goal.templateId) : null;
    const taken = template && live(this.data.goals).some(g => g.id !== goalId && !g.archived && g.templateId === template.id);
    this.update('goals', goalId, { archived: false });
    if (template && !taken && template.accountId !== goal.accountId) {
      this.update('goals', goalId, { templateAccountId: template.accountId });
      this.saveTemplate({ ...template, accountId: goal.accountId }, { applyToFuture: true });
    }
  }

  // Keeps saving-ahead goals on their payment: a new amount becomes the
  // target, and once the payment is marked done (or skipped) the deadline
  // and the contribution move on to the next occurrence. The contribution is
  // worked out again for the new period: what is left on the account after
  // the payment counts. Runs after every status change and generation.
  followSaveAhead(today = this.today()) {
    if (this.following) return 0;
    this.following = true;
    try {
      let rolled = 0;
      live(this.data.goals).forEach(goal => {
        const patch = saveAheadRoll(this.data, goal, today);
        if (!patch) return;
        const forward = !goal.deadline || patch.deadline > goal.deadline;
        const c = goalContribution(this.data, goal);
        // Taking the mark off a paid payment moves the deadline back; the
        // contribution then returns to what it was for that deadline.
        const earlier = goal.previousContribution;
        const back = !forward && c && earlier && earlier.deadline === patch.deadline ? earlier.amount : null;
        const next = this.update('goals', goal.id, {
          ...patch,
          previousContribution: forward && c && goal.deadline ? { deadline: goal.deadline, amount: c.amount } : null
        });
        if (c && (c.schedule.endDate || null) !== patch.deadline) {
          const changed = { ...c, schedule: { ...c.schedule, endDate: patch.deadline } };
          // Without the contribution's own future payments, they are being replaced.
          const s = forward ? suggestedContribution(this.data, next, today, c.schedule.day, c.id) : null;
          if (back) changed.amount = back;
          else if (s && s.count && s.amount > 0) changed.amount = s.amount;
          this.saveTemplate(changed, { applyToFuture: true, scheduleChanged: true });
        }
        rolled++;
      });
      return rolled;
    } finally {
      this.following = false;
    }
  }

  // Saves template edits. With applyToFuture, open entries from today on
  // follow the new values; a changed schedule regenerates them.
  saveTemplate(template, { applyToFuture = true, scheduleChanged = false } = {}) {
    const today = this.today();
    this.commit(data => {
      const now = nowIso();
      const idx = data.templates.findIndex(t => t.id === template.id);
      if (idx === -1) {
        data.templates.push(template);
      } else {
        data.templates[idx] = { ...data.templates[idx], ...template, updatedAt: now };
      }
      if (idx === -1) return;
      const future = futureOpenEntries(data, template.id, today);
      if (scheduleChanged) {
        // A payment of an earlier day that was only moved ahead is not part
        // of the new schedule and nothing would create it again: it stays.
        const replaced = future.filter(e => (e.occurrence || e.date) >= today);
        // Detach rather than keep the template link: a tombstone that still
        // points to the template would block the new occurrences.
        replaced.forEach(e => Object.assign(e, {
          deleted: true, detachedFrom: e.templateId, templateId: null, updatedAt: now
        }));
        data.templates[idx].generatedThrough = addDays(today, -1);
        Store.keepSettled(data, data.templates[idx], today, now);
      } else if (applyToFuture) {
        future.forEach(e => Object.assign(e, {
          title: template.title,
          type: template.type,
          amount: amountFor(template, e.occurrence || e.date),
          plannedAmount: amountFor(template, e.occurrence || e.date),
          accountId: template.accountId,
          toAccountId: template.type === 'transfer' ? template.toAccountId : null,
          categoryId: template.categoryId,
          // A template has no parts: its category replaces them.
          splits: null,
          tagIds: [...(template.tagIds || [])],
          isTransit: template.isTransit,
          updatedAt: now
        }));
      }
    });
    this.generate(today);
  }

  // A recurring payment costs a different amount from this payment on: the
  // template, this payment's plan and every open payment after it. Earlier
  // ones and those already set aside keep theirs. Returns how many later
  // payments changed.
  setAmountFrom(entryId, amount) {
    const entry = this.find('entries', entryId);
    const template = entry && entry.templateId ? this.find('templates', entry.templateId) : null;
    if (!template) return 0;
    const day = entry.occurrence || entry.date;
    let changed = 0;
    this.commit(data => {
      const now = nowIso();
      const rec = data.templates.find(x => x.id === template.id);
      Object.assign(rec, { amount, updatedAt: now });
      live(data.entries).forEach(e => {
        if (e.templateId !== rec.id) return;
        const own = e.occurrence || e.date;
        if (e.id === entry.id) {
          // What was planned for a paid one stays on record.
          if (e.status !== 'done') Object.assign(e, { plannedAmount: amount, updatedAt: now });
        } else if (own > day && e.status === 'planned') {
          const next = amountFor(rec, own);
          if (e.amount === next && e.plannedAmount === next) return;
          Object.assign(e, { amount: next, plannedAmount: next, updatedAt: now });
          Object.assign(e, fitSplits(e));
          changed++;
        }
      });
    });
    this.followSaveAhead();
    return changed;
  }

  // Payments already set aside, paid or skipped take over the new day of
  // the same month (week, year), so a changed schedule does not ask for
  // them a second time.
  static keepSettled(data, template, today, now) {
    const period = day => schedulePeriod(template.schedule, day);
    const from = period(today);
    const own = live(data.entries).filter(e => e.templateId === template.id && period(e.occurrence || e.date) >= from);
    const taken = new Set(own.map(e => e.occurrence || e.date));
    own.filter(e => e.status !== 'planned').forEach(e => {
      const key = e.occurrence || e.date;
      const distance = d => Math.abs(new Date(d) - new Date(key));
      const day = occurrences(template.schedule, today, addDays(key > today ? key : today, 366))
        .filter(d => period(d) === period(key) && (d === key || !taken.has(d)))
        .sort((a, b) => distance(a) - distance(b))[0];
      if (!day || day === key) return;
      taken.add(day);
      Object.assign(e, { occurrence: day, updatedAt: now });
    });
  }

  // A deleted recurring payment taken back brings its future payments with
  // it: the deleted ones let go of their days and are created again.
  static reviveTemplate(data, record, before, today) {
    if (!before || !before.deleted || record.deleted) return;
    const now = nowIso();
    data.entries.forEach(e => {
      if (!e.deleted || e.templateId !== record.id || (e.occurrence || e.date) < today || e.updatedAt < before.updatedAt) return;
      Object.assign(e, { detachedFrom: e.templateId, templateId: null, updatedAt: now });
    });
    record.generatedThrough = addDays(today, -1);
  }

  removeTemplate(id, { removeFuture = true } = {}) {
    const today = this.today();
    return this.commit(data => {
      const now = nowIso();
      const t = data.templates.find(x => x.id === id);
      if (!t) return;
      Object.assign(t, { deleted: true, updatedAt: now });
      if (removeFuture) {
        futureOpenEntries(data, id, today).forEach(e => Object.assign(e, { deleted: true, updatedAt: now }));
      }
      // A goal that saved ahead for this payment has nothing left to save
      // for: it goes to the archive with what it has, and its contribution
      // ends.
      data.goals.forEach(g => {
        if (g.deleted || g.archived || g.templateId !== id) return;
        Object.assign(g, { archived: true, updatedAt: now });
        data.templates.forEach(c => {
          if (c.deleted || c.goalId !== g.id) return;
          Object.assign(c, { deleted: true, updatedAt: now });
          futureOpenEntries(data, c.id, today).forEach(e => Object.assign(e, { deleted: true, updatedAt: now }));
        });
      });
    });
  }

  // Pass-through money cannot be set aside (its pair pays for it). Entries
  // set aside before that rule existed go back to the plan, with a fresh
  // updatedAt so the change travels to other devices.
  repairTransit() {
    const now = nowIso();
    let fixed = 0;
    (this.data.entries || []).forEach(e => {
      if (e.deleted || !e.isTransit || e.status !== 'reserved') return;
      Object.assign(e, { status: 'planned', reservedAt: null, allocationId: null, updatedAt: now });
      fixed++;
    });
    return fixed;
  }

  // ---------- money set aside on envelopes ----------

  // Setting a payment aside means its money waits on its account. On an
  // envelope that money first has to get there: "Split income" moves it
  // with transfers of its own, but a payment set aside right in its row did
  // not move anything, so the envelope showed nothing (or less than zero)
  // in the bank check. Now such a payment moves its amount from the account
  // the envelope belongs to, as a done transfer marked with `fundingFor`.
  // Back to plan, cancelled or deleted takes the transfer away; done keeps
  // it, the money was spent from the envelope.
  //
  // The transfer follows the payment: another amount or envelope moves it,
  // no longer set aside takes it away. `plannedAmount` of the transfer is
  // the payment it was made for, `amount` what was actually moved: on the
  // envelope of a goal the money saved there is used first. An ordinary
  // envelope always gets the whole payment, as people do it in their bank.
  syncFunding(data, e, before, now, day = this.today()) {
    const existing = data.entries.find(x => !x.deleted && x.fundingFor === e.id) || null;
    if (!e.deleted && e.status === 'done' && e.type === 'expense') return false;
    const envelope = data.accounts.find(a => a.id === e.accountId && !a.deleted);
    const wanted = !e.deleted && e.status === 'reserved' && e.type === 'expense' && !e.isTransit
      && !e.allocationId && e.amount > 0 && envelope && envelope.parentId;
    if (!wanted) {
      if (existing) Object.assign(existing, { deleted: true, updatedAt: now });
      return !!existing;
    }
    const id = `fund-${e.id}`;
    const old = data.entries.find(x => x.id === id);
    if (existing) {
      if (existing.toAccountId === e.accountId && existing.plannedAmount === e.amount) return false;
    } else {
      // A transfer the person deleted by hand does not come back on its own.
      const fresh = !before || before.status !== 'reserved' || before.accountId !== e.accountId;
      if (!fresh && (old || before.amount === e.amount)) return false;
    }
    const amount = Store.missingOnEnvelope(data, e, existing);
    if (!amount) {
      if (existing) Object.assign(existing, { deleted: true, updatedAt: now });
      return !!existing;
    }
    // One id per payment: two computers that both add the transfer (each
    // repairing old data on start) write the same record, and sync keeps one.
    const fields = {
      date: existing && existing.toAccountId === e.accountId ? existing.date : day,
      title: e.title, type: 'transfer', amount, plannedAmount: e.amount,
      accountId: envelope.parentId, toAccountId: envelope.id,
      status: 'done', doneAt: now, fundingFor: e.id, deleted: false, updatedAt: now
    };
    if (existing || old) Object.assign(existing || old, fields);
    else data.entries.push({ ...makeEntry(fields), id, createdAt: now, updatedAt: now });
    return true;
  }

  static missingOnEnvelope(data, e, existing) {
    const s = accountSummaries(data).get(e.accountId);
    if (!s || !s.isFrozen) return e.amount;
    const counted = e.date >= (data.settings.trackingStart || '0000-01-01');
    const others = s.ownReserved - (counted ? e.amount : 0);
    const held = s.ownBalance - (existing && existing.toAccountId === e.accountId ? existing.amount : 0);
    return Math.max(0, e.amount - Math.max(0, held - others));
  }

  // On start: payments set aside on envelopes before the rule above get
  // their transfer once, dated the day they were set aside, unless the
  // envelope was checked against the bank since (its balance is right as it
  // is) or the person deleted the transfer. Transfers left behind by
  // payments that are no longer set aside go away.
  repairFunding() {
    const now = nowIso();
    const byId = new Map((this.data.entries || []).map(e => [e.id, e]));
    let fixed = 0;
    [...byId.values()].forEach(x => {
      if (x.deleted || !x.fundingFor) return;
      const e = byId.get(x.fundingFor);
      if (e && !e.deleted && (e.status === 'reserved' || e.status === 'done')) return;
      Object.assign(x, { deleted: true, updatedAt: now });
      fixed++;
    });
    [...byId.values()].forEach(e => {
      if (e.deleted || e.status !== 'reserved') return;
      const funded = byId.get(`fund-${e.id}`);
      if (funded && funded.deleted) return;
      const since = e.reservedAt || e.updatedAt || '';
      if (live(this.data.checks).some(c => c.accountId === e.accountId && (c.createdAt || '') > since)) return;
      const day = e.reservedAt ? dayKey(new Date(e.reservedAt)) : todayKey();
      if (this.syncFunding(this.data, e, null, now, day)) fixed++;
    });
    return fixed;
  }

  // ---------- entry statuses ----------

  // `today`: marking done something dated later means it happened today, so
  // the entry moves to today (and back to its date if the mark is undone).
  // Otherwise balances, which count what happened up to a day, would see the
  // money only on the planned date, and a bank check in between would count
  // it twice.
  static settle(e, today) {
    if (today && e.date > today) {
      e.movedFrom = e.date;
      e.date = today;
    }
  }

  static unsettle(e) {
    if (e.movedFrom) {
      e.date = e.movedFrom;
      e.movedFrom = null;
    }
  }

  // The one place an entry changes its status, whichever button or dialog
  // asked for it. The money on envelopes follows in syncFunding.
  switchStatus(e, status, now, today = null) {
    const from = e.status;
    if (status !== 'done' && from === 'done') Store.unsettle(e);
    if (status === 'done') {
      e.doneAt = now;
      Store.settle(e, today);
    } else if (status === 'reserved') {
      e.reservedAt = now;
      e.doneAt = null;
      // "Split income" had already moved the money and it is still there.
      const left = e.leftAllocation;
      if (left && !e.allocationId && left.accountId === e.accountId) e.allocationId = left.id;
      e.leftAllocation = null;
    } else if (status === 'planned') {
      if (e.allocationId) e.leftAllocation = { id: e.allocationId, accountId: e.accountId };
      Object.assign(e, { doneAt: null, reservedAt: null, allocationId: null });
    } else if (status === 'cancelled') {
      e.doneAt = null;
    }
    e.status = status;
    e.updatedAt = now;
  }

  setStatus(id, status, { amount = null, today = null } = {}) {
    const result = this.commit(data => {
      const e = data.entries.find(x => x.id === id);
      if (!e) return null;
      const now = nowIso();
      const before = { ...e };
      if (status === 'done') {
        if (amount !== null) e.amount = amount;
        Object.assign(e, fitSplits(e));
      }
      this.switchStatus(e, status, now, today);
      this.syncFunding(data, e, before, now, today || this.today());
      return e;
    });
    this.followSaveAhead();
    return result;
  }

  // ---------- several entries at once ----------

  // Whether a status fits an entry when many are changed at once: only
  // expenses can be set aside, a cancelled one is not marked done.
  static takesStatus(e, status) {
    if (e.status === status) return false;
    if (status === 'reserved') return e.type === 'expense' && !e.isTransit && e.status === 'planned';
    return !(status === 'done' && e.status === 'cancelled');
  }

  // Status for many entries in one step (one undo). Entries that cannot
  // take the status are skipped. Returns how many changed.
  bulkSetStatus(ids, status) {
    const result = this.commit(data => {
      const now = nowIso();
      let changed = 0;
      ids.forEach(id => {
        const e = data.entries.find(x => x.id === id && !x.deleted);
        if (!e || !Store.takesStatus(e, status)) return;
        const before = { ...e };
        this.switchStatus(e, status, now, this.today());
        this.syncFunding(data, e, before, now);
        changed++;
      });
      return changed;
    });
    this.followSaveAhead();
    return result;
  }

  // The same fields for many entries (date, account). `skip` lets the caller
  // leave out entries the patch does not fit.
  bulkUpdate(ids, patch, { skip = null } = {}) {
    return this.commit(data => {
      const now = nowIso();
      let changed = 0;
      ids.forEach(id => {
        const e = data.entries.find(x => x.id === id && !x.deleted);
        if (!e || (skip && skip(e))) return;
        const before = { ...e };
        const fields = typeof patch === 'function' ? patch(e) : patch;
        if (fields.date && fields.date !== e.date) e.movedFrom = null;
        Object.assign(e, fields, { updatedAt: now });
        this.syncFunding(data, e, before, now);
        changed++;
      });
      return changed;
    });
  }

  bulkRemove(ids) {
    return this.commit(data => {
      const now = nowIso();
      let changed = 0;
      ids.forEach(id => {
        const e = data.entries.find(x => x.id === id && !x.deleted);
        if (!e) return;
        const before = { ...e };
        Object.assign(e, { deleted: true, updatedAt: now });
        this.syncFunding(data, e, before, now);
        changed++;
      });
      return changed;
    });
  }

  // Undoing "done" goes back to "reserved" when the money had been set aside.
  unmarkDone(id) {
    const e = this.find('entries', id);
    if (!e) return null;
    return this.setStatus(id, e.allocationId || e.reservedAt ? 'reserved' : 'planned');
  }

  applyAllocation(plan, day = this.today()) {
    const { newEntries, updates, allocationId } = buildAllocation(plan, day);
    this.commit(data => {
      data.entries.push(...newEntries);
      const now = nowIso();
      updates.forEach(u => {
        const e = data.entries.find(x => x.id === u.id);
        if (e) Object.assign(e, u, { updatedAt: now });
      });
    });
    return allocationId;
  }

  reconcile(accountId, actualBalance, day = this.today(), note = '') {
    const { diff, adjustment, check } = buildReconciliation(this.data, accountId, actualBalance, day, note);
    this.commit(data => {
      if (adjustment) data.entries.push(adjustment);
      data.checks.push(check);
    });
    return diff;
  }

  // Several accounts checked against the bank in one step (one undo).
  // items: [{ accountId, actual }]. Returns how many were checked, how many
  // needed an adjustment and the net sum of the adjustments.
  reconcileMany(items, day = this.today(), note = '') {
    return this.commit(data => {
      const result = { checked: 0, adjusted: 0, total: 0 };
      items.forEach(({ accountId, actual }) => {
        const { diff, adjustment, check } = buildReconciliation(data, accountId, actual, day, note);
        if (adjustment) data.entries.push(adjustment);
        data.checks.push(check);
        result.checked++;
        if (diff) {
          result.adjusted++;
          result.total += diff;
        }
      });
      return result;
    });
  }

  // ---------- tags ----------

  // A deleted tag leaves no dangling ids behind: entries and templates lose
  // it in the same step (one undo), with a fresh updatedAt so the change
  // travels to the other devices.
  removeTag(id) {
    return this.commit(data => {
      const now = nowIso();
      const tag = data.tags.find(x => x.id === id);
      if (!tag) return 0;
      Object.assign(tag, { deleted: true, updatedAt: now });
      let changed = 0;
      [...data.entries, ...data.templates].forEach(r => {
        if (r.deleted || !Array.isArray(r.tagIds) || !r.tagIds.includes(id)) return;
        Object.assign(r, { tagIds: r.tagIds.filter(x => x !== id), updatedAt: now });
        changed++;
      });
      return changed;
    });
  }

  // A payment or an income outside the plan, done at once.
  addQuickEntry({ type = 'expense', amount, categoryId, accountId, note = '', date = this.today(), tagIds = [] }) {
    return this.add('entries', makeEntry({
      date,
      title: note,
      type: type === 'income' ? 'income' : 'expense',
      amount,
      accountId,
      categoryId,
      status: 'done',
      doneAt: nowIso(),
      isQuick: true,
      tagIds
    }));
  }
}

export const store = new Store(browserAdapter());
