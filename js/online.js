'use strict';
/* ════════════════════════════════════════════════════════════════
   ONLINE · SUPABASE (FASE 6)
   - Perfil público (nombre de rol + equipo favorito)
   - Contador de sobres: solo packs_opened y last_pack_at
   - Sin límites, cupos, cooldowns ni pack_grants
   - Identidad anónima guardada en este navegador
   - Si Supabase falla o no hay conexión, el juego sigue en local
   ════════════════════════════════════════════════════════════════ */

/* Project URL y publishable key (pública, protegida por RLS) */
const ONLINE_URL = 'https://vnkffdzcnupovqfccopo.supabase.co';
const ONLINE_KEY = 'sb_publishable_rNT-wLwailvVDT2SV8ZKIg_VgRwvmaL';

const ONLINE_LS = 'hyperion_online_v1';
const ONLINE_TIMEOUT_MS = 8000;

const onlineEstado = {
  ok: false,
  busy: false,
  error: null,
  profile: null
};

let onlineSyncPromise = null;
let onlineFlushPromise = null;

function onlineConfigurado(){
  return !!(ONLINE_URL && ONLINE_KEY && typeof fetch === 'function');
}

function onlineLeerIdentidad(){
  try{
    const d = JSON.parse(localStorage.getItem(ONLINE_LS) || 'null');
    if(d && typeof d === 'object'){
      return {
        id: typeof d.id === 'string' ? d.id : '',
        key: typeof d.key === 'string' ? d.key : '',
        pendientes: (typeof d.pendientes === 'number' && isFinite(d.pendientes))
          ? Math.max(0, Math.floor(d.pendientes)) : 0
      };
    }
  }catch(e){}
  return { id:'', key:'', pendientes:0 };
}

function onlineGuardarIdentidad(d){
  try{ localStorage.setItem(ONLINE_LS, JSON.stringify(d)); }catch(e){}
}

function onlineNuevaClave(){
  try{
    if(window.crypto && crypto.getRandomValues){
      const a = new Uint8Array(32);
      crypto.getRandomValues(a);
      let s = '';
      for(let i = 0; i < a.length; i++) s += a[i].toString(16).padStart(2, '0');
      return s;
    }
  }catch(e){}
  let s = '';
  for(let i = 0; i < 64; i++) s += Math.floor(Math.random() * 16).toString(16);
  return s;
}

function onlineAsegurarIdentidad(){
  const id = onlineLeerIdentidad();
  if(!id.key || id.key.length < 32){
    id.key = onlineNuevaClave();
    onlineGuardarIdentidad(id);
  }
  return id;
}

function onlinePendientes(){
  return onlineLeerIdentidad().pendientes;
}

function onlineMensajeError(err){
  if(!err) return 'Error de conexión';
  if(err.name === 'AbortError') return 'Tiempo de espera agotado';
  const msg = String(err.message || err);
  if(/failed to fetch|networkerror|load failed|network request failed/i.test(msg)) return 'Sin conexión';
  return msg;
}

async function onlineRpc(nombre, body){
  const ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
  const timer = ctrl ? setTimeout(function(){ ctrl.abort(); }, ONLINE_TIMEOUT_MS) : null;
  try{
    const res = await fetch(ONLINE_URL + '/rest/v1/rpc/' + nombre, {
      method: 'POST',
      headers: {
        'apikey': ONLINE_KEY,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(body || {}),
      signal: ctrl ? ctrl.signal : undefined
    });
    const txt = await res.text();
    let data = null;
    if(txt){
      try{ data = JSON.parse(txt); }catch(e){ data = txt; }
    }
    if(!res.ok){
      const msg = (data && typeof data === 'object' && (data.message || data.error_description || data.msg))
        ? (data.message || data.error_description || data.msg)
        : ('HTTP ' + res.status);
      const error = new Error(msg);
      error.status = res.status;
      throw error;
    }
    return data;
  }finally{
    if(timer) clearTimeout(timer);
  }
}

function onlinePerfilPayload(){
  return {
    p_nombre: nombrePerfil().slice(0, 24),
    p_equipo: equipoFav ? equipoFav.equipo : null,
    p_liga: equipoFav ? equipoFav.liga : null
  };
}

/* Crea o actualiza el perfil público en Supabase */
function onlineSincronizarPerfil(){
  if(!onlineConfigurado()){
    onlineRenderEstado();
    return Promise.resolve(null);
  }
  if(onlineSyncPromise) return onlineSyncPromise;

  onlineEstado.busy = true;
  onlineRenderEstado();

  onlineSyncPromise = (async function(){
    try{
      const id = onlineAsegurarIdentidad();
      const p = onlinePerfilPayload();
      const data = await onlineRpc('perfil_guardar', {
        p_id: id.id || null,
        p_key: id.key,
        p_nombre: p.p_nombre,
        p_equipo: p.p_equipo,
        p_liga: p.p_liga
      });
      if(!data || !data.id){
        throw new Error('No se pudo guardar el perfil');
      }
      id.id = data.id;
      onlineGuardarIdentidad(id);
      onlineEstado.ok = true;
      onlineEstado.error = null;
      onlineEstado.profile = data;
      return data;
    }catch(err){
      onlineEstado.ok = false;
      onlineEstado.error = onlineMensajeError(err);
      console.warn('[Hyperion online] perfil:', onlineEstado.error);
      return null;
    }finally{
      onlineEstado.busy = false;
      onlineSyncPromise = null;
      onlineRenderEstado();
    }
  })();

  return onlineSyncPromise;
}

/* Envía los sobres pendientes (abiertos sin conexión) */
function onlineProcesarPendientes(){
  if(!onlineConfigurado()){
    onlineRenderEstado();
    return Promise.resolve(null);
  }
  if(onlineFlushPromise) return onlineFlushPromise;
  if(onlinePendientes() <= 0) return Promise.resolve(onlineEstado.profile);

  onlineFlushPromise = (async function(){
    try{
      const perfilData = await onlineSincronizarPerfil();
      if(!perfilData) return null;

      const id = onlineLeerIdentidad();
      const delta = id.pendientes;
      if(delta <= 0) return perfilData;

      const data = await onlineRpc('registrar_sobre', {
        p_id: id.id,
        p_key: id.key,
        p_delta: delta
      });
      if(!data || !data.id){
        throw new Error('No se pudo registrar el sobre');
      }

      const fresh = onlineLeerIdentidad();
      fresh.pendientes = Math.max(0, fresh.pendientes - delta);
      onlineGuardarIdentidad(fresh);

      onlineEstado.ok = true;
      onlineEstado.error = null;
      onlineEstado.profile = data;
      return data;
    }catch(err){
      onlineEstado.ok = false;
      onlineEstado.error = onlineMensajeError(err);
      console.warn('[Hyperion online] sobres:', onlineEstado.error);
      return null;
    }finally{
      onlineFlushPromise = null;
      onlineRenderEstado();
      if(onlineEstado.ok && onlinePendientes() > 0){
        setTimeout(function(){ onlineProcesarPendientes(); }, 250);
      }
    }
  })();

  return onlineFlushPromise;
}

/* Registrar un sobre abierto: no bloquea la apertura */
function onlineRegistrarSobre(){
  if(!onlineConfigurado()){
    onlineRenderEstado();
    return Promise.resolve(null);
  }
  const id = onlineAsegurarIdentidad();
  id.pendientes = (id.pendientes || 0) + 1;
  onlineGuardarIdentidad(id);
  onlineRenderEstado();
  return onlineProcesarPendientes();
}

function onlineRenderEstado(){
  const el = document.getElementById('onlineStatus');
  if(!el) return;

  let texto = 'Modo local · Supabase pendiente de configurar';
  let estado = 'local';

  if(onlineConfigurado()){
    const pend = onlinePendientes();
    if(onlineEstado.busy){
      texto = 'Sincronizando perfil…';
      estado = 'sync';
    }else if(onlineEstado.error){
      texto = 'Sin conexión con Supabase' +
        (pend > 0 ? ' · ' + pend + (pend === 1 ? ' sobre en espera' : ' sobres en espera') : '') +
        ' · se reintentará';
      estado = 'error';
    }else if(onlineEstado.profile){
      const packs = Number(onlineEstado.profile.packs_opened) || 0;
      texto = 'Perfil público conectado · ' + packs + (packs === 1 ? ' sobre registrado' : ' sobres registrados');
      estado = 'ok';
    }else{
      texto = 'Conectando con Supabase…';
      estado = 'sync';
    }
  }

  el.textContent = texto;
  el.dataset.estado = estado;
}

function onlineInit(){
  onlineRenderEstado();
  if(!onlineConfigurado()) return;

  const page = document.body ? document.body.dataset.page : '';
  if(page === 'club'){
    onlineSincronizarPerfil().then(function(p){
      if(p) return onlineProcesarPendientes();
      return null;
    });
  }else if(onlinePendientes() > 0){
    onlineProcesarPendientes();
  }

  window.addEventListener('online', function(){
    if(document.body && document.body.dataset.page === 'club'){
      onlineSincronizarPerfil().then(function(p){
        if(p) return onlineProcesarPendientes();
        return null;
      });
    }else if(onlinePendientes() > 0){
      onlineProcesarPendientes();
    }
  });
}

if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', onlineInit);
else onlineInit();
