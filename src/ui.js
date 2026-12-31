// Small DOM helpers shared by all views. User text only ever reaches the
// page through textContent (h() never sets innerHTML from data).

import { store } from './store.js';
import { formatMoney, parseMoney, centsToInput } from './money.js';
import { t, currentLang } from './i18n.js';
import { decimalOf } from './i18n/languages.js';

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  Object.entries(attrs || {}).forEach(([key, value]) => {
    if (value === null || value === undefined || value === false) return;
    if (key === 'class') el.className = value;
    else if (key === 'dataset') Object.assign(el.dataset, value);
    else if (key === 'style' && typeof value === 'object') Object.assign(el.style, value);
    else if (key.startsWith('on') && typeof value === 'function') el.addEventListener(key.slice(2).toLowerCase(), value);
    else if (key === 'value') el.value = value;
    else if (key === 'checked' || key === 'disabled' || key === 'selected') el[key] = !!value;
    else el.setAttribute(key, value === true ? '' : value);
  });
  append(el, children);
  return el;
}

function append(el, children) {
  children.flat(Infinity).forEach(child => {
    if (child === null || child === undefined || child === false) return;
    el.appendChild(child instanceof Node ? child : document.createTextNode(String(child)));
  });
}

export function clear(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
  return el;
}

export function icon(name, cls = '') {
  return h('i', { 'data-lucide': name, class: cls });
}

export function refreshIcons() {
  if (window.lucide) window.lucide.createIcons();
}

// The interface language: the saved one, or on a first run the browser's.
export function lang() {
  return currentLang();
}

export function money(cents, opts = {}) {
  return formatMoney(cents, { currency: store.settings.currency, lang: lang(), ...opts });
}

export function moneyEl(cents, { signed = false, cls = '', colored = false } = {}) {
  let c = 'money ' + cls;
  if (colored && cents < 0) c += ' negative';
  if (colored && cents > 0) c += ' positive';
  return h('span', { class: c.trim() }, money(cents, { signed }));
}

export function moneyInput({ value = null, placeholder = null, id = null, autofocus = false } = {}) {
  if (placeholder === null) placeholder = `0${decimalOf(lang())}00`;
  const input = h('input', {
    type: 'text', inputmode: 'decimal', class: 'money-input', id,
    placeholder, value: value === null ? '' : centsToInput(value, lang()), autocomplete: 'off'
  });
  if (autofocus) setTimeout(() => input.focus(), 30);
  input.readCents = () => parseMoney(input.value);
  return input;
}

let fieldCount = 0;

export function field(label, control, hint = null) {
  const input = control instanceof HTMLElement && ['INPUT', 'SELECT', 'TEXTAREA'].includes(control.tagName);
  if (input && !control.id) control.id = `field-${++fieldCount}`;
  return h('div', { class: 'form-group' },
    h('label', { for: input ? control.id : null }, label),
    control,
    hint ? h('div', { class: 'field-hint' }, hint) : null);
}

export function selectEl(options, value = null, attrs = {}) {
  const sel = h('select', attrs);
  options.forEach(o => {
    if (o.group) {
      const g = h('optgroup', { label: o.group });
      o.options.forEach(opt => g.appendChild(h('option', { value: opt.value, selected: opt.value === value }, opt.label)));
      sel.appendChild(g);
    } else {
      sel.appendChild(h('option', { value: o.value, selected: o.value === value, disabled: o.disabled }, o.label));
    }
  });
  if (value !== null && value !== undefined) sel.value = value;
  return sel;
}

// Accounts as a flat list with envelopes indented under their account.
// `keep`: the account chosen before, listed even when it is archived by now,
// so editing something else does not lose it.
export function accountOptions({ includeArchived = false, emptyLabel = null, keep = null } = {}) {
  const accounts = store.list('accounts').filter(a => includeArchived || !a.archived || a.id === keep);
  const byOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name);
  const tops = accounts.filter(a => !a.parentId || !accounts.some(p => p.id === a.parentId)).sort(byOrder);
  const opts = emptyLabel !== null ? [{ value: '', label: emptyLabel }] : [];
  tops.forEach(top => {
    const children = accounts.filter(a => a.parentId === top.id).sort(byOrder);
    // With envelopes around it, the account itself is named as the main one.
    opts.push({ value: top.id, label: children.length ? `${top.name} (${t('account-main')})` : top.name });
    children.forEach(child => opts.push({ value: child.id, label: `${top.name} / ${child.name}` }));
  });
  return opts;
}

export function accountLabel(id) {
  const a = store.find('accounts', id) || (store.data.accounts || []).find(x => x.id === id);
  if (!a) return '';
  const parent = a.parentId ? (store.data.accounts || []).find(x => x.id === a.parentId) : null;
  return parent ? `${parent.name} / ${a.name}` : a.name;
}

// The first of `ids` that `select` offers, otherwise its first option: a
// remembered or default account may be archived or deleted by now.
export function pickOption(select, ...ids) {
  const values = [...select.options].map(o => o.value);
  select.value = ids.find(id => id && values.includes(id)) || values[0] || '';
}

export function categoryOptions(type, { emptyLabel = null, keep = null } = {}) {
  const cats = store.list('categories')
    .filter(c => c.type === type && (!c.archived || c.id === keep))
    .sort((a, b) => a.name.localeCompare(b.name, lang()));
  const opts = emptyLabel !== null ? [{ value: '', label: emptyLabel }] : [];
  return opts.concat(cats.map(c => ({ value: c.id, label: c.name })));
}

export function categoryName(id) {
  const c = (store.data.categories || []).find(x => x.id === id);
  return c ? c.name : '';
}

// Redraws a view without losing what is typed into its fields marked
// data-draft (a new category, the accounts on the welcome screen), the
// cursor included.
export function keepDrafts(root, draw) {
  const drafts = [...root.querySelectorAll('[data-draft]')].map(el => ({
    key: el.dataset.draft, value: el.value, focused: el === document.activeElement,
    at: el.type === 'text' ? [el.selectionStart, el.selectionEnd] : null
  }));
  draw();
  drafts.forEach(d => {
    const el = root.querySelector(`[data-draft="${d.key}"]`);
    if (!el) return;
    el.value = d.value;
    if (!d.focused) return;
    el.focus({ preventScroll: true });
    if (d.at) el.setSelectionRange(...d.at);
  });
}

// Whether a text field inside `root` is being typed into.
export function isTyping(root) {
  const el = document.activeElement;
  return Boolean(el && root && root.contains(el) && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !['checkbox', 'radio', 'button'].includes(el.type))));
}

// ---------- modals ----------

let modalStack = [];

// What the fields of a dialog hold right now, to tell whether closing it
// would lose anything: typed text, choices, ticks, switches and tags.
function formState(content) {
  const parts = [];
  content.querySelectorAll('input, select, textarea').forEach(el => {
    if (el.type === 'file') return;
    parts.push(el.type === 'checkbox' || el.type === 'radio' ? String(el.checked) : el.value);
  });
  content.querySelectorAll('.segmented').forEach(el => parts.push(el.dataset.value || ''));
  content.querySelectorAll('[aria-pressed]').forEach(el => parts.push(el.getAttribute('aria-pressed')));
  return JSON.stringify(parts);
}

// On touch screens a focused field brings up the keyboard over the dialog.
export function isTouch() {
  return typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
}

// `close` closes at once (Cancel, or after saving). `dismiss` is the cross,
// Escape or a click beside the dialog, easily done by accident: with unsaved
// input it asks first. Dialogs without a main button save as they go and
// never ask; `unsaved` lets a dialog decide by itself.
export function openModal({ title, body, actions = [], wide = false, onClose = null, className = '', unsaved = null }) {
  const overlay = h('div', { class: 'modal-overlay active' });
  const content = h('div', { class: `modal-content ${wide ? 'modal-wide' : ''} ${className}`.trim(), role: 'dialog', 'aria-modal': 'true' });
  const saves = actions.some(a => a.kind === 'primary');
  let touched = false;
  let opened = '';
  let asking = false;
  const hasUnsaved = () => (unsaved ? unsaved() : saves && touched && formState(content) !== opened);
  const dismiss = async () => {
    if (asking) return;
    if (!hasUnsaved()) { close(); return; }
    asking = true;
    const back = document.activeElement;
    const leave = await confirmDialog(t('discard-text'), {
      title: t('discard-title'), okLabel: t('discard-ok'), cancelLabel: t('discard-stay'), danger: true
    });
    asking = false;
    if (leave) close();
    else if (back && content.contains(back)) back.focus({ preventScroll: true });
  };
  const close = () => {
    overlay.remove();
    modalStack = modalStack.filter(m => m !== api);
    if (onClose) onClose();
  };
  const header = h('div', { class: 'modal-header' },
    h('h3', { class: 'modal-title' }, title),
    h('button', { class: 'modal-close', type: 'button', 'aria-label': t('close'), onclick: dismiss }, icon('x')));
  const footer = h('div', { class: 'modal-actions' });
  actions.forEach(a => {
    const btn = h('button', {
      type: 'button',
      class: `btn ${a.kind === 'primary' ? 'btn-primary' : a.kind === 'danger' ? 'btn-danger' : 'btn-secondary'}`,
      onclick: () => a.onClick(api)
    }, a.label);
    if (a.kind === 'primary') btn.dataset.primary = '1';
    footer.appendChild(btn);
  });
  // append() would print a literal "null", so the footer is added only
  // when there are buttons.
  content.append(header, h('div', { class: 'modal-body' }, body));
  if (actions.length) content.append(footer);
  overlay.appendChild(content);
  overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) dismiss(); });
  // Only what a person did counts, not fields the dialog fills in itself.
  ['input', 'change', 'click'].forEach(name => content.addEventListener(name, () => { touched = true; }, true));
  document.body.appendChild(overlay);
  opened = formState(content);
  const api = { close, dismiss, overlay, content, footer };
  modalStack.push(api);
  refreshIcons();
  // On touch screens a focused field pops up the keyboard or a picker the
  // person did not ask for; there only fields marked autofocus get focus.
  const touch = isTouch();
  const first = content.querySelector(touch ? '[autofocus]' : '[autofocus], input, select, textarea');
  if (first) setTimeout(() => first.focus(), 30);
  return api;
}

export function topModal() {
  return modalStack[modalStack.length - 1] || null;
}

export function initModalKeys() {
  document.addEventListener('keydown', (e) => {
    const m = topModal();
    // Enter that ends a composed word (Chinese, Hindi) belongs to the word.
    if (!m || e.isComposing) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      m.dismiss();
    } else if (e.key === 'Enter' && !e.shiftKey && e.target.tagName !== 'TEXTAREA' && e.target.tagName !== 'BUTTON'
      // A field with its own use for Enter (a new tag) does not save the dialog.
      && !(e.target.closest && e.target.closest('[data-own-enter]'))) {
      const primary = m.footer.querySelector('[data-primary]');
      if (primary) {
        e.preventDefault();
        primary.click();
      }
    }
  }, true);
}

export function confirmDialog(message, { okLabel = null, cancelLabel = null, danger = false, title = null } = {}) {
  return new Promise(resolve => {
    let answered = false;
    openModal({
      title: title || t('confirm-title'),
      body: h('p', { class: 'confirm-text' }, message),
      onClose: () => { if (!answered) resolve(false); },
      actions: [
        { label: cancelLabel || t('cancel'), onClick: (m) => m.close() },
        { label: okLabel || t('ok'), kind: danger ? 'danger' : 'primary', onClick: (m) => { answered = true; resolve(true); m.close(); } }
      ]
    });
  });
}

export function emptyState(text, iconName = 'inbox') {
  return h('div', { class: 'empty-state' }, icon(iconName), h('p', {}, text));
}

export function badge(text, cls = '') {
  return h('span', { class: `badge ${cls}`.trim() }, text);
}

export function download(filename, content, mime = 'application/json') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: filename });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function pickFile(accept) {
  return new Promise(resolve => {
    const input = h('input', { type: 'file', accept, style: { display: 'none' } });
    input.addEventListener('change', () => {
      const file = input.files && input.files[0];
      input.remove();
      if (!file) { resolve(null); return; }
      const reader = new FileReader();
      reader.onload = () => resolve({ name: file.name, text: String(reader.result) });
      reader.onerror = () => resolve(null);
      reader.readAsText(file, 'utf-8');
    });
    document.body.appendChild(input);
    input.click();
  });
}
