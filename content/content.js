/**
 * content.js — content script (mundo aislado del extension).
 * Inyecta inject.js en el contexto de la página y gestiona la UI de notificaciones.
 */
(function () {
  'use strict';

  // ─── Inyectar el script en el contexto de la página ───────────────────────
  function injectScript() {
    const script = document.createElement('script');
    script.src = browser.runtime.getURL('inject/inject.js');
    script.onload = () => script.remove();
    (document.head || document.documentElement).appendChild(script);
  }

  injectScript();

  // ─── Leer estado guardado y sincronizar con inject.js ─────────────────────
  let enabled = true;

  browser.storage.local.get('enabled').then((result) => {
    enabled = result.enabled !== false; // true por defecto
    syncState();
  });

  browser.storage.onChanged.addListener((changes) => {
    if ('enabled' in changes) {
      enabled = changes.enabled.newValue;
      syncState();
    }
  });

  function syncState() {
    window.postMessage({ type: 'ANTI_RAID_SET_STATE', enabled }, '*');
  }

  // ─── Escuchar mensajes desde inject.js ────────────────────────────────────
  window.addEventListener('message', (event) => {
    if (event.source !== window) return;

    const { type, raider, viewers, url } = event.data || {};

    if (type === 'ANTI_RAID_DETECTED') {
      showRaidNotification(raider, viewers);
      incrementCounter('raidsBlocked');
    }

    if (type === 'ANTI_RAID_REDIRECT_BLOCKED') {
      incrementCounter('redirectsBlocked');
      console.log(`[Anti-Raid] Redirección bloqueada hacia: ${url}`);
    }
  });

  // ─── Contador persistente ─────────────────────────────────────────────────
  function incrementCounter(key) {
    browser.storage.local.get(key).then((result) => {
      const current = result[key] || 0;
      browser.storage.local.set({ [key]: current + 1 });
    });
  }

  // ─── Notificación visual ──────────────────────────────────────────────────
  let notificationEl = null;
  let hideTimer = null;
  let styleInjected = false;

  function injectStyles() {
    if (styleInjected) return;
    styleInjected = true;

    const style = document.createElement('style');
    style.textContent = `
      @keyframes ar-slide-in {
        from { opacity: 0; transform: translateX(20px); }
        to   { opacity: 1; transform: translateX(0); }
      }
      #__anti-raid-notification__ {
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 2147483647;
        background: #18181b;
        border: 2px solid #e10600;
        border-radius: 10px;
        color: #efeff1;
        font-family: Inter, Roobert, "Helvetica Neue", Helvetica, Arial, sans-serif;
        font-size: 13px;
        line-height: 1.5;
        max-width: 320px;
        padding: 14px 16px;
        box-shadow: 0 8px 24px rgba(0,0,0,.5);
        animation: ar-slide-in 0.3s ease;
      }
      #__anti-raid-notification__ .ar-header {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 8px;
      }
      #__anti-raid-notification__ .ar-icon { font-size: 18px; }
      #__anti-raid-notification__ .ar-title {
        font-weight: 700;
        font-size: 14px;
        color: #e10600;
        flex: 1;
      }
      #__anti-raid-notification__ .ar-close {
        background: none;
        border: none;
        color: #adadb8;
        cursor: pointer;
        font-size: 14px;
        padding: 0;
        line-height: 1;
      }
      #__anti-raid-notification__ .ar-close:hover { color: #efeff1; }
      #__anti-raid-notification__ .ar-body { margin-bottom: 6px; }
      #__anti-raid-notification__ .ar-footer { font-size: 11px; color: #adadb8; }
    `;
    document.head.appendChild(style);
  }

  function makeEl(tag, props = {}, children = []) {
    const el = document.createElement(tag);
    Object.entries(props).forEach(([k, v]) => {
      if (k === 'className') el.className = v;
      else if (k === 'textContent') el.textContent = v;
      else el.setAttribute(k, v);
    });
    children.forEach((c) => el.appendChild(c));
    return el;
  }

  function showRaidNotification(raider, viewers) {
    removeNotification();
    injectStyles();

    const suffix = String(viewers) === '1' ? '' : 'es';

    const closeBtn = makeEl('button', { class: 'ar-close', 'aria-label': 'Cerrar', textContent: '✕' });

    const header = makeEl('div', { class: 'ar-header' }, [
      makeEl('span', { class: 'ar-icon', textContent: '🛡️' }),
      makeEl('span', { class: 'ar-title', textContent: 'Raid bloqueada' }),
      closeBtn,
    ]);

    const raiderStrong = makeEl('strong', { textContent: raider });
    const viewersStrong = makeEl('strong', { textContent: String(viewers) });
    const body = makeEl('div', { class: 'ar-body' });
    body.appendChild(raiderStrong);
    body.appendChild(document.createTextNode(' ha intentado hacer una raid con '));
    body.appendChild(viewersStrong);
    body.appendChild(document.createTextNode(` espectador${suffix}.`));

    const footer = makeEl('div', { class: 'ar-footer', textContent: 'La redirección automática ha sido bloqueada.' });

    const el = makeEl('div', { id: '__anti-raid-notification__', role: 'alert' }, [header, body, footer]);

    document.body.appendChild(el);
    notificationEl = el;

    closeBtn.addEventListener('click', removeNotification);
    hideTimer = setTimeout(removeNotification, 12000);
  }

  function removeNotification() {
    clearTimeout(hideTimer);
    if (notificationEl) {
      notificationEl.remove();
      notificationEl = null;
    }
  }

  function escapeHTML(str) {
    return String(str).replace(/[&<>"']/g, (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])
    );
  }

  console.log('[Anti-Raid] Content script activo en:', window.location.href);
})();
