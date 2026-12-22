/* Linky BAIC · reglas de las UTM
   Aprobadas por el cliente el 30/09/2026. tests/referencia/links.json las congela:
   si una prueba de referencia falla, el cambio está mal, no la referencia. */
"use strict";

/* Valor para la UTM: a-z0-9 y "_"; el "-" queda reservado como separador */
function sanitizeLive(str){ return String(str ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ñ/g,'n').replace(/[\s\-\/\\.+,;:|&·]+/g,'_').replace(/[^a-z0-9_]/g,'').replace(/_{2,}/g,'_').replace(/^_+/,''); }
const sanitizeValue = str => sanitizeLive(str).replace(/_+$/,'');

const periodoDe = f => f.anio && f.mes ? `${f.anio}${String(f.mes).padStart(2,'0')}` : '';
const vnum = v => { const n = parseInt(v,10); return Number.isFinite(n) ? n : 0; };
function armar(f){
  const plat = PLATAFORMAS.find(p=>p.id===f.plat), conc = byId('concesionarios', f.conc), mod = byId('modelos', f.modelo);
  const obj = OBJETIVOS.find(o=>o.id===f.obj), fmt = FORMATOS.find(x=>x.id===f.fmt), pub = byId('publicos', f.pub);
  const per = periodoDe(f), v = vnum(f.ver);
  const content = [mod?.utm, f.msg, fmt?.utm, pub?.utm]; if (v > 1) content.push('v'+v);
  return { p:{ plat, conc, mod, obj, fmt, pub, per, v, msg:f.msg },
    utm: plat && conc && obj && mod && fmt && pub && per ? { utm_source:plat.utm, utm_medium:MEDIUM, utm_campaign:['baic',per,conc.utm,obj.utm].join('-'), utm_content:content.join('-') } : null };
}
function final(u, utm){ const x = new URL(u.toString()); UTM_KEYS.forEach(k => x.searchParams.delete(k)); for (const [k,v] of Object.entries(utm)) x.searchParams.set(k,v); return x.toString(); }

/* Repetidos: la misma etiqueta en la misma plataforma. */
const baseCont = c => c.replace(/-v\d+$/, '');
const duplicado = utm => state.history.find(h => h.utm.utm_source===utm.utm_source && h.utm.utm_campaign===utm.utm_campaign && h.utm.utm_content===utm.utm_content);
function versionLibre(utm){ const base = baseCont(utm.utm_content); let max = 1; state.history.forEach(h => { if (h.utm.utm_source!==utm.utm_source || h.utm.utm_campaign!==utm.utm_campaign || baseCont(h.utm.utm_content)!==base) return; const m = h.utm.utm_content.match(/-v(\d+)$/); max = Math.max(max, m ? Number(m[1]) : 1); }); return Math.min(max+1, 99); }
