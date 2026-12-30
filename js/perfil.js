'use strict';
/* ════════════════════════════════════════════════════════════════
   PERFIL · NOMBRE Y EQUIPO FAVORITO (AVATAR DE LA LIGA)
   ════════════════════════════════════════════════════════════════ */
function renderEquipoFav(){
  const chip = document.getElementById('heroTeamBtn');
  const escudo = document.getElementById('perfilEscudo');
  const teamName = document.getElementById('perfilEquipo');
  const e = equipoFav ? equipoDe(equipoFav.liga, equipoFav.equipo) : null;
  const l = equipoFav ? ligaDe(equipoFav.liga) : null;

  if(chip){
    if(e){
      chip.innerHTML = crestHTML(e, false, equipoFav.liga) +
        '<span><small>TU EQUIPO</small>' + e.nom + '</span>';
    }else{
      chip.innerHTML = '<span class="crest" style="--t1:#8a5a0b;--t2:#3a2404;color:#ffe08a"><b>?</b></span>' +
        '<span><small>SIN EQUIPO</small>ELEGIR MI EQUIPO</span>';
    }
  }

  if(escudo){
    escudo.innerHTML = e
      ? crestHTML(e, true, equipoFav.liga)
      : '<span class="crest lg" style="--t1:#8a5a0b;--t2:#3a2404;color:#ffe08a"><b>?</b></span>';
  }
  if(teamName){
    teamName.textContent = e ? (e.nom + (l ? ' · ' + l.nombre : '')) : 'Sin equipo favorito';
  }
}

function renderPerfil(){
  const nombre = nombrePerfil();
  const nameEl = document.getElementById('perfilNombre');
  const input = document.getElementById('nombreInput');
  if(nameEl) nameEl.textContent = nombre;
  if(input && document.activeElement !== input) input.value = perfil.nombre;
  renderEquipoFav();
  const sSobres = document.getElementById('statSobres');
  const sCartas = document.getElementById('statCartas');
  const sPartidos = document.getElementById('statPartidos');
  if(sSobres) sSobres.textContent = fmt(state.packs);
  if(sCartas) sCartas.textContent = fmt(cartasColeccionadas());
  if(sPartidos) sPartidos.textContent = '0';
  if(typeof onlineRenderEstado === 'function') onlineRenderEstado();
}

function initPerfil(){
  renderPerfil();
  const btn = document.getElementById('guardarNombre');
  const input = document.getElementById('nombreInput');
  if(btn && input){
    const guardar = function(){
      const valor = input.value.trim().slice(0, 24);
      perfil.nombre = valor;
      savePerfil();
      renderPerfil();
      if(typeof onlineSincronizarPerfil === 'function') onlineSincronizarPerfil();
      toast(valor ? 'Nombre guardado' : 'Nombre restablecido');
      sClick();
    };
    btn.addEventListener('click', guardar);
    input.addEventListener('keydown', function(e){
      if(e.key === 'Enter'){ e.preventDefault(); guardar(); }
    });
  }
  const cambiar = document.getElementById('cambiarEquipo');
  if(cambiar){
    cambiar.addEventListener('click', function(){ sClick(); showVista('ligas'); });
  }
}

document.addEventListener('DOMContentLoaded', initPerfil);
