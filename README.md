# JolafGD Mods

- `loader/modloader.js` → se mete dentro del juego (botón MOD + cargador).
- `store/` → se sube a alwaysdata (API `api/mods.php` + carpeta `mods/`).

## Añadir un mod
Crea `store/mods/<id>/mod.json` y `store/mods/<id>/main.js` (el `id` = nombre de la carpeta), haz commit y push.

## Integrar en el juego (en el código fuente SIN cifrar)
1. En `index.html`, antes del script del juego:
   `<script>window.JOLAF_STORE_URL='https://TU-CUENTA.alwaysdata.net'</script>`
   `<script src="modloader.js"></script>`
2. Expón el juego: `window.game = game;`
3. Lanza eventos donde quieras: `Mods.emit('level:start', nivel)`.
