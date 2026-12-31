'use strict';
/* ════════════════════════════════════════════════════════════════
   PARTIDO · VISOR DE 1 MINUTO (FASE 5)
   Reproduce el resultado del motor de la Fase 4:
   90 minutos resumidos en 60 segundos (30 por tiempo).
   ════════════════════════════════════════════════════════════════ */
const RIVAL_INFO = { nombre:'Rival de prueba', liga:'premier', equipo:'Liverpool' };
const LAST_KEY = 'hyperion_ultimo_partido';
const FORMAS_PARTIDO = ['4-3-3', '4-4-2', '3-5-2'];
const TOTAL_MS = 60000;
const ZONAS = {
  mid:      { l:50, t:50 },
  homeAtt:  { l:50, t:31 },
  awayGoal: { l:50, t:9  },
  homeGoal: { l:50, t:91 },
  homeDef:  { l:50, t:73 },
  awayAtt:  { l:50, t:66 }
};
const STAT_ROWS = [
  { k:'posesion', label:'Posesión', pct:true },
  { k:'tiros', label:'Tiros' },
  { k:'tirosAPuerta', label:'Tiros a puerta' },
  { k:'paradas', label:'Paradas' },
  { k:'corners', label:'Córners' },
  { k:'faltas', label:'Faltas' },
  { k:'amarillas', label:'Amarillas' },
  { k:'rojas', label:'Rojas' },
  { k:'expulsiones', label:'Expulsiones' },
  { k:'fueraDeJuego', label:'Fuera de juego' },
  { k:'pases', label:'Pases' },
  { k:'precisionPases', label:'Precisión de pase', pct:true }
];

let localActual = null;
let rivalActual = null;
let simulando = false;
let coreo = null;
const viewer = {
  data: null,
  playing: false,
  finished: false,
  hasPlayed: false,
  elapsed: 0,
  startedAt: 0,
  nextIndex: 0,
  raf: null
};
let onlineGuardando = false;
let onlineError = false;

function mpCardHTML(c, team, coords){
  const x = coords && coords.x != null ? coords.x : 50;
  const y = coords && coords.y != null ? coords.y : 50;
  const attrs = ' data-equipo="' + team + '" data-nom="' + c.nom + '" data-x="' + x + '" data-y="' + y + '" style="--x:' + x + '%;--y:' + y + '%"';
  if(c.img){
    return '<span class="mp-card"' + attrs + '><img src="' + c.img + '" alt="' + c.nom + '" decoding="async"><span class="mp-ovr">' + ovrDe(c) + '</span></span>';
  }
  return '<span class="mp-card css"' + attrs + '>' + (CLASES_ICONO[c.cls] || '✦') + '<span class="mp-ovr">' + ovrDe(c) + '</span></span>';
}

function equipoLocalActual(){
  return equipoFav ? { liga:equipoFav.liga, equipo:equipoFav.equipo } : null;
}

function construirLocal(mi){
  const fav = equipoLocalActual();
  return {
    nombre: nombrePerfil(),
    liga: fav ? fav.liga : null,
    equipo: fav ? fav.equipo : null,
    form: mi.form,
    xi: mi.xi.slice(0, 11)
  };
}

function cargarMiXI(){
  const saved = leerXI();
  if(!saved || !Array.isArray(saved.slots)) return null;
  const xi = [];
  const vistos = new Set();
  saved.slots.slice(0, 11).forEach(function(k){
    const c = CARTAS.find(function(x){ return claveCarta(x) === k; });
    if(!c) return;
    const per = c.personaje || c.nom;
    if(vistos.has(per)) return;
    vistos.add(per);
    xi.push(c);
  });
  if(xi.length < 11) return null;
  return {
    form: saved.form && FORMACIONES_PARTIDO[saved.form] ? saved.form : '4-3-3',
    xi: xi.slice(0, 11)
  };
}

function nuevoRival(){
  const form = FORMAS_PARTIDO[Math.floor(Math.random() * FORMAS_PARTIDO.length)];
  return {
    nombre: RIVAL_INFO.nombre,
    liga: RIVAL_INFO.liga,
    equipo: RIVAL_INFO.equipo,
    form: form,
    xi: generarRivalXI(CARTAS, Math.random)
  };
}

function nuevoSeed(){
  try{
    if(window.crypto && crypto.getRandomValues){
      const a = new Uint32Array(1);
      crypto.getRandomValues(a);
      return a[0] >>> 0;
    }
  }catch(e){}
  return (Date.now() ^ Math.floor(Math.random() * 0xFFFFFFFF)) >>> 0;
}

function limpiarCorridas(){
  document.querySelectorAll('.mp-team .mp-card').forEach(function(c){
    if(c._runTimer) clearTimeout(c._runTimer);
    c.classList.remove('run');
    c.style.removeProperty('--rx');
    c.style.removeProperty('--ry');
  });
}

function resetTeamShape(){
  const p = document.getElementById('matchPitch');
  if(p) p.classList.remove('attack-local', 'attack-rival');
}

function aplicarFormaEquipo(zona){
  const p = document.getElementById('matchPitch');
  if(!p) return;
  p.classList.remove('attack-local', 'attack-rival');
  if(zona === 'homeAtt' || zona === 'awayGoal') p.classList.add('attack-local');
  else if(zona === 'awayAtt' || zona === 'homeGoal') p.classList.add('attack-rival');
}

function moverJugador(team, nombre, zona){
  if(!nombre) return;
  const cont = document.getElementById(team === 'local' ? 'mpHome' : 'mpAway');
  if(!cont) return;
  let card = null;
  cont.querySelectorAll('.mp-card').forEach(function(c){
    if(c.dataset.nom === nombre) card = c;
  });
  if(!card) return;
  const bx = parseFloat(card.dataset.x) || 50;
  const by = parseFloat(card.dataset.y) || 50;
  const z = ZONAS[zona] || ZONAS.mid;
  const dx = (z.l - bx) * 0.35;
  const dy = (z.t - by) * 0.35;
  card.style.setProperty('--rx', dx.toFixed(2) + '%');
  card.style.setProperty('--ry', dy.toFixed(2) + '%');
  card.classList.add('run');
  if(card._runTimer) clearTimeout(card._runTimer);
  card._runTimer = setTimeout(function(){
    card.classList.remove('run');
    card.style.removeProperty('--rx');
    card.style.removeProperty('--ry');
  }, 1200);
}

function posicionEnCampo(base, team){
  const y = 50 + (base.y != null ? base.y : 50) * 0.44;
  const x = base.x != null ? base.x : 50;
  return team === 'local' ? { x:x, y:y } : { x:100 - x, y:100 - y };
}

function renderTeams(local, rival){
  const home = document.getElementById('mpHome');
  const away = document.getElementById('mpAway');
  const fL = local && FORMACIONES[local.form] ? local.form : '4-3-3';
  const fR = rival && FORMACIONES[rival.form] ? rival.form : '4-3-3';
  if(home){
    home.innerHTML = local && local.xi
      ? local.xi.map(function(c, i){
          const b = FORMACIONES[fL][i] || { x:50, y:50 };
          return mpCardHTML(c, 'local', posicionEnCampo(b, 'local'));
        }).join('')
      : '';
  }
  if(away){
    away.innerHTML = rival && rival.xi
      ? rival.xi.map(function(c, i){
          const b = FORMACIONES[fR][i] || { x:50, y:50 };
          return mpCardHTML(c, 'rival', posicionEnCampo(b, 'rival'));
        }).join('')
      : '';
  }

  const hc = document.getElementById('sbHomeCrest');
  const ac = document.getElementById('sbAwayCrest');
  if(hc) hc.innerHTML = (local && local.liga && local.equipo) ? imgEquipo(local.liga, local.equipo) : '';
  if(ac) ac.innerHTML = (rival && rival.liga && rival.equipo) ? imgEquipo(rival.liga, rival.equipo) : '';

  const hn = document.getElementById('sbHomeName');
  const an = document.getElementById('sbAwayName');
  if(hn) hn.textContent = local ? local.nombre : 'MI XI';
  if(an) an.textContent = rival ? rival.nombre : RIVAL_INFO.nombre;

  const sub = document.getElementById('matchSub');
  if(sub) sub.textContent = (local ? local.nombre : 'MI XI') + ' vs ' + (rival ? rival.nombre : RIVAL_INFO.nombre) + ' · visor de 1 minuto';

  limpiarCorridas();
  resetTeamShape();
  detenerCoreografia();
}

function detenerCoreografia(){
  coreo = null;
  const p = document.getElementById('matchPitch');
  if(p) p.classList.remove('coreo');
}

function equipoAtaqueDe(ev){
  if(ev.tipo === 'parada' || ev.tipo === 'falta' || ev.tipo === 'amarilla' || ev.tipo === 'roja'){
    return ev.equipo === 'local' ? 'rival' : 'local';
  }
  if(ev.tipo === 'gol' || ev.tipo === 'tiro_fuera' || ev.tipo === 'corner' || ev.tipo === 'fuera_juego'){
    return ev.equipo;
  }
  return null;
}

function distanciaBase(p, z){
  const dx = (p.baseX - z.l), dy = (p.baseY - z.t);
  return Math.sqrt(dx * dx + dy * dy);
}

function crearJugada(ev, t0, t1, players, rnd){
  const ataque = equipoAtaqueDe(ev);
  if(!ataque) return null;
  const zona = ZONAS[ev.zona] || ZONAS.mid;
  const team = players.filter(function(p){ return p.team === ataque; });
  if(!team.length) return null;

  const esFalta = ev.tipo === 'falta' || ev.tipo === 'amarilla' || ev.tipo === 'roja';
  const esParada = ev.tipo === 'parada';
  const esTiro = ev.tipo === 'gol' || ev.tipo === 'parada' || ev.tipo === 'tiro_fuera';
  const esCorner = ev.tipo === 'corner';

  let foco = null;
  if(esParada && ev.rematador){
    foco = team.find(function(p){ return p.nom === ev.rematador; }) || null;
  }else if(!esFalta && ev.jugador){
    foco = team.find(function(p){ return p.nom === ev.jugador; }) || null;
  }
  if(!foco){
    foco = team.slice().sort(function(a, b){ return distanciaBase(a, zona) - distanciaBase(b, zona); })[0] || team[0];
  }

  const profundos = team.slice().sort(function(a, b){
    const da = ataque === 'local' ? 100 - a.baseY : a.baseY;
    const db = ataque === 'local' ? 100 - b.baseY : b.baseY;
    return db - da;
  });
  const noPorteros = profundos.filter(function(p){ return p.baseY > 14 && p.baseY < 86; });
  let start = noPorteros[Math.floor(rnd() * Math.min(3, noPorteros.length))] || profundos[0] || team[0];
  if(start === foco && team.length > 1){
    start = team.find(function(p){ return p !== foco; }) || start;
  }

  const dur = t1 - t0;
  const nPass = dur < 0.8 ? 1 : (dur < 1.5 ? 2 : 3);
  const pasadores = [start];
  if(nPass > 1){
    const candidatos = team.filter(function(p){
      return p !== start && p !== foco && p.baseY > 14 && p.baseY < 86;
    });
    const nMid = Math.min(nPass - 1, candidatos.length);
    for(let i = 0; i < nMid; i++){
      const idx = Math.floor(rnd() * candidatos.length);
      const m = candidatos.splice(idx, 1)[0];
      if(m && m !== pasadores[pasadores.length - 1]) pasadores.push(m);
    }
  }
  if(pasadores[pasadores.length - 1] !== foco) pasadores.push(foco);

  let focoX = foco.baseX, focoY = foco.baseY;
  if(esTiro || esCorner){
    focoX = 50;
    focoY = ataque === 'local' ? 20 : 80;
  }else if(ev.tipo === 'fuera_juego' || esFalta){
    focoX = zona.l;
    focoY = zona.t;
  }

  let balonFinal = { x:zona.l, y:zona.t };
  if(esTiro && ev.tipo !== 'tiro_fuera'){
    balonFinal = { x:zona.l, y:zona.t };
  }else if(ev.tipo === 'tiro_fuera'){
    balonFinal = { x:50, y:ataque === 'local' ? 3 : 97 };
  }else if(esCorner){
    balonFinal = { x:ataque === 'local' ? 5 : 95, y:ataque === 'local' ? 12 : 88 };
  }

  const arquero = esParada && ev.jugador
    ? (players.find(function(p){ return p.team === ev.equipo && p.nom === ev.jugador; }) || null)
    : null;
  const marcado = esFalta && ev.jugador
    ? (players.find(function(p){ return p.team === ev.equipo && p.nom === ev.jugador; }) || null)
    : null;

  return {
    t0: t0, t1: t1, ev: ev, ataque: ataque, zona: zona,
    foco: foco, focoX: focoX, focoY: focoY,
    pasadores: pasadores, balonFinal: balonFinal,
    arquero: arquero, marcado: marcado
  };
}

function construirJugadas(timeline, players, rnd){
  const plays = [];
  let prev = 0;
  (timeline || []).forEach(function(item){
    const ev = item.ev;
    const t = item.t;
    if(ev.tipo === 'inicio'){ prev = t; return; }
    if(ev.tipo === 'descanso' || ev.tipo === 'final'){ prev = t; return; }
    if(t > prev + 0.04){
      const p = crearJugada(ev, prev, t, players, rnd);
      if(p) plays.push(p);
    }
    prev = t;
  });
  return plays;
}

function aplicarBaseCoreo(){
  if(!coreo) return;
  coreo.players.forEach(function(p){
    p.cx = p.baseX;
    p.cy = p.baseY;
    p.el.style.setProperty('--x', p.baseX + '%');
    p.el.style.setProperty('--y', p.baseY + '%');
  });
  coreo.ball.x = 50;
  coreo.ball.y = 50;
  const b = document.getElementById('matchBall');
  if(b){ b.style.left = '50%'; b.style.top = '50%'; }
}

function iniciarCoreografia(){
  detenerCoreografia();
  if(!viewer.data) return;
  const pitch = document.getElementById('matchPitch');
  if(pitch) pitch.classList.add('coreo');
  const cards = Array.prototype.slice.call(document.querySelectorAll('.mp-team .mp-card'));
  const players = cards.map(function(el, i){
    const bx = parseFloat(el.dataset.x) || 50;
    const by = parseFloat(el.dataset.y) || 50;
    return {
      el: el, team: el.dataset.equipo, nom: el.dataset.nom, idx: i,
      baseX: bx, baseY: by, cx: bx, cy: by
    };
  });
  const seed = (viewer.data.result && viewer.data.result.seed) ? viewer.data.result.seed : 1;
  const rnd = crearRng((seed ^ 0x9E3779B9) >>> 0);
  coreo = {
    players: players,
    plays: construirJugadas(viewer.data.timeline, players, rnd),
    ball: { x: 50, y: 50 }
  };
  aplicarBaseCoreo();
}

function actualizarCoreografia(elapsed){
  if(!coreo) return;
  let play = null;
  for(let i = 0; i < coreo.plays.length; i++){
    const p = coreo.plays[i];
    if(elapsed >= p.t0 && elapsed < p.t1){ play = p; break; }
  }
  if(!play){ aplicarBaseCoreo(); return; }

  const prog = Math.max(0, Math.min(1, (elapsed - play.t0) / (play.t1 - play.t0)));
  const ball = coreo.ball;

  coreo.players.forEach(function(p){
    const esAtaque = p.team === play.ataque;
    const dir = p.team === 'local' ? -1 : 1;
    const push = 3 + 8 * Math.min(1, prog * 1.1);
    const ret = 2 + 3 * prog;
    let tx = p.baseX;
    let ty = p.baseY + (esAtaque ? dir * push : -dir * ret);
    const dx = ball.x - p.baseX;
    const dy = ball.y - p.baseY;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;

    if(esAtaque){
      if(p === play.foco){
        tx = play.focoX;
        ty = play.focoY;
      }else if(dist < 35){
        tx += dx * 0.12;
        ty += dy * 0.12;
      }
    }else if(dist < 40){
      const f = (1 - dist / 40) * 0.28;
      tx += dx * f;
      ty += dy * f;
    }

    if(p === play.arquero){
      tx = play.balonFinal.x;
      ty = play.balonFinal.y;
    }
    if(p === play.marcado){
      tx = play.zona.l;
      ty = play.zona.t;
    }

    tx += Math.sin(prog * Math.PI * 2 + p.idx * 1.7) * 1.1 * Math.sin(Math.PI * prog);
    ty += Math.cos(prog * Math.PI * 2 + p.idx * 1.3) * 0.9 * Math.sin(Math.PI * prog);
    tx = Math.max(4, Math.min(96, tx));
    ty = Math.max(4, Math.min(96, ty));

    p.cx += (tx - p.cx) * 0.16;
    p.cy += (ty - p.cy) * 0.16;
    p.el.style.setProperty('--x', p.cx.toFixed(2) + '%');
    p.el.style.setProperty('--y', p.cy.toFixed(2) + '%');
  });

  const ps = play.pasadores;
  const n = ps.length;
  let bx = 50, by = 50;
  if(n >= 2){
    if(prog < 0.82){
      const q = prog / 0.82;
      const seg = Math.min(n - 2, Math.floor(q * (n - 1)));
      const a = ps[seg];
      const b = ps[seg + 1];
      const f = q * (n - 1) - seg;
      bx = a.cx + (b.cx - a.cx) * f;
      by = a.cy + (b.cy - a.cy) * f;
    }else{
      const q = (prog - 0.82) / 0.18;
      const a = ps[n - 1];
      bx = a.cx + (play.balonFinal.x - a.cx) * q;
      by = a.cy + (play.balonFinal.y - a.cy) * q;
    }
  }
  ball.x += (bx - ball.x) * 0.35;
  ball.y += (by - ball.y) * 0.35;
  const b = document.getElementById('matchBall');
  if(b){
    b.style.left = ball.x.toFixed(2) + '%';
    b.style.top = ball.y.toFixed(2) + '%';
  }
}

function feedNode(ev){
  let cls = 'feed-line';
  if(ev.tipo === 'gol') cls += ' goal';
  else if(ev.tipo === 'roja') cls += ' roja';
  else if(ev.tipo === 'amarilla') cls += ' amarilla';
  else if(ev.tipo === 'parada') cls += ' parada';
  const div = document.createElement('div');
  div.className = cls;
  const b = document.createElement('b');
  b.textContent = ev.minuto + "'";
  const s = document.createElement('span');
  s.textContent = ev.texto;
  div.appendChild(b);
  div.appendChild(s);
  return div;
}

function renderFeed(eventos, scrollBottom){
  const feed = document.getElementById('matchFeed');
  if(!feed) return;
  feed.innerHTML = '';
  if(!eventos || !eventos.length){
    feed.innerHTML = '<p class="bench-note" style="text-align:left">Pulsa SIMULAR PARTIDO para jugar.</p>';
    return;
  }
  eventos.forEach(function(ev){ feed.appendChild(feedNode(ev)); });
  feed.scrollTop = scrollBottom ? feed.scrollHeight : 0;
}

function appendFeed(ev){
  const feed = document.getElementById('matchFeed');
  if(!feed) return;
  feed.appendChild(feedNode(ev));
  feed.scrollTop = feed.scrollHeight;
}

function renderStats(localStats, rivalStats){
  const box = document.getElementById('matchStats');
  if(!box) return;
  if(!localStats || !rivalStats){
    box.innerHTML = '<p class="bench-note" style="text-align:left">Las estadísticas se mostrarán al terminar el partido.</p>';
    return;
  }
  box.innerHTML = STAT_ROWS.map(function(row){
    const lv = localStats[row.k] != null ? localStats[row.k] : 0;
    const rv = rivalStats[row.k] != null ? rivalStats[row.k] : 0;
    const total = lv + rv || 1;
    const pct = Math.round(lv / total * 100);
    const ltxt = row.pct ? lv + '%' : lv;
    const rtxt = row.pct ? rv + '%' : rv;
    return '<div class="stat-row"><b>' + ltxt + '</b><span class="bar"><i style="width:' + pct + '%"></i></span><b>' + rtxt + '</b><span style="min-width:100px;text-align:center">' + row.label + '</span></div>';
  }).join('');
}

function setScore(l, r){
  const s = document.getElementById('sbScore');
  if(s) s.textContent = l + ' - ' + r;
}

function setMinute(m){
  const el = document.getElementById('sbMinute');
  if(el) el.textContent = m + "'";
}

function setProgress(pct){
  const fill = document.getElementById('matchProgressFill');
  if(fill) fill.style.width = Math.max(0, Math.min(100, pct)) + '%';
  const bar = document.getElementById('matchProgress');
  if(bar) bar.setAttribute('aria-valuenow', String(Math.round(Math.max(0, Math.min(100, pct)))));
}

function moverBalon(zona){
  const b = document.getElementById('matchBall');
  if(!b) return;
  const z = ZONAS[zona] || ZONAS.mid;
  b.style.left = z.l + '%';
  b.style.top = z.t + '%';
}

function pulso(team){
  const cont = document.getElementById(team === 'local' ? 'mpHome' : 'mpAway');
  if(!cont) return;
  const cards = cont.querySelectorAll('.mp-card');
  cards.forEach(function(c){ c.classList.add('pulse'); });
  setTimeout(function(){ cards.forEach(function(c){ c.classList.remove('pulse'); }); }, 900);
}

function construirTimeline(eventos){
  const out = [];
  const grupos = {};
  (eventos || []).forEach(function(ev){
    const min = Number(ev.minuto) || 0;
    if(ev.tipo === 'inicio'){ out.push({ t: 0, ev: ev }); return; }
    if(ev.tipo === 'final'){ out.push({ t: TOTAL_MS, ev: ev }); return; }
    if(!grupos[min]) grupos[min] = [];
    grupos[min].push(ev);
  });
  Object.keys(grupos).map(Number).sort(function(a, b){ return a - b; }).forEach(function(min){
    const arr = grupos[min];
    const n = arr.length;
    const gs = Math.max(0, Math.min(90, min - 1)) / 90 * TOTAL_MS;
    const ge = Math.min(90, Math.max(0, min)) / 90 * TOTAL_MS;
    arr.forEach(function(ev, i){
      out.push({ t: gs + (ge - gs) * ((i + 1) / (n + 1)), ev: ev });
    });
  });
  out.sort(function(a, b){ return a.t - b.t; });
  return out;
}

function reconstruirXI(keys){
  if(!Array.isArray(keys)) return [];
  const xi = [];
  const vistos = new Set();
  keys.slice(0, 11).forEach(function(k){
    const c = CARTAS.find(function(x){ return claveCarta(x) === k; });
    if(!c) return;
    const per = c.personaje || c.nom;
    if(vistos.has(per)) return;
    vistos.add(per);
    xi.push(c);
  });
  return xi;
}

function leerUltimo(){
  try{
    const d = JSON.parse(localStorage.getItem(LAST_KEY) || 'null');
    return (d && d.resultado && d.local && d.rival) ? d : null;
  }catch(e){ return null; }
}

function cargarUltimo(){
  const saved = leerUltimo();
  if(!saved) return null;
  const lx = reconstruirXI(saved.local.xi);
  const rx = reconstruirXI(saved.rival.xi);
  if(lx.length < 11 || rx.length < 11) return null;
  const fav = equipoLocalActual();
  return {
    local: {
      nombre: saved.local.nombre || nombrePerfil(),
      liga: fav ? fav.liga : null,
      equipo: fav ? fav.equipo : null,
      form: FORMACIONES_PARTIDO[saved.local.form] ? saved.local.form : '4-3-3',
      xi: lx
    },
    rival: {
      nombre: saved.rival.nombre || RIVAL_INFO.nombre,
      liga: saved.rival.liga || RIVAL_INFO.liga,
      equipo: saved.rival.equipo || RIVAL_INFO.equipo,
      form: FORMACIONES_PARTIDO[saved.rival.form] ? saved.rival.form : '4-3-3',
      xi: rx
    },
    resultado: saved.resultado
  };
}

function guardarUltimo(local, rival, resultado){
  try{
    localStorage.setItem(LAST_KEY, JSON.stringify({
      seed: resultado.seed,
      local: { nombre: local.nombre, form: local.form, xi: local.xi.map(claveCarta) },
      rival: { nombre: rival.nombre, liga: rival.liga, equipo: rival.equipo, form: rival.form, xi: rival.xi.map(claveCarta) },
      resultado: resultado
    }));
  }catch(e){}
}

function updateControls(){
  const demo = document.getElementById('btnDemo');
  const skip = document.getElementById('btnSkip');
  const nuevo = document.getElementById('btnNuevo');
  if(!viewer.data){
    if(demo){
      demo.disabled = !localActual;
      demo.textContent = localActual ? 'SIMULAR PARTIDO' : 'COMPLETA TU XI';
    }
    if(skip) skip.classList.add('hidden');
    if(nuevo) nuevo.classList.add('hidden');
    return;
  }
  if(demo){
    demo.disabled = false;
    demo.textContent = viewer.playing ? 'PAUSA' : (!viewer.finished ? 'REANUDAR' : (viewer.hasPlayed ? 'REPRODUCIR DE NUEVO' : 'REPRODUCIR'));
  }
  if(skip) skip.classList.toggle('hidden', viewer.finished);
  if(nuevo) nuevo.classList.toggle('hidden', !viewer.finished || !!(viewer.data && viewer.data.online));
}

function mostrarPreview(local, rival){
  cancelAnimationFrame(viewer.raf);
  viewer.raf = null;
  viewer.data = null;
  viewer.playing = false;
  viewer.finished = false;
  viewer.hasPlayed = false;
  viewer.elapsed = 0;
  viewer.nextIndex = 0;
  renderTeams(local, rival);
  setScore(0, 0);
  setMinute(0);
  setProgress(0);
  moverBalon('mid');
  renderFeed(null, false);
  renderStats(null, null);
  ocultarPopupGol();
  updateControls();
}

function finalizarVista(hasPlayed){
  if(!viewer.data) return;
  cancelAnimationFrame(viewer.raf);
  viewer.raf = null;
  viewer.playing = false;
  viewer.finished = true;
  viewer.hasPlayed = !!hasPlayed;
  viewer.elapsed = TOTAL_MS;
  viewer.nextIndex = viewer.data.timeline.length;
  const r = viewer.data.result;
  renderTeams(viewer.data.local, viewer.data.rival);
  setScore(r.goles.local, r.goles.rival);
  setMinute(90);
  setProgress(100);
  moverBalon('mid');
  renderFeed(r.eventos, !!hasPlayed);
  renderStats(r.stats.local, r.stats.rival);
  ocultarPopupGol();
  updateControls();
  if(hasPlayed) registrarResultadoOnline();
  else actualizarEstadoOnline();
}

function startPlayback(){
  if(!viewer.data) return;
  cancelAnimationFrame(viewer.raf);
  viewer.raf = null;
  viewer.playing = false;
  viewer.finished = false;
  viewer.hasPlayed = false;
  viewer.elapsed = 0;
  viewer.nextIndex = 0;
  renderTeams(viewer.data.local, viewer.data.rival);
  setScore(0, 0);
  setMinute(0);
  setProgress(0);
  moverBalon('mid');
  const feed = document.getElementById('matchFeed');
  if(feed) feed.innerHTML = '';
  renderStats(null, null);
  ocultarPopupGol();
  iniciarCoreografia();
  if(viewer.data.online){
    onlineError = false;
    actualizarEstadoOnline();
  }
  if(RM){ finalizarVista(true); return; }
  viewer.playing = true;
  viewer.startedAt = performance.now();
  updateControls();
  viewer.raf = requestAnimationFrame(tick);
  sClick();
}

let goalPopupTimer = null;

function ocultarPopupGol(){
  if(goalPopupTimer){ clearTimeout(goalPopupTimer); goalPopupTimer = null; }
  const pop = document.getElementById('goalPopup');
  if(pop){
    pop.classList.remove('show');
    pop.setAttribute('aria-hidden', 'true');
  }
}

function tarjetaGoleador(jugador){
  if(!jugador) return null;
  const fuentes = [];
  if(viewer.data){
    if(viewer.data.local && viewer.data.local.xi) fuentes.push(viewer.data.local.xi);
    if(viewer.data.rival && viewer.data.rival.xi) fuentes.push(viewer.data.rival.xi);
  }
  for(let i = 0; i < fuentes.length; i++){
    const c = fuentes[i].find(function(x){ return x.nom === jugador; });
    if(c) return c;
  }
  if(typeof CARTAS !== 'undefined'){
    return CARTAS.find(function(x){ return x.nom === jugador; }) || null;
  }
  return null;
}

function mostrarPopupGol(ev){
  const pop = document.getElementById('goalPopup');
  if(!pop) return;
  if(goalPopupTimer){ clearTimeout(goalPopupTimer); goalPopupTimer = null; }

  const card = tarjetaGoleador(ev.jugador);
  const cardBox = document.getElementById('goalPopupCard');
  if(cardBox){
    cardBox.innerHTML = '';
    if(card && card.img){
      const img = document.createElement('img');
      img.src = card.img;
      img.alt = card.nom;
      img.decoding = 'async';
      cardBox.appendChild(img);
    }else{
      const span = document.createElement('span');
      span.className = 'goal-popup-unknown';
      span.textContent = (ev.jugador || '?').charAt(0).toUpperCase();
      cardBox.appendChild(span);
    }
  }

  const nameEl = document.getElementById('goalPopupName');
  if(nameEl) nameEl.textContent = ev.jugador || 'Gol del equipo';

  const metaEl = document.getElementById('goalPopupMeta');
  if(metaEl){
    const esLocal = ev.equipo === 'local';
    const equipo = viewer.data
      ? (esLocal ? (viewer.data.local && viewer.data.local.nombre) : (viewer.data.rival && viewer.data.rival.nombre))
      : null;
    const min = (ev.minuto != null ? ev.minuto : 0) + "'";
    const score = ev.score ? (ev.score.local + ' - ' + ev.score.rival) : '';
    metaEl.textContent = [min, equipo || (esLocal ? 'Tu XI' : 'Rival'), score].filter(Boolean).join(' · ');
  }

  pop.setAttribute('aria-hidden', 'false');
  pop.classList.remove('show');
  void pop.offsetWidth;
  pop.classList.add('show');
  goalPopupTimer = setTimeout(function(){
    pop.classList.remove('show');
    pop.setAttribute('aria-hidden', 'true');
    goalPopupTimer = null;
  }, 2300);
}

function mostrarEvento(ev){
  appendFeed(ev);
  if(ev.tipo === 'gol'){
    if(ev.score) setScore(ev.score.local, ev.score.rival);
    mostrarPopupGol(ev);
  }
  if(ev.equipo && (ev.tipo === 'gol' || ev.tipo === 'parada' || ev.tipo === 'roja' || ev.tipo === 'amarilla')) pulso(ev.equipo);
}

function aplicarTiempo(elapsed){
  if(!viewer.data) return;
  const e = Math.max(0, Math.min(TOTAL_MS, elapsed));
  setMinute(Math.min(90, Math.ceil(e / TOTAL_MS * 90)));
  setProgress(e / TOTAL_MS * 100);
  const tl = viewer.data.timeline;
  while(viewer.nextIndex < tl.length && tl[viewer.nextIndex].t <= e){
    const ev = tl[viewer.nextIndex].ev;
    viewer.nextIndex++;
    mostrarEvento(ev);
  }
}

function tick(now){
  if(!viewer.playing || !viewer.data) return;
  viewer.elapsed = Math.max(0, Math.min(TOTAL_MS, now - viewer.startedAt));
  aplicarTiempo(viewer.elapsed);
  if(viewer.elapsed >= TOTAL_MS){ finishPlayback(); return; }
  actualizarCoreografia(viewer.elapsed);
  viewer.raf = requestAnimationFrame(tick);
}

function pausar(){
  if(!viewer.playing) return;
  viewer.playing = false;
  cancelAnimationFrame(viewer.raf);
  viewer.raf = null;
  viewer.elapsed = Math.max(0, Math.min(TOTAL_MS, performance.now() - viewer.startedAt));
  aplicarTiempo(viewer.elapsed);
  actualizarCoreografia(viewer.elapsed);
  ocultarPopupGol();
  updateControls();
  sClick();
}

function reanudar(){
  if(!viewer.data || viewer.playing || viewer.finished) return;
  viewer.playing = true;
  viewer.startedAt = performance.now() - viewer.elapsed;
  updateControls();
  viewer.raf = requestAnimationFrame(tick);
  sClick();
}

function finishPlayback(){
  cancelAnimationFrame(viewer.raf);
  viewer.raf = null;
  finalizarVista(true);
  sClick();
}

function simularNuevo(){
  if(simulando) return;
  if(!localActual || !localActual.xi || localActual.xi.length < 11){
    toast('Completa tu XI antes de simular');
    return;
  }
  simulando = true;
  try{
    const rival = nuevoRival();
    rivalActual = rival;
    const seed = nuevoSeed();
    const result = simularPartido({
      seed: seed,
      local: { nombre: localActual.nombre, form: localActual.form, xi: localActual.xi },
      rival: { nombre: rival.nombre, form: rival.form, xi: rival.xi }
    });
    guardarUltimo(localActual, rival, result);
    viewer.data = { local: localActual, rival: rival, result: result, timeline: construirTimeline(result.eventos) };
    startPlayback();
  }catch(e){
    toast('No se pudo simular el partido');
  }finally{
    simulando = false;
  }
}

function onPrimary(){
  if(!viewer.data){
    if(!localActual){ toast('Completa tu XI antes de simular'); return; }
    simularNuevo();
    return;
  }
  if(viewer.playing){ pausar(); return; }
  if(!viewer.finished){ reanudar(); return; }
  startPlayback();
}

function onSkip(){
  if(viewer.data && !viewer.finished) finishPlayback();
}

function onNuevo(){
  if(viewer.data && viewer.data.online) return;
  if(!localActual){ toast('Completa tu XI antes de simular'); return; }
  simularNuevo();
}

function getOnlineMatchId(){
  try{ return new URLSearchParams(window.location.search).get('online'); }catch(e){ return null; }
}

function reconstruirEquipoOnline(side){
  const xi = reconstruirXI((side && side.xi) || []);
  return {
    nombre: (side && side.nombre) || 'JUGADOR',
    liga: (side && side.liga) || null,
    equipo: (side && side.equipo) || null,
    form: (side && FORMACIONES_PARTIDO[side.formacion]) ? side.formacion : '4-3-3',
    xi: xi
  };
}

async function cargarPartidoOnline(id){
  if(typeof onlinePartidoObtener !== 'function') throw new Error('Sin conexión con Supabase');
  const data = await onlinePartidoObtener(id);
  if(!data || !data.local || !data.visitante) throw new Error('Partido no encontrado');
  const local = reconstruirEquipoOnline(data.local);
  const rival = reconstruirEquipoOnline(data.visitante);
  if(local.xi.length < 11 || rival.xi.length < 11) throw new Error('XI inválido');

  const result = simularPartido({
    seed: data.seed,
    local: { nombre: local.nombre, form: local.form, xi: local.xi },
    rival: { nombre: rival.nombre, form: rival.form, xi: rival.xi }
  });
  if(data.estado === 'finalizado' && data.goles_local != null && data.goles_rival != null){
    result.goles = { local: data.goles_local, rival: data.goles_rival };
  }

  return {
    local: local,
    rival: rival,
    result: result,
    timeline: construirTimeline(result.eventos),
    online: {
      id: data.id,
      estado: data.estado,
      cuenta: !!data.cuenta,
      semana: data.semana,
      soy_local: !!data.soy_local,
      soy_visitante: !!data.soy_visitante,
      participante: !!data.participante,
      goles_local: data.goles_local,
      goles_rival: data.goles_rival
    }
  };
}

function actualizarEstadoOnline(){
  const el = document.getElementById('matchOnlineStatus');
  if(!el) return;
  const o = viewer.data && viewer.data.online;
  if(!o){ el.classList.add('hidden'); return; }
  el.classList.remove('hidden');

  let txt = '';
  let estado = 'local';
  if(o.estado === 'finalizado'){
    txt = 'Partido online finalizado · ' + (o.cuenta ? 'cuenta para la liga' : 'amistoso');
    estado = 'ok';
  }else if(onlineGuardando){
    txt = 'Guardando resultado en la liga…';
    estado = 'sync';
  }else if(onlineError){
    txt = 'No se pudo guardar el resultado · reintenta desde Liga';
    estado = 'error';
  }else{
    txt = 'Partido online · ' + (o.cuenta ? 'cuenta para la liga' : 'amistoso') + ' · el resultado se registrará al terminar';
  }
  el.textContent = txt;
  el.dataset.estado = estado;
}

function registrarResultadoOnline(){
  if(!viewer.data || !viewer.data.online) return;
  const o = viewer.data.online;
  if(o.estado === 'finalizado' || onlineGuardando) return;
  if(typeof onlineFinalizarPartido !== 'function') return;

  const g = viewer.data.result.goles || { local: 0, rival: 0 };
  onlineGuardando = true;
  onlineError = false;
  actualizarEstadoOnline();

  onlineFinalizarPartido(o.id, g.local, g.rival).then(function(data){
    if(data && data.id){
      o.estado = 'finalizado';
      o.goles_local = data.goles_local;
      o.goles_rival = data.goles_rival;
      toast(o.cuenta ? 'Resultado registrado · cuenta para la liga' : 'Resultado registrado · amistoso');
    }
  }).catch(function(err){
    onlineError = true;
    toast('No se pudo registrar el resultado · vuelve a intentarlo desde Liga');
    console.warn('[Hyperion partido online]', typeof onlineMensajeError === 'function' ? onlineMensajeError(err) : err);
  }).finally(function(){
    onlineGuardando = false;
    actualizarEstadoOnline();
  });
}

async function initPartidoOnline(id){
  viewer.data = null;
  localActual = null;
  rivalActual = null;
  const sub = document.getElementById('matchSub');
  const feed = document.getElementById('matchFeed');
  const demo = document.getElementById('btnDemo');
  renderTeams(null, null);
  if(sub) sub.textContent = 'Cargando partido online…';
  if(feed) feed.innerHTML = '<p class="bench-note" style="text-align:left">Cargando partido online…</p>';
  if(demo){ demo.disabled = true; demo.textContent = 'CARGANDO…'; }
  actualizarEstadoOnline();

  try{
    const data = await cargarPartidoOnline(id);
    viewer.data = data;
    localActual = data.local;
    rivalActual = data.rival;
    renderTeams(data.local, data.rival);
    actualizarEstadoOnline();
    if(data.online.estado === 'en_juego'){
      startPlayback();
    }else{
      finalizarVista(false);
    }
  }catch(err){
    const msg = typeof onlineMensajeError === 'function' ? onlineMensajeError(err) : 'No se pudo cargar el partido';
    console.warn('[Hyperion partido online]', err);
    if(sub) sub.textContent = 'Partido online no disponible';
    if(feed){
      feed.innerHTML = '<p class="bench-note" style="text-align:left">No se pudo cargar el partido online. <a href="liga.html" style="color:var(--gold2)">Volver a la Liga</a></p>';
    }
    if(demo){ demo.disabled = true; demo.textContent = 'NO DISPONIBLE'; }
    const skip = document.getElementById('btnSkip');
    const nuevo = document.getElementById('btnNuevo');
    if(skip) skip.classList.add('hidden');
    if(nuevo) nuevo.classList.add('hidden');
    actualizarEstadoOnline();
    toast(msg);
  }
}

async function initPartido(){
  const btn = document.getElementById('btnDemo');
  if(btn) btn.addEventListener('click', onPrimary);
  const skip = document.getElementById('btnSkip');
  if(skip) skip.addEventListener('click', onSkip);
  const nuevo = document.getElementById('btnNuevo');
  if(nuevo) nuevo.addEventListener('click', onNuevo);

  const onlineId = getOnlineMatchId();
  if(onlineId){
    await initPartidoOnline(onlineId);
    return;
  }

  const mi = cargarMiXI();
  const last = cargarUltimo();
  if(mi) localActual = construirLocal(mi);

  if(last){
    if(!localActual) localActual = last.local;
    rivalActual = last.rival;
    viewer.data = {
      local: last.local,
      rival: last.rival,
      result: last.resultado,
      timeline: construirTimeline(last.resultado.eventos)
    };
    renderTeams(last.local, last.rival);
    finalizarVista(false);
  }else if(localActual){
    rivalActual = nuevoRival();
    mostrarPreview(localActual, rivalActual);
  }else{
    rivalActual = nuevoRival();
    mostrarPreview(null, rivalActual);
    const feed = document.getElementById('matchFeed');
    if(feed){
      feed.innerHTML = '<p class="bench-note" style="text-align:left">Necesitas 11 titulares en tu XI. Ve a <a href="plantilla.html" style="color:var(--gold2)">Plantilla</a> y completa tu once.</p>';
    }
    const sub = document.getElementById('matchSub');
    if(sub) sub.textContent = 'Completa tu XI para simular · ve a Plantilla';
  }
}

document.addEventListener('DOMContentLoaded', initPartido);
