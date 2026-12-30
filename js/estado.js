'use strict';
/* ════════════════════════════════════════════════════════════════
   ESTADO LOCAL · SIN MONEDAS
   ════════════════════════════════════════════════════════════════ */
const state = {
  packs:   parseInt(localStorage.getItem('hyperion_packs')) || 0,
  muted:   localStorage.getItem('hyperion_muted') === '1',
  mode:    'pack',        // 'pack' | 'reveal' | 'summary'
  pack:    null,
  queue:   [],
  idx:     0,
  phase:   'ready',
  pendingWalk: false,
  allowClick: true,
  opening: false
};

/* La clave antigua de monedas se elimina: ya no se usa */
try{ localStorage.removeItem('hyperion_coins'); }catch(e){}

function saveState(){
  localStorage.setItem('hyperion_packs', state.packs);
  localStorage.setItem('hyperion_muted', state.muted ? '1' : '0');
}
function updateHUD(){
  const mb = $('#muteBtn');
  if(mb) mb.innerHTML = state.muted ? SOUND_OFF : SOUND_ON;
  const pc = $('#packCount');
  if(pc) pc.textContent = fmt(state.packs);
}

/* ════════════════════════════════════════════════════════════════
   COLECCIÓN LOCAL · CARTAS CONSEGUIDAS
   ════════════════════════════════════════════════════════════════ */
const COL_KEY = 'hyperion_album';

function leerColeccion(){
  try{
    const a = JSON.parse(localStorage.getItem(COL_KEY) || '[]');
    return Array.isArray(a) ? a.filter(function(x){ return typeof x === 'string'; }) : [];
  }catch(e){ return []; }
}
function guardarColeccion(keys){
  const uniq = Array.from(new Set(keys));
  localStorage.setItem(COL_KEY, JSON.stringify(uniq));
  return uniq;
}
function agregarColeccion(cards){
  const keys = leerColeccion();
  const set = new Set(keys);
  let nuevas = 0;
  cards.forEach(function(c){
    const k = claveCarta(c);
    if(!set.has(k)){ set.add(k); nuevas++; }
  });
  guardarColeccion(Array.from(set));
  return nuevas;
}
function resetColeccion(){
  localStorage.removeItem(COL_KEY);
}
function totalColeccion(){
  return CARTAS.length;
}
function cartasColeccionadas(){
  const keys = new Set(leerColeccion());
  return CARTAS.filter(function(c){ return keys.has(claveCarta(c)); }).length;
}

/* XI local */
const XI_KEY = 'hyperion_xi';
function leerXI(){
  try{
    const d = JSON.parse(localStorage.getItem(XI_KEY) || 'null');
    return (d && typeof d === 'object') ? d : null;
  }catch(e){ return null; }
}
function guardarXI(data){
  localStorage.setItem(XI_KEY, JSON.stringify(data));
}

/* Equipo favorito (avatar de la liga) */
const EQ_KEY = 'hyperion_equipo';
let equipoFav = null;
try{
  const guardado = JSON.parse(localStorage.getItem(EQ_KEY) || 'null');
  if(guardado && ligaDe(guardado.liga) && equipoDe(guardado.liga, guardado.equipo)) equipoFav = guardado;
}catch(e){ equipoFav = null; }

/* Perfil local (nombre) */
const PERFIL_KEY = 'hyperion_perfil';
let perfil = { nombre: '' };
try{
  const p = JSON.parse(localStorage.getItem(PERFIL_KEY) || 'null');
  if(p && typeof p === 'object') perfil = { nombre: String(p.nombre || '') };
}catch(e){ perfil = { nombre: '' }; }
function savePerfil(){
  localStorage.setItem(PERFIL_KEY, JSON.stringify(perfil));
}
function nombrePerfil(){
  return perfil.nombre.trim() || 'JUGADOR';
}
