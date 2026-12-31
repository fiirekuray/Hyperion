'use strict';
/* ════════════════════════════════════════════════════════════════
   LIGA ABIERTA · FASE 7
   - Lobby real con perfiles de Supabase
   - Retos con aceptación / rechazo / cancelación
   - Mis partidos online (cuentan o amistosos)
   - Clasificación de ejemplo (la tabla real llega en la Fase 8)
   ════════════════════════════════════════════════════════════════ */
let ligaCargando = false;
let ligaRepetir = false;
let ligaPanel = null;
let ligaClasificacion = null;

function escHTML(v){
  return String(v == null ? '' : v).replace(/[&<>"']/g, function(c){
    return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c];
  });
}

function ptsDe(p){ return p.pts; }
function dgDe(p){ return p.gf - p.gc; }
function ratioDe(p){ return p.pj ? p.pts / p.pj : 0; }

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

function filaHTML(p, pos, provisional, meId){
  const equipo = p.equipo ? escHTML(p.equipo) : 'Sin equipo';
  return '<tr' + (meId && p.id === meId ? ' class="me"' : '') + '>' +
    '<td class="pos' + (pos === 1 ? ' top' : '') + '">' + pos + '</td>' +
    '<td><div class="player-cell">' + crestRowHTML(p) +
      '<div><span class="pname">' + escHTML(p.nombre) + '</span><small>' + equipo + '</small></div>' +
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

/* ════════════════ FASE 8 · CLASIFICACIÓN REAL ════════════════ */

/* Ordena por Pts/PJ, DG, GF y, si siguen empatados, mini-liga directa */
function compararBase(a, b){
  const izq = a.pts * b.pj;
  const der = b.pts * a.pj;
  if(izq !== der) return der - izq;
  if(a.dg !== b.dg) return b.dg - a.dg;
  if(a.gf !== b.gf) return b.gf - a.gf;
  return 0;
}
function mismaBase(a, b){
  return (a.pts * b.pj === b.pts * a.pj) && a.dg === b.dg && a.gf === b.gf;
}
function compararNombre(a, b){
  return String(a.nombre || '').localeCompare(String(b.nombre || ''), 'es', { sensitivity:'base' });
}

function ordenarTabla(filas, partidos){
  const base = filas.slice().sort(function(a, b){
    return compararBase(a, b) || compararNombre(a, b);
  });
  const salida = [];
  let i = 0;
  while(i < base.length){
    let j = i + 1;
    while(j < base.length && mismaBase(base[i], base[j])) j++;
    const grupo = base.slice(i, j);
    if(grupo.length > 1){
      const ids = new Set(grupo.map(function(x){ return x.id; }));
      const mini = {};
      grupo.forEach(function(x){ mini[x.id] = { pts:0, gf:0, gc:0 }; });
      (partidos || []).forEach(function(m){
        if(!ids.has(m.local_id) || !ids.has(m.visitante_id)) return;
        if(m.local_id === m.visitante_id) return;
        const gl = Number(m.goles_local);
        const gr = Number(m.goles_rival);
        if(!isFinite(gl) || !isFinite(gr)) return;
        const a = mini[m.local_id];
        const b = mini[m.visitante_id];
        if(!a || !b) return;
        a.gf += gl; a.gc += gr;
        b.gf += gr; b.gc += gl;
        if(gl > gr) a.pts += 3;
        else if(gl < gr) b.pts += 3;
        else { a.pts += 1; b.pts += 1; }
      });
      grupo.sort(function(a, b){
        const ma = mini[a.id];
        const mb = mini[b.id];
        return (mb.pts - ma.pts) ||
          ((mb.gf - mb.gc) - (ma.gf - ma.gc)) ||
          (mb.gf - ma.gf) ||
          compararNombre(a, b);
      });
    }
    salida.push.apply(salida, grupo);
    i = j;
  }
  return salida;
}

/* Construye la tabla con todos los partidos contados y finalizados */
function calcularClasificacion(data){
  const jugadores = (data && data.jugadores) || [];
  const partidos = ((data && data.partidos) || []).slice().sort(function(a, b){
    const fa = a.finalizado_at || '';
    const fb = b.finalizado_at || '';
    if(fa < fb) return -1;
    if(fa > fb) return 1;
    return 0;
  });
  const mapa = {};
  jugadores.forEach(function(j){
    if(!j || !j.id) return;
    mapa[j.id] = {
      id: j.id,
      nombre: j.nombre || 'JUGADOR',
      equipo: j.equipo || null,
      liga: j.liga || null,
      pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0, dg: 0, pts: 0, forma: []
    };
  });

  partidos.forEach(function(m){
    const local = mapa[m.local_id];
    const visitante = mapa[m.visitante_id];
    if(!local || !visitante) return;
    const gl = Number(m.goles_local);
    const gr = Number(m.goles_rival);
    if(!isFinite(gl) || !isFinite(gr)) return;

    local.pj++; visitante.pj++;
    local.gf += gl; local.gc += gr;
    visitante.gf += gr; visitante.gc += gl;

    if(gl > gr){
      local.g++; local.pts += 3; visitante.p++;
      local.forma.push('w'); visitante.forma.push('l');
    }else if(gl < gr){
      visitante.g++; visitante.pts += 3; local.p++;
      local.forma.push('l'); visitante.forma.push('w');
    }else{
      local.e++; visitante.e++;
      local.pts += 1; visitante.pts += 1;
      local.forma.push('d'); visitante.forma.push('d');
    }
  });

  const filas = [];
  Object.keys(mapa).forEach(function(id){
    const f = mapa[id];
    if(f.pj <= 0) return;
    f.dg = f.gf - f.gc;
    f.forma = f.forma.slice(-5).reverse(); // de la más reciente a la más antigua
    filas.push(f);
  });

  return ordenarTabla(filas, partidos);
}

function renderClasificacionMensaje(texto){
  const body = document.getElementById('standingsBody');
  const prov = document.getElementById('provisionalBody');
  const fila = '<tr><td colspan="12" class="empty-state">' + escHTML(texto) + '</td></tr>';
  if(body) body.innerHTML = fila;
  if(prov) prov.innerHTML = fila;
}

function renderClasificacion(data, perfil){
  const body = document.getElementById('standingsBody');
  const prov = document.getElementById('provisionalBody');
  if(!body) return;

  const filas = calcularClasificacion(data);
  const meId = perfil && perfil.id;
  const principal = filas.filter(function(f){ return f.pj >= 5; });
  const provisionales = filas.filter(function(f){ return f.pj < 5; });

  body.innerHTML = principal.length
    ? principal.map(function(p, i){ return filaHTML(p, i + 1, false, meId); }).join('')
    : '<tr><td colspan="12" class="empty-state">Aún no hay jugadores con 5 partidos contados. La clasificación principal se llenará cuando completen el mínimo.</td></tr>';

  if(prov){
    prov.innerHTML = provisionales.length
      ? provisionales.map(function(p){ return filaHTML(p, '—', true, meId); }).join('')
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
  renderClasificacionMensaje('Sin conexión con Supabase.');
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
    try{
      const clas = await onlineLigaClasificacion();
      ligaClasificacion = clas;
      renderClasificacion(clas, panel.perfil);
    }catch(errClas){
      console.warn('[Hyperion liga] clasificación:', onlineMensajeError(errClas));
      renderClasificacionMensaje('No se pudo cargar la clasificación.');
    }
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
      renderClasificacionMensaje('No se pudo conectar con Supabase.');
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
  renderClasificacionMensaje('Cargando clasificación…');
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
