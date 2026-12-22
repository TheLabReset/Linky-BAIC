// Revisión visual y de accesibilidad común a los tres Linky.
import { AxeBuilder } from '@axe-core/playwright';
import { expect } from '@playwright/test';
export const ANCHOS = [1440, 1080, 1079, 768, 390, 320];
/* WCAG 2.2 A y AA con axe, en oscuro y claro. Devuelve lo que falla, legible. */
export async function axe(page) {
  await page.evaluate(() => Promise.all(document.getAnimations().filter(a => a.effect?.getTiming().iterations !== Infinity).map(a => a.finished.catch(() => {}))));
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
  return r.violations.map(v => `${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 3).map(n => `${n.target} ${n.any[0]?.data?.contrastRatio || ''}`).join(' | ')}`);
}
/* Nada se sale de la página ni de su caja, y todo lo que se toca mide 44 px (28 si es un enlace de texto). */
export async function medidas(page) {
  return page.evaluate(() => {
    const mal = [], ve = e => e.checkVisibility({ visibilityProperty: true }) && !e.closest('.sr');
    if (document.documentElement.scrollWidth > innerWidth) mal.push(`se desborda ${document.documentElement.scrollWidth - innerWidth}px`);
    const raiz = document.querySelector('dialog[open]') || document;
    for (const e of raiz.querySelectorAll('button,.inp,.ops span')) if (ve(e)) { const r = e.getBoundingClientRect(), min = e.matches('.link-btn') ? 28 : 44; if (r.height < min - .5) mal.push(`${e.id || e.className || e.textContent} mide ${r.height}`); }
    for (const e of raiz.querySelectorAll('button,.ops span,h1,h2,h3,.lbl,.lnk,dd,.t1,.t2,.tag')) if (ve(e) && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') mal.push(`se corta: ${e.textContent.trim().slice(0, 40)}`);
    for (const e of raiz.querySelectorAll('body *')) if (ve(e) && e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 14) mal.push(`texto de ${getComputedStyle(e).fontSize}: ${e.textContent.trim().slice(0, 30)}`);
    return mal;
  });
}
/* Contraste no textual (1.4.11): el borde de lo elegido y del foco contra su fondo, 3:1. */
export async function bordes(page) {
  return page.evaluate(() => {
    const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const rgb = c => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data]; };
    const lum = c => { const [r, g, b] = rgb(c).map(x => (x /= 255) <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
    const k = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
    const cs = getComputedStyle(document.documentElement), t = n => cs.getPropertyValue(n).trim(), mal = [];
    for (const f of ['--fondo', '--capsula', '--control', '--hundido']) if (k(t('--mod-borde'), t(f)) < 3) mal.push(`borde de marca sobre ${f}: ${k(t('--mod-borde'), t(f)).toFixed(2)}`);
    if (k(t('--mod-titulo'), t('--fondo')) < 3) mal.push(`título: ${k(t('--mod-titulo'), t('--fondo')).toFixed(2)}`);
    if (k(t('--borde-campo'), t('--capsula')) < 3) mal.push(`borde de los campos: ${k(t('--borde-campo'), t('--capsula')).toFixed(2)}`);
    if (k(t('--mod'), t('--mod-tinta')) < 4.5) mal.push(`texto sobre el color de marca: ${k(t('--mod'), t('--mod-tinta')).toFixed(2)}`);
    return mal;
  });
}
export { expect };
