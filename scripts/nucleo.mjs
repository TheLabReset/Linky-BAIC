// La base común de los tres Linky (San Fernando, Sifrah y BAIC) es la misma, byte por byte.
//   node scripts/nucleo.mjs            compara con nucleo.sha256 (también corre en las pruebas)
//   node scripts/nucleo.mjs --sellar   reescribe nucleo.sha256 después de cambiar la base A PROPÓSITO
// Si cambias la base, copia estos archivos y nucleo.sha256 a los otros dos repos y corre sus pruebas.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const raiz = new URL('../', import.meta.url);
const ARCHIVOS = ['public/assets/css/linky.css', 'public/assets/css/fonts.css', 'public/assets/js/tema.js', 'public/assets/js/nucleo.js', 'public/assets/js/componentes.js', 'public/vendor/xlsx.full.min.js', 'tests/server.mjs', 'tests/visual.mjs', 'scripts/nucleo.mjs'];
export const calcular = () => ARCHIVOS.map(a => `${createHash('sha256').update(readFileSync(new URL(a, raiz))).digest('hex')}  ${a}`).join('\n') + '\n';
export const sellado = () => readFileSync(new URL('nucleo.sha256', raiz), 'utf8');
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--sellar')) { writeFileSync(new URL('nucleo.sha256', raiz), calcular()); console.log('nucleo.sha256 actualizado'); }
  else if (calcular() === sellado()) console.log('La base común está intacta');
  else { console.error('La base común cambió. Si fue a propósito: node scripts/nucleo.mjs --sellar, y cópiala a los otros repos.'); process.exit(1); }
}
