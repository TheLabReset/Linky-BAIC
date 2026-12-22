// Congela los links de la versión aprobada por el cliente (commit fa4d50a, 30/09/2026).
// Para regenerarlo: git worktree add /tmp/baic-original fa4d50a && (cd /tmp/baic-original && PORT=4300 node tests/server.mjs)
//   y luego: node tests/referencia/generar.mjs http://localhost:4300
// No se regenera desde la versión nueva: dejaría de ser una referencia.
import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';
const url = process.argv[2] || 'http://localhost:4300';
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const p = await b.newPage(); await p.clock.setFixedTime('2026-09-15T10:00:00-05:00'); await p.goto(url); await p.waitForFunction(() => window.linky);
const casos = await p.evaluate(() => {
  const c = getDefaultConfig().catalogs, R = []; let n = 0; const cic = (xs, i) => xs[i % xs.length];
  const urls = ['https://baic.pe/modelos/x55', 'baic.pe/modelos/x55?ref=x&utm_source=viejo#cotizar', 'https://baic.pe', 'https://baic.pe/a?b=1&utm_term=z', 'https://otro.com/ruta/#ancla', 'https://baic.pe/ñandú?q=día uno'.replace(' ', '%20')];
  const motivos = ['', 'Bono', 'Día de la Madre', '  __doble--guion  ', 'ÑOÑO & Cía.', 'cyber_wow', 'a+b/c.d', '🚗 lanzamiento – “2026”'];
  const mete = f => { f = { ...f, msg: sanitizeValue(f.motivo) || 'gen' }; const { utm } = armar(f); const u = parseURL(f.url); R.push({ entrada: f, utm, link: utm && u.ok ? final(u.url, utm) : null }); n++; };
  for (const plat of PLATAFORMAS) for (const conc of c.concesionarios) for (const obj of OBJETIVOS) for (const fmt of FORMATOS)
    mete({ plat: plat.id, conc: conc.id, obj: obj.id, fmt: fmt.id, modelo: cic(c.modelos, n).id, pub: cic(c.publicos, n).id, anio: cic([2025, 2026, 2027, 2028], n), mes: n % 12 + 1, ver: cic(['', '1', '2', '3', '99', '0'], n), motivo: cic(motivos, n), url: cic(urls, n) });
  for (const m of c.modelos) for (const pub of c.publicos) mete({ plat: 'meta', conc: 'satelital', obj: 'leads', fmt: 'ppa', modelo: m.id, pub: pub.id, anio: 2026, mes: 9, ver: '', motivo: '', url: m.url });
  return R;
});
writeFileSync(new URL('./links.json', import.meta.url), '[\n' + casos.map(x => JSON.stringify(x)).join(',\n') + '\n]\n');
// Historial, configuración y descargas tal como los guardaba la versión aprobada.
await p.route('https://baic.pe/**', r => r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, body: 'ok' }));
await p.evaluate(async () => { for (const [conc, modelo, msg, obj, fmt, pub, ver] of [['satelital', 'x55', 'bono', 'leads', 'ppa', 'int_bbdd', ''], ['aion_zual_satelital', 'bj40_pro', 'gen', 'trafico', 'car', 'lal', '2'], ['nacional', 'gama', 'dia_de_la_madre', 'reproducciones', 'ppv', 'int', '']]) {
  const f = { plat: 'meta', anio: 2026, mes: 9, conc, modelo, obj, fmt, pub, msg, ver, url: byId('modelos', modelo).url }; const { p, utm } = armar(f); const ur = parseURL(f.url); await guardar({ f, p, utm, ur, fin: final(ur.url, utm), falta: [], ok: true }); } });
await p.waitForTimeout(500);
const baja = async id => { const [d] = await Promise.all([p.waitForEvent('download'), p.click(id)]); return { nombre: d.suggestedFilename(), buf: Buffer.concat(await (await d.createReadStream()).toArray()) }; };
const csv = await baja('#btnCsv'), xl = await baja('#btnXlsx');
const filas = await p.evaluate(b64 => { const wb = XLSX.read(b64, { type: 'base64' }); return { hoja: wb.SheetNames, filas: XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1 }) }; }, xl.buf.toString('base64'));
writeFileSync(new URL('./descargas.json', import.meta.url), JSON.stringify({ csv: { nombre: csv.nombre, texto: csv.buf.toString('utf8') }, xlsx: { nombre: xl.nombre, ...filas } }, null, 1));
writeFileSync(new URL('./historial.json', import.meta.url), await p.evaluate(() => JSON.stringify(JSON.parse(localStorage.linky_baic_history), null, 1)));
console.log(casos.length, 'casos; nulos:', casos.filter(x => !x.link).length); await b.close();
