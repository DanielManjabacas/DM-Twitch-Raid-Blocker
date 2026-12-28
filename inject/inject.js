/**
 * inject.js — se ejecuta en el contexto de la página (no del content script).
 * Necesitamos este archivo separado para poder interceptar el WebSocket de
 * Twitch y la API de navegación antes de que la página los use.
 */
(function () {
  'use strict';

  // ─── Estado ────────────────────────────────────────────────────────────────
  let blockEnabled = true;
  let raidPending = false;
  let raidBlockTimer = null;

  // Recibir configuración desde el content script
  window.addEventListener('message', (event) => {
    if (event.source !== window) return;
    if (event.data?.type === 'ANTI_RAID_SET_STATE') {
      blockEnabled = event.data.enabled;
    }
  });

  // ─── Interceptar WebSocket (chat de Twitch via IRC) ────────────────────────
  const OriginalWebSocket = window.WebSocket;

  function PatchedWebSocket(url, protocols) {
    const ws = protocols
      ? new OriginalWebSocket(url, protocols)
      : new OriginalWebSocket(url);

    if (typeof url === 'string' && url.includes('irc-ws.chat.twitch.tv')) {
      ws.addEventListener('message', (event) => {
        if (!blockEnabled) return;
        handleIRCMessage(event.data);
      });
    }

    return ws;
  }

  // Copiar propiedades estáticas y prototipo
  PatchedWebSocket.prototype = OriginalWebSocket.prototype;
  PatchedWebSocket.CONNECTING = OriginalWebSocket.CONNECTING;
  PatchedWebSocket.OPEN = OriginalWebSocket.OPEN;
  PatchedWebSocket.CLOSING = OriginalWebSocket.CLOSING;
  PatchedWebSocket.CLOSED = OriginalWebSocket.CLOSED;

  try {
    window.WebSocket = PatchedWebSocket;
  } catch (e) {
    // En algunos contextos no se puede sobreescribir; silenciar el error
  }

  // ─── Parsear mensajes IRC de Twitch ────────────────────────────────────────
  function handleIRCMessage(raw) {
    // Los mensajes USERNOTICE con msg-id=raid indican una raid entrante
    if (!raw.includes('USERNOTICE') || !raw.includes('msg-id=raid')) return;

    const tags = parseIRCTags(raw);
    const raider = tags['msg-param-login'] || tags['display-name'] || 'desconocido';
    const viewers = tags['msg-param-viewerCount'] || '?';
    const raiderDisplay = tags['msg-param-displayName'] || raider;

    console.log(`[Anti-Raid] Raid detectada de ${raiderDisplay} (${viewers} espectadores)`);

    activateRaidBlock(raiderDisplay, viewers);
  }

  function parseIRCTags(raw) {
    const tags = {};
    const tagSection = raw.startsWith('@') ? raw.slice(1, raw.indexOf(' ')) : '';
    if (!tagSection) return tags;

    tagSection.split(';').forEach((pair) => {
      const idx = pair.indexOf('=');
      if (idx === -1) return;
      const key = pair.slice(0, idx);
      const value = pair.slice(idx + 1);
      tags[key] = decodeURIComponent(value.replace(/\\s/g, ' ').replace(/\\:/g, ':'));
    });

    return tags;
  }

  // ─── Activar bloqueo durante ventana de tiempo ─────────────────────────────
  function activateRaidBlock(raider, viewers) {
    raidPending = true;

    // Notificar al content script para mostrar la UI
    window.postMessage(
      { type: 'ANTI_RAID_DETECTED', raider, viewers },
      '*'
    );

    // El bloqueo es activo durante 30 segundos tras detectar la raid
    clearTimeout(raidBlockTimer);
    raidBlockTimer = setTimeout(() => {
      raidPending = false;
    }, 30000);
  }

  // ─── Interceptar la History API para bloquear la redirección ──────────────
  const originalPushState = history.pushState.bind(history);
  const originalReplaceState = history.replaceState.bind(history);

  function isRaidRedirect(url) {
    if (!url) return false;
    try {
      // Twitch redirige a /nombrecanal cuando llega una raid
      const parsed = new URL(url, window.location.href);
      if (parsed.host !== window.location.host) return false;
      // Es un cambio de ruta a otro canal (path como /nombrecanal)
      return parsed.pathname !== window.location.pathname &&
             /^\/[a-zA-Z0-9_]+\/?$/.test(parsed.pathname);
    } catch {
      return false;
    }
  }

  history.pushState = function (state, title, url) {
    if (blockEnabled && raidPending && isRaidRedirect(url)) {
      console.log(`[Anti-Raid] Redirección bloqueada → ${url}`);
      window.postMessage({ type: 'ANTI_RAID_REDIRECT_BLOCKED', url }, '*');
      return; // No navegar
    }
    return originalPushState(state, title, url);
  };

  history.replaceState = function (state, title, url) {
    if (blockEnabled && raidPending && isRaidRedirect(url)) {
      console.log(`[Anti-Raid] replaceState bloqueado → ${url}`);
      return;
    }
    return originalReplaceState(state, title, url);
  };

  // ─── Interceptar location.assign / location.replace ───────────────────────
  // Twitch a veces usa location directamente
  const locationDescriptor = Object.getOwnPropertyDescriptor(window, 'location');
  if (!locationDescriptor || locationDescriptor.configurable) {
    try {
      const originalAssign = location.assign.bind(location);
      const originalReplace = location.replace.bind(location);

      Location.prototype.assign = function (url) {
        if (blockEnabled && raidPending && isRaidRedirect(url)) {
          console.log(`[Anti-Raid] location.assign bloqueado → ${url}`);
          window.postMessage({ type: 'ANTI_RAID_REDIRECT_BLOCKED', url }, '*');
          return;
        }
        return originalAssign(url);
      };

      Location.prototype.replace = function (url) {
        if (blockEnabled && raidPending && isRaidRedirect(url)) {
          console.log(`[Anti-Raid] location.replace bloqueado → ${url}`);
          return;
        }
        return originalReplace(url);
      };
    } catch (e) {
      // Silenciar; algunos navegadores no permiten parchear Location.prototype
    }
  }

  console.log('[Anti-Raid] Script de inyección activo');
})();
