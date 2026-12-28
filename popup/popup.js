'use strict';

const toggle = document.getElementById('toggle');
const statusDot = document.getElementById('status-dot');
const statusText = document.getElementById('status-text');
const raidsBlockedEl = document.getElementById('raids-blocked');
const redirectsBlockedEl = document.getElementById('redirects-blocked');
const resetBtn = document.getElementById('reset-btn');

// ─── Inicializar estado desde storage ────────────────────────────────────────
browser.storage.local
  .get(['enabled', 'raidsBlocked', 'redirectsBlocked'])
  .then(({ enabled = true, raidsBlocked = 0, redirectsBlocked = 0 }) => {
    setToggleState(enabled);
    raidsBlockedEl.textContent = raidsBlocked;
    redirectsBlockedEl.textContent = redirectsBlocked;
  });

// ─── Toggle de activación ─────────────────────────────────────────────────────
toggle.addEventListener('change', () => {
  const enabled = toggle.checked;
  browser.storage.local.set({ enabled });
  setToggleState(enabled);
});

function setToggleState(enabled) {
  toggle.checked = enabled;
  if (enabled) {
    statusDot.classList.remove('off');
    statusText.textContent = 'Protección activada';
  } else {
    statusDot.classList.add('off');
    statusText.textContent = 'Protección desactivada';
  }
}

// ─── Resetear contadores ──────────────────────────────────────────────────────
resetBtn.addEventListener('click', () => {
  browser.storage.local.set({ raidsBlocked: 0, redirectsBlocked: 0 });
  raidsBlockedEl.textContent = '0';
  redirectsBlockedEl.textContent = '0';

  resetBtn.textContent = '¡Reseteado!';
  setTimeout(() => {
    resetBtn.textContent = 'Resetear contadores';
  }, 1500);
});

// ─── Escuchar actualizaciones en tiempo real desde storage ────────────────────
browser.storage.onChanged.addListener((changes) => {
  if ('raidsBlocked' in changes) {
    raidsBlockedEl.textContent = changes.raidsBlocked.newValue;
  }
  if ('redirectsBlocked' in changes) {
    redirectsBlockedEl.textContent = changes.redirectsBlocked.newValue;
  }
});
