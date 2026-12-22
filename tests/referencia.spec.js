// Los links aprobados por el cliente no cambian ni una letra. Ver referencia/generar.mjs.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { calcular, sellado } from '../scripts/nucleo.mjs';
const leer = n => JSON.parse(readFileSync(new URL(`./referencia/${n}.json`, import.meta.url), 'utf8'));
const casos = leer('links');
const abrir = async (page, antes = {}) => {
  await page.clock.setFixedTime('2026-09-15T10:00:00-05:00');
  await page.route('https://**', r => r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, body: 'ok' }));
  await page.addInitScript(o => { for (const [k, v] of Object.entries(o)) if (localStorage.getItem(k) === null) localStorage.setItem(k, v); }, antes);
  await page.goto('/'); await page.waitForFunction(() => window.linky);
};

test('base común intacta', () => { expect(calcular()).toBe(sellado()); });

test(`regla: ${casos.length} links iguales a los aprobados`, async ({ page }) => {
  await abrir(page);
  const mal = await page.evaluate(cs => cs.filter(({ entrada: f, link }) => { const { utm } = armar({ ...f, msg: sanitizeValue(f.motivo) || 'gen' }); return final(parseURL(f.url).url, utm) !== link; }), casos);
  expect(mal).toEqual([]);
});

test('pantalla: los mismos links llenando el formulario', async ({ page }) => {
  await abrir(page);
  const mal = await page.evaluate(cs => { const M = [], F = linky.F; for (const { entrada: f, link } of cs) {
    if (f.obj === 'reproducciones' && f.fmt !== 'ppv') continue; // la pantalla no deja esa combinación, igual que antes
    const usa = (n, v) => { const r = document.querySelector(`input[name=${n}][value=${v}]`); r.click(); };
    usa('plat', f.plat); F.obj.pick(f.obj); F.mes.pick(String(f.mes).padStart(2, '0')); F.anio.pick(String(f.anio)); F.conc.set(f.conc); F.mod.set(f.modelo); usa('fmt', f.fmt); F.pub.set(f.pub);
    for (const [c, v] of [[F.mot, f.motivo], [F.url, f.url]]) { c.inp.value = v; c.inp.dispatchEvent(new Event('input')); c.close(); }
    const ver = document.querySelector('#fVer'); ver.value = f.ver; ver.dispatchEvent(new Event('input', { bubbles: true }));
    const sale = document.querySelector('#url').textContent; if (sale !== link) M.push({ f, sale, link });
  } return M; }, casos);
  expect(mal).toEqual([]);
});

// «p. m.» lleva un espacio normal o uno de no separación según la versión de Chrome; en la original también. Solo eso se iguala.
const hora = o => JSON.parse(JSON.stringify(o).replace(/([ap]\.)[\u00a0\u202f ](?=m\.)/g, '$1 '));
test('historial de la versión anterior: se ve entero y las descargas salen iguales', async ({ page }) => {
  const ant = leer('descargas'); await abrir(page, { linky_baic_history: JSON.stringify(leer('historial')) });
  await expect(page.locator('#hBody .fl')).toHaveCount(3);
  const baja = async id => { const [d] = await Promise.all([page.waitForEvent('download'), page.click(id)]); return { nombre: d.suggestedFilename(), buf: Buffer.concat(await (await d.createReadStream()).toArray()) }; };
  const csv = await baja('#btnCsv'); expect(hora({ nombre: csv.nombre, texto: csv.buf.toString('utf8') })).toEqual(hora(ant.csv));
  const x = await baja('#btnXlsx');
  expect(hora({ nombre: x.nombre, ...await page.evaluate(b => { const w = XLSX.read(b, { type: 'base64' }); return { hoja: w.SheetNames, filas: XLSX.utils.sheet_to_json(w.Sheets[w.SheetNames[0]], { header: 1 }) }; }, x.buf.toString('base64')) })).toEqual(hora(ant.xlsx));
});
