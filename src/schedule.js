// Recurring templates and the entries they generate. Generation is
// idempotent: an occurrence is identified by templateId + scheduled day, and
// an entry that was deleted or moved still blocks its occurrence from being
// created again.

import { live, makeEntry } from './model.js';
import {
  addDays, addMonthsToMonth, dayInMonth, lastDayOfMonth, monthOf, monthsBetween,
  weekdayIndex
} from './dates.js';

// All scheduled days of a schedule within [from, to].
export function occurrences(schedule, from, to) {
  const start = schedule.startDate || from;
  const lo = start > from ? start : from;
  const hi = schedule.endDate && schedule.endDate < to ? schedule.endDate : to;
  if (lo > hi) return [];

  const days = [];
  switch (schedule.freq) {
    case 'once':
      if (start >= lo && start <= hi) days.push(start);
      break;

    case 'weekly': {
      const weekdays = schedule.weekdays && schedule.weekdays.length
        ? schedule.weekdays
        : [weekdayIndex(start)];
      for (let d = lo; d <= hi; d = addDays(d, 1)) {
        if (weekdays.includes(weekdayIndex(d))) days.push(d);
      }
      break;
    }

    case 'yearly': {
      const anchorMonth = Number(start.slice(5, 7));
      for (let y = Number(lo.slice(0, 4)); y <= Number(hi.slice(0, 4)); y++) {
        const d = dayInMonth(`${y}-${String(anchorMonth).padStart(2, '0')}`, schedule.day);
        if (d >= lo && d <= hi) days.push(d);
      }
      break;
    }

    case 'monthly':
    case 'everyNMonths':
    default: {
      const every = schedule.freq === 'everyNMonths' ? Math.max(1, schedule.interval || 1) : 1;
      const step = schedule.fillGaps ? 1 : every;
      const anchor = monthOf(start);
      for (let m = monthOf(lo); m <= monthOf(hi); m = addMonthsToMonth(m, 1)) {
        if (monthsBetween(anchor, m) % step !== 0) continue;
        const d = dayInMonth(m, schedule.day);
        if (d >= lo && d <= hi) days.push(d);
      }
      break;
    }
  }
  return days;
}

// Last day that templates should already have produced entries for:
// the end of the month `months` months after today's month.
export function generationHorizon(today, months) {
  return lastDayOfMonth(addMonthsToMonth(monthOf(today), months));
}

// The stretch of time one payment of a schedule stands for: a month, for
// weekly payments the week (by its Monday), for yearly ones the year.
export function schedulePeriod(schedule, day) {
  if (schedule.freq === 'weekly') return addDays(day, -weekdayIndex(day));
  return schedule.freq === 'yearly' ? day.slice(0, 4) : monthOf(day);
}

// Whether a payment is due in the month of `day`. Only every-N-months
// schedules that show the other months as zero rows have months that are not.
export function isDueOn(schedule, day) {
  if (schedule.freq !== 'everyNMonths' || !schedule.fillGaps) return true;
  const anchor = monthOf(schedule.startDate || day);
  const diff = monthsBetween(anchor, monthOf(day));
  return ((diff % schedule.interval) + schedule.interval) % schedule.interval === 0;
}

// The first day from `from` on when the payment is actually due (zero rows
// of every-N-months schedules are not), or null when the schedule has ended.
// Looks a few weeks ahead first: weekly schedules walk day by day.
export function nextOccurrence(schedule, from, years = 3) {
  for (const span of [40, 400, years * 366]) {
    const found = occurrences(schedule, from, addDays(from, span)).find(d => isDueOn(schedule, d));
    if (found) return found;
  }
  return null;
}

export function amountFor(template, day) {
  return isDueOn(template.schedule, day) ? template.amount : 0;
}

// The same payment gets the same id on every device, and it is as old as
// its template: whatever a person did to it on another device is newer and
// wins when the copies are merged.
export function entryFromTemplate(template, day) {
  const amount = amountFor(template, day);
  const entry = makeEntry({
    templateId: template.id,
    occurrence: day,
    date: day,
    title: template.title,
    type: template.type,
    plannedAmount: amount,
    amount,
    accountId: template.accountId,
    toAccountId: template.type === 'transfer' ? template.toAccountId : null,
    categoryId: template.categoryId,
    tagIds: template.tagIds || [],
    isTransit: template.isTransit,
    status: 'planned'
  });
  const at = template.updatedAt || entry.updatedAt;
  return { ...entry, id: `gen-${template.id}-${day}`, createdAt: at, updatedAt: at };
}

// Created from its template and never changed since.
export function isUntouched(entry) {
  return entry.status === 'planned' && entry.createdAt === entry.updatedAt;
}

// Returns what is missing up to `horizon`: new entries and the new
// generatedThrough mark per template. Does not modify `data`.
export function pendingGeneration(data, today, horizon) {
  const existing = new Set(
    (data.entries || [])
      .filter(e => e.templateId)
      .map(e => `${e.templateId}|${e.occurrence || e.date}`)
  );
  const entries = [];
  const marks = [];

  live(data.templates).forEach(t => {
    if (!t.active) return;
    const from = t.generatedThrough
      ? addDays(t.generatedThrough, 1)
      : (t.schedule.startDate || today);
    if (from > horizon) return;
    occurrences(t.schedule, from, horizon).forEach(day => {
      const key = `${t.id}|${day}`;
      if (existing.has(key)) return;
      existing.add(key);
      entries.push(entryFromTemplate(t, day));
    });
    marks.push({ id: t.id, generatedThrough: horizon });
  });
  return { entries, marks };
}

// Whether a new amount typed into a payment may be the new price of the
// recurring payment, so the person is asked. Not for a zero row of a month
// in which nothing is due, not for the actual amount of an estimated
// payment (it differs every time), and not for old payments that were
// followed by paid ones.
export function amountMayContinue(data, entry) {
  const template = entry.templateId ? live(data.templates).find(t => t.id === entry.templateId) : null;
  if (!template || !template.active || template.schedule.freq === 'once') return false;
  if (entry.type !== template.type || entry.status === 'cancelled' || entry.amount === template.amount) return false;
  if (entry.status === 'done' && template.amountIsEstimate) return false;
  const day = entry.occurrence || entry.date;
  if (!isDueOn(template.schedule, day)) return false;
  if (template.schedule.endDate && template.schedule.endDate <= day) return false;
  return !live(data.entries).some(e => e.templateId === template.id && e.status === 'done' && (e.occurrence || e.date) > day);
}

// Future open entries of a template, the ones that follow its edits.
export function futureOpenEntries(data, templateId, today) {
  return live(data.entries).filter(e =>
    e.templateId === templateId && e.status === 'planned' && e.date >= today);
}
