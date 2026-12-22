/* Linky · núcleo (idéntico en los tres repos).
   Almacenamiento, utilidades, direcciones web, descargas y tema. Nada de una marca.
   La limpieza de valores (sanitizeLive y sanitizeValue) es regla de cada marca: vive en utm.js. */
"use strict";

/* ============================================================ Almacenamiento */
let storageOk = true;
const store = {
  get(k, fb){ try{ const v = localStorage.getItem(k); return v == null ? fb : JSON.parse(v); }catch{ return fb; } },
  set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); storageOk = true; return true; }catch{ storageOk = false; return false; } }
};

/* Una lista guardada, sin lo que esté dañado. */
function leerLista(k){ const v = store.get(k, []); return Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : []; }
/* Otra pestaña guardó: se toma su versión, para que la próxima vez que esta guarde no la borre. */
function alCambiarEnOtraPestana(k, hacer){ window.addEventListener('storage', e => { if (e.key === k || e.key === null) hacer(leerLista(k)); }); }

/* ============================================================ Utilidades */
const MESES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Setiembre','Octubre','Noviembre','Diciembre'];
const MES3 = ['ene','feb','mar','abr','may','jun','jul','ago','set','oct','nov','dic'];
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,7);
const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function limaNow(){ const p = new Intl.DateTimeFormat('en-CA',{timeZone:'America/Lima',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()); const n = t => Number(p.find(x=>x.type===t).value); return { anio:n('year'), mes:n('month'), dia:n('day') }; }
/* Fecha de Lima para el nombre de los archivos: en UTC, desde las 19:00 salía la del día siguiente. */
function hoyLima(){ const h = limaNow(); return `${h.anio}-${String(h.mes).padStart(2,'0')}-${String(h.dia).padStart(2,'0')}`; }
function fecha(iso){ const d = new Date(iso); return isNaN(d) ? '' : `${d.getDate()} ${MES3[d.getMonth()]} ${d.getFullYear()}, ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`; }
/* Años del selector: uno antes del actual y dos después; se corre solo cada año. */
function aniosItems(extra){ const { anio } = limaNow(); const xs = [anio-1, anio, anio+1, anio+2]; if (Number(extra) && !xs.includes(Number(extra))) xs.push(Number(extra)); return xs.sort((a,b)=>a-b).map(a => ({ id:String(a), label:String(a) })); }
let focoQuieto = false; // mientras se devuelve el foco, los campos no abren su lista
async function copiar(t){ try{ await navigator.clipboard.writeText(t); return true; } catch{ const f=document.activeElement, a=document.createElement('textarea'); a.value=t; a.setAttribute('readonly',''); a.style.position='fixed'; a.style.opacity='0'; (document.querySelector('dialog[open]') || document.body).appendChild(a); a.select(); let ok=false; try{ ok=document.execCommand('copy'); }catch{} a.remove(); focoQuieto = true; f?.focus?.({ preventScroll:true }); focoQuieto = false; return ok; } }

/* ============================================================ Direcciones web */
function parseURL(raw){
  let s = String(raw||'').trim(); if (!s) return { ok:false, vacio:true };
  if (/\s/.test(s)) return { ok:false, msg:`«${s.slice(0,40)}» tiene un espacio adentro, así que no es un link completo. Revisa que lo hayas pegado entero.` };
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
  try{ const u = new URL(s); if (!/^https?:$/.test(u.protocol) || !u.hostname.includes('.')) throw 0; return { ok:true, url:u }; }
  catch{ return { ok:false, msg:`«${String(raw).trim().slice(0,40)}» no es una dirección web. Pega el link tal como aparece en el navegador.` }; }
}
/* Solo los UTM del link, para el campo «Parámetros de URL» de Meta: ahí el link entero rompe la medición.
   Visto el 22/12/2026 en anuncios reales: Meta toma «https://…?utm_source» como nombre y se pierde la plataforma.
   Los UTM van antes del #; la marca que los escribe siempre al final (San Fernando) lo dice con <html data-utm-al-final>.
   Así no se copian los UTM viejos que ya traía la página. */
function soloUtm(link){ const s = String(link), u = {}, de = 'utmAlFinal' in document.documentElement.dataset ? s : s.split('#')[0]; for (const m of de.matchAll(/[?&#]((utm_(?:source|medium|campaign|content))=[^&#]*)/g)) u[m[2]] = m[1]; return ['utm_source','utm_medium','utm_campaign','utm_content'].map(k => u[k]).filter(Boolean).join('&'); }
/* Errores de pegado que dejan un link válido pero equivocado. Solo se avisan: el link sale igual. */
function pegadoRaro(raw){
  const s = String(raw || '').trim(), out = [];
  if ((s.match(/https?:\/\//gi) || []).length > 1) out.push('Parece que pegaste dos links seguidos. Deja solo uno.');
  if (/^(https?:\/\/)?linky-[a-z]+\.netlify\.app/i.test(s)) out.push('Esta es la dirección de Linky, no la página a la que va el anuncio.');
  return out;
}
/* El navegador no deja leer la respuesta de otro sitio sin su permiso: sin permiso solo se sabe que responde. */
async function revisarPagina(url){
  const c = new AbortController(); const t = setTimeout(()=>c.abort(), 8000);
  try{ const res = await fetch(url, { method:'HEAD', mode:'cors', redirect:'follow', signal:c.signal }); return res.ok ? { kind:'ok', label:'La página responde', code:res.status } : { kind:'err', label:`La página da error ${res.status}`, code:res.status }; }
  catch(e){ if (e && e.name==='AbortError') return { kind:'gris', label:'La página tardó demasiado', code:'TIMEOUT' }; try{ await fetch(url, { method:'GET', mode:'no-cors', signal:c.signal }); return { kind:'ok', label:'La página responde', code:'CORS' }; } catch{ return { kind:'gris', label:'No se pudo revisar la página', code:'N/A' }; } }
  finally{ clearTimeout(t); }
}

/* ============================================================ Descargas */
function bajar(blob, name){ const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
/* cols: [[encabezado, item => valor], …]. El BOM hace que Excel lea bien las tildes. */
function bajarCSV(cols, items, name){ const q = v => `"${String(v??'').replace(/"/g,'""')}"`; const t = [cols.map(c=>q(c[0])).join(','), ...items.map(h=>cols.map(c=>q(c[1](h))).join(','))].join('\r\n'); bajar(new Blob(['\ufeff'+t],{type:'text/csv;charset=utf-8'}), name); }
const script = src => new Promise((ok,ko)=>{ const s=document.createElement('script'); s.src=src; s.onload=ok; s.onerror=()=>{ s.remove(); ko(new Error(src)); }; document.head.appendChild(s); });
async function bajarExcel(cols, items, name, hoja, ancho = () => 16){
  if (!window.XLSX) await script('vendor/xlsx.full.min.js');
  const ws = XLSX.utils.aoa_to_sheet([cols.map(c=>c[0]), ...items.map(h=>cols.map(c=>c[1](h)))]); ws['!cols'] = cols.map((c,i) => ({ wch: ancho(c[0], i) }));
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, hoja);
  bajar(new Blob([XLSX.write(wb, { bookType:'xlsx', type:'array' })], { type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), name);
}
