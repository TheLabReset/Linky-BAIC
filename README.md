# Linky BAIC

Herramienta para armar los links etiquetados (UTM) de la pauta de BAIC en Meta y TikTok. La persona elige o escribe los campos, el link se arma en vivo, se copia con un clic y queda en un historial descargable.

Hecha por The Lab (Reset) sobre el sistema visual SiReset 3.0, con el rojo de la marca (`#B00020`, el de baic.pe). La nomenclatura la aprobó el cliente el 30 de setiembre de 2026 y no cambió desde entonces.

---

## Uso local

Es un sitio estático: HTML, CSS y JavaScript sin paso de build.

```bash
npm install
npx playwright install chromium   # solo la primera vez, para las pruebas
npm run dev                       # http://localhost:4173
npm test                          # aceptación, links de referencia y accesibilidad AA
```

`npm run dev` levanta el sitio con las mismas cabeceras de seguridad que Netlify. Abrir `public/index.html` con doble clic también funciona, pero sin esas cabeceras.

## Estructura

```
linky-baic/
├── public/                      ← lo que se publica
│   ├── index.html
│   ├── favicon.svg
│   ├── assets/
│   │   ├── css/fonts.css        ← @font-face de las fuentes locales
│   │   ├── css/linky.css        ← base común: tokens SiReset 3.0 y componentes
│   │   ├── css/marca.css        ← el color de BAIC, lo único visual propio
│   │   ├── fonts/               ← Bebas Neue y Montserrat, subconjunto latino
│   │   └── js/
│   │       ├── catalogo.js      ← valores de fábrica: concesionarios, modelos, etc.
│   │       ├── utm.js           ← las reglas de las UTM: limpieza y armado del link
│   │       ├── tema.js          ← base común: claro u oscuro antes de pintar
│   │       ├── nucleo.js        ← base común: almacenamiento, utilidades, descargas
│   │       ├── componentes.js   ← base común: campos, panel del link, historial, listas
│   │       └── app.js           ← formulario, reglas entre campos y arranque
│   └── vendor/xlsx.full.min.js  ← SheetJS, se carga solo al descargar Excel
├── tests/
│   ├── linky.spec.js            ← pruebas de aceptación (Playwright)
│   ├── referencia.spec.js       ← los links aprobados no cambian (referencia/links.json)
│   ├── accesibilidad.spec.js    ← WCAG 2.2 AA en cada estado, oscuro y claro
│   ├── visual.mjs               ← base común: axe, medidas y bordes
│   └── server.mjs               ← servidor local con las cabeceras de netlify.toml
├── docs/
│   ├── nomenclatura.md          ← la regla de las UTM y los catálogos
│   └── decisiones.md            ← qué se decidió, quién y por qué
├── .github/                     ← CI (pruebas en cada push y PR) y Dependabot
├── scripts/verificar-despliegue.sh ← cabeceras, caché y pruebas contra una URL publicada
├── netlify.toml                 ← publicación, cabeceras de seguridad y caché
├── HANDOFF.md                   ← plan de despliegue para Claude Code
└── CHANGELOG.md
```

Los archivos de `js/` son scripts clásicos que se cargan en orden con `defer` y comparten el ámbito global. No hay módulos ni dependencias en tiempo de ejecución, salvo SheetJS al exportar a Excel.

## La base común de los tres Linky

`linky.css`, `tema.js`, `nucleo.js`, `componentes.js` y los demás archivos de `scripts/nucleo.mjs` son iguales, byte por byte, en Linky BAIC, Linky Sifrah y Linky San Fernando. Lo propio de cada marca vive en `marca.css`, `catalogo.js`, `utm.js`, `app.js` e `index.html`.

Si hay que cambiar la base: cámbiala, corre `node scripts/nucleo.mjs --sellar`, copia esos archivos y `nucleo.sha256` a los otros dos repos, y corre las pruebas de los tres. Una prueba falla si la base cambió sin sellarse.

## Cambiar un catálogo

Los valores de fábrica viven en `public/assets/js/catalogo.js`, dentro de `getDefaultConfig()`.

1. Agrega, cambia o quita el valor.
2. **Sube `CONFIG_VERSION` en uno.** Sin eso, quien ya abrió la herramienta nunca ve el cambio, porque su configuración vive en su navegador.
3. Corre `npm test`.

La migración agrega los valores de fábrica nuevos y conserva lo que cada persona agregó por su cuenta. No borra valores que se quitaron de fábrica: si hay que retirar uno, ocúltalo (`hidden: true`) en vez de borrarlo.

**Ojo: la migración tampoco actualiza un valor que ya existe.** Solo agrega los `id` que faltan (`loadConfig` en `catalogo.js`). Si cambias la URL, la etiqueta o el valor UTM de un `id` que ya existe, quien ya abrió la herramienta sigue viendo el valor viejo aunque subas `CONFIG_VERSION`. Hoy no hay forma de empujar ese cambio sin tocar la migración. Es un cambio de producto, así que se consulta antes.

## Dónde se guardan los datos

Todo queda en el `localStorage` del navegador de cada persona: la configuración (`linky_baic_config`), el historial (`linky_baic_history`), las preferencias (`linky_baic_prefs`) y el tema (`linky_baic_theme`). No hay servidor ni base de datos.

Dos consecuencias que hay que saber:

- El historial es por navegador y por dirección web. Lo generado en el archivo de prueba no aparece en el sitio publicado, y si alguien borra los datos de su navegador, pierde su historial. La mitigación es descargar el CSV o el Excel seguido.
- Lo que una persona agrega con «Agregar» solo existe en su navegador.

## Despliegue

Ver [HANDOFF.md](HANDOFF.md). En corto: Netlify, carpeta de publicación `public`, sin comando de build. Primero un borrador (`netlify deploy --dir=public`), después `scripts/verificar-despliegue.sh <url del borrador>`, y recién ahí producción. `npm run deploy` publica directo en producción y se salta el borrador.

**Publicado:** https://linky-baic.netlify.app (sitio `linky-baic`). Netlify publica solo en cada push a `main`. Si el badge «Powered by Netlify» está activo, apágalo: su script choca con la política de seguridad (ver HANDOFF, paso 3).

## Créditos

- Fuentes Bebas Neue y Montserrat, licencia SIL Open Font License 1.1.
- SheetJS Community Edition 0.20.3 (descargada de `cdn.sheetjs.com`), licencia Apache 2.0 (`public/vendor/LICENSE-sheetjs.txt`).
