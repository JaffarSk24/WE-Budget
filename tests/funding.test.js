import { describe, it, expect } from 'vitest';
import { Store } from '../src/store.js';
import { emptyData, makeAccount, makeEntry, makeGoal, makeTemplate, live } from '../src/model.js';
import { accountSummaries } from '../src/ledger.js';

function setup(extra = {}) {
  const data = emptyData();
  const main = makeAccount({ name: 'Main', openingBalance: 100000 });
  const bills = makeAccount({ name: 'Bills', parentId: main.id });
  const pay = makeEntry({ date: '2026-11-10', title: 'Phone', type: 'expense', amount: 2500, accountId: bills.id, ...extra });
  data.accounts.push(main, bills);
  data.entries.push(pay);
  data.settings.trackingStart = '2026-01-01';
  const store = new Store({ load: () => JSON.stringify(data), save: () => {} });
  store.today = () => '2026-11-03';
  return { store, main, bills, pay };
}

const own = (store, id) => accountSummaries(store.data, '2026-11-03').get(id);
const fundings = store => live(store.data.entries).filter(e => e.fundingFor);

describe('money set aside on an envelope', () => {
  it('moves from the account the envelope belongs to', () => {
    const { store, main, bills, pay } = setup();
    store.setStatus(pay.id, 'reserved');
    expect(own(store, bills.id).ownBalance).toBe(2500);
    expect(own(store, bills.id).ownReserved).toBe(2500);
    expect(own(store, main.id).ownBalance).toBe(97500);
    expect(fundings(store)).toHaveLength(1);
  });

  it('goes back when the payment returns to the plan, is cancelled or deleted', () => {
    for (const undo of ['planned', 'cancelled', 'delete']) {
      const { store, bills, pay } = setup();
      store.setStatus(pay.id, 'reserved');
      if (undo === 'delete') store.remove('entries', pay.id);
      else store.setStatus(pay.id, undo);
      expect(own(store, bills.id).ownBalance, undo).toBe(0);
      expect(fundings(store), undo).toHaveLength(0);
    }
  });

  it('stays when the payment is done, which then spends it from the envelope', () => {
    const { store, bills, pay } = setup();
    store.setStatus(pay.id, 'reserved');
    store.setStatus(pay.id, 'done', { today: '2026-11-03' });
    expect(own(store, bills.id).ownBalance).toBe(0);
    expect(fundings(store)).toHaveLength(1);
  });

  it('is not moved twice: by Split income or again after a second set aside', () => {
    const viaSplit = setup({ status: 'reserved', allocationId: 'a1' });
    expect(fundings(viaSplit.store)).toHaveLength(0);
    const { store, pay } = setup();
    store.setStatus(pay.id, 'reserved');
    store.setStatus(pay.id, 'planned');
    store.setStatus(pay.id, 'reserved');
    expect(fundings(store)).toHaveLength(1);
    expect(store.data.entries.filter(e => e.fundingFor)).toHaveLength(1);
  });

  it('is added once on start for payments set aside before, with the same id on every device', () => {
    const a = setup({ status: 'reserved', reservedAt: '2026-11-02T09:00:00.000Z' });
    expect(fundings(a.store)).toHaveLength(1);
    expect(fundings(a.store)[0].id).toBe(`fund-${a.pay.id}`);
    expect(fundings(a.store)[0].date).toBe('2026-11-02');
    expect(own(a.store, a.bills.id).ownBalance).toBe(2500);
  });

  it('leaves payments on a main account alone', () => {
    const { store, main } = setup();
    const p = makeEntry({ date: '2026-11-10', title: 'Rent', type: 'expense', amount: 9000, accountId: main.id });
    store.add('entries', p);
    store.setStatus(p.id, 'reserved');
    expect(fundings(store)).toHaveLength(0);
  });

  it('follows a new amount and another envelope, whichever way they are changed', () => {
    const ways = {
      update: (store, id, patch) => store.update('entries', id, patch),
      dialog: (store, id, patch) => store.saveEntry(id, patch),
      bulk: (store, id, patch) => store.bulkUpdate([id], patch)
    };
    Object.entries(ways).forEach(([name, change]) => {
      const { store, main, bills, pay } = setup();
      const other = store.add('accounts', makeAccount({ name: 'Other', parentId: main.id }));
      store.setStatus(pay.id, 'reserved');
      change(store, pay.id, { amount: 4000 });
      expect(own(store, bills.id).ownBalance, name).toBe(4000);
      expect(own(store, main.id).ownBalance, name).toBe(96000);
      change(store, pay.id, { accountId: other.id });
      expect(own(store, bills.id).ownBalance, name).toBe(0);
      expect(own(store, other.id).ownBalance, name).toBe(4000);
      change(store, pay.id, { accountId: main.id });
      expect(own(store, main.id).ownBalance, name).toBe(100000);
      expect(fundings(store), name).toHaveLength(0);
    });
  });

  it('moves with the status chosen in the entry dialog', () => {
    const { store, main, bills, pay } = setup();
    store.saveEntry(pay.id, { status: 'reserved' });
    expect(own(store, bills.id).ownBalance).toBe(2500);
    store.saveEntry(pay.id, { status: 'planned' });
    expect(own(store, main.id).ownBalance).toBe(100000);
    const added = store.addEntry(makeEntry({ date: '2026-11-12', title: 'Gas', type: 'expense', amount: 700, accountId: bills.id, status: 'reserved' }));
    expect(own(store, bills.id).ownBalance).toBe(700);
    store.remove('entries', added.id);
    expect(own(store, bills.id).ownBalance).toBe(0);
  });

  it('uses the money a goal has saved on its envelope first', () => {
    const { store, main, bills, pay } = setup({ amount: 60000 });
    store.add('goals', makeGoal({ name: 'Insurance', targetAmount: 60000, accountId: bills.id }));
    store.add('entries', makeEntry({ date: '2026-11-01', type: 'transfer', amount: 50000, accountId: main.id, toAccountId: bills.id, status: 'done' }));
    store.setStatus(pay.id, 'reserved');
    expect(own(store, bills.id).ownBalance).toBe(60000);
    expect(fundings(store)[0].amount).toBe(10000);
    store.setStatus(pay.id, 'planned');
    expect(own(store, bills.id).ownBalance).toBe(50000);
  });

  it('leaves a transfer the person deleted alone, also on the next start', () => {
    const { store, bills, pay } = setup();
    store.setStatus(pay.id, 'reserved');
    store.remove('entries', `fund-${pay.id}`);
    store.update('entries', pay.id, { note: 'by hand' });
    store.repairFunding();
    expect(own(store, bills.id).ownBalance).toBe(0);
  });

  it('is not moved again when Split income had moved it already', () => {
    const { store, bills, pay } = setup({ status: 'reserved', allocationId: 'a1' });
    store.setStatus(pay.id, 'planned');
    store.setStatus(pay.id, 'reserved');
    expect(fundings(store)).toHaveLength(0);
    expect(store.find('entries', pay.id).accountId).toBe(bills.id);
  });
});

describe('undo', () => {
  it('takes back its own action and nothing that came later', () => {
    const { store, bills, pay } = setup();
    const snap = store.snapshot();
    store.setStatus(pay.id, 'reserved');
    const undo = store.undoSince(snap);
    const later = store.addEntry(makeEntry({ date: '2026-11-05', title: 'Later', type: 'expense', amount: 100, accountId: bills.id }));
    undo();
    expect(store.find('entries', pay.id).status).toBe('planned');
    expect(fundings(store)).toHaveLength(0);
    expect(store.find('entries', later.id)).toBeTruthy();
  });
});

describe('the day a done payment was planned for', () => {
  it('is forgotten once the date is typed by hand', () => {
    const { store, pay } = setup();
    store.setStatus(pay.id, 'done', { today: '2026-11-03' });
    expect(store.find('entries', pay.id).date).toBe('2026-11-03');
    store.saveEntry(pay.id, { date: '2026-11-20' });
    store.setStatus(pay.id, 'planned');
    expect(store.find('entries', pay.id).date).toBe('2026-11-20');
  });
});

describe('a changed schedule', () => {
  function recurring(day) {
    const { store, bills } = setup();
    store.saveTemplate(makeTemplate({
      title: 'Rent', type: 'expense', amount: 900, accountId: bills.id,
      schedule: { freq: 'monthly', day, startDate: '2026-11-01' }
    }));
    const template = store.list('templates')[0];
    const all = () => live(store.data.entries).filter(e => e.title === 'Rent' && e.type === 'expense').sort((a, b) => a.date.localeCompare(b.date));
    return { store, template, all };
  }

  it('does not ask again for a month already set aside or paid', () => {
    for (const status of ['reserved', 'done']) {
      const { store, template, all } = recurring(10);
      store.setStatus(all()[0].id, status);
      const count = all().length;
      store.saveTemplate({ ...template, schedule: { ...template.schedule, day: 12 } }, { scheduleChanged: true });
      expect(all().filter(e => e.occurrence.startsWith('2026-11')), status).toHaveLength(1);
      expect(all(), status).toHaveLength(count);
    }
  });

  it('keeps an unpaid payment of an earlier day that was moved ahead', () => {
    const { store, template, all } = recurring(2);
    const first = all()[0];
    store.update('entries', first.id, { date: '2026-11-08' });
    store.saveTemplate({ ...template, schedule: { ...template.schedule, endDate: '2026-11-04' } }, { scheduleChanged: true });
    expect(all().map(e => e.date)).toEqual(['2026-11-08']);
  });
});
