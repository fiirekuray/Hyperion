'use strict';
/* ════════════════════════════════════════════════════════════════
   SELECCIÓN DE EQUIPO FAVORITO · MI CLUB
   ════════════════════════════════════════════════════════════════ */
let ligaActiva = null;

const VISTAS = {
  perfil: function(){ return document.getElementById('vista-perfil'); },
  ligas:  function(){ return document.getElementById('screen-leagues'); },
  equipo: function(){ return document.getElementById('screen-team'); }
};

function showVista(name){
  Object.keys(VISTAS).forEach(function(k){
    const el = VISTAS[k]();
    if(el) el.classList.toggle('active', k === name);
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderLigas(){
  const grid = document.getElementById('leaguesGrid');
  if(!grid) return;
  grid.innerHTML = LIGAS.map(function(l){
    return '<button type="button" class="league-card" data-liga="' + l.id + '" style="--lc:' + l.color + '">' +
      slotHTML(rutaLogo(l), 'Logo de ' + l.nombre, 'img-slot-liga', 'LOGO') +
      '<span class="league-name">' + l.nombre + '</span>' +
      '<span class="league-meta">' + l.bandera + ' ' + l.pais + ' · ' + l.equipos.length + ' equipos</span>' +
      '<span class="league-go">ELEGIR EQUIPO <span>▸</span></span>' +
    '</button>';
  }).join('');
  $$('.league-card').forEach(function(c){
    c.addEventListener('click', function(){ sClick(); openLiga(c.dataset.liga); });
  });
  revisarImagenes();
}

function openLiga(id){
  const l = ligaDe(id);
  if(!l) return;
  ligaActiva = id;
  const flag = document.getElementById('teamLigaFlag');
  if(flag){
    flag.innerHTML = '<img src="' + rutaLogo(l) + '" alt="Logo de ' + l.nombre + '" ' +
        'onload="this.parentNode && this.parentNode.classList.add(\'has-img\')" onerror="this.remove()">' +
      '<span class="lh-emoji">' + l.bandera + '</span>';
  }
  const name = document.getElementById('teamLigaName');
  if(name) name.textContent = l.nombre;
  const meta = document.getElementById('teamLigaMeta');
  if(meta) meta.textContent = l.pais + ' · ' + l.equipos.length + ' equipos';
  const search = document.getElementById('teamSearch');
  if(search) search.value = '';
  renderEquipos('');
  updateTeamCurrent();
  showVista('equipo');
  revisarImagenes();
}

function renderEquipos(filtro){
  const l = ligaDe(ligaActiva);
  if(!l) return;
  const busca = sinAcentos((filtro || '').trim());
  const lista = l.equipos.filter(function(e){
    return !busca || sinAcentos(e.nom).indexOf(busca) !== -1 || sinAcentos(e.abbr).indexOf(busca) !== -1;
  });
  const grid = document.getElementById('teamsGrid');
  if(!grid) return;
  grid.innerHTML = lista.map(function(e){
    const sel = equipoFav && equipoFav.liga === l.id && equipoFav.equipo === e.nom;
    return '<button type="button" class="team-card' + (sel ? ' sel' : '') + '" data-eq="' + e.nom + '" title="' + e.nom + '">' +
      slotHTML(rutaEscudo(e, l.id), 'Escudo de ' + e.nom, 'img-slot-team', '') +
      '<span class="team-name">' + e.nom + '</span>' +
    '</button>';
  }).join('');
  $$('.team-card').forEach(function(c){
    c.addEventListener('click', function(){ elegirEquipo(l.id, c.dataset.eq); });
  });
  const count = document.getElementById('teamsCount');
  if(count) count.textContent = lista.length + ' de ' + l.equipos.length + ' equipos';
  const empty = document.getElementById('teamsEmpty');
  if(empty) empty.classList.toggle('hidden', lista.length > 0);
  revisarImagenes();
}

/* Guarda el equipo elegido como avatar del perfil */
function elegirEquipo(ligaId, nom){
  const e = equipoDe(ligaId, nom);
  if(!e) return;
  equipoFav = { liga: ligaId, equipo: nom };
  try{ localStorage.setItem(EQ_KEY, JSON.stringify(equipoFav)); }catch(err){}
  sClick();
  tone(660, .12, 'sine', .1);
  tone(880, .2, 'sine', .09, .1);
  const search = document.getElementById('teamSearch');
  renderEquipos(search ? search.value : '');
  updateTeamCurrent();
  renderPerfil();
  if(typeof onlineSincronizarPerfil === 'function') onlineSincronizarPerfil();
  toast('⚽ Tu equipo: ' + e.nom);
}

/* Panel del equipo actual */
function updateTeamCurrent(){
  const box = document.getElementById('teamCurrent');
  if(!box) return;
  const e = equipoFav ? equipoDe(equipoFav.liga, equipoFav.equipo) : null;
  if(!e){ box.classList.add('hidden'); box.innerHTML = ''; return; }
  const l = ligaDe(equipoFav.liga);
  box.classList.remove('hidden');
  box.innerHTML = crestHTML(e, true, equipoFav.liga) +
    '<div class="tc-txt">' +
      '<p class="tc-kicker">TU EQUIPO FAVORITO</p>' +
      '<p class="tc-name">' + e.nom + '</p>' +
      '<p class="tc-liga">' + (l ? l.nombre : '') + '</p>' +
    '</div>' +
    '<button type="button" class="btn gold small" id="tcBack">VOLVER A MI CLUB</button>';
  const bt = document.getElementById('tcBack');
  if(bt) bt.addEventListener('click', function(){ sClick(); showVista('perfil'); });
  revisarImagenes();
}

function initEquipo(){
  renderLigas();
  updateTeamCurrent();
  const back = document.getElementById('teamBack');
  if(back) back.addEventListener('click', function(){ sClick(); showVista('ligas'); });
  const clubBack = document.getElementById('clubBack');
  if(clubBack) clubBack.addEventListener('click', function(){ sClick(); showVista('perfil'); });
  const search = document.getElementById('teamSearch');
  if(search) search.addEventListener('input', function(e){ renderEquipos(e.target.value); });
}

document.addEventListener('DOMContentLoaded', initEquipo);
