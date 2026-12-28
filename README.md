# DM-Twitch Raid Blocker

Extensión de Firefox que evita que Twitch te cambie de canal automáticamente cuando el streamer que estás viendo lanza una raid. Sin autozapping ni cambios bruscos de volumen.

Publicada en [Firefox Add-ons](https://addons.mozilla.org/addon/dm-twitch-raid-blocker/).

## Estructura

| Ruta | Función |
|---|---|
| `manifest.json` | Configuración y permisos (Manifest V2, Firefox 140 o superior) |
| `content/content.js` | Inyecta `inject.js`, muestra el aviso y guarda los contadores |
| `inject/inject.js` | Corre en la página: detecta la raid y bloquea la navegación |
| `popup/` | Interruptor y contadores |
| `icons/` | Iconos |

## Probar en local

1. Abre `about:debugging#/runtime/this-firefox`.
2. Pulsa «Cargar complemento temporal» y elige `manifest.json`.

## Empaquetar

```
npx web-ext build
```

## Licencia

GPL-3.0. Daniel Manjabacas, [DM Soluciones Informáticas](https://dmsolucionesinformaticas.es).
