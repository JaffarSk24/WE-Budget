// Restoring the budget inside the app: the copies this device keeps, the
// budget in Google Drive and its dated copies, or a file. Also the banner
// shown while the budget file cannot be read, which leads here.

import { store, MERGE_COPIES } from '../store.js';
import { t } from '../i18n.js';
import { showToast } from '../toast.js';
import { h, clear, icon, refreshIcons, lang, openModal, confirmDialog, pickFile } from '../ui.js';
import { formatDate, formatTimestamp } from '../dates.js';
import { live } from '../model.js';
import { sync, signIn, renewAccess } from '../cloud.js';
import { navigate } from '../router.js';

// Text of a copy -> budget document, or null when it is not one.
export function parseBudget(text) {
  try {
    const data = JSON.parse(text);
    return data && Array.isArray(data.entries) && data.settings ? data : null;
  } catch (e) {
    return null;
  }
}

// Puts a copy in place of the budget. Over a working budget it is a choice:
// the copy wins everywhere, and one click takes it back. In place of a
// damaged file it is a rescue: records keep their times, and the next sync
// adds whatever the cloud has that is newer.
export async function applyCopy(data) {
  if (store.loadError) {
    if (sync.bridge) await sync.forgetSeen();
    store.recover(data);
    store.generate();
    showToast(t('toast-restored'), { type: 'success' });
    if (sync.loggedIn) sync.sync('recover');
    return;
  }
  const snap = store.snapshot();
  store.replaceAll(data, { source: 'restore' });
  store.generate();
  showToast(t('toast-restored'), { type: 'success', duration: 10000, actionLabel: t('undo'), onAction: store.undoSince(snap) });
}

// Checks the copy, says what is in it and asks before replacing anything.
async function offer(text, name) {
  const data = text ? parseBudget(text) : null;
  if (!data) {
    showToast(t('err-file'), { type: 'error' });
    return false;
  }
  if (!store.loadError) {
    const ok = await confirmDialog(t('restore-confirm', { name, n: live(data.entries).length }), { danger: true, okLabel: t('restore') });
    if (!ok) return false;
  }
  await applyCopy(data);
  return true;
}

export async function restoreFromFile() {
  const file = await pickFile('.json,application/json');
  return file ? offer(file.text, file.name) : false;
}

// Copies kept on this device, newest first: { label, note, read }.
async function localCopies() {
  const bridge = window.weStorage;
  if (bridge) {
    const list = typeof bridge.backups === 'function' ? await bridge.backups() : [];
    return list.map(b => ({
      label: [formatDate(b.day, lang()), b.time].filter(Boolean).join(', '),
      note: t(`restore-kind-${b.kind}`),
      read: () => bridge.readBackup(b.name)
    }));
  }
  return MERGE_COPIES.map((key, i) => {
    let text = null;
    try { text = localStorage.getItem(key); } catch (e) { /* no copies then */ }
    const data = text ? parseBudget(text) : null;
    return data ? {
      label: data.settings.updatedAt ? formatTimestamp(data.settings.updatedAt, lang()) : t(`restore-kind-${i ? 'cloud' : 'premerge'}`),
      note: t(`restore-kind-${i ? 'cloud' : 'premerge'}`),
      read: async () => text
    } : null;
  }).filter(Boolean);
}

function cloudCopies(versions) {
  const read = (id) => async () => {
    const result = await sync.readVersion(id);
    if (!result.ok) throw new Error(result.error);
    return result.text;
  };
  const now = versions.current ? [{
    label: t('restore-cloud-now'),
    note: versions.current.modifiedTime ? formatTimestamp(versions.current.modifiedTime, lang()) : '',
    read: read(versions.current.id)
  }] : [];
  return now.concat(versions.copies.map(c => ({
    label: formatDate(c.day, lang()), note: t('restore-kind-day'), read: read(c.id)
  })));
}

export function openRestoreModal() {
  const cloud = h('div', { class: 'restore-list' });
  const local = h('div', { class: 'restore-list' });
  let busy = false;

  const row = (copy) => h('button', {
    type: 'button', class: 'restore-row', onclick: async () => {
      if (busy) return;
      busy = true;
      try {
        let text;
        try {
          text = await copy.read();
        } catch (e) {
          showToast(t(e.message === 'locked' ? 'restore-locked' : 'restore-unavailable'), { type: 'error', duration: 8000 });
          return;
        }
        if (await offer(text, copy.label)) modal.close();
      } finally {
        busy = false;
      }
    }
  }, h('span', { class: 'restore-row-text' }, h('strong', {}, copy.label), copy.note ? h('span', { class: 'muted small' }, copy.note) : null),
  h('span', { class: 'restore-row-go' }, t('restore')));

  const fill = (el, copies, emptyKey) => {
    clear(el);
    if (copies.length) el.append(...copies.map(row));
    else el.append(h('p', { class: 'field-hint' }, t(emptyKey)));
    refreshIcons();
  };

  const loadCloud = async () => {
    clear(cloud);
    if (!sync.loggedIn) {
      cloud.append(h('p', { class: 'field-hint' }, t('restore-cloud-signin')));
      if (sync.bridge && !['unavailable', 'unconfigured'].includes(sync.state.status)) {
        cloud.append(h('button', {
          type: 'button', class: 'btn btn-secondary btn-sm', onclick: async () => { if (await signIn()) loadCloud(); }
        }, icon('log-in'), t('sync-login')));
      }
      refreshIcons();
      return;
    }
    cloud.append(h('p', { class: 'field-hint' }, t('restore-loading')));
    const versions = await sync.cloudVersions();
    if (versions.ok) {
      fill(cloud, cloudCopies(versions), 'restore-cloud-none');
      return;
    }
    clear(cloud);
    cloud.append(h('p', { class: 'field-hint' }, t(versions.renew ? 'sync-renew' : 'restore-unavailable')),
      h('button', {
        type: 'button', class: 'btn btn-secondary btn-sm',
        onclick: async () => { if (versions.renew) await renewAccess(); loadCloud(); }
      }, icon('refresh-cw'), t('restore-retry')));
    refreshIcons();
  };

  const modal = openModal({
    title: t('backup-restore'),
    className: 'restore-modal',
    body: h('div', { class: 'form-stack' },
      h('p', { class: 'field-hint' }, t(store.loadError ? 'restore-intro-damaged' : 'restore-intro')),
      h('h4', { class: 'restore-title' }, icon('cloud'), t('restore-cloud')), cloud,
      h('h4', { class: 'restore-title' }, icon(window.weStorage ? 'monitor' : 'smartphone'), t('restore-local')), local,
      h('h4', { class: 'restore-title' }, icon('folder-open'), t('restore-file')),
      h('div', {}, h('button', {
        type: 'button', class: 'btn btn-secondary btn-sm', onclick: async () => { if (await restoreFromFile()) modal.close(); }
      }, icon('upload'), t('welcome-restore-btn')))),
    actions: [{ label: t('close'), onClick: (m) => m.close() }]
  });
  loadCloud();
  localCopies().then(list => fill(local, list, 'restore-local-none'), () => fill(local, [], 'restore-local-none'));
  return modal;
}

// The budget file cannot be read: nothing is saved until a copy takes its
// place. With sync on, the launch brings the budget from the cloud by itself
// and the banner goes away.
export function initLoadErrorBanner(el) {
  if (!el) return;
  let was = false;
  const render = () => {
    const on = Boolean(store.loadError);
    clear(el);
    el.hidden = !on;
    if (was && !on && sync.applying) showToast(t('toast-recovered'), { type: 'success', duration: 10000 });
    const recovered = was && !on;
    was = on;
    // Without a readable budget the launch showed the welcome screen.
    if (recovered && document.body.classList.contains('is-welcome')) navigate('month');
    if (!on) return;
    el.append(
      h('div', { class: 'sync-banner-text' }, icon('alert-triangle'), h('div', {}, t('load-error'))),
      h('div', { class: 'sync-banner-actions' },
        h('button', { type: 'button', class: 'btn btn-primary btn-sm', onclick: () => openRestoreModal() }, icon('history'), t('restore'))));
    refreshIcons();
  };
  store.subscribe(render);
  render();
}
