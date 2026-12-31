'use strict';
/* ════════════════════════════════════════════════════════════════
   LIGA ABIERTA · FASE 7
   - Lobby real con perfiles de Supabase
   - Retos con aceptación / rechazo / cancelación
   - Mis partidos online (cuentan o amistosos)
   - Clasificación de ejemplo (la tabla real llega en la Fase 8)
   ════════════════════════════════════════════════════════════════ */
const LIGA_DEMO = [
  { nombre:'Hannah',  liga:'laliga',     equipo:'Real Madrid',            pj:12, g:8, e:2, p:2, gf:24, gc:12, forma:['w','w','d','w','l'] },
  { nombre:'Aurelio', liga:'premier',    equipo:'Liverpool',              pj:11, g:7, e:2, p:2, gf:21, gc:10, forma:['w','d','w','w','d'] },
  { nombre:'Kael',    liga:'bundesliga', equipo:'Bayern Múnich',          pj:10, g:6, e:1, p:3, gf:18, gc:13, forma:['w','l','w','d','w'] },
  { nombre:'Mara',    liga:'ligue1',     equipo:'Paris Saint-Germain',    pj:9,  g:5, e:2, p:2, gf:16, gc:9,  forma:['w','w','l','d','w'] },
  { nombre:'Nyx',     liga:'seriea',     equipo:'Inter',                  pj:12, g:6, e:4, p:2, gf:19, gc:11, forma:['d','w','d','w','w'] },
  { nombre:'Vharen',  liga:'ligamx',     equipo:'Tigres',                 pj:8,  g:4, e:1, p:3, gf:12, gc:11, forma:['l','w','d','l','w'] },
  { nombre:'Isolda',  liga:'argentina',  equipo:'River Plate',            pj:7,  g:3, e:2, p:2, gf:10, gc:9,  forma:['d','d','w','l','d'] },
  { nombre:'Zephyr',  liga:'brasil',     equipo:'Flamengo',               pj:3,  g:2, e:0, p:1, gf:5,  gc:3,  forma:['w','w','l'] }
];

let ligaCargando = false;
let ligaRepetir = false;
let ligaPanel = null;

function escHTML(v){
  return String(v == null ? '' : v).replace(/[&<>"']/g, function(c){
    return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c];
  });
}

function ptsDe(p){ return p.g * 3 + p.e; }
function dgDe(p){ return p.gf - p.gc; }
function ratioDe(p){ return p.pj ? ptsDe(p) / p.pj : 0; }

function crestRowHTML(p){
  const img = (p && p.liga && p.equipo) ? imgEquipo(p.liga, p.equipo) : null;
  if(img) return img;
  return '<span class="crest" style="--t1:#8a5a0b;--t2:#3a2404;color:#ffe08a"><b>?</b></span>';
}

function formHTML(forma){
  return '<div class="form-cell">' + forma.map(function(r){
    const cls = r === 'w' ? 'w' : (r === 'd' ? 'd' : 'l');
    const txt = r === 'w' ? 'G' : (r === 'd' ? 'E' : 'P');
    return '<span class="form-dot ' + cls + '" title="' + txt + '"></span>';
  }).join('') + '</div>';
}

function filaHTML(p, pos, provisional){
  return '<tr' + (p.nombre === 'Hannah' ? ' class="me"' : '') + '>' +
    '<td class="pos' + (pos === 1 ? ' top' : '') + '">' + pos + '</td>' +
    '<td><div class="player-cell">' + crestRowHTML(p) +
      '<div><span class="pname">' + escHTML(p.nombre) + '</span><small>' + escHTML(p.equipo) + '</small></div>' +
    '</div></td>' +
    '<td>' + p.pj + '</td>' +
    '<td class="col-g">' + p.g + '</td>' +
    '<td class="col-e">' + p.e + '</td>' +
    '<td class="col-p">' + p.p + '</td>' +
    '<td class="col-gf">' + p.gf + '</td>' +
    '<td class="col-gc">' + p.gc + '</td>' +
    '<td class="col-dg">' + (dgDe(p) > 0 ? '+' : '') + dgDe(p) + '</td>' +
    '<td class="pts">' + ptsDe(p) + '</td>' +
    '<td class="ratio">' + ratioDe(p).toFixed(2).replace('.', ',') + '</td>' +
    '<td class="col-forma">' + formHTML(p.forma) + '</td>' +
  '</tr>';
}

/* Clasificación de ejemplo (se reemplaza por la real en la Fase 8) */
function renderLigaDemo(){
  const body = document.getElementById('standingsBody');
  const prov = document.getElementById('provisionalBody');
  if(!body) return;

  const orden = LIGA_DEMO.slice().sort(function(a, b){
    const r = ratioDe(b) - ratioDe(a);
    if(Math.abs(r) > 0.0001) return r;
    const d = dgDe(b) - dgDe(a);
    if(d !== 0) return d;
    if(b.gf !== a.gf) return b.gf - a.gf;
    return a.nombre.localeCompare(b.nombre);
  });
  const clasificados = orden.filter(function(p){ return p.pj >= 5; });
  const provisionales = orden.filter(function(p){ return p.pj < 5; });

  body.innerHTML = clasificados.map(function(p, i){ return filaHTML(p, i + 1, false); }).join('');
  if(prov){
    prov.innerHTML = provisionales.length
      ? provisionales.map(function(p){ return filaHTML(p, '—', true); }).join('')
      : '<tr><td colspan="12" class="empty-state">Sin jugadores en clasificación provisional.</td></tr>';
  }
}

/* ════════════════ FASE 7 · ONLINE ════════════════ */

function ligaOnlineDisponible(){
  return typeof onlineConfigurado === 'function' && onlineConfigurado();
}

function setLigaStatus(texto, estado){
  const el = document.getElementById('ligaStatus');
  if(!el) return;
  el.textContent = texto;
  el.dataset.estado = estado || 'local';
}

function fechaCorta(iso){
  if(!iso) return '';
  try{
    const d = new Date(iso);
    if(isNaN(d.getTime())) return '';
    return d.toLocaleDateString('es-CO', { day:'2-digit', month:'2-digit' });
  }catch(e){ return ''; }
}

function renderMensajePanel(id, texto){
  const box = document.getElementById(id);
  if(box) box.innerHTML = '<p class="empty-state">' + escHTML(texto) + '</p>';
}

function renderLigaOffline(){
  setLigaStatus('Modo local · Supabase no disponible', 'error');
  const lobby = document.getElementById('lobby');
  if(lobby){
    lobby.innerHTML = '<p class="bench-note" style="text-align:left">No hay conexión con Supabase. Los retos y partidos online volverán cuando se recupere la conexión.</p>';
  }
  renderMensajePanel('retosPanel', 'Sin conexión con Supabase.');
  renderMensajePanel('misPartidos', 'Sin conexión con Supabase.');
}

function renderLobby(panel){
  const lobby = document.getElementById('lobby');
  if(!lobby) return;
  const lista = (panel && panel.lobby) || [];
  if(!lista.length){
    lobby.innerHTML = '<p class="bench-note" style="text-align:left">Aún no hay otros jugadores registrados. Cuando alguien entre a MI CLUB o abra un sobre aparecerá aquí.</p>';
    return;
  }
  lobby.innerHTML = lista.map(function(p){
    const nombre = escHTML(p.nombre);
    const equipo = p.equipo ? escHTML(p.equipo) : 'Sin equipo favorito';
    const enLinea = !!p.en_linea;
    const puedeRetar = !!p.tiene_xi;
    const tituloBoton = puedeRetar ? ('Retar a ' + nombre) : 'Aún no tiene XI guardado';
    return '<div class="lobby-row">' +
      crestRowHTML(p) +
      '<div class="lname">' + nombre + '<span class="lteam">' + equipo + '</span></div>' +
      '<span class="online-dot' + (enLinea ? '' : ' off') + '" title="' + (enLinea ? 'En línea' : 'Sin actividad reciente') + '"></span>' +
      '<button type="button" class="btn ghost small retar" data-id="' + escHTML(p.id) + '" data-nombre="' + nombre + '"' +
        (puedeRetar ? '' : ' disabled') + ' title="' + tituloBoton + '">RETAR</button>' +
    '</div>';
  }).join('');

  $$('.retar').forEach(function(b){
    b.addEventListener('click', function(){
      if(b.disabled) return;
      enviarReto(b.dataset.id, b.dataset.nombre, b);
    });
  });
}

async function enviarReto(rivalId, nombre, boton){
  if(!rivalId) return;
  if(boton){ boton.disabled = true; boton.textContent = '...'; }
  try{
    await onlineRetar(rivalId);
    sClick();
    toast('Reto enviado a ' + nombre);
    await refrescarLiga();
  }catch(err){
    toast(onlineMensajeError(err) || 'No se pudo enviar el reto');
    if(boton){ boton.disabled = false; boton.textContent = 'RETAR'; }
    await refrescarLiga();
  }
}

function renderRetos(panel){
  const box = document.getElementById('retosPanel');
  if(!box) return;
  const recibidos = (panel && panel.recibidos) || [];
  const enviados = (panel && panel.enviados) || [];
  if(!recibidos.length && !enviados.length){
    box.innerHTML = '<p class="empty-state">Sin retos pendientes. Reta a alguien del lobby.</p>';
    return;
  }

  let html = '';
  recibidos.forEach(function(r){
    const j = r.jugador || {};
    html += '<div class="reto-row">' +
      crestRowHTML(j) +
      '<div class="rinfo">' +
        '<span class="rtitle">' + escHTML(j.nombre) + ' te retó</span>' +
        '<span class="rsub">Acepta para jugar el partido o rechaza el reto.</span>' +
      '</div>' +
      '<div class="reto-actions">' +
        '<button type="button" class="btn gold small" data-accion="aceptar" data-id="' + escHTML(r.id) + '">ACEPTAR</button>' +
        '<button type="button" class="btn ghost small" data-accion="rechazar" data-id="' + escHTML(r.id) + '" data-nombre="' + escHTML(j.nombre) + '">RECHAZAR</button>' +
      '</div>' +
    '</div>';
  });
  enviados.forEach(function(r){
    const j = r.jugador || {};
    html += '<div class="reto-row">' +
      crestRowHTML(j) +
      '<div class="rinfo">' +
        '<span class="rtitle">Reto enviado a ' + escHTML(j.nombre) + '</span>' +
        '<span class="rsub">Esperando respuesta…</span>' +
      '</div>' +
      '<div class="reto-actions">' +
        '<button type="button" class="btn ghost small" data-accion="cancelar" data-id="' + escHTML(r.id) + '" data-nombre="' + escHTML(j.nombre) + '">CANCELAR</button>' +
      '</div>' +
    '</div>';
  });

  box.innerHTML = html;
  $$('#retosPanel [data-accion]').forEach(function(b){
    b.addEventListener('click', function(){
      accionReto(b.dataset.accion, b.dataset.id, b.dataset.nombre, b);
    });
  });
}

async function accionReto(accion, id, nombre, boton){
  if(!id) return;
  const textoOriginal = boton ? boton.textContent : '';
  if(boton){ boton.disabled = true; boton.textContent = '...'; }

  try{
    if(accion === 'aceptar'){
      const partido = await onlineAceptarReto(id);
      sClick();
      if(partido && partido.id){
        window.location.href = 'partido.html?online=' + encodeURIComponent(partido.id);
        return;
      }
      await refrescarLiga();
    }else if(accion === 'rechazar'){
      await onlineRechazarReto(id);
      sClick();
      toast('Reto rechazado');
      await refrescarLiga();
    }else if(accion === 'cancelar'){
      await onlineCancelarReto(id);
      sClick();
      toast('Reto cancelado');
      await refrescarLiga();
    }
  }catch(err){
    toast(onlineMensajeError(err) || 'No se pudo completar la acción');
    if(boton){ boton.disabled = false; boton.textContent = textoOriginal; }
    await refrescarLiga();
  }
}

function renderPartidos(panel){
  const box = document.getElementById('misPartidos');
  if(!box) return;
  const lista = (panel && panel.partidos) || [];
  if(!lista.length){
    box.innerHTML = '<p class="empty-state">Todavía no has jugado partidos online. Reta a alguien del lobby.</p>';
    return;
  }

  box.innerHTML = lista.map(function(p){
    const local = p.local || {};
    const visitante = p.visitante || {};
    const rival = p.soy_local ? visitante : local;
    const finalizado = p.estado === 'finalizado' && p.goles_local != null && p.goles_rival != null;
    const marcador = finalizado ? (p.goles_local + ' - ' + p.goles_rival) : 'EN JUEGO';
    const fecha = fechaCorta(p.created_at);
    const sub = (p.soy_local ? 'Local' : 'Visitante') +
      (fecha ? ' · ' + fecha : '') +
      (rival.equipo ? ' · ' + escHTML(rival.equipo) : '');
    return '<div class="partido-row">' +
      crestRowHTML(rival) +
      '<div class="rinfo">' +
        '<span class="rtitle">' + escHTML(local.nombre) + ' vs ' + escHTML(visitante.nombre) + '</span>' +
        '<span class="rsub">' + sub + '</span>' +
      '</div>' +
      '<span class="match-score">' + marcador + '</span>' +
      '<span class="badge ' + (p.cuenta ? 'cuenta' : 'amistoso') + '">' + (p.cuenta ? 'Cuenta' : 'Amistoso') + '</span>' +
      (!finalizado ? '<span class="badge enjuego">En juego</span>' : '') +
      '<div class="partido-actions">' +
        '<button type="button" class="btn ghost small ' + (finalizado ? 'ver-partido' : 'jugar-partido') + '" data-id="' + escHTML(p.id) + '">' +
          (finalizado ? 'VER' : 'JUGAR') +
        '</button>' +
      '</div>' +
    '</div>';
  }).join('');

  $$('#misPartidos [data-id]').forEach(function(b){
    b.addEventListener('click', function(){
      window.location.href = 'partido.html?online=' + encodeURIComponent(b.dataset.id);
    });
  });
}

async function refrescarLiga(){
  if(!ligaOnlineDisponible()){
    renderLigaOffline();
    return;
  }
  if(ligaCargando){
    ligaRepetir = true;
    return;
  }
  ligaCargando = true;
  setLigaStatus('Actualizando liga…', 'sync');
  try{
    const panel = await onlineLigaPanel();
    ligaPanel = panel;
    renderLobby(panel);
    renderRetos(panel);
    renderPartidos(panel);
    const nombre = (panel.perfil && panel.perfil.nombre) || 'JUGADOR';
    setLigaStatus('Conectado como ' + nombre + ' · retos y partidos al día', 'ok');
  }catch(err){
    const msg = onlineMensajeError(err);
    console.warn('[Hyperion liga]', msg);
    setLigaStatus('Sin conexión con Supabase · ' + msg, 'error');
    if(!ligaPanel){
      const lobby = document.getElementById('lobby');
      if(lobby) lobby.innerHTML = '<p class="bench-note" style="text-align:left">No se pudo conectar con Supabase. Se reintentará automáticamente.</p>';
      renderMensajePanel('retosPanel', 'No se pudo conectar con Supabase.');
      renderMensajePanel('misPartidos', 'No se pudo conectar con Supabase.');
    }
  }finally{
    ligaCargando = false;
    if(ligaRepetir){
      ligaRepetir = false;
      setTimeout(refrescarLiga, 0);
    }
  }
}

async function sincronizarLiga(){
  if(!ligaOnlineDisponible()){
    renderLigaOffline();
    return;
  }
  try{
    if(typeof onlineGuardarEquipo === 'function') await onlineGuardarEquipo();
  }catch(e){}
  await refrescarLiga();
}

async function initLiga(){
  renderLigaDemo();
  if(!ligaOnlineDisponible()){
    renderLigaOffline();
    return;
  }
  setLigaStatus('Conectando con Supabase…', 'sync');
  await sincronizarLiga();

  setInterval(function(){
    if(document.hidden) return;
    sincronizarLiga();
  }, 45000);

  document.addEventListener('visibilitychange', function(){
    if(!document.hidden) sincronizarLiga();
  });
  window.addEventListener('online', function(){ sincronizarLiga(); });
}

document.addEventListener('DOMContentLoaded', initLiga);
