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

## Publicar una versión

1. Sube el número de `version` en `manifest.json` y añade sus novedades en `.github/novedades.json`.
2. Une los cambios a `main`.
3. Crea una etiqueta con ese número:

```
git tag v1.1.0
git push origin v1.1.0
```

GitHub valida la extensión y la envía a Mozilla, que la publica cuando la aprueba. También se puede lanzar sin etiqueta desde [Actions](https://github.com/DanielManjabacas/DM-Twitch-Raid-Blocker/actions/workflows/firefox.yml), con «Run workflow» sobre `main`.

Necesita los secretos `AMO_JWT_ISSUER` y `AMO_JWT_SECRET` en el repositorio, con las [claves de la API de Mozilla](https://addons.mozilla.org/developers/addon/api/key/).

## Licencia

GPL-3.0. Daniel Manjabacas, [DM Soluciones Informáticas](https://dmsolucionesinformaticas.es).
