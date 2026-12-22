/* Linky · componentes (idéntico en los tres repos)
   Íconos, botón-estado, opciones, desplegable, campo con sugerencias, panel del link,
   historial, confirmación, duplicados y listas editables.
   Espera de la marca (utm.js): sanitizeLive y sanitizeValue. */
"use strict";

const ICONS = {
  help:'<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
  list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  moon:'<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  plus:'<path d="M12 5v14M5 12h14"/>', chev:'<path d="m6 9 6 6 6-6"/>', check:'<path d="M20 6 9 17l-5-5"/>',
  info:'<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  trash:'<path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1L5 6M10 11v6M14 11v6"/>',
  alert:'<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/>'
};
function pintar(root=document){ root.querySelectorAll('svg[data-i]').forEach(s=>{ s.setAttribute('viewBox','0 0 24 24'); s.setAttribute('fill','none'); s.setAttribute('stroke','currentColor'); s.setAttribute('stroke-width','2'); s.setAttribute('stroke-linecap','round'); s.setAttribute('stroke-linejoin','round'); s.setAttribute('aria-hidden','true'); s.innerHTML = ICONS[s.dataset.i] || ''; }); }
const ic = (n, cls='') => `<svg data-i="${n}"${cls?` class="${cls}"`:''}></svg>`;

/* ============================================================ Botón-estado
   montarBs(btn, { falta:'', listo:'Generar y copiar', hecho:'Copiado' })
   montarBs arma las dos capas; bsState cambia de estado y, si hace falta, de texto. */
function montarBs(btn, textos){
  const capa = Object.entries(textos).map(([k,v]) => `<span data-s="${k}">${esc(v)}</span>`).join('');
  btn.innerHTML = `<span class="capa base">${capa}</span><span class="capa top" aria-hidden="true">${capa}</span>`;
  bsState(btn, 'listo');
}
/* data-guia: el botón en «falta» sigue sirviendo (lleva al campo que falta), así que no se anuncia deshabilitado. */
function bsState(btn, estado, textos = {}){
  btn.classList.remove('falta','listo','hecho'); btn.classList.add(estado);
  for (const [k,v] of Object.entries(textos)) btn.querySelectorAll(`[data-s="${k}"]`).forEach(s => s.textContent = v);
  btn.querySelectorAll('.capa > span').forEach(s => s.style.visibility = s.dataset.s === estado ? 'visible' : 'hidden');
  btn.setAttribute('aria-disabled', estado === 'falta' && !('guia' in btn.dataset) ? 'true' : 'false');
}

/* ============================================================ Opciones a la vista (radio) */
const opsHTML = (name, items, sel) => items.map(it => `<label><input type="radio" name="${name}" value="${esc(it.id)}" ${it.id===sel?'checked':''}><span>${esc(it.label)}</span></label>`).join('');
const radio = n => { const r = document.querySelector(`input[name="${n}"]:checked`); return r ? r.value : ''; };
const setRadio = (n, v) => { const r = document.querySelector(`input[name="${n}"][value="${CSS.escape(v)}"]`); if (r) r.checked = true; else clearRadio(n); };
const clearRadio = n => $$(`input[name="${n}"]`).forEach(r => r.checked = false);

/* ============================================================ Avisos en el lugar */
const avisoHTML = (texto, tipo = 'info') => `<div class="aviso${tipo==='bloquea'?' bloquea':''}">${ic(tipo==='bloquea'?'alert':tipo==='bien'?'check':'info')}<span>${esc(texto)}</span></div>`;
/* Si hay un clic a medias, el aviso espera a que termine: si no, la página se corre y el clic cae en otro lado. */
let presionado = false;
document.addEventListener('pointerdown', () => { presionado = true; }, true);
for (const e of ['pointerup','pointercancel']) document.addEventListener(e, () => { presionado = false; }, true);
function trasElClic(f){ if (!presionado) return f(); let listo = false; const ya = () => { if (!listo){ listo = true; setTimeout(f, 0); } }; for (const e of ['pointerup','pointercancel']) document.addEventListener(e, ya, { once:true }); }
function ponerAviso(sel, html){ const el = typeof sel === 'string' ? $(sel) : sel; el._quiere = html; trasElClic(() => { if (el._h === el._quiere) return; el._h = el._quiere; el.innerHTML = el._h; pintar(el); }); }

/* ============================================================ Lista flotante compartida */
function renderOpciones(list, prefix, groups, selected, extra){
  let n = 0;
  const html = groups.filter(g=>g.items.length).map(g => `${g.label?`<div class="dd-g" role="presentation">${esc(g.label)}</div>`:''}${g.items.map(it => `<div class="dd-o" role="option" id="${prefix}-o${n++}" data-v="${esc(it.id)}" aria-selected="${it.id===selected}" ${it.disabled?'aria-disabled="true"':''}><span class="ol"><span>${esc(it.label)}</span>${it.sub?`<span class="os">${esc(it.sub)}</span>`:''}</span>${ic('check')}</div>`).join('')}`).join('');
  const nuevo = extra ? `<div class="dd-o nuevo" role="option" id="${prefix}-o${n++}" data-new="1"><span class="ol"><span>${esc(extra.label)}</span>${extra.sub?`<span class="os">${esc(extra.sub)}</span>`:''}</span>${ic('plus')}</div>` : '';
  list.innerHTML = (html + nuevo) || `<div class="dd-vacio">Nada coincide.</div>`;
  pintar(list);
}
function moverAct(ctx, d){
  const os = ctx.opts(); if (!os.length) return; let i = ctx.act;
  for (let k=0; k<os.length; k++){ i = (i + d + os.length) % os.length; if (os[i].getAttribute('aria-disabled')!=='true'){ ctx.setAct(i); return; } }
}

/* ============================================================ Desplegable píldora (lista cerrada) */
class Pill {
  constructor(host, { labelledby, placeholder, onChange }){
    this.host = host; this.ph = placeholder; this.onChange = onChange; this.groups = []; this._v = ''; this.act = -1; this.buf=''; this.bufT=0;
    const id = host.id;
    host.innerHTML = `<button type="button" class="dd-btn press" aria-haspopup="listbox" aria-expanded="false" id="${id}-b" aria-labelledby="${labelledby} ${id}-b"><span class="v ph"></span>${ic('chev','chev')}</button><div class="dd-list" role="listbox" tabindex="0" id="${id}-l" aria-labelledby="${labelledby}" hidden></div>`;
    this.btn = host.querySelector('.dd-btn'); this.list = host.querySelector('.dd-list'); pintar(host);
    this.btn.addEventListener('click', () => this.open ? this.close(true) : this.show());
    this.btn.addEventListener('keydown', e => { if (['ArrowDown','ArrowUp','Enter',' '].includes(e.key)){ e.preventDefault(); this.show(); } });
    this.list.addEventListener('keydown', e => this.key(e));
    this.list.addEventListener('click', e => { const o = e.target.closest('.dd-o'); if (o && o.getAttribute('aria-disabled')!=='true') this.pick(o.dataset.v); });
    this.list.addEventListener('mousemove', e => { const o = e.target.closest('.dd-o'); if (o){ const i = this.opts().indexOf(o); if (i !== this.act) this.setAct(i, false); } });
    document.addEventListener('pointerdown', e => { if (this.open && !host.contains(e.target)) this.close(false); });
    this.list.addEventListener('focusout', e => { if (this.open && !host.contains(e.relatedTarget)) this.close(false); });
    FLOT.push(this);
  }
  get open(){ return !this.list.hidden; }
  get value(){ return this._v; }
  set value(v){ this._v = this.has(v) ? v : ''; this.renderBtn(); }
  items(){ return this.groups.flatMap(g => g.items); }
  has(v){ return !!v && this.items().some(i => i.id === v); }
  label(v){ const it = this.items().find(i=>i.id===v); return it ? it.label : ''; }
  setGroups(groups, keep = this._v){ this.groups = groups; this._v = this.has(keep) ? keep : ''; this.renderBtn(); }
  renderBtn(){ const s = this.btn.querySelector('.v'); const l = this.label(this._v); s.textContent = l || this.ph; s.classList.toggle('ph', !l); }
  opts(){ return Array.from(this.list.querySelectorAll('.dd-o')); }
  setAct(i, scroll=true){ const os = this.opts(); os.forEach(o=>o.classList.remove('act')); this.act = i; if (os[i]){ os[i].classList.add('act'); this.list.setAttribute('aria-activedescendant', os[i].id); if (scroll) os[i].scrollIntoView({ block:'nearest' }); } }
  show(){ cerrarOtros(this); renderOpciones(this.list, this.host.id, this.groups, this._v); this.list.hidden = false; this.btn.setAttribute('aria-expanded','true'); ubicar(this.btn, this.list);
    const os = this.opts(); let i = os.findIndex(o => o.dataset.v === this._v); if (i < 0) i = 0; this.setAct(i); this.list.focus({ preventScroll:true }); }
  close(focus){ this.list.hidden = true; this.btn.setAttribute('aria-expanded','false'); if (focus) this.btn.focus(); }
  key(e){
    const os = this.opts();
    if (e.key==='ArrowDown'){ e.preventDefault(); moverAct(this,1); } else if (e.key==='ArrowUp'){ e.preventDefault(); moverAct(this,-1); }
    else if (e.key==='Enter'||e.key===' '){ e.preventDefault(); const o = os[this.act]; if (o && o.getAttribute('aria-disabled')!=='true') this.pick(o.dataset.v); }
    else if (e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); this.close(true); } else if (e.key==='Tab'){ this.close(false); }
    else if (e.key.length===1 && /\S/.test(e.key)){ clearTimeout(this.bufT); this.buf += e.key.toLowerCase(); this.bufT = setTimeout(()=>this.buf='',600); const i = os.findIndex(o => norm(o.textContent).startsWith(norm(this.buf))); if (i>-1) this.setAct(i); }
  }
  pick(v){ const ch = v !== this._v; this._v = v; this.renderBtn(); this.close(true); if (ch && this.onChange) this.onChange(v); }
}

/* ============================================================ Campo que se escribe y sugiere
   modo 'lista': el valor es un ítem del catálogo; si no existe, ofrece agregarlo.
   modo 'libre': el valor es el texto; la lista solo sugiere. Tab y Enter dejan lo escrito, salvo que la
   persona marque una opción con las flechas. autocompleta(texto) => true devuelve el atajo de tomar la
   primera sugerencia; se usa solo donde la herramienta ya lo hacía. */
class Combo {
  constructor(host, { labelledby, placeholder, modo, mono=false, grupos, onChange, crear, limpiar, autocompleta }){
    Object.assign(this, { host, modo, grupos, onChange, crear, limpiar, autocompleta }); this._v = ''; this.act = -1; this.movido = false; this.suelto = '';
    const id = host.id;
    host.innerHTML = `<input class="inp${mono?' mono':''}" type="text" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${id}-l" id="${id}-i" aria-labelledby="${labelledby}" placeholder="${esc(placeholder)}" spellcheck="false" autocomplete="off"><button type="button" class="combo-tog" tabindex="-1" aria-label="Ver opciones">${ic('chev','chev')}</button><div class="dd-list" role="listbox" id="${id}-l" aria-labelledby="${labelledby}" hidden></div>`;
    this.inp = host.querySelector('input'); this.list = host.querySelector('.dd-list'); pintar(host);
    this.inp.addEventListener('focus', () => { if (!this.quieto && !focoQuieto) this.show(false); });
    this.inp.addEventListener('click', () => { if (!this.open) this.show(false); });
    this.inp.addEventListener('input', () => {
      if (this.limpiar){ const p = this.inp.selectionStart, a = this.inp.value.length; const v = this.limpiar(this.inp.value); if (v !== this.inp.value){ this.inp.value = v; const np = Math.max(0, p - (a - v.length)); this.inp.setSelectionRange(np, np); } }
      if (this.modo === 'libre') this.set(this.inp.value, true);
      else { this.suelto = this.inp.value; if (this._v && this.inp.value !== this.labelDe(this._v)){ this._v = ''; this.onChange && this.onChange('', 'escribe'); } }
      this.show(true);
    });
    this.inp.addEventListener('keydown', e => this.key(e));
    host.querySelector('.combo-tog').addEventListener('pointerdown', e => { e.preventDefault(); if (this.open) this.close(); else { this.inp.focus(); this.show(false); } });
    this.list.addEventListener('pointerdown', e => e.preventDefault());
    this.list.addEventListener('click', e => { const o = e.target.closest('.dd-o'); if (o) this.elegir(o); });
    this.list.addEventListener('mousemove', e => { const o = e.target.closest('.dd-o'); if (o && this.elige()){ const i = this.opts().indexOf(o); if (i !== this.act) this.setAct(i, false); } });
    this.inp.addEventListener('blur', () => { this.close(); this.confirmar(); });
    FLOT.push(this);
  }
  elige(){ const t = this.inp.value.trim(); return this.modo === 'lista' || this.movido || !!(t && this.autocompleta && this.autocompleta(t)); }
  /* foco sin abrir la lista: cuando lo mueve la herramienta, la lista taparía el campo siguiente */
  enfocar(){ this.quieto = true; this.inp.focus(); this.quieto = false; }
  get open(){ return !this.list.hidden; }
  get value(){ return this._v; }
  set value(v){ this.set(v, false); }
  items(){ return this.grupos().flatMap(g=>g.items); }
  labelDe(v){ const it = this.items().find(i=>i.id===v); return it ? it.label : ''; }
  set(v, desdeInput){
    if (this.modo === 'libre'){ this._v = v || ''; if (!desdeInput) this.inp.value = this._v; if (desdeInput && this.onChange) this.onChange(this._v, 'escribe'); return; }
    this._v = v && this.items().some(i=>i.id===v) ? v : ''; this.suelto = ''; this.inp.value = this.labelDe(this._v);
  }
  opts(){ return Array.from(this.list.querySelectorAll('.dd-o')); }
  setAct(i, scroll=true){ const os = this.opts(); os.forEach(o=>o.classList.remove('act')); this.act = i; if (os[i]){ os[i].classList.add('act'); this.inp.setAttribute('aria-activedescendant', os[i].id); if (scroll) os[i].scrollIntoView({ block:'nearest' }); } else this.inp.removeAttribute('aria-activedescendant'); }
  /* Al reabrir un campo se ven todas las opciones; al escribir, filtra. */
  filtrar(tipeando){
    const q = norm(this.inp.value.trim());
    const elegido = this.modo === 'lista' ? this._v && this.inp.value === this.labelDe(this._v) : !tipeando;
    const muestra = elegido ? '' : q;
    const puntaje = it => { if (!muestra) return 1; const l = norm(it.label), u = norm(it.utm||it.sub||''), sm = sanitizeLive(muestra);
      if (l === muestra || (sm && u === sm)) return 5; if (l.startsWith(muestra)) return 4; if (sm && u.startsWith(sm)) return 3; if (l.split(/[\s:+]+/).some(w => w.startsWith(muestra))) return 2;
      return (l.includes(muestra) || (sm && (u.includes(sm) || norm(it.id).includes(sm))) || norm(it.sub).includes(muestra) || norm(it.id).includes(muestra)) ? 1 : 0; };
    const grupos = this.grupos().map(g => ({ label:g.label, items: g.items.map(it => [it, puntaje(it)]).filter(x => x[1] > 0).sort((a,b) => b[1]-a[1]).map(x => x[0]) }));
    let extra = null;
    if (this.modo === 'lista' && this.crear && q){ const u = sanitizeValue(this.inp.value); const exacto = this.items().some(it => norm(it.label) === q || it.utm === u || it.id === u); if (u && !exacto) extra = { label:`Agregar «${this.inp.value.trim()}»`, sub:u }; }
    return { grupos, extra };
  }
  show(tipeando){
    cerrarOtros(this); this.movido = false; const { grupos, extra } = this.filtrar(tipeando);
    if (this.modo === 'libre' && !grupos.some(g=>g.items.length)){ this.close(); return; }
    renderOpciones(this.list, this.host.id, grupos, this.modo==='libre' ? '' : this._v, extra);
    this.list.hidden = false; this.inp.setAttribute('aria-expanded','true'); ubicar(this.inp, this.list);
    const os = this.opts(); let i = tipeando ? (this.elige() ? 0 : -1) : os.findIndex(o => o.dataset.v === this._v); if (i < 0 && !tipeando) i = -1; this.setAct(i);
  }
  close(){ this.list.hidden = true; this.inp.setAttribute('aria-expanded','false'); this.inp.removeAttribute('aria-activedescendant'); }
  elegir(o){
    if (o.dataset.new){ const id = this.crear(this.inp.value.trim()); if (id){ this.set(id); this.close(); this.onChange && this.onChange(id, 'crea'); } return; }
    const v = o.dataset.v;
    if (this.modo === 'libre'){ const it = this.items().find(i=>i.id===v); this._v = it ? (it.valor ?? it.id) : v; this.inp.value = this._v; }
    else this.set(v);
    this.close(); this.onChange && this.onChange(this._v, 'elige');
  }
  confirmar(){
    if (this.modo === 'libre'){ if (this.limpiar){ const v = sanitizeValue(this.inp.value); if (v !== this.inp.value){ this.inp.value = v; this._v = v; this.onChange && this.onChange(v, 'escribe'); } } return; }
    if (this._v) { this.inp.value = this.labelDe(this._v); return; }
    const q = norm(this.inp.value.trim()); if (!q){ this.suelto=''; return; }
    const u = sanitizeValue(this.inp.value);
    const hit = this.items().find(it => norm(it.label) === q || it.utm === u || it.id === u);
    if (hit){ this.set(hit.id); this.onChange && this.onChange(hit.id, 'elige'); } else { this.suelto = this.inp.value.trim(); this.onChange && this.onChange('', 'suelto'); }
  }
  key(e){
    const os = this.opts();
    if (e.key==='ArrowDown'){ e.preventDefault(); if (!this.open) this.show(false); this.movido = true; moverAct(this,1); }
    else if (e.key==='ArrowUp'){ e.preventDefault(); if (!this.open) this.show(false); this.movido = true; if (this.act < 0) this.act = 0; moverAct(this,-1); }
    else if (e.key==='Enter'){ if (this.open && os[this.act] && this.elige()){ e.preventDefault(); this.elegir(os[this.act]); } }
    else if (e.key==='Escape'){ if (this.open){ e.preventDefault(); e.stopPropagation(); this.close(); } }
    else if (e.key==='Tab'){ if (this.open && this.elige() && this.act >= 0 && os[this.act] && this.inp.value.trim() && !os[this.act].dataset.new) this.elegir(os[this.act]); this.close(); }
  }
}
const FLOT = [];
function cerrarOtros(yo){ FLOT.forEach(p => { if (p !== yo && p.open) p.close(false); }); }
function ubicar(ancla, list){ const r = ancla.getBoundingClientRect(); list.classList.toggle('up', window.innerHeight - r.bottom < 260 && r.top > 320); }

/* ============================================================ Panel «Tu link»
   Dos botones (el del panel y el de la barra del celular) que siempre dicen lo mismo.
   Espera: #url, #partes, #notaGen, #mini, los botones .gen y #btnUtm (genera igual, pero copia solo los UTM).
   La marca copia siempre con copiar(Panel.texto(link)). */
const Panel = {
  antes:{}, t:0, solo:false,
  texto(link){ return this.solo ? soloUtm(link) : link; },
  init(onGenerar){
    const ir = solo => { this.solo = solo; onGenerar(); };
    $('#btnUtm').addEventListener('click', () => ir(true));
    $$('.gen').forEach(b => { b.dataset.guia = ''; montarBs(b, { falta:'', listo:'Generar y copiar', hecho:'Copiado' }); b.addEventListener('click', () => ir(false)); });
    document.addEventListener('keydown', e => { if ((e.ctrlKey||e.metaKey) && e.key === 'Enter' && !document.querySelector('dialog[open]')){ e.preventDefault(); FLOT.forEach(p=>p.open&&p.close(false)); if (document.activeElement?.blur) document.activeElement.blur(); ir(false); } });
  },
  /* html: el link con huecos; mini: texto de la barra; falta: '' si está completo; partes: [{ id, rotulo, html }] */
  pintar({ html, mini = '', falta = '', partes = [] }){
    const u = $('#url'); if (u._h !== html){ u._h = html; u.innerHTML = html; }
    $('#mini').textContent = mini;
    const cambia = p => this.antes[p.id] !== undefined && this.antes[p.id] !== p.html;
    $('#partes').innerHTML = partes.map(p => `<div class="${cambia(p)?'toca':''}"><dt>${esc(p.rotulo)}</dt><dd>${p.html}</dd></div>`).join('');
    this.antes = Object.fromEntries(partes.map(p => [p.id, p.html]));
    if (!this.t || falta){ clearTimeout(this.t); this.t = 0; $$('.gen').forEach(b => bsState(b, falta ? 'falta' : 'listo', falta ? { falta } : {})); }
  },
  hecho(ok){
    const nota = !storageOk && !ok ? 'Este navegador no deja guardar ni copiar. Selecciona el link en «Tu link» y cópialo a mano.' : !storageOk ? 'Este navegador no deja guardar el historial. El link igual se copió.' : ok ? '' : 'El navegador no dejó copiar solo. El link quedó arriba del historial.';
    this.decir(ok && storageOk ? (this.solo ? 'Copiaste solo los UTM: pégalos en «Parámetros de URL» de Meta. El link entero quedó en el historial.' : 'Link copiado y guardado en el historial.') : nota, !(ok && storageOk));
    $$('.gen').forEach(b => bsState(b, 'hecho', { hecho: ok ? 'Copiado' : storageOk ? 'Cópialo del historial' : 'No se pudo copiar' }));
    clearTimeout(this.t); this.t = setTimeout(() => { this.t = 0; $$('.gen').forEach(b => bsState(b, 'listo')); }, 2200);
  },
  decir(txt, mal = false){ $('#notaGen').textContent = txt; $('#notaGen').classList.toggle('mal', mal); if (mal) $('#mini').textContent = txt; },
  limpio(){ clearTimeout(this.t); this.t = 0; this.decir(''); }
};
const hueco = n => `<span class="hueco">${esc(n)}</span>`;
/* Marca los campos que faltan y lleva al primero. campos: ['modelo','publico'] = data-f */
function pedir(campos){ campos.forEach(k => $(`.field[data-f="${k}"]`)?.classList.add('pide')); const f = $(`.field[data-f="${campos[0]}"]`); const el = f?.querySelector('input:checked,input:not(:disabled),.dd-btn'); if (el){ el.focus(); f.scrollIntoView({ block:'nearest' }); } }

/* ============================================================ Confirmación
   Espera <dialog id="dlgConf"> con #cfT, #cfTxt, #cfEscribir, #cfInp y #cfOk */
function confirmar({ titulo, texto, ok, escribir=false }){
  return new Promise(res => { const d = $('#dlgConf'), btn = $('#cfOk'); $('#cfT').textContent = titulo; $('#cfTxt').textContent = texto; $('#cfEscribir').hidden = !escribir; $('#cfInp').value = '';
    montarBs(btn, { falta:'Escribe BORRAR', listo:ok }); const upd = () => bsState(btn, !escribir || $('#cfInp').value.trim().toUpperCase()==='BORRAR' ? 'listo' : 'falta'); upd(); $('#cfInp').oninput = upd;
    let r = false; const si = () => { if (btn.getAttribute('aria-disabled')==='true') return; r = true; d.close(); }; btn.onclick = si; $('#cfInp').onkeydown = e => { if (e.key==='Enter'){ e.preventDefault(); si(); } };
    d.onclose = () => res(r); d.showModal(); (escribir ? $('#cfInp') : btn).focus(); });
}

/* ============================================================ Link repetido
   Espera <dialog id="dlgDup"> con #dupTxt, #dupCopiar y #dupNueva. nueva es opcional:
   { texto, hacer } para crear otra versión o guardarla igual. */
function avisarDuplicado({ texto, url, nueva }){
  const d = $('#dlgDup'), c = $('#dupCopiar'), n = $('#dupNueva');
  $('#dupTxt').textContent = texto; c.textContent = 'Copiar la que ya existe';
  c.onclick = async () => { const ok = await copiar(Panel.texto(url)); c.textContent = ok ? 'Copiada' : 'No se pudo copiar'; if (ok) setTimeout(()=>d.close(), 900); };
  n.hidden = !nueva; if (nueva){ montarBs(n, { listo:nueva.texto }); n.onclick = () => { d.close(); nueva.hacer(); }; }
  d.showModal();
}

/* ============================================================ Historial
   datos(): arreglo completo, lo más nuevo primero. Cada fila se nombra por su posición ahí.
   fila(h) => { titulo, detalle, fecha, url, estado:{ kind, label } | null }
   texto(h): dónde busca. grupo: { items:[{id,label}], de:h=>id } para el filtro con cantidades.
   pasa(h): filtros extra de la marca. */
class Historial {
  constructor(cfg){
    Object.assign(this, { pasa:()=>true, tope:50 }, cfg); this.g = '*'; this.n = this.tope;
    $('#hBuscar').addEventListener('input', () => { this.n = this.tope; this.pintar(); });
    if (this.grupo) $('#hGrupo').addEventListener('change', e => { this.g = e.target.value; this.n = this.tope; this.pintar(); });
    $('#hMas').addEventListener('click', () => { const i = this.n; this.n += this.tope; this.pintar(); $$('#hBody .fl')[i]?.querySelector('button')?.focus(); });
    $('#hBody').addEventListener('click', async e => {
      const x = e.target.closest('button[data-act]'); if (!x) return; const h = this.datos()[Number(x.closest('.fl').dataset.i)]; if (!h) return;
      if (x.dataset.act === 'copy' || x.dataset.act === 'utm'){ const solo = x.dataset.act === 'utm', url = this.fila(h).url, ok = await copiar(solo ? soloUtm(url) : url); x.textContent = ok ? 'Copiado' : 'No se pudo'; $('#hDice').textContent = !ok ? 'El navegador no dejó copiar.' : solo ? 'Solo los UTM copiados.' : 'Link copiado.'; clearTimeout(x._t); x._t = setTimeout(() => x.textContent = solo ? 'Solo UTM' : 'Copiar', 1800); }
      if (x.dataset.act === 'base') this.onBase(h);
      if (x.dataset.act === 'del' && await confirmar({ titulo:'¿Quitar este link del historial?', texto:`${this.fila(h).titulo}. El link sigue funcionando donde ya lo pegaste; solo sale de esta lista.`, ok:'Quitar' })){ const i = $$('#hBody .fl').indexOf(x.closest('.fl')); this.onQuitar(h); this.pintar(); this.enfocar(i); }
    });
  }
  /* Una fila se reconoce por cuándo y qué link: el objeto cambia cuando otra pestaña guarda. */
  clave(h){ return `${h.id || ''}|${h.createdAt}|${this.fila(h).url}`; }
  /* Tras quitar o vaciar: la fila que quedó en ese lugar, o el mensaje de lista vacía (que así se lee). */
  enfocar(i = 0){ const f = $$('#hBody .fl'), el = f.length ? f[Math.min(Math.max(i,0), f.length-1)].querySelector('[data-act=del]') : $('#hBody .vacio-h'); if (el && !f.length) el.tabIndex = -1; el?.focus(); }
  filtrados(){ const q = norm($('#hBuscar').value.trim()); return this.datos().map((h,i)=>[h,i]).filter(([h]) => (!this.grupo || this.g==='*' || this.grupo.de(h)===this.g) && this.pasa(h) && (!q || norm(this.texto(h)).includes(q))); }
  pintar(nuevo){
    const D = this.datos(), n = D.length, L = this.filtrados(), body = $('#hBody');
    const con = document.activeElement?.closest?.('#hBody [data-act]'), antes = con && { k:this.claves?.[con.closest('.fl').dataset.i], act:con.dataset.act }; this.claves = D.map(h => this.clave(h));
    $$('[data-con-historial]').forEach(e => e.hidden = !n);
    if (this.grupo){
      const items = [{ id:'*', label:`Todas ${n}` }, ...this.grupo.items.map(g => ({ id:g.id, label:`${g.label} ${D.filter(h=>this.grupo.de(h)===g.id).length}` }))];
      if ($$('#hGrupo input').length !== items.length) $('#hGrupo').innerHTML = opsHTML('hg', items, this.g); else $$('#hGrupo span').forEach((s,i) => s.textContent = items[i].label);
    }
    $('#hMas').hidden = L.length <= this.n; $('#hMas').textContent = `Ver ${Math.min(this.tope, L.length - this.n)} más de ${L.length}`;
    if (!L.length){ body.innerHTML = `<li class="vacio-h">${n ? 'Ningún link coincide con lo que buscas.' : 'Los links que generes aparecen acá.'}</li>`; return; }
    body.innerHTML = L.slice(0, this.n).map(([h,i]) => { const f = this.fila(h), que = esc(f.titulo);
      return `<li class="fl${h===nuevo?' nueva':''}" data-i="${i}"><div class="tx"><div class="t1">${que}</div><div class="t2">${[esc(f.fecha), esc(f.detalle), f.estado ? `<span class="est ${esc(f.estado.kind)}">${esc(f.estado.label)}</span>` : ''].filter(Boolean).join(' · ')}</div><span class="lnk">${esc(f.url)}</span></div><div class="ac"><button class="pill-btn press" type="button" data-act="copy" aria-describedby="hd${i}">Copiar</button><button class="pill-btn press" type="button" data-act="utm" aria-describedby="hd${i}">Solo UTM</button><button class="pill-btn press" type="button" data-act="base" aria-describedby="hd${i}">Usar de base</button><button class="pill-btn icon press" type="button" data-act="del" aria-label="Quitar" title="Quitar" aria-describedby="hd${i}">${ic('trash')}</button><span class="sr" id="hd${i}">${que}</span></div></li>`; }).join('');
    pintar(body);
    if (antes){ const i = this.claves.indexOf(antes.k); body.querySelector(`.fl[data-i="${i}"] [data-act=${antes.act}]`)?.focus({ preventScroll:true }); }
  }
}

/* Botones CSV, Excel y Vaciar. onVaciar borra los datos; las columnas son de cada marca. */
function montarDescargas({ cols, colsExcel = cols, datos, archivo, archivoExcel = archivo, hoja, ancho, onVaciar }){
  const nota = (t, mal=false) => { $('#notaDesc').textContent = t; $('#notaDesc').classList.toggle('mal', mal); };
  const listo = (b, n) => { const t = b.dataset.t; b.textContent = 'Descargado'; clearTimeout(b._t); b._t = setTimeout(() => b.textContent = t, 2000); nota(`${n} está en tu carpeta de descargas.`); };
  const csv = $('#btnCsv'), xl = $('#btnXlsx'); [csv, xl].forEach(b => b.dataset.t = b.textContent);
  csv.addEventListener('click', () => { const n = `${archivo()}.csv`; bajarCSV(cols, datos(), n); listo(csv, n); });
  xl.addEventListener('click', async () => { if (xl.getAttribute('aria-disabled') === 'true') return; xl.setAttribute('aria-disabled','true'); xl.textContent = 'Armando la hoja…'; const n = `${archivoExcel()}.xlsx`;
    try{ await bajarExcel(colsExcel, datos(), n, hoja, ancho); listo(xl, n); }
    catch{ xl.textContent = xl.dataset.t; nota('El Excel no se pudo armar porque la librería no cargó, casi siempre por falta de conexión. Descarga el CSV, que abre igual en Excel.', true); }
    xl.removeAttribute('aria-disabled'); });
  $('#btnVaciar').addEventListener('click', async () => { const n = datos().length; if (await confirmar({ titulo:'¿Vaciar todo el historial?', texto: n===1 ? 'Se borra el único link de esta lista. Si lo necesitas, descárgalo primero.' : `Se borran los ${n} links de esta lista. Si los necesitas, descárgalos primero.`, ok:'Vaciar', escribir:true })){ onVaciar(); nota(''); const v = $('#hBody .vacio-h'); if (v){ v.tabIndex = -1; v.focus(); } } });
}

/* ============================================================ Listas editables
   Espera <dialog id="dlgListas"> con #segListas, #cfgBody y #cfgReset. Cada pestaña:
   { key, label, uno, nota?, items(), nombre(it), valor(it), detalle?(it), etiquetas?(it) => [texto],
     accion(it) => 'ocultar' | 'mostrar' | 'quitar' | null,
     campos:[{ id, label, ph?, mono?, full?, inicial?, opciones?:[{id,label}] }],  // el primero es el nombre
     previa(v) => texto que queda en el link, agregar(v) => { error } | { bien } }
   onAccion(tab, accion, it) y onCambio() los pone la marca. */
class Listas {
  constructor({ tabs, onAccion, onCambio, onRestaurar, textoRestaurar }){
    Object.assign(this, { tabs, onAccion, onCambio }); this.tab = tabs[0];
    const seg = $('#segListas'); seg.innerHTML = opsHTML('tab', tabs.map(t => ({ id:t.key, label:t.label })), this.tab.key);
    seg.addEventListener('change', e => { this.tab = tabs.find(t => t.key === e.target.value); this.pintar(); });
    $('#cfgBody').addEventListener('click', async e => { const x = e.target.closest('[data-cfg]'); if (!x) return; const it = this.tab.items()[Number(x.dataset.n)]; if (!it) return; const a = x.dataset.cfg;
      if (a === 'quitar' && !await confirmar({ titulo:`¿Quitar ${this.tab.nombre(it)}?`, texto:'Los links que ya generaste no cambian. Solo sale de la lista.', ok:'Quitar' })) return;
      this.onAccion(this.tab.key, a, it); this.onCambio(); this.pintar(); const n = Number(x.dataset.n), bs = $$('#cfgBody [data-cfg]'); (bs.find(b => Number(b.dataset.n) === n) || bs.filter(b => Number(b.dataset.n) < n).pop() || bs[0] || $(`#cfg-${this.tab.campos[0].id}`))?.focus(); });
    $('#cfgReset').addEventListener('click', async () => { if (await confirmar({ titulo:'¿Restaurar los valores de fábrica?', texto:textoRestaurar, ok:'Restaurar' })){ onRestaurar(); this.onCambio(); this.pintar(avisoHTML('Las listas volvieron a los valores de fábrica.', 'bien')); } });
  }
  abrir(){ this.pintar(); $('#dlgListas').showModal(); }
  valores(){ return Object.fromEntries(this.tab.campos.map(c => [c.id, c.opciones ? radio(`cfg-${c.id}`) : $(`#cfg-${c.id}`).value])); }
  pintar(msg = ''){
    const t = this.tab, B = $('#cfgBody'), rot = { ocultar:'Ocultar', mostrar:'Mostrar', quitar:'Quitar' };
    const filas = t.items().map((it,n) => { const a = t.accion(it), d = t.detalle?.(it); return `<li class="it${a==='mostrar'?' oculto':''}"><div><div class="n1">${esc(t.nombre(it))}${(t.etiquetas?.(it)||[]).map(x=>`<span class="tag">${esc(x)}</span>`).join('')}</div><div class="n2"><code>${esc(t.valor(it))}</code>${d?` · ${esc(d)}`:''}</div></div>${a?`<button class="pill-btn${a==='quitar'?' icon':''} press" type="button" data-cfg="${a}" data-n="${n}" data-id="${esc(it.id)}" aria-label="${rot[a]} ${esc(t.nombre(it))}" title="${rot[a]}">${a==='quitar'?ic('trash'):rot[a]}</button>`:''}</li>`; }).join('');
    B.innerHTML = `${t.nota?`<p class="nota" style="margin-bottom:12px">${esc(t.nota)}</p>`:''}<form class="cfg" novalidate><div class="add">${t.campos.map((c,i) => `<div class="field${c.full||c.opciones?' full':''}">${c.opciones ? `<span class="lbl" id="cfgl-${c.id}">${esc(c.label)}</span><div class="ops" role="radiogroup" aria-labelledby="cfgl-${c.id}">${opsHTML(`cfg-${c.id}`, c.opciones, c.inicial ?? c.opciones[0].id)}</div>` : `<label class="lbl" for="cfg-${c.id}">${esc(c.label)}</label><input class="inp${c.mono?' mono':''}" id="cfg-${c.id}" type="text" autocomplete="off" placeholder="${esc(c.ph||'')}">`}</div>`).join('')}
      <div class="full add-f"><p class="nota">En el link queda: <span class="mono" id="cfgPrev">…</span></p><button class="bs" type="submit" id="cfgAdd"></button></div></div><div role="status" id="cfgMsg">${msg}</div></form><ul class="lista">${filas || '<li class="vacio-h">Esta lista está vacía.</li>'}</ul>`;
    pintar(B); montarBs($('#cfgAdd'), { falta:'Escribe un nombre', listo:'Agregar' });
    const f = B.querySelector('form'), upd = () => { const p = t.previa(this.valores()); $('#cfgPrev').textContent = p || '…'; bsState($('#cfgAdd'), p ? 'listo' : 'falta'); };
    f.addEventListener('input', upd); upd();
    f.addEventListener('submit', e => { e.preventDefault(); const r = t.agregar(this.valores()); if (r.error) return ponerAviso('#cfgMsg', avisoHTML(r.error, 'bloquea')); this.onCambio(); this.pintar(avisoHTML(r.bien, 'bien')); $(`#cfg-${t.campos[0].id}`).focus(); });
  }
}

/* ============================================================ Página y diálogos */
function pintarTema(){ const claro = document.documentElement.dataset.theme === 'light', b = $('#btnTema'); b.innerHTML = ic(claro ? 'moon' : 'sun'); b.setAttribute('aria-label', claro ? 'Usar modo oscuro' : 'Usar modo claro'); b.title = b.getAttribute('aria-label'); pintar(b); $('meta[name="theme-color"]')?.setAttribute('content', claro ? '#FAFAF8' : '#000000'); }
/* guardar(t): cada marca guarda el tema con el formato que ya usaba. */
function montarPagina({ guardarTema }){
  $('#btnTema').addEventListener('click', () => { const t = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'; if (t === 'light') document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme; guardarTema(t); pintarTema(); });
  $$('dialog [data-cerrar]').forEach(x => x.addEventListener('click', () => x.closest('dialog').close()));
  $$('dialog').forEach(d => d.addEventListener('pointerdown', e => { if (e.target === d && d.id !== 'dlgConf'){ const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); } }));
  $('#btnAyuda').addEventListener('click', () => { const d = $('#dlgAyuda'); d.showModal(); d.querySelector('.m-c')?.scrollTo(0,0); });
  pintarTema(); pintar();
}
