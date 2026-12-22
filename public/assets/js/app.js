/* Linky BAIC · app
   Estado, formulario, reglas entre campos, historial, listas y arranque. */
"use strict";

/* ============================================================ Estado */
const state = { config: loadConfig(), history: leerLista(LS.history), prefs: store.get(LS.prefs, {}), urlDirty:false, lastAuto:'' };
const cat = k => state.config.catalogs[k];
const visibles = k => cat(k).filter(x => !x.hidden);
const byId = (k, id) => cat(k).find(x => x.id === id);
const F = {}; let H, L;

/* ============================================================ Formulario */
const mesesItems = () => MESES.map((m,i) => ({ id:String(i+1).padStart(2,'0'), label:m }));
function poblarObj(keep){ const p = PLATAFORMAS.find(x => x.id === radio('plat')); const sug = p ? p.sugeridos : []; F.obj.setGroups(p ? [{ label:'Sugeridos', items: OBJETIVOS.filter(o=>sug.includes(o.id)) }, { label:'Otros', items: OBJETIVOS.filter(o=>!sug.includes(o.id)) }] : [{ items: OBJETIVOS }], keep ?? F.obj.value); }
function gruposModelo(){ const ms = visibles('modelos'); return [...new Set(ms.map(m=>m.group||'Modelos'))].map(g => ({ label:g, items: ms.filter(m=>(m.group||'Modelos')===g).map(m => ({ ...m, sub:m.utm })) })); }
function gruposMotivo(){
  const cat_ = visibles('mensajes').map(m => ({ id:m.utm, label:m.label, sub:m.utm, valor:m.utm }));
  const usados = [...new Set(state.history.map(h => h.utm.utm_content.split('-')[1]).filter(Boolean))].filter(u => !cat_.some(c=>c.id===u)).slice(0,8).map(u => ({ id:u, label:u, valor:u }));
  return [{ label:'De la lista', items:cat_ }, { label:'Usados antes', items:usados }];
}
function gruposPagina(){
  const mods = visibles('modelos').filter(m=>m.url).map(m => ({ id:m.url, label:m.label, sub:m.url.replace(/^https?:\/\//,''), valor:m.url }));
  const usadas = [...new Set(state.history.map(h=>h.urlDestino))].filter(u => !mods.some(m=>m.id===u)).slice(0,6).map(u => ({ id:u, label:u.replace(/^https?:\/\//,''), valor:u }));
  const cotiza = visibles('modelos').filter(m => m.core && /\/modelos\/./.test(m.url)).map(m => { const u = `https://baic.pe/cotiza?modelo=${m.url.split('/').pop()}`; return { id:u, label:`Cotizar ${m.label}`, sub:u.replace(/^https?:\/\//,''), valor:u }; });
  return [{ label:'Páginas de modelo', items:mods }, { label:'Cotización', items:cotiza }, { label:'Usadas antes', items:usadas.filter(u => !cotiza.some(c => c.id === u.id)) }];
}
function crearEn(k, extra = {}){ return texto => { const id = sanitizeValue(texto); if (!id) return ''; if (cat(k).some(x=>x.id===id)) return id; cat(k).push({ id, label:texto, utm:id, core:false, hidden:false, ...extra }); store.set(LS.config, state.config); return id; }; }

/* ============================================================ Qué hay y qué falta */
const leer = () => ({ plat:radio('plat'), anio:Number(F.anio.value)||0, mes:Number(F.mes.value)||0, conc:F.conc.value, modelo:F.mod.value, obj:F.obj.value, fmt:radio('fmt'), pub:F.pub.value, msg:sanitizeValue(F.mot.value) || 'gen', ver:$('#fVer').value.trim(), url:F.url.value });
const NOMBRES = { plataforma:'la plataforma', mes:'el mes', anio:'el año', concesionario:'el concesionario', modelo:'el modelo', objetivo:'el objetivo', formato:'el formato', publico:'el público', pagina:'la página' };
function calcular(){
  const f = leer(); const { p, utm } = armar(f); const ur = parseURL(f.url);
  const hay = { plataforma:p.plat, mes:f.mes, anio:f.anio, concesionario:p.conc, modelo:p.mod, objetivo:p.obj, formato:p.fmt, publico:p.pub, pagina:ur.ok };
  const falta = Object.keys(hay).filter(k => !hay[k]); const fin = utm && ur.ok ? final(ur.url, utm) : '';
  return { f, p, utm, ur, falta, fin, ok: !falta.length && !!fin };
}
const textoFalta = falta => falta.length === 1 ? `Falta ${NOMBRES[falta[0]]}` : `Faltan ${falta.length} campos`;

/* ============================================================ Condicionales */
function condicionales(origen){
  const f = leer();
  const soloVideo = SOLO_VIDEO.has(f.obj); let quitado = false;
  $$('input[name="fmt"]').forEach(r => { const it = FORMATOS.find(x=>x.id===r.value); r.disabled = soloVideo && !it.video; if (r.disabled && r.checked){ r.checked = false; quitado = true; } });
  ponerAviso('#avisoFmt', soloVideo && quitado ? avisoHTML('Con reproducciones solo va video. Quitamos el formato que tenías.') : '');
  const conc = byId('concesionarios', f.conc);
  $('#cobertura').innerHTML = conc && conc.cobertura ? conc.cobertura.split(',').map(s=>s.trim()).filter(Boolean).map(c=>`<span class="chip">${esc(c)}</span>`).join('') : '';
  for (const [cb, sel] of [[F.conc,'#avisoConc'],[F.mod,'#avisoMod'],[F.pub,'#avisoPub']])
    ponerAviso(sel, !cb.value && cb.suelto ? avisoHTML(`«${cb.suelto}» no está en la lista. Elige una opción o agrégalo desde la misma lista.`) : '');
  const mod = byId('modelos', f.modelo);
  if (origen === 'modelo' && mod && !state.urlDirty){ F.url.value = mod.url || ''; state.lastAuto = mod.url || ''; }
  const rb = $('#btnRestaurar');
  if (mod && mod.url && state.urlDirty && F.url.value.trim() !== mod.url){ rb.hidden = false; rb.textContent = `Usar la página de ${mod.label}`; } else rb.hidden = true;
  validarUrl();
  const { falta } = calcular(); $$('.field.pide').forEach(el => { if (!falta.includes(el.dataset.f)) el.classList.remove('pide'); });
}
function validarUrl(){
  const f = leer(); const r = parseURL(f.url); const inp = F.url.inp; inp.classList.toggle('bad', !r.ok && !r.vacio); inp.setAttribute('aria-invalid', String(!r.ok && !r.vacio));
  if (r.vacio) return ponerAviso('#avisoUrl','');
  if (!r.ok) return ponerAviso('#avisoUrl', avisoHTML(r.msg, 'bloquea'));
  const out = pegadoRaro(f.url); const host = r.url.hostname.replace(/^www\./,'');
  if (host !== 'baic.pe') out.push(`Este link es de ${host}, no de baic.pe. Si es a propósito, sigue nomás.`);
  const mod = byId('modelos', f.modelo);
  if (mod){ const path = r.url.pathname.replace(/\/+$/,'') || '/'; const dueno = cat('modelos').find(m => { try{ const u = new URL(m.url); return u.hostname.replace(/^www\./,'')===host && (u.pathname.replace(/\/+$/,'')||'/')===path; }catch{ return false; } }); if (dueno && dueno.utm !== mod.utm) out.push(`Elegiste ${mod.label}, pero esta página es la del ${dueno.label}.`); }
  ponerAviso('#avisoUrl', out.map(m => avisoHTML(m)).join(''));
}

/* ============================================================ Link en vivo */
function vistaPrevia(){
  const r = calcular(), p = r.p; const v = (x, n) => x ? esc(x) : hueco(n), b = x => `<b>${x}</b>`;
  const camp = `baic-${v(p.per,'mes')}-${v(p.conc?.utm,'concesionario')}-${v(p.obj?.utm,'objetivo')}`;
  const cont = [v(p.mod?.utm,'modelo'), esc(p.msg), v(p.fmt?.utm,'formato'), v(p.pub?.utm,'público')]; if (p.v > 1) cont.push(`v${p.v}`);
  let html;
  if (r.ok){ const i = r.fin.indexOf('utm_source='); html = esc(r.fin.slice(0,i)) + b(esc(r.fin.slice(i))); }
  else {
    let base = hueco('página'), sep = '?', hash = '';
    if (r.ur.ok){ const x = new URL(r.ur.url.toString()); UTM_KEYS.forEach(k=>x.searchParams.delete(k)); hash = x.hash; x.hash = ''; base = esc(x.toString()); sep = x.search ? '&amp;' : '?'; }
    html = `${base}${sep}${b(`utm_source=${v(p.plat?.utm,'plataforma')}&amp;utm_medium=${MEDIUM}&amp;utm_campaign=${camp}&amp;utm_content=${cont.join('-')}`)}${esc(hash)}`;
  }
  Panel.pintar({ html, mini: r.utm ? `${r.utm.utm_campaign} · ${r.utm.utm_content}` : '', falta: r.ok ? '' : textoFalta(r.falta), partes:[
    { id:'s', rotulo:'Plataforma', html:v(p.plat?.utm,'plataforma') }, { id:'m', rotulo:'Tipo de pauta', html:MEDIUM }, { id:'c', rotulo:'Campaña', html:camp }, { id:'t', rotulo:'Contenido', html:cont.join('-') } ] });
}

/* ============================================================ Generar */
async function generar(){
  const r = calcular(); if (!r.ok){ Panel.decir(textoFalta(r.falta) + '.', true); return pedir(r.falta); }
  const d = duplicado(r.utm); if (!d) return guardar(r);
  const nv = versionLibre(r.utm);
  avisarDuplicado({ url:d.urlFinal, texto:`La generaste el ${fecha(d.createdAt)} para ${d.labels.conc}, ${d.labels.modelo}. ¿Es la misma pieza?`,
    nueva:{ texto:`Es otra pieza: crear v${nv}`, hacer(){ $('#fVer').value = nv; vistaPrevia(); const r2 = calcular(); if (r2.ok && !duplicado(r2.utm)) guardar(r2); } } });
}
async function guardar(r){
  const p = r.p; const msgCat = cat('mensajes').find(m=>m.utm===p.msg);
  const e = { id:uid(), createdAt:new Date().toISOString(),
    ids:{ plat:r.f.plat, mes:F.mes.value, anio:F.anio.value, conc:r.f.conc, modelo:r.f.modelo, obj:r.f.obj, fmt:r.f.fmt, pub:r.f.pub, msg:p.msg, ver:r.f.ver },
    labels:{ plat:p.plat.label, conc:p.conc.label, cobertura:p.conc.cobertura||'', modelo:p.mod.label, obj:p.obj.label, fmt:p.fmt.label, pub:p.pub.label, msg: msgCat ? msgCat.label : p.msg },
    periodo:p.per, version: p.v > 1 ? p.v : '', utm:r.utm, urlDestino:r.ur.url.toString(), urlFinal:r.fin, urlStatus:{ kind:'gris', label:'Revisando la página…' } };
  state.history.unshift(e); store.set(LS.history, state.history);
  state.prefs = { plat:r.f.plat, conc:r.f.conc, obj:r.f.obj }; store.set(LS.prefs, state.prefs);
  Panel.hecho(await copiar(Panel.texto(r.fin))); historial(e);
  revisarPagina(e.urlDestino).then(({ kind, label }) => { const x = state.history.find(y => y.id === e.id); if (!x) return; x.urlStatus = { kind, label }; store.set(LS.history, state.history); historial(); });
}
function nuevaPieza(){
  F.mod.value = ''; clearRadio('fmt'); F.pub.value = ''; F.mot.value = ''; $('#fVer').value = ''; F.url.value = ''; state.urlDirty = false;
  Panel.limpio(); ponerAviso('#notaBase',''); $$('.field.pide').forEach(el=>el.classList.remove('pide'));
  condicionales(); vistaPrevia(); F.mod.enfocar();
}

/* ============================================================ Historial */
function historial(nueva){
  const pers = [...new Set(state.history.map(h=>h.periodo))].sort().reverse(), cs = [...new Set(state.history.map(h=>h.labels.conc))].sort();
  F.hPer.setGroups([{ items:[{ id:'*', label:'Todos los meses' }, ...pers.map(p=>({ id:p, label:`${MESES[Number(p.slice(4))-1]} ${p.slice(0,4)}` }))] }], pers.includes(F.hPer.value) ? F.hPer.value : '*');
  F.hConc.setGroups([{ items:[{ id:'*', label:'Todos los concesionarios' }, ...cs.map(c=>({ id:c, label:c }))] }], cs.includes(F.hConc.value) ? F.hConc.value : '*');
  H.pintar(nueva);
}
function usarDeBase(h){
  const i = h.ids; const oculto = [['concesionarios',i.conc],['modelos',i.modelo],['publicos',i.pub]].some(([k,id]) => { const it = byId(k,id); return !it || it.hidden; });
  setRadio('plat', i.plat); poblarObj(i.obj);
  const im = i.mes || (i.per||'').slice(5), ia = i.anio || (i.per||'').slice(0,4);
  F.mes.value = im; F.anio.setGroups([{ items: aniosItems(ia) }], ia);
  F.conc.value = i.conc; F.mod.value = i.modelo; F.obj.value = i.obj; condicionales();
  setRadio('fmt', i.fmt); F.pub.value = i.pub; F.mot.value = i.msg === 'gen' ? '' : i.msg; $('#fVer').value = i.ver || ''; F.url.value = h.urlDestino;
  const mod = byId('modelos', i.modelo); state.urlDirty = !(mod && mod.url === h.urlDestino); state.lastAuto = mod ? mod.url : '';
  Panel.limpio(); condicionales(); vistaPrevia();
  ponerAviso('#notaBase', avisoHTML(`Cargaste la pieza del ${fecha(h.createdAt)}. Cambia lo que necesites.${oculto?' Uno de sus valores está oculto en Listas.':''}`));
  window.scrollTo({ top:0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); $('#segPlat input:checked')?.focus({ preventScroll:true });
}
const COLS = [ ['Fecha',h=>new Date(h.createdAt).toLocaleString('es-PE')],['Plataforma',h=>h.labels.plat],['Concesionario',h=>h.labels.conc],['Cobertura',h=>h.labels.cobertura],['Modelo',h=>h.labels.modelo],['Objetivo',h=>h.labels.obj],['Formato',h=>h.labels.fmt],['Público',h=>h.labels.pub],['Motivo',h=>h.labels.msg],['Periodo',h=>h.periodo],['Versión',h=>h.version],['utm_source',h=>h.utm.utm_source],['utm_medium',h=>h.utm.utm_medium],['utm_campaign',h=>h.utm.utm_campaign],['utm_content',h=>h.utm.utm_content],['URL destino',h=>h.urlDestino],['URL final',h=>h.urlFinal],['Estado de la página',h=>h.urlStatus?.label||''] ];

/* ============================================================ Listas */
function agregarA(k, uno, v, extra = {}){
  const nom = v.nombre.trim(), id = sanitizeValue(nom), utm = v.utm ? sanitizeValue(v.utm) : id;
  if (!nom) return { error:`Escribe el nombre del ${uno} para agregarlo.` };
  if (!id || !utm) return { error:`«${nom}» queda vacío al limpiarlo porque no tiene letras ni números.` };
  if (cat(k).some(x => x.id === id)) return { error:`Ya hay un ${uno} que queda como ${id} en el link.` };
  cat(k).push({ id, label:nom, utm, core:false, hidden:false, ...extra });
  return { bien:`Agregaste ${nom}. En el link queda como ${utm}.` };
}
const NOMBRE = uno => ({ id:'nombre', label:`Agregar ${uno}`, ph:'Como lo quieres ver en la lista' });
const lista = (key, label, uno, mas = {}) => ({ key, label, uno, items:()=>cat(key), nombre:it=>it.label, valor:it=>it.utm, etiquetas:it=>[it.core&&'de fábrica', it.hidden&&'oculto'].filter(Boolean),
  accion:it=>it.core ? (it.hidden ? 'mostrar' : 'ocultar') : 'quitar', campos:[{ ...NOMBRE(uno), full:true }], previa:v=>sanitizeValue(v.utm || v.nombre), agregar:v=>agregarA(key, uno, v), ...mas });
const TABS = [
  lista('concesionarios','Concesionarios','concesionario',{ detalle:it=>it.cobertura, campos:[NOMBRE('concesionario'),{ id:'cobertura', label:'Ciudades que cubre', ph:'Lima, Callao' }], agregar:v=>agregarA('concesionarios','concesionario',v,{ cobertura:v.cobertura.trim() }) }),
  lista('modelos','Modelos','modelo',{ detalle:it=>it.url, campos:[NOMBRE('modelo'),{ id:'utm', label:'Valor en el link', ph:'bj40', mono:true },{ id:'url', label:'Página del modelo', ph:'https://baic.pe/modelos/…', mono:true, full:true }],
    agregar(v){ const r = parseURL(v.url); return r.ok ? agregarA('modelos','modelo',v,{ url:r.url.toString(), group:'Modelos' }) : { error:'Pon la página del modelo: es la que se autocompleta al elegirlo.' }; } }),
  lista('mensajes','Motivos','motivo'), lista('publicos','Públicos','público') ];
function refrescar(){ store.set(LS.config, state.config); F.conc.set(F.conc.value); F.mod.set(F.mod.value); F.pub.set(F.pub.value); condicionales(); vistaPrevia(); }

/* ============================================================ Arranque */
function init(){
  const on = campo => (v, como) => { if (como === 'escribe' && campo !== 'motivo' && campo !== 'pagina'){ vistaPrevia(); return; } condicionales(campo); vistaPrevia(); };
  $('#segPlat').innerHTML = opsHTML('plat', PLATAFORMAS, state.prefs.plat || 'meta');
  $('#segFmt').innerHTML = opsHTML('fmt', FORMATOS, '');
  F.mes  = new Pill($('#ddMes'),  { labelledby:'lMes',  placeholder:'Elige el mes', onChange:on('mes') });
  F.anio = new Pill($('#ddAnio'), { labelledby:'lAnio', placeholder:'Elige el año', onChange:on('anio') });
  F.obj  = new Pill($('#ddObj'), { labelledby:'lObj', placeholder:'Elige', onChange:on('objetivo') });
  F.conc = new Combo($('#cbConc'), { labelledby:'lConc', placeholder:'Escribe o elige', modo:'lista', grupos:()=>[{ items: visibles('concesionarios').map(c=>({ ...c, sub:c.utm })) }], onChange:on('concesionario'), crear:crearEn('concesionarios', { cobertura:'' }) });
  F.mod  = new Combo($('#cbMod'),  { labelledby:'lMod',  placeholder:'Escribe o elige', modo:'lista', grupos:gruposModelo, onChange:on('modelo'), crear:crearEn('modelos', { url:'', group:'Modelos' }) });
  F.pub  = new Combo($('#cbPub'),  { labelledby:'lPub',  placeholder:'Escribe o elige', modo:'lista', grupos:()=>[{ items: visibles('publicos').map(c=>({ ...c, sub:c.utm })) }], onChange:on('publico'), crear:crearEn('publicos') });
  F.mot  = new Combo($('#cbMot'),  { labelledby:'lMot',  placeholder:'gen', modo:'libre', mono:true, grupos:gruposMotivo, onChange:on('motivo'), limpiar:sanitizeLive, autocompleta:() => true }); // «bo» + Tab da «bono» desde la 1.0.0
  F.url  = new Combo($('#cbUrl'),  { labelledby:'lUrl',  placeholder:'Se llena al elegir el modelo, o pega la tuya', modo:'libre', mono:true, grupos:gruposPagina, autocompleta:t => !/[.\/]/.test(t), onChange:v => { state.urlDirty = !!v.trim() && v.trim() !== state.lastAuto; condicionales('pagina'); vistaPrevia(); } });
  F.hPer = new Pill($('#ddHPer'), { labelledby:'tHist', placeholder:'Todos los meses', onChange:()=>historial() });
  F.hConc= new Pill($('#ddHConc'),{ labelledby:'tHist', placeholder:'Todos los concesionarios', onChange:()=>historial() });
  const now = limaNow(), pf = state.prefs;
  F.mes.setGroups([{ items: mesesItems() }], String(now.mes).padStart(2,'0'));
  F.anio.setGroups([{ items: aniosItems() }], String(now.anio));
  poblarObj(pf.obj || ''); F.conc.value = pf.conc || '';

  const form = $('#form');
  form.addEventListener('change', e => { if (e.target.name === 'plat') poblarObj(); if (['plat','fmt'].includes(e.target.name)) { condicionales(); vistaPrevia(); } });
  $('#fVer').addEventListener('input', e => { const v = e.target.value.replace(/\D/g,'').slice(0,2); if (v !== e.target.value) e.target.value = v; vistaPrevia(); });
  form.addEventListener('submit', e => e.preventDefault());
  $('#btnRestaurar').addEventListener('click', () => { const m = byId('modelos', F.mod.value); if (m){ F.url.value = m.url; state.lastAuto = m.url; state.urlDirty = false; condicionales(); vistaPrevia(); F.url.enfocar(); } });
  $('#btnNueva').addEventListener('click', nuevaPieza);

  Panel.init(generar);
  H = new Historial({ datos:()=>state.history, texto:h=>Object.values(h.labels).join(' ')+' '+h.urlFinal,
    pasa:h=>(['*',''].includes(F.hPer.value) || h.periodo===F.hPer.value) && (['*',''].includes(F.hConc.value) || h.labels.conc===F.hConc.value),
    fila:h=>({ titulo:`${h.labels.conc}, ${h.labels.modelo}`, detalle:`${h.labels.plat}, ${h.labels.obj}, ${h.labels.fmt}, ${h.labels.pub}, ${h.labels.msg}${h.version?`, v${h.version}`:''}`, fecha:fecha(h.createdAt), url:h.urlFinal, estado:h.urlStatus }),
    onBase:usarDeBase, onQuitar(h){ state.history = state.history.filter(y=>y.id!==h.id); store.set(LS.history, state.history); historial(); } });
  montarDescargas({ cols:COLS, datos:()=>state.history, archivo:()=>`utm_baic_${hoyLima()}`, hoja:'UTMs BAIC', ancho:n=>/URL|utm_c/.test(n) ? 48 : 16, onVaciar(){ state.history = []; store.set(LS.history, state.history); historial(); } });
  L = new Listas({ tabs:TABS, textoRestaurar:'Se borra lo que agregaste y vuelve lo que ocultaste. El historial no se toca.', onCambio:refrescar, onRestaurar(){ state.config = getDefaultConfig(); },
    onAccion(k, a, it){ if (a === 'quitar') cat(k).splice(cat(k).indexOf(it),1); else it.hidden = a === 'ocultar'; } });
  alCambiarEnOtraPestana(LS.history, h => { state.history = h; historial(); });
  $('#btnListas').addEventListener('click', () => L.abrir());
  montarPagina({ guardarTema:t => store.set(LS.theme, t) });
  condicionales(); vistaPrevia(); historial();
  window.linky = { F, state };
}
document.addEventListener('DOMContentLoaded', init);
