# DM-Twitch Raid Blocker

Extensión de Firefox que evita que Twitch te cambie de canal automáticamente cuando el streamer que estás viendo lanza una raid. Sin autozapping ni cambios bruscos de volumen.

Publicada en [Firefox Add-ons](https://addons.mozilla.org/addon/dm-twitch-raid-blocker/).

## Estructura

| Ruta | Función |
|---|---|
| `manifest.json` | Configuración y permisos (Manifest V2, Firefox 140 o superior) |
| `content/content.js` | Abandona la raid desde el banner, vuelve atrás si Twitch cambia de canal, muestra el aviso y guarda los contadores |
| `popup/` | Interruptor y contadores |
| `icons/` | Iconos |

## Probar en local

1. Abre `about:debugging#/runtime/this-firefox`.
2. Pulsa «Cargar complemento temporal» y elige `manifest.json`.

## Empaquetar

En Windows, haz doble clic en `crear-zip.cmd`. Crea `dm-twitch-raid-blocker-<versión>.zip` en esta misma carpeta, con la versión de `manifest.json`, listo para subirlo a Firefox Add-ons. No hace falta instalar nada.

Con Node:

```
npx web-ext build --ignore-files README.md "crear-zip.*"
```

## Licencia

GPL-3.0. Daniel Manjabacas, [DM Soluciones Informáticas](https://dmsolucionesinformaticas.es).
