// Settings: language and theme, accounting basics, categories, data files.

import { store } from '../store.js';
import { t, tn } from '../i18n.js';
import { decimalOf, languageOptions } from '../i18n/languages.js';
import { showToast } from '../toast.js';
import {
  h, clear, icon, refreshIcons, lang, selectEl, accountOptions, moneyInput, confirmDialog,
  download, pickFile, accountLabel, categoryName, money
} from '../ui.js';
import { makeCategory, live, hasAnyData } from '../model.js';
import { isDayKey, todayKey, formatTimestamp, monthOf } from '../dates.js';
import { categorySpentInMonth, effectiveLimit, limitCarry, limitChangePatch } from '../ledger.js';
import { buildDemo } from '../demo.js';
import { withUndo } from '../modals.js';
import { sync, signIn, cancelSignIn, signOut, syncStatusText, renewAccess } from '../cloud.js';
import { checkForUpdates, updateState, updatesAvailable } from '../updates.js';
import { reminderState, requestCalendarAccess, turnOffReminders, run as runReminders, reminderStatusText } from '../reminder-sync.js';
import { APP_URL } from '../reminders.js';
import { quickLinkBase } from '../quicklink.js';
import { rulesSection } from './rules.js';
import { tagsSection } from './tags.js';
import { csvParts, hasSplits } from '../splits.js';
import { encryptionRows } from './encryption.js';
import { openJournal } from './journal.js';

const CURRENCIES = ['EUR', 'USD', 'GBP', 'CZK', 'PLN', 'UAH'];

export function section(title, iconName, ...children) {
  return h('div', { class: 'card settings-section' },
    h('h3', { class: 'settings-section-title' }, icon(iconName), title),
    ...children);
}

// Sections carry an id, so the Features screen can scroll to one.
function marked(el, id) {
  el.dataset.section = id;
  return el;
}

export function settingRow(label, control, hint = null) {
  return h('div', { class: 'setting-row' },
    h('div', { class: 'setting-text' }, h('div', { class: 'setting-label' }, label), hint ? h('div', { class: 'setting-hint' }, hint) : null),
    h('div', { class: 'setting-control' }, control));
}

// Settings > Data on the computer, the More tab on the phone.
export function journalRow() {
  return settingRow(t('journal-title'), h('button', {
    type: 'button', class: 'btn btn-secondary journal-open-btn', onclick: () => openJournal()
  }, icon('history'), t('open')), t('journal-hint'));
}

export function csvCell(value) {
  let s = String(value ?? '');
  // Formula prefixes are neutralized: protection against CSV injection.
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
}

// A split payment comes out as one line per part, so a spreadsheet sums
// the categories right; the "part" column tells which lines are one payment.
function exportCsv() {
  const rows = [[t('col-date'), t('col-item'), t('csv-type'), t('col-amount'), t('col-account'), t('field-to-account'), t('field-category'), t('field-status'), t('field-note'), t('csv-part'), t('field-tags')]];
  const tagName = (id) => { const tag = store.find('tags', id); return tag ? tag.name : ''; };
  live(store.data.entries)
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
    .forEach(e => csvParts(e).forEach(p => rows.push([
      e.date, e.title, t(`type-${e.type}`), (p.amount / 100).toFixed(2).replace('.', decimalOf(lang())),
      accountLabel(e.accountId), e.toAccountId ? accountLabel(e.toAccountId) : '',
      p.categoryId ? categoryName(p.categoryId) : '', t(`status-${e.status}`), p.note, p.part,
      (e.tagIds || []).map(tagName).filter(Boolean).join(', ')
    ])));
  // Where the comma is the decimal separator, spreadsheets expect semicolons.
  const sep = decimalOf(lang()) === ',' ? ';' : ',';
  download(`we-budget-${todayKey()}.csv`, '\ufeff' + rows.map(r => r.map(csvCell).join(sep)).join('\r\n'), 'text/csv;charset=utf-8');
}

export function syncSection() {
  const st = sync.state;
  const rows = [];
  if (st.status === 'unavailable') {
    rows.push(h('p', { class: 'setting-hint' }, t('sync-desktop-only')));
  } else if (st.status === 'unconfigured') {
    rows.push(h('p', { class: 'setting-hint' }, t('sync-unconfigured')));
  } else if (st.status === 'checking') {
    rows.push(h('p', { class: 'setting-hint' }, t('sync-checking')));
  } else if (!sync.loggedIn) {
    rows.push(h('p', { class: 'setting-hint' }, st.status === 'reauth' ? t(st.reauthReason === 'drive_scope' ? 'sync-banner-scope' : 'sync-reauth-hint') : t('sync-explain')));
    rows.push(h('div', { class: 'inline-actions' },
      st.signingIn
        ? [h('button', { type: 'button', class: 'btn btn-primary', disabled: true }, icon('loader'), t('sync-waiting-browser')),
          h('button', { type: 'button', class: 'btn btn-secondary', onclick: cancelSignIn }, t('cancel'))]
        : h('button', { type: 'button', class: 'btn btn-primary', onclick: signIn }, icon('log-in'),
          st.status === 'reauth' ? t('sync-login-again') : t('sync-login'))));
  } else {
    rows.push(settingRow(t('sync-account'), h('span', { class: 'setting-value' }, st.email || '')));
    rows.push(settingRow(t('sync-state'), h('span', { class: `setting-value sync-text-${st.status}` }, syncStatusText(st)),
      st.status === 'offline' ? t('sync-offline-hint') : null));
    rows.push(h('div', { class: 'inline-actions' },
      h('button', {
        type: 'button', class: 'btn btn-secondary', disabled: st.status === 'syncing',
        onclick: () => (st.status === 'renew' ? renewAccess() : sync.sync('manual'))
      }, icon('refresh-cw'), t('sync-now')),
      h('button', { type: 'button', class: 'btn btn-secondary', onclick: signOut }, icon('log-out'), t('sync-logout'))));
    rows.push(...encryptionRows({ settingRow, checkboxLabel }));
    rows.push(h('p', { class: 'setting-hint' }, t('sync-where')));
  }
  return section(t('sync-title'), 'cloud', ...rows);
}

function updatesSection() {
  const last = updateState.last;
  let status = '';
  if (updateState.phase === 'checking') status = t('update-checking');
  else if (last && last.ok && last.available) status = t('update-available-short', { version: last.latest });
  else if (last && last.ok && last.noReleases) status = t('update-no-releases');
  else if (last && last.ok) status = t('update-latest', { version: last.current });
  else if (last && !last.ok) status = t('update-check-failed');
  return section(t('update-title'), 'download',
    settingRow(t('update-version'), h('span', { class: 'setting-value' }, typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : ''), status || null),
    updatesAvailable()
      ? h('div', { class: 'inline-actions' }, h('button', {
        type: 'button', class: 'btn btn-secondary', disabled: updateState.phase === 'checking',
        onclick: () => checkForUpdates({ manual: true })
      }, icon('refresh-cw'), t('update-check')))
      : h('p', { class: 'setting-hint' }, t('update-desktop-only')));
}

function checkboxLabel(input, text) {
  return h('label', { class: 'checkbox-row' }, input, h('span', {}, text));
}

// Reminder time, the Google Calendar reminders (any device) and the
// notifications of this computer (desktop app only).
export function remindersSection() {
  const s = store.settings;
  const time = h('input', { type: 'time', value: s.reminderTime || '23:00' });
  time.addEventListener('change', () => {
    if (/^\d{2}:\d{2}$/.test(time.value)) store.updateSettings({ reminderTime: time.value });
  });
  const calendar = h('input', { type: 'checkbox', checked: Boolean(s.calendarReminders) });
  calendar.addEventListener('change', async () => {
    if (calendar.checked) {
      store.updateSettings({ calendarReminders: true });
      runReminders({ force: true });
    } else {
      await turnOffReminders();
    }
  });
  const rows = [
    settingRow(t('reminder-time'), time, t('reminder-time-hint')),
    settingRow(t('reminder-calendar'), checkboxLabel(calendar, t('reminder-calendar-on')), t('reminder-calendar-hint'))
  ];
  if (s.calendarReminders) {
    const warn = ['needs-access', 'signed-out', 'error'].includes(reminderState.status);
    rows.push(settingRow(t('reminder-state'), h('span', { class: `setting-value ${warn ? 'sync-text-reauth' : ''}` }, reminderStatusText() || t('reminder-working'))));
    if (reminderState.status === 'needs-access') {
      rows.push(h('div', { class: 'inline-actions' }, h('button', {
        type: 'button', class: 'btn btn-primary', onclick: () => requestCalendarAccess()
      }, icon('calendar'), t('reminder-allow'))));
    }
  }
  if (window.weApp) {
    const desktop = h('input', { type: 'checkbox', checked: s.macNotifications !== false });
    desktop.addEventListener('change', () => store.updateSettings({ macNotifications: desktop.checked }));
    const morning = h('input', { type: 'checkbox', checked: Boolean(s.morningDigest) });
    morning.addEventListener('change', () => store.updateSettings({ morningDigest: morning.checked }));
    rows.push(
      settingRow(t('reminder-desktop'), checkboxLabel(desktop, t('reminder-desktop-on')), t('reminder-desktop-hint')),
      settingRow(t('reminder-morning'), checkboxLabel(morning, t('reminder-morning-on'))));
  }
  rows.push(...alertRowsSettings());
  return section(t('reminder-title'), 'calendar', ...rows);
}

// An amount setting where an empty field switches the warning off.
function thresholdInput(key) {
  const input = moneyInput({ value: store.settings[key] ?? null, placeholder: t('alerts-off-placeholder') });
  input.addEventListener('change', () => {
    if (!input.value.trim()) { store.updateSettings({ [key]: null }); return; }
    const v = input.readCents();
    if (v === null || v < 0) { showToast(t('err-amount'), { type: 'error' }); return; }
    store.updateSettings({ [key]: v });
  });
  return input;
}

// Warnings: category limits, low free money and large payments soon.
function alertRowsSettings() {
  const s = store.settings;
  const on = h('input', { type: 'checkbox', checked: s.alertsEnabled !== false });
  on.addEventListener('change', () => store.updateSettings({ alertsEnabled: on.checked }));
  const rows = [settingRow(t('alerts-setting'), checkboxLabel(on, t('alerts-on')), t(window.weApp ? 'alerts-hint-desktop' : 'alerts-hint'))];
  if (s.alertsEnabled !== false) {
    rows.push(
      settingRow(t('alerts-free-below'), thresholdInput('alertFreeBelow'), t('alerts-free-below-hint')),
      settingRow(t('alerts-large'), thresholdInput('alertLargePayment'), t('alerts-large-hint')));
  }
  return rows;
}

// The address of the web app, which the links open: this page when it is
// the web app, the published one from the desktop app.
function webAppUrl() {
  const loc = typeof window !== 'undefined' ? window.location : null;
  if (!window.weApp && loc && /^https?:$/.test(loc.protocol)) return loc.origin + loc.pathname;
  return APP_URL;
}

async function copyText(text, input) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (e) {
    // Older browsers and pages without clipboard access: the old way.
    input.select();
    try { document.execCommand('copy'); } catch (err) { showToast(t('qlink-copy-failed'), { type: 'error' }); return; }
  }
  showToast(t('qlink-copied'), { type: 'success' });
}

// How to enter a payment from an iPhone Shortcut, Siri or a Wallet
// automation: the web app opens the quick entry dialog from a link.
export function quickLinkSection() {
  const base = quickLinkBase(webAppUrl());
  const link = h('input', { type: 'text', readonly: true, value: base, class: 'qlink-input', 'aria-label': t('qlink-title') });
  link.addEventListener('focus', () => link.select());
  const pattern = `${base}&amount=${t('qlink-var-amount')}&note=${t('qlink-var-merchant')}`;
  return section(t('qlink-title'), 'smartphone',
    h('p', { class: 'setting-hint' }, t('qlink-intro')),
    h('div', { class: 'qlink-copy' }, link,
      h('button', { type: 'button', class: 'btn btn-secondary', onclick: () => copyText(base, link) }, icon('copy'), t('qlink-copy'))),
    h('p', { class: 'setting-hint' }, t('qlink-shortcut')),
    h('p', { class: 'setting-hint' }, t('qlink-wallet')),
    h('code', { class: 'qlink-pattern' }, pattern),
    h('p', { class: 'setting-hint' }, t('qlink-params')),
    h('p', { class: 'setting-hint' }, t('qlink-safari')));
}

// The rollover option next to a set limit, and what this month's limit is
// once something carried over.
function rolloverControl(c) {
  const month = monthOf(todayKey());
  const select = selectEl([
    { value: 'none', label: t('rollover-none') },
    { value: 'unspent', label: t('rollover-unspent') },
    { value: 'both', label: t('rollover-both') }
  ], c.limitRollover || 'none', { class: 'inline-input rollover-select', title: t('rollover-title'), 'aria-label': t('rollover-title') });
  select.addEventListener('change', () => {
    store.update('categories', c.id, limitChangePatch(store.data, c, { limitRollover: select.value }, month));
  });
  const carried = limitCarry(store.data, c, month);
  const note = carried ? h('div', { class: 'field-hint cat-limit-note' }, t(carried > 0 ? 'rollover-this-month-plus' : 'rollover-this-month-minus', {
    limit: money(effectiveLimit(store.data, c.id, month)),
    amount: money(Math.abs(carried)),
    spent: money(categorySpentInMonth(store.data, c.id, month))
  })) : null;
  return [select, note];
}

function categoriesSection(root) {
  const cats = store.list('categories').sort((a, b) => (a.type === b.type ? 0 : a.type === 'expense' ? -1 : 1) || a.archived - b.archived || a.name.localeCompare(b.name, lang()));
  const rows = cats.map(c => {
    const name = h('input', { type: 'text', value: c.name, class: 'inline-input' });
    name.addEventListener('change', () => { if (name.value.trim()) store.update('categories', c.id, { name: name.value.trim() }); });
    const limit = c.type === 'expense' ? moneyInput({ value: c.monthlyLimit, placeholder: t('cat-no-limit') }) : null;
    if (limit) {
      limit.classList.add('inline-input', 'limit-input');
      limit.addEventListener('change', () => {
        const v = limit.value.trim() ? limit.readCents() : null;
        if (limit.value.trim() && (v === null || v < 0)) { showToast(t('err-amount'), { type: 'error' }); return; }
        // With rollover on, a new limit keeps what carried over so far.
        store.update('categories', c.id, limitChangePatch(store.data, c, { monthlyLimit: v || null }, monthOf(todayKey())));
      });
    }
    const used = live(store.data.entries).some(e => e.categoryId === c.id || (hasSplits(e) && e.splits.some(p => p.categoryId === c.id)))
      || ['templates', 'rules', 'debts', 'scenarios'].some(name => live(store.data[name]).some(x => x.categoryId === c.id));
    return h('tr', { class: c.archived ? 'is-archived' : '' },
      h('td', {}, name),
      h('td', {}, t(`type-${c.type}`)),
      h('td', {}, limit ? h('div', { class: 'cat-limit-cell' }, limit, c.monthlyLimit > 0 ? rolloverControl(c) : null) : h('span', { class: 'muted' }, '')),
      h('td', { class: 'col-actions' },
        h('button', {
          type: 'button', class: 'icon-btn', title: c.archived ? t('cat-unarchive') : t('cat-archive'),
          onclick: () => store.update('categories', c.id, { archived: !c.archived })
        }, icon(c.archived ? 'archive-restore' : 'archive')),
        h('button', {
          type: 'button', class: 'icon-btn danger', title: t('delete'), disabled: used,
          onclick: () => withUndo(t('toast-category-deleted'), () => store.remove('categories', c.id))
        }, icon('trash-2'))));
  });

  const newName = h('input', { type: 'text', placeholder: t('cat-new-placeholder'), 'data-draft': 'category' });
  const newType = selectEl([{ value: 'expense', label: t('type-expense') }, { value: 'income', label: t('type-income') }], 'expense');
  const add = () => {
    if (!newName.value.trim()) return;
    store.add('categories', makeCategory({ name: newName.value.trim(), type: newType.value }));
    renderSettings(root);
  };
  newName.addEventListener('keydown', (e) => { if (e.key === 'Enter') add(); });

  return section(t('settings-categories'), 'tags',
    h('p', { class: 'setting-hint' }, t('settings-categories-hint')),
    h('div', { class: 'table-scroll cat-scroll' }, h('table', { class: 'cat-table' },
      h('thead', {}, h('tr', {}, h('th', {}, t('field-name')), h('th', {}, t('csv-type')), h('th', {}, t('cat-limit')), h('th', {}))),
      h('tbody', {}, rows))),
    h('div', { class: 'inline-add' }, newName, newType, h('button', { type: 'button', class: 'btn btn-secondary', onclick: add }, icon('plus'), t('add'))));
}

export function renderSettings(root) {
  clear(root);
  const s = store.settings;

  root.appendChild(h('div', { class: 'view-header' },
    h('div', {}, h('h1', { class: 'view-title' }, t('nav-settings')), h('p', { class: 'view-subtitle' }, t('settings-subtitle')))));

  const language = selectEl(languageOptions(lang()), lang());
  language.addEventListener('change', () => store.updateSettings({ language: language.value }));
  const theme = selectEl([{ value: 'dark', label: t('theme-dark') }, { value: 'light', label: t('theme-light') }], s.theme);
  theme.addEventListener('change', () => store.updateSettings({ theme: theme.value }));

  const currency = selectEl(CURRENCIES.map(c => ({ value: c, label: c })), s.currency);
  currency.addEventListener('change', () => store.updateSettings({ currency: currency.value }));
  const incomeAccount = selectEl(accountOptions({ emptyLabel: t('choose-account'), keep: s.defaultIncomeAccountId }), s.defaultIncomeAccountId || '');
  incomeAccount.addEventListener('change', () => store.updateSettings({ defaultIncomeAccountId: incomeAccount.value || null }));
  const horizon = selectEl([1, 2, 3, 6, 12].map(n => ({ value: String(n), label: tn('months-n', n) })), String(s.forecastMonths || 3));
  horizon.addEventListener('change', () => { store.updateSettings({ forecastMonths: Number(horizon.value) }); store.generate(); });
  const tracking = h('input', { type: 'date', value: s.trackingStart || '' });
  tracking.addEventListener('change', async () => {
    if (!isDayKey(tracking.value)) { tracking.value = s.trackingStart || ''; return; }
    const ok = await confirmDialog(t('tracking-confirm'), { okLabel: t('change') });
    if (ok) withUndo(t('toast-saved'), () => store.updateSettings({ trackingStart: tracking.value }));
    else tracking.value = s.trackingStart || '';
  });

  root.appendChild(marked(syncSection(), 'sync'));
  root.appendChild(marked(remindersSection(), 'reminders'));
  root.appendChild(marked(quickLinkSection(), 'quicklink'));

  let menuBar = null;
  if (window.weApp && typeof window.weApp.setTray === 'function') {
    const windows = window.wePlatform && window.wePlatform.os === 'win32';
    const box = h('input', { type: 'checkbox', checked: s.menuBarFree !== false });
    box.addEventListener('change', () => store.updateSettings({ menuBarFree: box.checked }));
    menuBar = settingRow(t(windows ? 'tray-title-win' : 'tray-title'), checkboxLabel(box, t(windows ? 'tray-setting-win' : 'tray-setting')), t('tray-hint'));
  }
  root.appendChild(marked(section(t('settings-look'), 'palette',
    settingRow(t('settings-language'), language),
    settingRow(t('settings-theme'), theme),
    menuBar), 'look'));

  root.appendChild(marked(section(t('settings-accounting'), 'calculator',
    settingRow(t('settings-tracking'), tracking, t('settings-tracking-hint')),
    settingRow(t('settings-income-account'), incomeAccount, t('settings-income-account-hint')),
    settingRow(t('settings-horizon'), horizon, t('settings-horizon-hint')),
    settingRow(t('settings-currency'), currency)), 'accounting'));

  root.appendChild(marked(categoriesSection(root), 'categories'));
  root.appendChild(marked(tagsSection(section, () => renderSettings(root)), 'tags'));
  root.appendChild(marked(rulesSection(section), 'rules'));

  const isElectron = !!window.weStorage;
  root.appendChild(marked(section(t('settings-data'), 'database',
    settingRow(t('backup-download'), h('button', {
      type: 'button', class: 'btn btn-secondary',
      onclick: () => download(`we-budget-backup-${todayKey()}.json`, JSON.stringify(store.data, null, 1))
    }, icon('download'), t('download')), t('backup-download-hint')),
    settingRow(t('backup-restore'), h('button', {
      type: 'button', class: 'btn btn-secondary', onclick: async () => {
        const file = await pickFile('.json,application/json');
        if (!file) return;
        let parsed;
        try { parsed = JSON.parse(file.text); } catch (e) { showToast(t('err-file'), { type: 'error' }); return; }
        if (!parsed || !Array.isArray(parsed.entries) || !parsed.settings) { showToast(t('err-file'), { type: 'error' }); return; }
        const ok = await confirmDialog(t('restore-confirm', { name: file.name, n: parsed.entries.length }), { danger: true, okLabel: t('restore') });
        if (!ok) return;
        const snap = store.snapshot();
        store.replaceAll(parsed, { source: 'restore' });
        store.generate();
        showToast(t('toast-restored'), { type: 'success', actionLabel: t('undo'), onAction: store.undoSince(snap) });
      }
    }, icon('upload'), t('restore')), t('backup-restore-hint')),
    journalRow(),
    settingRow(t('export-csv'), h('button', { type: 'button', class: 'btn btn-secondary', onclick: exportCsv }, icon('file-spreadsheet'), t('export')), t('export-csv-hint')),
    isElectron ? settingRow(t('backups-folder'), h('button', {
      type: 'button', class: 'btn btn-secondary', onclick: () => window.weStorage.backupsFolder()
    }, icon('folder-open'), t('open')), t('backups-folder-hint')) : null,
    settingRow(t('demo-load'), h('button', {
      type: 'button', class: 'btn btn-secondary', onclick: async () => {
        if (hasAnyData(store.data)) {
          const ok = await confirmDialog(t('demo-confirm'), { danger: true, okLabel: t('demo-load') });
          if (!ok) return;
        }
        const snap = store.snapshot();
        store.replaceAll(buildDemo(todayKey(), lang()));
        showToast(t('toast-demo'), { type: 'success', actionLabel: t('undo'), onAction: store.undoSince(snap) });
      }
    }, icon('sparkles'), t('demo-load-btn')), t('demo-load-hint')),
    settingRow(t('reset-all'), h('button', {
      type: 'button', class: 'btn btn-danger', onclick: async () => {
        const ok = await confirmDialog(t('reset-confirm'), { danger: true, okLabel: t('reset-all') });
        if (!ok) return;
        const snap = store.snapshot();
        store.replaceAll({ settings: { language: s.language, theme: s.theme } });
        showToast(t('toast-reset'), { type: 'success', actionLabel: t('undo'), onAction: store.undoSince(snap) });
      }
    }, icon('trash-2'), t('reset-all-btn')), t('reset-all-hint'))), 'data'));

  root.appendChild(marked(updatesSection(), 'updates'));

  const stats = store.list('entries').length;
  root.appendChild(section(t('settings-about'), 'info',
    h('p', {}, `WE Budget ${typeof __APP_VERSION__ !== 'undefined' ? 'v' + __APP_VERSION__ : ''}`),
    h('p', { class: 'setting-hint' }, t('about-stats', { n: stats, updated: formatTimestamp(s.updatedAt, lang()) })),
    h('p', {}, h('a', { href: 'https://whiteeagles.sk/', target: '_blank', rel: 'noopener' }, 'White Eagles & Co. s.r.o.'))));

  refreshIcons();
}
