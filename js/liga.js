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
  const clases = [];
  if(meId && p.id === meId) clases.push('me');
  clases.push('fila-clickable');
  return '<tr class="' + clases.join(' ') + '" data-jugador-id="' + escHTML(p.id) + '" tabindex="0">' +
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
  if(!filas.length){
    const vacio = '<tr><td colspan="12" class="empty-state">No hay ningún equipo en ese momento.</td></tr>';
    body.innerHTML = vacio;
    if(prov) prov.innerHTML = vacio;
    return;
  }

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

  activarFilasJugador();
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

function fechaLarga(iso){
  if(!iso) return '';
  try{
    const d = new Date(iso);
    if(isNaN(d.getTime())) return '';
    return d.toLocaleDateString('es-CO', { day:'2-digit', month:'short', year:'numeric' });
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
    lobby.innerHTML = '<p class="empty-state" style="text-align:left">No hay ningún equipo en ese momento.</p>';
    return;
  }
  lobby.innerHTML = lista.map(function(p){
    const nombre = escHTML(p.nombre);
    const equipo = p.equipo ? escHTML(p.equipo) : 'Sin equipo favorito';
    const enLinea = !!p.en_linea;
    const titulo = (p.tiene_xi ? '' : 'Sin XI guardado · ') + 'Ver ficha de ' + nombre;
    return '<button type="button" class="lobby-row lobby-btn" data-jugador-id="' + escHTML(p.id) + '" title="' + titulo + '">' +
      crestRowHTML(p) +
      '<span class="lname">' + nombre + '<span class="lteam">' + equipo + '</span></span>' +
      '<span class="online-dot' + (enLinea ? '' : ' off') + '" title="' + (enLinea ? 'En línea' : 'Sin actividad reciente') + '"></span>' +
      '<span class="lobby-go">VER ▸</span>' +
    '</button>';
  }).join('');

  $$('.lobby-btn').forEach(function(b){
    b.addEventListener('click', function(){ abrirFichaJugador(b.dataset.jugadorId); });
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

/* ════════════════ FASE 9 · FICHA PÚBLICA DE JUGADOR ════════════════ */
let fichaActual = null;
let fichaUltimoFoco = null;

function activarFilasJugador(){
  $$('.fila-clickable[data-jugador-id]').forEach(function(tr){
    tr.addEventListener('click', function(){ abrirFichaJugador(tr.dataset.jugadorId); });
    tr.addEventListener('keydown', function(e){
      if(e.key === 'Enter' || e.key === ' '){
        e.preventDefault();
        abrirFichaJugador(tr.dataset.jugadorId);
      }
    });
  });
}

function jugadorBase(id){
  if(ligaPanel && ligaPanel.perfil && ligaPanel.perfil.id === id){
    return Object.assign({ esYo:true }, ligaPanel.perfil);
  }
  const deLobby = ligaPanel && (ligaPanel.lobby || []).find(function(p){ return p.id === id; });
  if(deLobby) return deLobby;
  const deTabla = ligaClasificacion && (ligaClasificacion.jugadores || []).find(function(p){ return p.id === id; });
  return deTabla || null;
}

function mapaJugadores(){
  const map = {};
  const add = function(j){
    if(!j || !j.id) return;
    map[j.id] = Object.assign({}, map[j.id] || {}, j);
  };
  ((ligaClasificacion && ligaClasificacion.jugadores) || []).forEach(add);
  if(ligaPanel){
    if(ligaPanel.perfil) add(ligaPanel.perfil);
    (ligaPanel.lobby || []).forEach(add);
  }
  return map;
}

function fichaPerfilActual(){
  return Object.assign({}, (fichaActual && fichaActual.base) || {}, (fichaActual && fichaActual.perfil) || {});
}

function iniciarFichaEventos(){
  const modal = document.getElementById('playerModal');
  if(!modal) return;
  const close = document.getElementById('pmClose');
  if(close) close.addEventListener('click', cerrarFichaJugador);
  modal.querySelectorAll('[data-player-close]').forEach(function(el){
    el.addEventListener('click', cerrarFichaJugador);
  });
  modal.querySelectorAll('.pm-tab').forEach(function(tab){
    tab.addEventListener('click', function(){ activarTabFicha(tab.dataset.tab, true); });
  });
  document.addEventListener('keydown', function(e){
    if(e.key === 'Escape' && fichaActual) cerrarFichaJugador();
  });
}

function abrirFichaJugador(id){
  if(!id) return;
  const modal = document.getElementById('playerModal');
  if(!modal) return;
  const base = jugadorBase(id);
  if(!base){ toast('Jugador no encontrado'); return; }

  fichaUltimoFoco = document.activeElement;
  fichaActual = {
    id: id, base: base, perfil: null, equipo: null,
    cargando: true, error: null, tab: 'perfil'
  };
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('modal-open');
  activarTabFicha('perfil', false);
  const close = document.getElementById('pmClose');
  if(close) close.focus();

  if(typeof onlineLigaJugador !== 'function'){
    fichaActual.cargando = false;
    fichaActual.error = 'Sin conexión con Supabase';
    renderFichaJugador();
    return;
  }

  onlineLigaJugador(id).then(function(data){
    if(!fichaActual || fichaActual.id !== id) return;
    fichaActual.perfil = data.perfil || null;
    fichaActual.equipo = data.equipo || null;
    fichaActual.cargando = false;
    fichaActual.error = null;
    renderFichaJugador();
  }).catch(function(err){
    if(!fichaActual || fichaActual.id !== id) return;
    fichaActual.cargando = false;
    fichaActual.error = onlineMensajeError(err);
    renderFichaJugador();
    toast('No se pudo cargar la ficha completa');
  });
}

function cerrarFichaJugador(){
  const modal = document.getElementById('playerModal');
  if(!modal) return;
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('modal-open');
  fichaActual = null;
  if(fichaUltimoFoco && typeof fichaUltimoFoco.focus === 'function'){
    try{ fichaUltimoFoco.focus(); }catch(e){}
  }
  fichaUltimoFoco = null;
}

function activarTabFicha(tab, enfocar){
  if(!fichaActual) return;
  if(['perfil', 'carrera', 'cartas'].indexOf(tab) === -1) tab = 'perfil';
  fichaActual.tab = tab;

  const modal = document.getElementById('playerModal');
  if(!modal) return;
  modal.querySelectorAll('.pm-tab').forEach(function(b){
    const activo = b.dataset.tab === tab;
    b.classList.toggle('active', activo);
    b.setAttribute('aria-selected', activo ? 'true' : 'false');
    b.tabIndex = activo ? 0 : -1;
    if(activo && enfocar) b.focus();
  });
  const paneles = { perfil:'pmPanelPerfil', carrera:'pmPanelCarrera', cartas:'pmPanelCartas' };
  Object.keys(paneles).forEach(function(k){
    const p = document.getElementById(paneles[k]);
    if(p) p.classList.toggle('active', k === tab);
  });
  renderFichaJugador();
}

function renderFichaJugador(){
  if(!fichaActual) return;
  renderFichaCabecera();
  renderFichaAcciones();
  if(fichaActual.tab === 'carrera') renderFichaCarrera();
  else if(fichaActual.tab === 'cartas') renderFichaCartas();
  else renderFichaPerfil();
}

function renderFichaCabecera(){
  const j = fichaPerfilActual();
  const esYo = !!(fichaActual.base && fichaActual.base.esYo);
  const crest = document.getElementById('pmCrest');
  const kicker = document.getElementById('pmKicker');
  const name = document.getElementById('pmName');
  const team = document.getElementById('pmTeam');
  const online = document.getElementById('pmOnline');

  if(crest) crest.innerHTML = crestRowHTML(j);
  if(kicker) kicker.textContent = esYo ? 'TU FICHA' : 'FICHA DE JUGADOR';
  if(name) name.textContent = j.nombre || 'JUGADOR';
  if(team){
    const e = (j.liga && j.equipo) ? equipoDe(j.liga, j.equipo) : null;
    const l = (j.liga) ? ligaDe(j.liga) : null;
    team.textContent = e ? (e.nom + (l ? ' · ' + l.nombre : '')) : 'Sin equipo favorito';
  }
  if(online){
    if(esYo){
      online.innerHTML = '<span class="online-dot"></span> TÚ';
    }else{
      let enLinea = !!j.en_linea;
      if(j.last_seen_at){
        const t = new Date(j.last_seen_at).getTime();
        enLinea = isFinite(t) && (Date.now() - t) < 5 * 60 * 1000;
      }
      online.innerHTML = '<span class="online-dot' + (enLinea ? '' : ' off') + '"></span> ' + (enLinea ? 'EN LÍNEA' : 'SIN ACTIVIDAD');
    }
  }
}

function renderFichaAcciones(){
  const box = document.getElementById('pmActions');
  if(!box || !fichaActual) return;
  const j = fichaPerfilActual();
  const esYo = !!(fichaActual.base && fichaActual.base.esYo);

  if(esYo){
    box.innerHTML = '<span class="pm-action-note">Esta es tu ficha pública. Así te ven los demás jugadores.</span>';
    return;
  }

  const recibido = (ligaPanel && (ligaPanel.recibidos || []).find(function(r){
    return r.jugador && r.jugador.id === fichaActual.id;
  })) || null;
  const enviado = (ligaPanel && (ligaPanel.enviados || []).find(function(r){
    return r.jugador && r.jugador.id === fichaActual.id;
  })) || null;
  const nombre = escHTML(j.nombre || 'JUGADOR');

  let tieneXI;
  if(fichaActual.perfil || !fichaActual.cargando) tieneXI = !!fichaActual.equipo;
  else tieneXI = !!(fichaActual.base && fichaActual.base.tiene_xi);

  if(recibido){
    box.innerHTML =
      '<button type="button" class="btn gold small" data-ficha-accion="aceptar" data-reto-id="' + escHTML(recibido.id) + '">ACEPTAR RETO</button>' +
      '<button type="button" class="btn ghost small" data-ficha-accion="rechazar" data-reto-id="' + escHTML(recibido.id) + '">RECHAZAR</button>' +
      '<span class="pm-action-note">' + nombre + ' te retó.</span>';
  }else if(enviado){
    box.innerHTML =
      '<button type="button" class="btn ghost small" data-ficha-accion="cancelar" data-reto-id="' + escHTML(enviado.id) + '">CANCELAR RETO</button>' +
      '<span class="pm-action-note">Reto enviado · esperando respuesta.</span>';
  }else if(fichaActual.cargando && fichaActual.base && fichaActual.base.tiene_xi === undefined){
    box.innerHTML = '<span class="pm-action-note">Cargando ficha…</span>';
  }else if(!tieneXI){
    box.innerHTML =
      '<button type="button" class="btn ghost small" disabled>SIN XI</button>' +
      '<span class="pm-action-note">Aún no ha guardado su once.</span>';
  }else{
    box.innerHTML = '<button type="button" class="btn gold small" data-ficha-accion="retar">RETAR</button>';
  }

  $$('#pmActions [data-ficha-accion]').forEach(function(b){
    b.addEventListener('click', function(){
      if(!fichaActual) return;
      const accion = b.dataset.fichaAccion;
      const nombreActual = fichaPerfilActual().nombre || 'JUGADOR';
      if(accion === 'retar') enviarReto(fichaActual.id, nombreActual, b);
      else accionReto(accion, b.dataset.retoId, nombreActual, b);
    });
  });
}

function renderFichaPerfil(){
  const box = document.getElementById('pmPanelPerfil');
  if(!box || !fichaActual) return;
  const j = fichaPerfilActual();
  const filas = calcularClasificacion(ligaClasificacion || { jugadores: [], partidos: [] });
  const fila = filas.find(function(f){ return f.id === fichaActual.id; }) || null;
  let html = '';

  if(fila){
    let puesto = 'Prov.';
    if(fila.pj >= 5){
      const principal = filas.filter(function(f){ return f.pj >= 5; });
      puesto = '#' + (principal.findIndex(function(f){ return f.id === fila.id; }) + 1);
    }
    html += '<div class="ficha-stats">' +
      '<div class="ficha-stat"><b>' + escHTML(puesto) + '</b><span>Puesto</span></div>' +
      '<div class="ficha-stat"><b>' + fila.pj + '</b><span>PJ</span></div>' +
      '<div class="ficha-stat"><b>' + fila.g + '</b><span>G</span></div>' +
      '<div class="ficha-stat"><b>' + fila.e + '</b><span>E</span></div>' +
      '<div class="ficha-stat"><b>' + fila.p + '</b><span>P</span></div>' +
      '<div class="ficha-stat"><b>' + fila.gf + '</b><span>GF</span></div>' +
      '<div class="ficha-stat"><b>' + fila.gc + '</b><span>GC</span></div>' +
      '<div class="ficha-stat"><b>' + (fila.dg > 0 ? '+' : '') + fila.dg + '</b><span>DG</span></div>' +
      '<div class="ficha-stat"><b>' + fila.pts + '</b><span>Pts</span></div>' +
      '<div class="ficha-stat"><b>' + (fila.pts / fila.pj).toFixed(2).replace('.', ',') + '</b><span>Pts/PJ</span></div>' +
      '<div class="ficha-stat"><b>' + formHTML(fila.forma) + '</b><span>Forma</span></div>' +
    '</div>';
  }else{
    html += '<p class="pm-empty">Todavía no tiene partidos contados.</p>';
  }

  const extra = [];
  extra.push('<span>Equipo favorito: <b>' + escHTML(j.equipo || 'Sin equipo') + '</b></span>');
  const miembro = fechaLarga(j.created_at);
  if(miembro) extra.push('<span>Miembro desde: <b>' + escHTML(miembro) + '</b></span>');
  if(j.packs_opened != null) extra.push('<span>Sobres abiertos: <b>' + Number(j.packs_opened) + '</b></span>');
  html += '<div class="ficha-meta">' + extra.join('') + '</div>';

  if(fila && fila.pj > 0 && fila.pj < 5){
    const faltan = 5 - fila.pj;
    html += '<p class="pm-note">Clasificación provisional: necesita ' + faltan + ' partido' + (faltan === 1 ? '' : 's') +
      ' contado' + (faltan === 1 ? '' : 's') + ' más para entrar en la clasificación principal.</p>';
  }
  if(fichaActual.error){
    html += '<p class="pm-note">No se pudo cargar la ficha completa: ' + escHTML(fichaActual.error) + '</p>';
  }
  box.innerHTML = html;
}

function renderFichaCarrera(){
  const box = document.getElementById('pmPanelCarrera');
  if(!box || !fichaActual) return;
  const partidos = ((ligaClasificacion && ligaClasificacion.partidos) || []).filter(function(m){
    return m.local_id === fichaActual.id || m.visitante_id === fichaActual.id;
  }).slice().sort(function(a, b){
    const fa = a.finalizado_at || '';
    const fb = b.finalizado_at || '';
    if(fa < fb) return 1;
    if(fa > fb) return -1;
    return 0;
  });

  if(!partidos.length){
    box.innerHTML = '<p class="pm-empty">Aún no tiene partidos contados.</p>';
    return;
  }

  const mapa = mapaJugadores();
  const html = partidos.map(function(m){
    const esLocal = m.local_id === fichaActual.id;
    const rivalId = esLocal ? m.visitante_id : m.local_id;
    const rival = mapa[rivalId] || { nombre: 'Rival' };
    const gf = Number(esLocal ? m.goles_local : m.goles_rival);
    const gc = Number(esLocal ? m.goles_rival : m.goles_local);
    const res = gf > gc ? 'w' : (gf < gc ? 'l' : 'd');
    const resTxt = res === 'w' ? 'G' : (res === 'l' ? 'P' : 'E');
    const resTitle = res === 'w' ? 'Victoria' : (res === 'l' ? 'Derrota' : 'Empate');
    const sub = [];
    if(rival.equipo) sub.push(escHTML(rival.equipo));
    const fecha = fechaLarga(m.finalizado_at);
    if(fecha) sub.push(escHTML(fecha));
    return '<div class="ficha-match">' +
      crestRowHTML(rival) +
      '<div class="fm-info">' +
        '<span class="fm-rival">vs ' + escHTML(rival.nombre || 'Rival') + '</span>' +
        '<span class="fm-sub">' + sub.join(' · ') + '</span>' +
      '</div>' +
      '<span class="fm-score">' + gf + ' - ' + gc + '</span>' +
      '<span class="fm-res ' + res + '" title="' + resTitle + '">' + resTxt + '</span>' +
    '</div>';
  }).join('');

  box.innerHTML = '<p class="pm-note" style="margin-top:0;margin-bottom:10px">' + partidos.length +
    ' partido' + (partidos.length === 1 ? '' : 's') + ' contado' + (partidos.length === 1 ? '' : 's') +
    ' · más reciente primero</p>' + html;
}

function renderFichaCartas(){
  const box = document.getElementById('pmPanelCartas');
  if(!box || !fichaActual) return;
  if(fichaActual.cargando && !fichaActual.equipo){
    box.innerHTML = '<p class="pm-empty">Cargando cartas…</p>';
    return;
  }
  if(fichaActual.error && !fichaActual.equipo){
    box.innerHTML = '<p class="pm-empty">No se pudieron cargar las cartas.</p>';
    return;
  }
  const eq = fichaActual.equipo;
  if(!eq || !Array.isArray(eq.xi) || !eq.xi.length){
    box.innerHTML = '<p class="pm-empty">Aún no ha guardado su XI.</p>';
    return;
  }

  const form = (typeof FORMACIONES !== 'undefined' && FORMACIONES[eq.formacion]) ? eq.formacion : '4-3-3';
  const coords = (typeof FORMACIONES !== 'undefined' && FORMACIONES[form]) ? FORMACIONES[form] : [];
  const cartas = eq.xi.map(function(k){
    if(typeof CARTAS === 'undefined' || typeof claveCarta !== 'function') return null;
    return CARTAS.find(function(c){ return claveCarta(c) === k; }) || null;
  });

  const slots = coords.map(function(s, i){
    const c = cartas[i];
    return '<div class="ficha-slot" style="left:' + s.x + '%;top:' + s.y + '%">' +
      (c ? miniCardHTML(c) : '<span class="slot-empty">' + s.z + '</span>') +
      '<span class="slot-zone">' + s.z + '</span>' +
    '</div>';
  }).join('');

  box.innerHTML = '<div class="ficha-pitch-wrap">' +
    '<p class="pm-note" style="margin-top:0">XI titular · formación <b>' + escHTML(form) + '</b></p>' +
    '<div class="ficha-pitch">' + slots + '</div>' +
  '</div>';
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
    if(fichaActual) renderFichaJugador();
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
  iniciarFichaEventos();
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
