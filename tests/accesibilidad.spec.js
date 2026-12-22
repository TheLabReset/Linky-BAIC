// WCAG 2.2 AA en cada estado de la pantalla, en oscuro y claro. Una prueba por tramo para que corran a la vez.
import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { ANCHOS, axe, bordes, expect, medidas } from './visual.mjs';
const historial = readFileSync(new URL('./referencia/historial.json', import.meta.url), 'utf8');
const tecla = (page, k = 'Escape') => page.keyboard.press(k);
const TRAMOS = {
  async anchos(page, ver) { const b = await bordes(page); expect(b).toEqual([]); for (const w of ANCHOS) { await page.setViewportSize({ width: w, height: 900 }); await ver(w); } await page.locator('.gen:visible').click(); await ver('faltan campos'); },
  async estados(page, ver) {
    await page.locator('[data-act=base]').first().click(); await ver('lleno'); for (const w of [820, 390, 320]) { await page.setViewportSize({ width: w, height: 900 }); await ver(`lleno ${w}`); } await page.setViewportSize({ width: 1440, height: 1000 });
    await page.fill('#cbUrl-i', 'baic pe'); await tecla(page); await ver('página inválida');
    await page.click('#cbConc-i'); await ver('campo abierto'); await tecla(page);
    await page.click('#ddObj-b'); await ver('desplegable abierto'); await tecla(page);
  },
  async dialogos(page, ver) {
    await page.locator('[data-act=base]').first().click(); await page.locator('#btnGen').click(); await ver('repetido'); await tecla(page);
    await page.click('#btnVaciar'); await ver('confirmar'); await tecla(page);
    for (const w of [1440, 320]) { await page.setViewportSize({ width: w, height: 800 }); await page.click('#btnAyuda'); await ver(`ayuda ${w}`); await tecla(page); }
  },
  async listas(page, ver) { await page.click('#btnListas'); for (const w of [1440, 390, 320]) { await page.setViewportSize({ width: w, height: 800 }); for (const k of await page.locator('#segListas input').evaluateAll(e => e.map(x => x.value))) { await page.check(`#segListas input[value=${k}]`, { force: true }); await ver(`${k} ${w}`); } } },
};
for (const tema of ['dark', 'light']) for (const [n, recorrer] of Object.entries(TRAMOS)) test(`AA ${tema}: ${n}`, async ({ page }) => {
  test.setTimeout(120_000); // muchas corridas de axe seguidas: en una máquina cargada 30 s no alcanzan
  await page.addInitScript(([h, t]) => { localStorage.setItem('linky_baic_history', h); localStorage.setItem('linky_baic_theme', JSON.stringify(t)); }, [historial, tema]);
  await page.route('https://**', r => r.fulfill({ status: 200, body: 'ok' })); await page.goto('/'); await page.waitForFunction(() => window.linky);
  const mal = {}; await recorrer(page, async q => { const m = [...await axe(page), ...await medidas(page)]; if (m.length) mal[q] = m; });
  expect(mal).toEqual({});
});
