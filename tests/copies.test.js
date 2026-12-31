import { describe, it, expect, vi } from 'vitest';
import { createRequire } from 'node:module';
import { Store, memoryAdapter } from '../src/store.js';
import { SyncEngine, COPIES_TO_KEEP } from '../src/sync/engine.js';
import { emptyData, live, makeAccount, makeEntry } from '../src/model.js';
import * as web from '../src/web/cloud-web.js';

const require = createRequire(import.meta.url);
const desktop = require('../main/cloud-utils.cjs');
const { listBackups, parseBackupName } = require('../main/backups.cjs');

// A folder in the cloud with the names the real transport gives.
function fakeDrive() {
  const drive = { files: [], next: 1, failCopies: false };
  drive.names = () => drive.files.map(f => f.name).sort();
  drive.bridge = () => {
    let saved = {};
    return {
      status: async () => ({ configured: true, loggedIn: true, email: 'owner@example.com' }),
      logout: async () => ({ ok: true }),
      getState: async () => ({ ...saved }),
      setState: async (patch) => { saved = { ...saved, ...patch }; },
      meta: async () => ({ ok: true, ...desktop.pickMain(drive.files.filter(f => [desktop.PLAIN_NAME, desktop.ENCRYPTED_NAME].includes(f.name))) }),
      copies: async () => (drive.failCopies ? { ok: false, error: 'drive 500' } : { ok: true, copies: desktop.pickCopies(drive.files) }),
      download: async (id) => {
        const f = drive.files.find(x => x.id === id);
        return { ok: true, content: f.content, version: String(f.version), fileId: id };
      },
      upload: async (content, fileId, encrypted, copyDay) => {
        const name = copyDay ? desktop.copyName(copyDay, encrypted) : encrypted ? desktop.ENCRYPTED_NAME : desktop.PLAIN_NAME;
        let f = drive.files.find(x => x.id === fileId);
        if (!f) drive.files.push(f = { id: `f${drive.next++}`, version: 0 });
        Object.assign(f, { name, content, version: f.version + 1 });
        return { ok: true, fileId: f.id, version: String(f.version) };
      },
      remove: async (ids) => { drive.files = drive.files.filter(f => !ids.includes(f.id)); return { ok: true }; }
    };
  };
  return drive;
}

function seed() {
  const data = emptyData();
  data.settings.trackingStart = '2026-03-01';
  data.settings.onboarded = true;
  const acc = makeAccount({ name: 'Main', openingBalance: 100000 });
  data.accounts.push(acc);
  data.entries.push(makeEntry({ date: '2026-03-06', title: 'Rent', amount: 95000, accountId: acc.id }));
  return data;
}

function device(drive, raw = null) {
  const clock = { today: '2026-03-05' };
  const store = new Store(memoryAdapter(raw), { today: () => clock.today });
  const bridge = drive.bridge();
  const engine = new SyncEngine({ store, bridge });
  const addEntry = (title) => store.addEntry(makeEntry({ date: '2026-03-07', title, amount: 500, accountId: store.list('accounts')[0].id }));
  return { clock, store, bridge, engine, addEntry };
}

const titles = (text) => live(JSON.parse(text).entries).map(e => e.title).sort();
const PASSWORD = 'invented password';

describe('dated copies in the cloud', () => {
  it('one a day, holding what was sent last that day', async () => {
    const drive = fakeDrive();
    const d = device(drive, JSON.stringify(seed()));
    await d.engine.init({ auto: false });
    await d.engine.flush();
    d.addEntry('Bakery');
    await d.engine.flush();
    expect(drive.names()).toEqual(['we-budget-copy-2026-03-05.json.gz', desktop.PLAIN_NAME]);
    expect(titles(drive.files.find(f => f.name.includes('copy')).content)).toEqual(['Bakery', 'Rent']);

    d.clock.today = '2026-03-06';
    d.addEntry('Kiosk');
    await d.engine.flush();
    const versions = await d.engine.cloudVersions();
    expect(versions.copies.map(c => c.day)).toEqual(['2026-03-06', '2026-03-05']);
    expect(titles((await d.engine.readVersion(versions.copies[1].id)).text)).toEqual(['Bakery', 'Rent']);
    expect(titles((await d.engine.readVersion(versions.current.id)).text)).toEqual(['Bakery', 'Kiosk', 'Rent']);
  });

  it('another device writes into the same day', async () => {
    const drive = fakeDrive();
    const a = device(drive, JSON.stringify(seed()));
    await a.engine.init({ auto: false });
    await a.engine.flush();
    const b = device(drive);
    await b.engine.init({ auto: false });
    b.addEntry('Kiosk');
    await b.engine.flush();
    expect(drive.names()).toHaveLength(2);
  });

  it('keeps the latest days only', async () => {
    const drive = fakeDrive();
    const d = device(drive, JSON.stringify(seed()));
    await d.engine.init({ auto: false });
    for (let i = 1; i <= COPIES_TO_KEEP + 4; i++) {
      d.clock.today = `2026-04-${String(i).padStart(2, '0')}`;
      d.addEntry(`Day ${i}`);
      await d.engine.flush();
    }
    const { copies } = await d.engine.cloudVersions();
    expect(copies).toHaveLength(COPIES_TO_KEEP);
    expect(copies[copies.length - 1].day).toBe('2026-04-05');
  });

  it('trouble with a copy does not fail the sync', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    const drive = fakeDrive();
    drive.failCopies = true;
    const d = device(drive, JSON.stringify(seed()));
    await d.engine.init({ auto: false });
    const result = await d.engine.sync('manual');
    quiet.mockRestore();
    expect(result).toMatchObject({ ok: true, outcome: 'pushed' });
    expect(d.engine.state).toMatchObject({ status: 'idle', pending: false });
    expect(drive.names()).toEqual([desktop.PLAIN_NAME]);
  });

  it('turning encryption on leaves no plain copy behind, and copies open with the password', async () => {
    const drive = fakeDrive();
    const d = device(drive, JSON.stringify(seed()));
    await d.engine.init({ auto: false });
    await d.engine.flush();
    d.clock.today = '2026-03-06';
    await d.engine.enableEncryption(PASSWORD);
    expect(drive.names()).toEqual(['we-budget-copy-2026-03-06.enc.gz', desktop.ENCRYPTED_NAME]);
    drive.files.forEach(f => expect(f.content).not.toContain('Rent'));
    const { copies } = await d.engine.cloudVersions();
    expect(titles((await d.engine.readVersion(copies[0].id)).text)).toEqual(['Rent']);

    const other = device(drive);
    await other.engine.init({ auto: false });
    expect(await other.engine.readVersion(copies[0].id)).toMatchObject({ ok: false, error: 'locked' });
  });

  it('a new password seals the copy of the day again and drops the older ones', async () => {
    const drive = fakeDrive();
    const d = device(drive, JSON.stringify(seed()));
    await d.engine.init({ auto: false });
    await d.engine.enableEncryption(PASSWORD);
    d.clock.today = '2026-03-06';
    await d.engine.changePassword(PASSWORD, 'another invented one');
    const { copies } = await d.engine.cloudVersions();
    expect(copies.map(c => c.day)).toEqual(['2026-03-06']);
    expect((await d.engine.readVersion(copies[0].id)).ok).toBe(true);
  });

  it('the names never match the budget file, on the desktop and the web alike', () => {
    [desktop, web].forEach(m => {
      expect(m.copyName('2026-03-05', false)).toBe('we-budget-copy-2026-03-05.json.gz');
      expect(m.copyName('2026-03-05', true)).toBe('we-budget-copy-2026-03-05.enc.gz');
      expect(() => m.copyName('../data', false)).toThrow();
      expect(m.pickCopies([
        { id: 'a', name: 'we-budget-copy-2026-03-04.json.gz' }, { id: 'b', name: desktop.PLAIN_NAME },
        { id: 'c', name: 'we-budget-copy-2026-03-05.enc.gz' }, { id: 'd', name: 'other' }
      ]).map(c => [c.id, c.encrypted])).toEqual([['c', true], ['a', false]]);
    });
  });
});

describe('a damaged budget file', () => {
  it('a copy takes its place and the newer records of the cloud come on top', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    const drive = fakeDrive();
    const old = seed();
    const a = device(drive, JSON.stringify(old));
    await a.engine.init({ auto: false });
    await new Promise(r => setTimeout(r, 3));
    a.store.saveEntry(a.store.list('entries')[0].id, { title: 'Rent, new flat' });
    a.addEntry('Bakery');
    await a.engine.flush();

    const d = device(drive, '{"entries": [');
    quiet.mockRestore();
    expect(d.store.loadError).toBeTruthy();
    d.engine.loggedIn = true;
    await d.engine.forgetSeen();
    d.store.recover(old);
    expect(d.store.loadError).toBeNull();
    await d.engine.sync('recover');
    expect(live(d.store.data.entries).map(e => e.title).sort()).toEqual(['Bakery', 'Rent, new flat']);
    await d.engine.flush();
    expect(titles(drive.files.find(f => f.name === desktop.PLAIN_NAME).content)).toEqual(['Bakery', 'Rent, new flat']);
  });
});

describe('changes not sent yet', () => {
  it('are known at the start, before any connection', async () => {
    const drive = fakeDrive();
    const d = device(drive, JSON.stringify(seed()));
    await d.engine.init({ auto: false });
    await d.engine.flush();
    d.addEntry('Kiosk');
    const again = new SyncEngine({ store: d.store, bridge: { ...d.bridge, meta: async () => ({ ok: false, offline: true, error: 'offline' }) } });
    await again.init({ auto: false });
    expect(again.state).toMatchObject({ status: 'offline', pending: true });
  });
});

describe('copies in the backups folder', () => {
  it('are told apart by name, anything else is refused', () => {
    expect(parseBackupName('we-budget-data-2026-03-05.json')).toMatchObject({ kind: 'daily', day: '2026-03-05', time: null });
    expect(parseBackupName('we-budget-data-premerge-2026-03-05_14-07-33.json')).toMatchObject({ kind: 'premerge', time: '14:07' });
    ['../we-budget-data-2026-03-05.json', 'we-budget-data-damaged-2026-03-05_14-07-33.json', 'google-tokens.json', '', null]
      .forEach(name => expect(parseBackupName(name)).toBeNull());
  });

  it('come newest first, every daily one and the latest of the others', () => {
    const names = ['we-budget-data-2026-03-04.json', 'we-budget-data-2026-03-05.json', '.DS_Store',
      ...['08', '09', '10'].map(hour => `we-budget-data-cloud-2026-03-05_${hour}-00-00.json`)];
    expect(listBackups(names, { others: 2 }).map(b => [b.kind, b.day, b.time])).toEqual([
      ['cloud', '2026-03-05', '10:00'], ['cloud', '2026-03-05', '09:00'], ['daily', '2026-03-05', null], ['daily', '2026-03-04', null]
    ]);
  });
});
