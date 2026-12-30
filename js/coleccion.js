'use strict';
/* ════════════════════════════════════════════════════════════════
   COLECCIÓN · CARTAS CONSEGUIDAS Y HUECOS BLOQUEADOS
   ════════════════════════════════════════════════════════════════ */
const colFiltro = { texto: '', set: 'todos', ovr: 'todos', estado: 'todas' };
let ultimoFoco = null;

function pasaFiltro(c, keys){
  const t = sinAcentos(colFiltro.texto.trim());
  if(t){
    const campos = [c.nom, c.cls, c.equipo, c.personaje, c.jugador].filter(Boolean).join(' ');
    if(sinAcentos(campos).indexOf(t) === -1) return false;
  }
  if(colFiltro.set !== 'todos' && estiloDe(c) !== colFiltro.set) return false;
  const o = ovrDe(c);
  if(colFiltro.ovr === '90' && o < 90) return false;
  if(colFiltro.ovr === '80' && (o < 80 || o >= 90)) return false;
  if(colFiltro.ovr === '70' && (o < 70 || o >= 80)) return false;
  if(colFiltro.ovr === 'menos' && o >= 70) return false;
  const tiene = keys.has(claveCarta(c));
  if(colFiltro.estado === 'conseguidas' && !tiene) return false;
  if(colFiltro.estado === 'faltantes' && tiene) return false;
  return true;
}

function lockedTileHTML(c){
  return '<div class="card-tile locked" aria-label="' + c.nom + ', sin conseguir">' +
    '<span class="tile-frame"><span class="locked-mark">?</span></span>' +
    '<span class="tile-name">' + c.nom + '</span>' +
    '<span class="tile-meta">' + ovrDe(c) + ' OVR · ' + nombreEstilo(estiloDe(c)) + '</span>' +
  '</div>';
}

function renderColeccion(){
  const grid = document.getElementById('cardGrid');
  if(!grid) return;
  const keys = new Set(leerColeccion());
  const total = totalColeccion();
  const coleccionadas = cartasColeccionadas();
  const lista = CARTAS.filter(function(c){ return pasaFiltro(c, keys); });

  grid.innerHTML = lista.length
    ? lista.map(function(c){ return keys.has(claveCarta(c)) ? cardTileHTML(c) : lockedTileHTML(c); }).join('')
    : '<p class="empty-state">No hay cartas con esos filtros.</p>';

  const count = document.getElementById('colCount');
  if(count) count.textContent = coleccionadas + ' / ' + total + ' coleccionadas · mostrando ' + lista.length;

  const fill = document.getElementById('albumFill');
  const pct = total > 0 ? Math.round((coleccionadas / total) * 100) : 0;
  if(fill) fill.style.width = pct + '%';
  const progress = document.getElementById('albumProgressText');
  if(progress) progress.textContent = coleccionadas + ' / ' + total + ' coleccionadas';

  $$('.card-tile[data-clave]').forEach(function(t){
    t.addEventListener('click', function(){ abrirCarta(t.dataset.clave); });
  });
}

function resetModalTilt(){
  const mc = document.getElementById('modalCard');
  if(!mc) return;
  mc.classList.remove('is-tilting');
  mc.style.transform = '';
  mc.style.removeProperty('--mx');
  mc.style.removeProperty('--my');
}

function abrirCarta(clave){
  const c = CARTAS.find(function(x){ return claveCarta(x) === clave; });
  if(!c) return;
  const modal = document.getElementById('cardModal');
  const mc = document.getElementById('modalCard');
  const info = document.getElementById('modalInfo');
  if(!modal || !mc || !info) return;
  ultimoFoco = document.activeElement;
  resetModalTilt();
  if(c.img){
    mc.innerHTML = '<img src="' + c.img + '" alt="' + c.nom + '">';
  }else{
    mc.innerHTML = '<div class="card-scene"><div class="card"><div class="card-face front ' + claseCarta(c) + '">' + frontHTML(c) + '</div></div></div>';
  }
  info.innerHTML = '<h3>' + c.nom + '</h3>' +
    '<p><b>OVR</b> ' + ovrDe(c) + '</p>' +
    '<p><b>Set</b> ' + nombreEstilo(estiloDe(c)).replace(/^Set /, '') + '</p>' +
    (c.cls ? '<p><b>Clase</b> ' + c.cls + '</p>' : '') +
    (c.equipo ? '<p><b>Equipo</b> ' + c.equipo + '</p>' : '') +
    (c.jugador ? '<p><b>Jugador</b> ' + c.jugador + '</p>' : '') +
    (c.pais ? '<p><b>País</b> ' + c.pais + '</p>' : '') +
    (c.img ? '<p style="margin-top:14px;font-size:.8rem">Carta del set dorado · imagen final</p>' : '') +
    (HOVER && !RM ? '<p class="modal-hint">Mueve el mouse sobre la carta</p>' : '');
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  const close = modal.querySelector('.modal-close');
  if(close) close.focus();
  sClick();
}

function cerrarModal(){
  const modal = document.getElementById('cardModal');
  if(!modal) return;
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
  resetModalTilt();
  if(ultimoFoco && typeof ultimoFoco.focus === 'function') ultimoFoco.focus();
}

let resetFoco = null;

function abrirReset(){
  const modal = document.getElementById('resetModal');
  if(!modal) return;
  const title = document.getElementById('resetTitle');
  const desc = document.getElementById('resetDesc');
  const confirm = document.getElementById('confirmReset');
  const n = cartasColeccionadas();
  resetFoco = document.activeElement;
  if(title) title.textContent = n === 0 ? 'Colección vacía' : '¿Reiniciar colección?';
  if(desc){
    if(n === 0){
      desc.textContent = 'Todavía no tienes cartas conseguidas. Abre un sobre para empezar tu colección.';
    }else{
      desc.innerHTML = 'Se perderán <b>' + n + '</b> ' + (n === 1 ? 'carta conseguida' : 'cartas conseguidas') +
        ' en este navegador. Esta acción no se puede deshacer.';
    }
  }
  if(confirm) confirm.disabled = n === 0;
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('confirm-open');
  const cancel = document.getElementById('resetCancel');
  if(cancel) setTimeout(function(){ cancel.focus(); }, 30);
}

function cerrarReset(){
  const modal = document.getElementById('resetModal');
  if(!modal) return;
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('confirm-open');
  if(resetFoco && typeof resetFoco.focus === 'function') resetFoco.focus();
}

function confirmarReset(){
  resetColeccion();
  renderColeccion();
  cerrarReset();
  toast('Colección reiniciada');
}

function initColeccion(){
  renderColeccion();
  const s = document.getElementById('colSearch');
  const set = document.getElementById('colSet');
  const ovr = document.getElementById('colOvr');
  const estado = document.getElementById('colEstado');
  const reset = document.getElementById('resetAlbum');
  if(s) s.addEventListener('input', function(e){ colFiltro.texto = e.target.value; renderColeccion(); });
  if(set) set.addEventListener('change', function(e){ colFiltro.set = e.target.value; renderColeccion(); });
  if(ovr) ovr.addEventListener('change', function(e){ colFiltro.ovr = e.target.value; renderColeccion(); });
  if(estado) estado.addEventListener('change', function(e){ colFiltro.estado = e.target.value; renderColeccion(); });
  if(reset) reset.addEventListener('click', abrirReset);

  const tiltCard = document.getElementById('modalCard');
  if(tiltCard && HOVER && !RM){
    tiltCard.addEventListener('pointermove', function(e){
      if(e.pointerType === 'touch') return;
      const r = tiltCard.getBoundingClientRect();
      if(!r.width || !r.height) return;
      const px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      const py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
      const rx = (0.5 - py) * 24;
      const ry = (px - 0.5) * 24;
      const tx = (px - 0.5) * 20;
      const ty = (py - 0.5) * 16;
      tiltCard.classList.add('is-tilting');
      tiltCard.style.transform = 'perspective(1100px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) +
        'deg) translate3d(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px,0)';
      tiltCard.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
      tiltCard.style.setProperty('--my', (py * 100).toFixed(1) + '%');
    });
    tiltCard.addEventListener('pointerleave', resetModalTilt);
    tiltCard.addEventListener('pointercancel', resetModalTilt);
  }

  const resetModal = document.getElementById('resetModal');
  if(resetModal){
    resetModal.querySelectorAll('[data-reset-close]').forEach(function(el){ el.addEventListener('click', cerrarReset); });
    const confirm = document.getElementById('confirmReset');
    if(confirm) confirm.addEventListener('click', confirmarReset);
    resetModal.addEventListener('keydown', function(e){
      if(e.key !== 'Tab') return;
      const f = resetModal.querySelectorAll('button:not(:disabled)');
      if(!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if(e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
      else if(!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
    });
    document.addEventListener('keydown', function(e){
      if(e.key === 'Escape' && resetModal.classList.contains('open')) cerrarReset();
    });
  }

  const modal = document.getElementById('cardModal');
  if(modal){
    modal.querySelectorAll('[data-close]').forEach(function(el){ el.addEventListener('click', cerrarModal); });
    modal.addEventListener('keydown', function(e){
      if(e.key === 'Tab'){
        e.preventDefault();
        const close = modal.querySelector('.modal-close');
        if(close) close.focus();
      }
    });
    document.addEventListener('keydown', function(e){ if(e.key === 'Escape') cerrarModal(); });
  }
}

document.addEventListener('DOMContentLoaded', initColeccion);
