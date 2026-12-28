/**
 * content.js — evita que una raid te saque del canal que estás viendo.
 *
 * 1. Cuando el canal lanza una raid, Twitch muestra un banner en el chat.
 *    Se pulsa su botón de abandonar.
 * 2. Si aun así Twitch cambia de canal (por ejemplo, con el chat cerrado),
 *    se vuelve al canal anterior.
 */
(function () {
  'use strict';

  const BANNER = '[data-test-selector="raid-banner"]';
  // Botones que solo ve quien lanza la raid: no se tocan nunca
  const OWNER_BUTTONS = ['raid-cancel-button', 'raid-now-button'];
  // Tras abandonar, el mismo botón puede pasar a servir para unirse
  const JOIN_LABEL = /^(join|unirse|unirme|únete)\b/i;
  const MAX_ATTEMPTS = 3;
  const CONFIRM_MS = 1500;
  const RETURN_COOLDOWN_MS = 30000;

  let enabled = false; // hasta leer la configuración no se actúa
  let checkTimer = null;

  // ─── Estado de la raid en curso ───────────────────────────────────────────
  let leaveLabel = null; // texto del botón de abandonar en el idioma del usuario
  let attempts = 0;
  let confirmTimer = null;
  let userDecided = false; // el usuario ha pulsado algo en el banner: manda él

  let lastUrl = window.location.href;
  let lastReturn = -Infinity;

  function resetRaid() {
    clearTimeout(confirmTimer);
    confirmTimer = null;
    attempts = 0;
    userDecided = false;
  }

  // ─── Vigilancia ───────────────────────────────────────────────────────────
  // setTimeout y no requestAnimationFrame: rAF se detiene en segundo plano
  function scheduleCheck() {
    if (checkTimer === null) checkTimer = setTimeout(check, 200);
  }

  function check() {
    clearTimeout(checkTimer);
    checkTimer = null;

    checkNavigation();

    const banner = document.querySelector(BANNER);
    if (!banner) {
      if (confirmTimer === null) resetRaid();
      return;
    }
    if (enabled && !userDecided && confirmTimer === null) leaveRaid(banner);
  }

  // ─── 1. Abandonar la raid ─────────────────────────────────────────────────
  function findLeaveButton(banner) {
    const buttons = [...banner.querySelectorAll('button')];
    const isOwner = buttons.some((b) => OWNER_BUTTONS.includes(b.getAttribute('data-test-selector')));
    if (isOwner) return null;

    // Los botones de solo icono (cerrar) no tienen texto
    const withText = buttons.filter((b) => !b.disabled && labelOf(b));
    const button = withText.find((b) => b.className.includes('ScCoreButton')) || withText[0];
    if (!button) return null;

    const label = labelOf(button);
    if (JOIN_LABEL.test(label) || (leaveLabel && label !== leaveLabel)) return null;
    return button;
  }

  function labelOf(button) {
    return button.textContent.replace(/\d+/g, '').trim(); // sin cuenta atrás
  }

  function leaveRaid(banner) {
    if (attempts >= MAX_ATTEMPTS) return;
    const button = findLeaveButton(banner);
    if (!button) return;

    attempts += 1;
    leaveLabel = labelOf(button);
    const { pathname } = window.location;
    button.click();
    confirmTimer = setTimeout(() => confirmLeft(pathname), CONFIRM_MS);
  }

  function confirmLeft(pathname) {
    confirmTimer = null;
    if (window.location.pathname !== pathname) return; // lo trata checkNavigation

    const banner = document.querySelector(BANNER);
    if (banner && findLeaveButton(banner)) {
      if (attempts >= MAX_ATTEMPTS) console.warn('[Anti-Raid] El botón de abandonar no responde');
      scheduleCheck(); // el clic no ha tenido efecto: reintentar
      return;
    }

    console.log('[Anti-Raid] Raid abandonada');
    incrementCounter('raidsBlocked');
    showRaidNotification('El canal ha lanzado una raid. Te quedas donde estabas.');
    scheduleCheck();
  }

  // Los clics de button.click() no son isTrusted; los del usuario sí
  document.addEventListener('click', (event) => {
    if (event.isTrusted && event.target instanceof Element && event.target.closest(BANNER)) {
      userDecided = true;
    }
  }, true);

  // ─── 2. Volver si Twitch ha cambiado de canal ─────────────────────────────
  // Twitch añade ?referrer=raid a la URL de destino
  function checkNavigation() {
    const { href } = window.location;
    if (href === lastUrl) return;

    const previous = new URL(lastUrl);
    const current = new URL(href);
    lastUrl = href;
    if (current.pathname === previous.pathname) return;

    const byRaid = current.searchParams.get('referrer') === 'raid';
    const joinedByUser = userDecided;
    resetRaid();

    if (!enabled || !byRaid || joinedByUser) return;
    if (performance.now() - lastReturn < RETURN_COOLDOWN_MS) return; // evita bucles
    lastReturn = performance.now();

    console.log(`[Anti-Raid] Salto a ${current.pathname}; volviendo a ${previous.pathname}`);
    incrementCounter('redirectsBlocked');
    showRaidNotification('Twitch te ha cambiado de canal por una raid. Volviendo al anterior.');

    history.back();
    setTimeout(() => {
      if (window.location.pathname !== previous.pathname) window.location.assign(previous.href);
    }, 2000);
  }

  // ─── Contador persistente ─────────────────────────────────────────────────
  function incrementCounter(key) {
    browser.storage.local.get(key).then((result) => {
      browser.storage.local.set({ [key]: (result[key] || 0) + 1 });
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

  function showRaidNotification(message) {
    removeNotification();
    injectStyles();

    const closeBtn = makeEl('button', { class: 'ar-close', 'aria-label': 'Cerrar', textContent: '✕' });

    const header = makeEl('div', { class: 'ar-header' }, [
      makeEl('span', { class: 'ar-icon', textContent: '🛡️' }),
      makeEl('span', { class: 'ar-title', textContent: 'Raid bloqueada' }),
      closeBtn,
    ]);

    const body = makeEl('div', { class: 'ar-body', textContent: message });
    const el = makeEl('div', { id: '__anti-raid-notification__', role: 'alert' }, [header, body]);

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

  // ─── Arranque ─────────────────────────────────────────────────────────────
  browser.storage.onChanged.addListener((changes) => {
    if ('enabled' in changes) {
      enabled = changes.enabled.newValue !== false;
      scheduleCheck();
    }
  });

  browser.storage.local.get('enabled').then((result) => {
    enabled = result.enabled !== false; // true por defecto
    scheduleCheck();
  });

  new MutationObserver(scheduleCheck).observe(document, { childList: true, subtree: true });
  setInterval(check, 1000); // cubre los cambios de URL que no tocan el DOM

  console.log('[Anti-Raid] Activo en:', window.location.href);
})();
