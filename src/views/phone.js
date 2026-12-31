// The phone app. What the phone is for: payments of today and overdue ones,
// marking them, a quick expense, what is free on the accounts, reminders.
// The month tab shows the whole plan. Recurring payments and accounts are
// edited on the computer.

import { store } from '../store.js';
import { t, tn, translatePage, whenLanguageLoaded, flow } from '../i18n.js';
import { languageOptions } from '../i18n/languages.js';
import { h, clear, icon, money, refreshIcons, lang, accountLabel } from '../ui.js';
import { accountSummaries, budgetAlerts, compareEntries, entriesOn, grandTotals, monthSummary, overdueEntries, runway, upcomingEntries } from '../ledger.js';
import { addDays, addMonthsToMonth, firstDayOfMonth, formatDay, formatDayLong, formatMonth, isDayKey, lastDayOfMonth, monthOf, todayKey } from '../dates.js';
import { statusButton, reserveButton } from '../actions.js';
import { openEntryModal, openQuickEntry } from '../modals.js';
import { live, hasAnyData } from '../model.js';
import { sync, syncStatusText, signIn, renewAccess, initSyncBanner, sendChanges } from '../cloud.js';
import { syncSection, remindersSection, quickLinkSection, section, settingRow, journalRow, restoreRow } from './settings.js';
import { alertRows, runwayHint, runwayText } from '../insights.js';
import { buildDemo } from '../demo.js';
import { selectEl } from '../ui.js';
import { openSearch } from './search.js';
import { initLoadErrorBanner } from './restore.js';
import { debtBar } from './debts.js';
import { debtState } from '../debts.js';
import { tagChips } from '../tag-ui.js';
import { phoneNetWorth } from './networth.js';
import { helpHint, openHelpModal, runPhoneAction } from './help.js';

const TABS = [
  { id: 'today', icon: 'calendar-check', label: 'today-title' },
  { id: 'month', icon: 'calendar-days', label: 'nav-month' },
  { id: 'accounts', icon: 'wallet', label: 'phone-tab-accounts' },
  { id: 'more', icon: 'settings', label: 'phone-tab-more' }
];

let tab = 'today';
let focusDay = null;
// The month tab: which month, and whether its settled payments are unfolded.
let month = null;
let showSettled = false;
let parts = null;

// Phone layout: the web app on a narrow screen.
export function isPhoneLayout() {
  return !window.weStorage && typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 760px)').matches;
}

function readHash() {
  const m = /^#day=(\d{4}-\d{2}-\d{2})$/.exec(window.location.hash || '');
  if (m && isDayKey(m[1])) {
    focusDay = m[1];
    tab = 'today';
  }
}

// Changes made here that the other devices cannot see yet. The phone sends
// them when the app is left, but not without a connection or once Google's
// hour of access is over, so there is a button.
function unsentBar() {
  const st = sync.state;
  const text = { idle: 'phone-unsent', syncing: 'phone-unsent', offline: 'phone-unsent-offline', renew: 'phone-unsent-renew', error: 'phone-unsent' }[st.status];
  if (!st.pending || !sync.loggedIn || !text) return null;
  const busy = st.status === 'syncing' || st.signingIn;
  return h('div', { class: 'phone-unsent', role: 'status' },
    h('span', {}, t(text)),
    h('button', { type: 'button', class: 'btn btn-primary btn-sm', disabled: Boolean(busy), onclick: () => sendChanges() },
      icon(busy ? 'loader' : 'upload'), t(busy ? 'sync-syncing' : 'phone-send')));
}

function syncChip() {
  const st = sync.state;
  const text = syncStatusText(st);
  if (!text) return null;
  return h('button', {
    type: 'button', class: `phone-sync sync-${st.status}`,
    onclick: () => {
      if (st.status === 'renew') renewAccess();
      else if (st.status === 'off' || st.status === 'reauth') { tab = 'more'; render(); }
      else sync.sync('manual');
    }
  }, icon(st.status === 'syncing' || st.status === 'renew' ? 'refresh-cw' : st.status === 'idle' ? 'cloud' : 'cloud-off'), h('span', {}, text));
}

// A row sized for a finger: the status circle marks the payment done, the
// piggy bank sets money aside, a tap on the row opens it for editing. The
// date goes into the second line, so the title keeps its room.
function phoneEntry(entry, { showDate }) {
  const today = todayKey();
  const overdue = (entry.status === 'planned' || entry.status === 'reserved') && entry.date < today;
  const sign = entry.type === 'income' ? 1 : entry.type === 'expense' ? -1 : 0;
  const unreserved = entry.type === 'expense' && entry.status === 'planned' && entry.amount !== 0 && !entry.isTransit;
  const where = entry.type === 'transfer'
    ? flow(accountLabel(entry.accountId), accountLabel(entry.toAccountId))
    : accountLabel(entry.accountId);
  return h('div', {
    class: `phone-entry status-row-${entry.status} ${overdue ? 'is-overdue' : ''} ${unreserved ? 'is-unreserved' : ''}`,
    onclick: () => openEntryModal(entry)
  },
    statusButton(entry),
    h('div', { class: 'phone-entry-main' },
      h('span', { class: 'phone-entry-title' }, entry.title || t('untitled')),
      h('span', { class: 'phone-entry-meta' },
        [showDate ? formatDay(entry.date, lang()) : null, where, entry.status === 'reserved' ? t('status-reserved') : null]
          .filter(Boolean).join(' · ')),
      tagChips(entry)),
    h('span', { class: `phone-entry-amount money ${sign > 0 ? 'positive' : sign === 0 ? 'neutral' : ''}` },
      sign === 0 ? money(entry.amount) : money(sign * entry.amount, { signed: sign > 0 })),
    reserveButton(entry));
}

function list(title, entries, emptyText, cls = '') {
  return h('section', { class: `phone-card ${cls}` },
    h('div', { class: 'phone-card-title' }, h('h2', {}, title), entries.length ? h('span', { class: 'count-pill' }, entries.length) : null),
    entries.length
      ? h('div', { class: 'phone-list' }, entries.map(e => phoneEntry(e, { showDate: cls !== 'is-today' })))
      : h('p', { class: 'muted small' }, emptyText));
}

function phoneRunway(r) {
  return h('div', { class: `phone-free-runway runway-${r.status}` },
    h('div', {}, runwayText(r)),
    r.status === 'ok' ? h('div', { class: 'phone-free-runway-hint' }, runwayHint(r)) : null);
}

function todayTab() {
  const today = todayKey();
  const totals = grandTotals(store.data);
  const parts = [
    h('section', { class: 'phone-card phone-free' },
      h('div', { class: 'phone-free-label' }, t('kpi-free')),
      h('div', { class: `phone-free-value money ${totals.free < 0 ? 'negative' : ''}` }, money(totals.free)),
      h('div', { class: 'phone-free-sub' }, t('phone-free-sub', { reserved: money(totals.reserved + totals.frozen), balance: money(totals.balance) })),
      phoneRunway(runway(store.data, today))),
    helpHint(openFeatures)
  ];
  const alerts = budgetAlerts(store.data, today);
  if (alerts.length) {
    parts.push(h('section', { class: 'phone-card phone-alerts' },
      h('div', { class: 'phone-card-title' }, h('h2', {}, t('alerts-title')), h('span', { class: 'count-pill' }, alerts.length)),
      h('div', { class: 'alert-rows' }, alertRows(alerts, today))));
  }
  if (focusDay && focusDay !== today) {
    parts.push(list(t('phone-day-title', { date: formatDayLong(focusDay, lang()) }), entriesOn(store.data, focusDay), t('today-none'), 'is-focus'));
  }
  const overdue = overdueEntries(store.data, today);
  if (overdue.length) parts.push(list(t('phone-overdue'), overdue, '', 'is-overdue'));
  const todays = entriesOn(store.data, today).filter(e => e.status !== 'cancelled');
  parts.push(list(t('today-title'), todays, t('today-none'), 'is-today'));
  parts.push(list(t('week-title'), upcomingEntries(store.data, addDays(today, 1), addDays(today, 7)), t('week-none')));
  return parts;
}

// The whole month: its totals and every payment by day. Settled payments are
// folded away, like in the table on the computer.
function monthTab() {
  const today = todayKey();
  if (!month) month = monthOf(today);
  const s = monthSummary(store.data, month);
  const go = (to) => { month = to; showSettled = false; render(); window.scrollTo(0, 0); };
  const step = (n, name, key) => h('button', {
    type: 'button', class: 'btn btn-secondary btn-icon-only', title: t(key), 'aria-label': t(key), onclick: () => go(addMonthsToMonth(month, n))
  }, icon(name));
  const line = (label, value, note, cls = '') => h('div', { class: 'phone-acc-row' },
    h('div', { class: 'phone-acc-name' }, label, note ? h('span', { class: 'phone-acc-meta' }, note) : null),
    h('div', { class: `phone-acc-free money ${cls}` }, money(value)));
  const isCurrent = month === monthOf(today);

  const entries = entriesBetween(firstDayOfMonth(month), lastDayOfMonth(month));
  const settled = entries.filter(e => e.status === 'done');
  const shown = showSettled ? entries : entries.filter(e => e.status !== 'done');
  const days = [...new Set(shown.map(e => e.date))];

  return [
    h('section', { class: 'phone-card phone-month' },
      h('div', { class: 'phone-month-nav' }, step(-1, 'chevron-left', 'prev-month'), h('h2', {}, formatMonth(month, lang())), step(1, 'chevron-right', 'next-month')),
      isCurrent ? null : h('button', { type: 'button', class: 'btn btn-secondary btn-sm phone-wide', onclick: () => go(monthOf(today)) }, t('this-month')),
      line(t('sum-income'), s.income, t('sum-done', { amount: money(s.incomeDone) }), 'positive'),
      line(t('sum-expense'), s.expense, t('sum-done', { amount: money(s.expenseDone) })),
      line(t('sum-closing'), s.closing, s.openCount ? tn('open-count', s.openCount) : null, s.closing < 0 ? 'negative' : ''),
      h('button', {
        type: 'button', class: 'btn btn-secondary phone-wide phone-month-add',
        onclick: () => openEntryModal(null, { date: isCurrent ? today : firstDayOfMonth(month) })
      }, icon('plus'), t('phone-plan-add'))),
    settled.length ? h('button', {
      type: 'button', class: 'btn btn-secondary phone-wide', 'aria-expanded': showSettled ? 'true' : 'false',
      onclick: () => { showSettled = !showSettled; render(); }
    }, icon(showSettled ? 'chevron-down' : 'chevron-right'), t('phone-month-settled', { n: settled.length })) : null,
    ...days.map(day => h('section', { class: `phone-card phone-day ${day === today ? 'is-focus' : ''}` },
      h('div', { class: 'phone-card-title' }, h('h2', {}, formatDayLong(day, lang()))),
      h('div', { class: 'phone-list' }, shown.filter(e => e.date === day).map(e => phoneEntry(e, { showDate: false }))))),
    entries.length ? null : h('p', { class: 'muted small phone-note' }, t('month-empty'))
  ];
}

function entriesBetween(from, to) {
  return live(store.data.entries)
    .filter(e => e.date >= from && e.date <= to && e.status !== 'cancelled')
    .sort(compareEntries);
}

function accountsTab() {
  const accounts = live(store.data.accounts).filter(a => !a.archived);
  if (!accounts.length) return [h('p', { class: 'muted' }, t('no-accounts-yet'))];
  const s = accountSummaries(store.data);
  const byOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name);
  const cards = accounts.filter(a => !a.parentId).sort(byOrder).map(top => {
    const sum = s.get(top.id) || {};
    const children = accounts.filter(a => a.parentId === top.id).sort(byOrder);
    const row = (name, balance, reserved, free, cls = '') => h('div', { class: `phone-acc-row ${cls}` },
      h('div', { class: 'phone-acc-name' }, name,
        reserved ? h('span', { class: 'phone-acc-meta' }, t('phone-acc-reserved', { amount: money(reserved), balance: money(balance) })) : null),
      h('div', { class: `phone-acc-free money ${free < 0 ? 'negative' : ''}` }, money(free)));
    return h('section', { class: 'phone-card' },
      row(top.name, children.length ? sum.totalBalance : sum.ownBalance, children.length ? sum.totalReserved + sum.totalFrozen : sum.ownReserved + sum.ownFrozen,
        children.length ? sum.totalFree : sum.ownFree, 'is-top'),
      children.length ? row(t('account-main'), sum.ownBalance, sum.ownReserved + sum.ownFrozen, sum.ownFree, 'is-child') : null,
      ...children.map(c => {
        const cs = s.get(c.id) || {};
        return row(c.name, cs.ownBalance, (cs.ownReserved || 0) + (cs.ownFrozen || 0), cs.ownFree, 'is-child');
      }));
  });
  return cards.concat(debtsCard(), phoneNetWorth());
}

// Loans and debts, read only: what is left and how much is paid.
function debtsCard() {
  const debts = live(store.data.debts).filter(d => !d.archived)
    .sort((a, b) => ((a.kind === 'owed') - (b.kind === 'owed')) || a.name.localeCompare(b.name, lang()));
  if (!debts.length) return [];
  const today = todayKey();
  return [h('section', { class: 'phone-card phone-debts' },
    h('div', { class: 'phone-card-title' }, icon('landmark'), h('h2', {}, t('nav-debts'))),
    ...debts.map(d => {
      const s = debtState(store.data, d, today);
      return h('div', { class: 'phone-debt' },
        h('div', { class: 'phone-acc-row is-top' },
          h('div', { class: 'phone-acc-name' }, d.name,
            h('span', { class: 'phone-acc-meta' }, t(d.kind === 'owed' ? 'debt-left-owed' : 'debt-left'))),
          h('div', { class: 'phone-acc-free money' }, money(s.remaining))),
        debtBar(d, s));
    }))];
}

// "Open" in a description: the feature's tab, then its dialog if it has one.
function goToFeature(feature) {
  tab = feature.phone;
  focusDay = null;
  if (window.location.hash) history.replaceState(null, '', window.location.pathname);
  render();
  window.scrollTo(0, 0);
  runPhoneAction(feature);
}

function openFeatures() {
  openHelpModal(goToFeature);
}

function featuresRow() {
  return h('button', { type: 'button', class: 'phone-card help-more-row', onclick: openFeatures },
    icon('book-open'),
    h('span', { class: 'help-more-text' }, h('span', { class: 'help-more-title' }, t('nav-help')), h('span', { class: 'help-more-hint' }, t('help-phone-row-hint'))),
    icon('chevron-right'));
}

function moreTab() {
  const s = store.settings;
  const language = selectEl(languageOptions(lang()), lang());
  language.addEventListener('change', () => store.updateSettings({ language: language.value }));
  const theme = selectEl([{ value: 'dark', label: t('theme-dark') }, { value: 'light', label: t('theme-light') }], s.theme);
  theme.addEventListener('change', () => store.updateSettings({ theme: theme.value }));
  return [
    featuresRow(),
    syncSection(),
    remindersSection(),
    quickLinkSection(),
    section(t('settings-look'), 'palette',
      settingRow(t('settings-language'), language),
      settingRow(t('settings-theme'), theme)),
    section(t('settings-data'), 'database', restoreRow(), journalRow()),
    h('p', { class: 'muted small phone-note' }, t('phone-desktop-note')),
    h('p', { class: 'muted small phone-note' },
      'WE Budget ', typeof __APP_VERSION__ !== 'undefined' ? 'v' + __APP_VERSION__ : '', ' · ',
      h('a', { href: 'https://whiteeagles.sk/', target: '_blank', rel: 'noopener' }, 'White Eagles & Co. s.r.o.'))
  ];
}

function welcome() {
  const st = sync.state;
  return [h('section', { class: 'phone-card phone-welcome' },
    h('h2', {}, t('phone-welcome-title')),
    h('p', {}, t('phone-welcome-text')),
    h('button', {
      type: 'button', class: 'btn btn-primary phone-wide', disabled: Boolean(st.signingIn), onclick: () => signIn()
    }, icon(st.signingIn ? 'loader' : 'log-in'), st.signingIn ? t('sync-waiting-browser') : t('sync-login')),
    h('button', {
      type: 'button', class: 'btn btn-secondary phone-wide',
      onclick: () => store.replaceAll(buildDemo(todayKey(), lang()))
    }, icon('sparkles'), t('phone-welcome-demo')),
    h('p', { class: 'muted small' }, t('phone-welcome-note')),
    h('p', { class: 'muted small' }, t(/android/i.test(navigator.userAgent) ? 'phone-install-hint-android' : 'phone-install-hint')))];
}

function render() {
  if (!parts) return;
  whenLanguageLoaded(render);
  const empty = !hasAnyData(store.data);
  clear(parts.chip);
  clear(parts.unsent);
  const unsent = empty ? null : unsentBar();
  if (unsent) parts.unsent.appendChild(unsent);
  const chip = empty || unsent ? null : syncChip();
  if (chip) parts.chip.appendChild(chip);
  clear(parts.main);
  const content = empty ? welcome() : tab === 'month' ? monthTab() : tab === 'accounts' ? accountsTab() : tab === 'more' ? moreTab() : todayTab();
  content.filter(Boolean).forEach(el => parts.main.appendChild(el));
  parts.fab.hidden = empty || tab === 'more';
  parts.search.hidden = empty;
  parts.tabs.hidden = empty;
  parts.tabs.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  // Labels made once at start follow a language change too.
  parts.search.setAttribute('aria-label', t('search-open'));
  parts.search.title = t('search-open');
  parts.fab.setAttribute('aria-label', t('quick-add'));
  translatePage();
  refreshIcons();
}

export function initPhone(root) {
  document.body.classList.add('is-phone');
  readHash();
  const chip = h('div', { class: 'phone-chip' });
  const unsent = h('div');
  const loadError = h('div', { class: 'sync-banner load-error-banner', role: 'alert', hidden: true });
  const banner = h('div', { class: 'sync-banner', role: 'alert', hidden: true });
  const main = h('div', { class: 'phone-main' });
  const search = h('button', {
    type: 'button', class: 'phone-search-btn', 'aria-label': t('search-open'), title: t('search-open'),
    onclick: () => openSearch({ phone: true })
  }, icon('search'));
  const fab = h('button', { type: 'button', class: 'phone-fab', 'aria-label': t('quick-add'), onclick: () => openQuickEntry() }, icon('plus'));
  const tabs = h('nav', { class: 'phone-tabs' }, TABS.map(x => h('button', {
    type: 'button', 'data-tab': x.id,
    onclick: () => { tab = x.id; focusDay = null; month = null; showSettled = false; if (window.location.hash) history.replaceState(null, '', window.location.pathname); render(); window.scrollTo(0, 0); }
  }, icon(x.icon), h('span', { 'data-i18n': x.label }, t(x.label)))));
  root.append(
    h('header', { class: 'phone-top' },
      h('div', { class: 'phone-top-row' },
        h('div', { class: 'phone-brand' }, h('img', { src: './white-eagles-logo-white.webp', alt: '', width: 22, height: 22 }), h('span', {}, 'WE Budget')),
        h('div', { class: 'phone-top-actions' }, chip, search)),
      unsent),
    loadError, banner, main, fab, tabs);
  root.hidden = false;
  parts = { chip, unsent, main, fab, tabs, search };
  initLoadErrorBanner(loadError);
  initSyncBanner(banner);
  store.subscribe(render);
  sync.onChange(render);
  window.addEventListener('hashchange', () => { readHash(); render(); });
  render();
}

export function renderPhone() {
  render();
}
