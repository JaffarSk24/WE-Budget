import { describe, it, expect } from 'vitest';
import { Store, memoryAdapter } from '../src/store.js';
import { amountMayContinue } from '../src/schedule.js';
import { emptyData, live, makeAccount, makeTemplate } from '../src/model.js';

const TODAY = '2026-03-05';

function budget(template = {}) {
  const data = emptyData();
  data.settings.onboarded = true;
  data.settings.trackingStart = '2026-01-01';
  data.settings.forecastMonths = 3;
  const acc = makeAccount({ name: 'Main', openingBalance: 500000 });
  data.accounts.push(acc);
  data.templates.push(makeTemplate({
    title: 'Internet', amount: 2000, accountId: acc.id, ...template,
    schedule: { freq: 'monthly', day: 10, startDate: '2026-01-01', ...(template.schedule || {}) }
  }));
  const store = new Store(memoryAdapter(JSON.stringify(data)), { today: () => TODAY });
  store.generate();
  return store;
}

const entries = (s) => live(s.data.entries).sort((a, b) => (a.date < b.date ? -1 : 1));
const on = (s, day) => entries(s).find(e => (e.occurrence || e.date) === day);
const amounts = (s) => entries(s).map(e => `${e.date.slice(5, 7)}:${e.amount}`);

describe('a new amount from one payment on', () => {
  it('changes the template and the open payments after it, not the ones before', () => {
    const s = budget();
    const april = on(s, '2026-04-10');
    s.saveEntry(april.id, { amount: 2300 });
    expect(amountMayContinue(s.data, on(s, '2026-04-10'))).toBe(true);
    expect(s.setAmountFrom(april.id, 2300)).toBe(2);
    expect(amounts(s)).toEqual(['01:2000', '02:2000', '03:2000', '04:2300', '05:2300', '06:2300']);
    expect(on(s, '2026-04-10').plannedAmount).toBe(2300);
    expect(s.list('templates')[0].amount).toBe(2300);
  });

  it('payments created later have the new amount too', () => {
    const s = budget();
    s.saveEntry(on(s, '2026-04-10').id, { amount: 2300 });
    s.setAmountFrom(on(s, '2026-04-10').id, 2300);
    s.generate('2026-05-01');
    expect(on(s, '2026-08-10').amount).toBe(2300);
  });

  it('leaves money set aside alone, and the plan of a paid payment on record', () => {
    const s = budget();
    s.setStatus(on(s, '2026-05-10').id, 'reserved');
    s.setStatus(on(s, '2026-03-10').id, 'done', { today: '2026-03-10' });
    s.update('entries', on(s, '2026-03-10').id, { amount: 2300 });
    s.setAmountFrom(on(s, '2026-03-10').id, 2300);
    expect(on(s, '2026-03-10').plannedAmount).toBe(2000);
    expect(on(s, '2026-05-10').amount).toBe(2000);
    expect(on(s, '2026-06-10').amount).toBe(2300);
  });

  it('one click takes it back', () => {
    const s = budget();
    const april = on(s, '2026-04-10');
    s.saveEntry(april.id, { amount: 2300 });
    const snap = s.snapshot();
    s.setAmountFrom(april.id, 2300);
    s.undoSince(snap)();
    expect(amounts(s)).toEqual(['01:2000', '02:2000', '03:2000', '04:2300', '05:2000', '06:2000']);
    expect(s.list('templates')[0].amount).toBe(2000);
  });

  it('months in which nothing is due stay at zero', () => {
    const s = budget({ schedule: { freq: 'everyNMonths', interval: 2, day: 10, startDate: '2026-01-01', fillGaps: true } });
    s.saveEntry(on(s, '2026-03-10').id, { amount: 2300 });
    s.setAmountFrom(on(s, '2026-03-10').id, 2300);
    expect(amounts(s)).toEqual(['01:2000', '02:0', '03:2300', '04:0', '05:2300', '06:0']);
  });
});

describe('when to ask about later payments', () => {
  const asked = (s, day, patch) => {
    s.saveEntry(on(s, day).id, patch);
    return amountMayContinue(s.data, on(s, day));
  };

  it('not when the amount is what the template says', () => {
    expect(asked(budget(), '2026-04-10', { amount: 2000 })).toBe(false);
  });

  it('not for a cancelled payment, another type or the last one of a schedule', () => {
    expect(asked(budget(), '2026-04-10', { amount: 2300, status: 'cancelled' })).toBe(false);
    expect(asked(budget(), '2026-04-10', { amount: 2300, type: 'income' })).toBe(false);
    expect(asked(budget({ schedule: { endDate: '2026-04-10' } }), '2026-04-10', { amount: 2300 })).toBe(false);
  });

  it('not for the actual amount of an estimated payment, but for its plan', () => {
    expect(asked(budget({ amountIsEstimate: true }), '2026-03-10', { amount: 2300, status: 'done' })).toBe(false);
    expect(asked(budget({ amountIsEstimate: true }), '2026-04-10', { amount: 2300 })).toBe(true);
  });

  it('not for an old payment followed by a paid one, nor for a month at zero', () => {
    const s = budget();
    s.setStatus(on(s, '2026-02-10').id, 'done');
    const january = entries(s).find(e => e.occurrence === '2026-01-10');
    s.saveEntry(january.id, { amount: 2300 });
    expect(amountMayContinue(s.data, s.find('entries', january.id))).toBe(false);
    const gaps = budget({ schedule: { freq: 'everyNMonths', interval: 2, day: 10, startDate: '2026-01-01', fillGaps: true } });
    expect(asked(gaps, '2026-04-10', { amount: 2300 })).toBe(false);
  });
});
