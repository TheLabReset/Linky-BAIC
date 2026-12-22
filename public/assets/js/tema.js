/* Linky · tema (idéntico en los tres repos).
   Va en el <head> sin defer: pone el claro antes de pintar y evita el parpadeo.
   Acepta el valor suelto (light) o en JSON ("light"); todo lo que no sea claro es oscuro. */
"use strict";
function leerTema(){ try{ return /^"?light"?$/.test(localStorage.getItem(document.documentElement.dataset.claveTema) || '') ? 'light' : 'dark'; }catch{ return 'dark'; } }
if (leerTema() === 'light') document.documentElement.setAttribute('data-theme','light');
