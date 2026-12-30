'use strict';
/* ════════════════════════════════════════════════════════════════
   UTILIDADES COMPARTIDAS
   ════════════════════════════════════════════════════════════════ */
const $  = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
const fmt = n => Number(n || 0).toLocaleString('es-ES');
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const HOVER = matchMedia('(hover: hover) and (pointer: fine)').matches;

function hexToGlow(hex, a){
  const n = parseInt(hex.slice(1), 16);
  return 'rgba(' + (n>>16&255) + ',' + (n>>8&255) + ',' + (n&255) + ',' + (a||.55) + ')';
}
function luminancia(hex){
  const n = parseInt(hex.slice(1), 16);
  const canal = function(v){ v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
  return .2126 * canal(n >> 16 & 255) + .7152 * canal(n >> 8 & 255) + .0722 * canal(n & 255);
}
function sinAcentos(s){
  return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}
function slugImg(s){
  return sinAcentos(s).replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}
function rutaLogo(l){
  return l.logo || ('imagenes/ligas/' + l.id + '.' + IMG_EXT);
}
function rutaEscudo(e, ligaId){
  return e.img || ('imagenes/escudos/' + ligaId + '/' + slugImg(e.nom) + '.' + IMG_EXT);
}
function imgEquipo(ligaId, nom){
  const e = equipoDe(ligaId, nom);
  if(!e) return '';
  return '<img src="' + rutaEscudo(e, ligaId) + '" alt="' + nom + '" loading="lazy" onerror="this.remove()">';
}

const IMG_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>';

function slotHTML(src, alt, clase, etiqueta){
  return '<span class="img-slot ' + clase + '">' +
    '<img src="' + src + '" alt="' + alt + '" decoding="async" ' +
      'onload="this.parentNode && this.parentNode.classList.add(\'has-img\')" onerror="this.remove()">' +
    '<span class="img-ph">' + IMG_ICON + (etiqueta ? '<b>' + etiqueta + '</b>' : '') + '</span>' +
  '</span>';
}
function revisarImagenes(){
  $$('.img-slot img, .crest-img, .lh-flag img').forEach(function(img){
    if(!img.complete || !img.parentNode) return;
    if(img.naturalWidth > 0) img.parentNode.classList.add('has-img');
    else img.remove();
  });
}
function crestHTML(e, grande, ligaId){
  const tinta = luminancia(e.c1) > .55 ? '#141018' : '#ffffff';
  return '<span class="crest-box' + (grande ? ' lg' : '') + '">' +
    '<span class="crest-fb"><span class="crest' + (grande ? ' lg' : '') + '" style="--t1:' + e.c1 + ';--t2:' + e.c2 + ';color:' + tinta + '"><b>' + e.abbr + '</b></span></span>' +
    '<img class="crest-img" src="' + rutaEscudo(e, ligaId) + '" alt="Escudo de ' + e.nom + '" ' +
      'onload="this.parentNode && this.parentNode.classList.add(\'has-img\')" onerror="this.remove()">' +
  '</span>';
}

let toastTimer = null;
function toast(msg){
  const el = $('#toast');
  if(!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function(){ el.classList.remove('show'); }, 2300);
}
