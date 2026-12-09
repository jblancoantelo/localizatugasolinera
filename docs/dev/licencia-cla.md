# Licencia, copyright y CLA

## Licencia

**Licencia:** `AGPL-3.0-only` (ver `LICENSE`). El `package.json` debe seguir
diciendo `"license": "AGPL-3.0-only"`; si vuelve a `ISC` o similar, GitHub y
`npm` muestran la licencia equivocada.

## Cabecera obligatoria

En todo fichero fuente nuevo (JS, CSS, HTML, SW, scripts, tests):

```js
// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Localiza tu Gasolinera
```

En CSS va como `/* … */` y en HTML como `<!-- … -->` **después** del
`<!DOCTYPE html>` (un comentario antes del doctype activa el modo quirks).

## Contribuciones externas (CLA)

Cualquiera que mande código debe firmar el `docs/legal/CLA.md` añadiendo su login
a `docs/legal/CLA-firmas.json`. Sin eso no se puede fusionar: el CLA es lo que
permite relicenciar el proyecto (doble licencia / venta). No aceptar PRs de fuera
sin firma.

**Comprobar firmas:** `npm run check-cla -- --list` o
`node scripts/check-cla.mjs <login>` (sale con 1 si no ha firmado).

**El workflow `cla.yml` usa `pull_request_target`**: no se le puede añadir un
`actions/checkout` del código de la PR, porque ejecutaría código de un fork con
el token de escritura. Solo se descarga el JSON de firmas con `gh api`.

## Cambiar de licencia

**No cambiar de licencia** ni el titular del copyright sin actualizar a la vez
`LICENSE`, `NOTICE`, `README.md`, `docs/legal/` y las cabeceras SPDX.
