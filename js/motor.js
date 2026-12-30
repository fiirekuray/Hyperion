'use strict';
/* ════════════════════════════════════════════════════════════════
   MOTOR DE PARTIDOS · SIMULACIÓN DETERMINISTA (FASE 4)
   Mismo seed + mismos XI + misma formación = mismo resultado.
   ════════════════════════════════════════════════════════════════ */
const FORMACIONES_PARTIDO = {
  '4-3-3': ['POR','DEF','DEF','DEF','DEF','MED','MED','MED','DEL','DEL','DEL'],
  '4-4-2': ['POR','DEF','DEF','DEF','DEF','MED','MED','MED','MED','DEL','DEL'],
  '3-5-2': ['POR','DEF','DEF','DEF','MED','MED','MED','MED','MED','DEL','DEL']
};

function _ovr(c){ return (c && c.ovr != null) ? c.ovr : (c && c.val) || 0; }

function ratingsDeXI(xi, form){
  const zonas = { POR:[], DEF:[], MED:[], DEL:[] };
  const zonasForm = FORMACIONES_PARTIDO[form] || FORMACIONES_PARTIDO['4-3-3'];
  zonasForm.forEach(function(z, i){
    if(xi && xi[i]) zonas[z].push(_ovr(xi[i]));
  });
  const avg = function(a){ return a.length ? Math.round(a.reduce(function(x,y){ return x + y; }, 0) / a.length) : 0; };
  const r = { POR:avg(zonas.POR), DEF:avg(zonas.DEF), MED:avg(zonas.MED), ATA:avg(zonas.DEL) };
  r.TOTAL = Math.round((r.POR + r.DEF + r.MED + r.ATA) / 4);
  return r;
}

function hashSeed(seed){
  if(typeof seed === 'number' && isFinite(seed)) return seed >>> 0;
  let h = 2166136261 >>> 0;
  const s = String(seed == null ? '1' : seed);
  for(let i = 0; i < s.length; i++){
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function crearRng(seed){
  let a = hashSeed(seed);
  return function(){
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function limitar(v, min, max){ return Math.max(min, Math.min(max, v)); }
function logistica(x){ return 1 / (1 + Math.exp(-x)); }

function comprimir(v){ return 88 + (v - 88) * 0.42; }

function fuerzasBase(r){
  const por = comprimir(r.POR), def = comprimir(r.DEF), med = comprimir(r.MED), ata = comprimir(r.ATA), total = comprimir(r.TOTAL);
  return {
    atk: ata * 0.55 + med * 0.25 + total * 0.20,
    mid: med * 0.60 + def * 0.20 + ata * 0.20,
    def: def * 0.55 + por * 0.25 + total * 0.20,
    por: por
  };
}

function generarRivalXI(cards, rand){
  const r = rand || Math.random;
  const pool = (cards || []).slice();
  for(let i = pool.length - 1; i > 0; i--){
    const j = Math.floor(r() * (i + 1));
    const t = pool[i]; pool[i] = pool[j]; pool[j] = t;
  }
  const vistos = new Set();
  const xi = [];
  for(let i = 0; i < pool.length; i++){
    const c = pool[i];
    const per = c.personaje || c.nom;
    if(vistos.has(per)) continue;
    vistos.add(per);
    xi.push(c);
    if(xi.length === 11) break;
  }
  return xi;
}

function simularPartido(opts){
  opts = opts || {};
  const local = opts.local || {};
  const rival = opts.rival || {};
  const seed = (opts.seed != null) ? opts.seed : 1;
  const rand = crearRng(seed);
  const nombreLocal = local.nombre || 'Local';
  const nombreRival = rival.nombre || 'Rival';
  const xiLocal = (local.xi || []).slice(0, 11);
  const xiRival = (rival.xi || []).slice(0, 11);
  const formLocal = FORMACIONES_PARTIDO[local.form] ? local.form : '4-3-3';
  const formRival = FORMACIONES_PARTIDO[rival.form] ? rival.form : '4-3-3';

  const ratingsLocal = ratingsDeXI(xiLocal, formLocal);
  const ratingsRival = ratingsDeXI(xiRival, formRival);
  const baseLocal = fuerzasBase(ratingsLocal);
  const baseRival = fuerzasBase(ratingsRival);

  /* Pequeña variación de forma por partido: esto abre la puerta a las sorpresas. */
  const formaLocal = 0.92 + rand() * 0.16;
  const formaRival = 0.92 + rand() * 0.16;

  const activos = {
    local: xiLocal.filter(Boolean),
    rival: xiRival.filter(Boolean)
  };
  const expulsados = { local: 0, rival: 0 };
  const amarillasJugador = new Map();
  const posesionMin = { local: 0, rival: 0 };
  const marcador = { local: 0, rival: 0 };
  const eventos = [];

  const stats = {
    local: { tiros:0, tirosAPuerta:0, paradas:0, corners:0, faltas:0, amarillas:0, rojas:0, expulsiones:0, fueraDeJuego:0, pases:0, pasesBuenos:0, goles:0 },
    rival: { tiros:0, tirosAPuerta:0, paradas:0, corners:0, faltas:0, amarillas:0, rojas:0, expulsiones:0, fueraDeJuego:0, pases:0, pasesBuenos:0, goles:0 }
  };

  function equipoNombre(t){ return t === 'local' ? nombreLocal : nombreRival; }
  function zonaAtaque(t){ return t === 'local' ? 'homeAtt' : 'awayAtt'; }
  function zonaGol(t){ return t === 'local' ? 'awayGoal' : 'homeGoal'; }
  function otro(t){ return t === 'local' ? 'rival' : 'local'; }

  function addEvento(tipo, equipo, jugador, minuto, texto, extra){
    const ev = { tipo: tipo, equipo: equipo, jugador: jugador || null, minuto: minuto, texto: texto };
    if(extra) Object.keys(extra).forEach(function(k){ ev[k] = extra[k]; });
    eventos.push(ev);
    return ev;
  }

  function elegirJugador(team, randFn){
    const arr = activos[team];
    if(!arr.length) return null;
    let total = 0;
    const pesos = arr.map(function(c){
      const w = Math.pow(Math.max(1, _ovr(c)), 2);
      total += w;
      return w;
    });
    let r = randFn() * total;
    for(let i = 0; i < arr.length; i++){
      r -= pesos[i];
      if(r <= 0) return arr[i];
    }
    return arr[arr.length - 1];
  }

  function porteroDe(team){
    const xi = team === 'local' ? xiLocal : xiRival;
    const activosTeam = activos[team];
    const titular = xi[0];
    if(titular && activosTeam.indexOf(titular) !== -1) return titular;
    return activosTeam[0] || titular || null;
  }

  function expulsar(team, c, minuto, segunda){
    const idx = activos[team].indexOf(c);
    if(idx !== -1) activos[team].splice(idx, 1);
    expulsados[team]++;
    stats[team].rojas++;
    stats[team].expulsiones++;
    const nombre = equipoNombre(team);
    const texto = segunda
      ? 'Segunda amarilla para ' + c.nom + '. ¡Expulsado! ' + nombre + ' se queda con ' + (11 - expulsados[team]) + '.'
      : '¡Roja directa para ' + c.nom + '! ' + nombre + ' se queda con ' + (11 - expulsados[team]) + '.';
    addEvento('roja', team, c.nom, minuto, texto, { expulsion: true, zona: 'mid' });
  }

  addEvento('inicio', null, null, 0, 'Comienza el partido: ' + nombreLocal + ' vs ' + nombreRival + '.', { zona: 'mid' });

  for(let min = 1; min <= 90; min++){
    if(min === 46){
      addEvento('descanso', null, null, 45, 'Descanso. ' + nombreLocal + ' ' + marcador.local + ' - ' + marcador.rival + ' ' + nombreRival + '.', { zona: 'mid' });
    }
    const factorLocal = Math.pow(0.86, expulsados.local);
    const factorRival = Math.pow(0.86, expulsados.rival);
    const fl = {
      atk: baseLocal.atk * factorLocal * formaLocal,
      mid: baseLocal.mid * factorLocal * formaLocal,
      def: baseLocal.def * factorLocal * formaLocal,
      por: baseLocal.por * factorLocal * formaLocal
    };
    const fr = {
      atk: baseRival.atk * factorRival * formaRival,
      mid: baseRival.mid * factorRival * formaRival,
      def: baseRival.def * factorRival * formaRival,
      por: baseRival.por * factorRival * formaRival
    };

    const pLocal = limitar(logistica((fl.mid - fr.mid) / 2.6), 0.28, 0.72);
    const ataca = rand() < pLocal ? 'local' : 'rival';
    const defiende = otro(ataca);
    posesionMin[ataca]++;

    /* Pases del equipo con la pelota */
    const pases = 2 + Math.floor(rand() * 5);
    const precision = limitar(0.78 + (ataca === 'local' ? (fl.mid - fr.mid) : (fr.mid - fl.mid)) / 140 + (rand() - 0.5) * 0.1, 0.58, 0.93);
    stats[ataca].pases += pases;
    stats[ataca].pasesBuenos += Math.round(pases * precision);

    /* Falta del equipo que defiende */
    if(rand() < 0.125){
      const infractor = elegirJugador(defiende, rand);
      if(infractor){
        stats[defiende].faltas++;
        addEvento('falta', defiende, infractor.nom, min, 'Falta de ' + infractor.nom + ' (' + equipoNombre(defiende) + ').', { zona: 'mid' });
        const tirada = rand();
        if(tirada < 0.018){
          expulsar(defiende, infractor, min, false);
        } else if(tirada < 0.208){
          stats[defiende].amarillas++;
          const previas = amarillasJugador.get(infractor) || 0;
          amarillasJugador.set(infractor, previas + 1);
          if(previas >= 1){
            addEvento('amarilla', defiende, infractor.nom, min, 'Segunda amarilla para ' + infractor.nom + ' (' + equipoNombre(defiende) + ').', { zona: 'mid' });
            expulsar(defiende, infractor, min, true);
          }else{
            addEvento('amarilla', defiende, infractor.nom, min, 'Amarilla para ' + infractor.nom + ' (' + equipoNombre(defiende) + ').', { zona: 'mid' });
          }
        }
      }
      continue;
    }

    /* Fuera de juego */
    if(rand() < 31 / 900){
      const jugador = elegirJugador(ataca, rand);
      stats[ataca].fueraDeJuego++;
      addEvento('fuera_juego', ataca, jugador ? jugador.nom : null, min,
        'Fuera de juego de ' + (jugador ? jugador.nom : equipoNombre(ataca)) + ' (' + equipoNombre(ataca) + ').', { zona: zonaAtaque(ataca) });
      continue;
    }

    /* Ataque y tiro */
    const atk = ataca === 'local' ? fl.atk : fr.atk;
    const def = ataca === 'local' ? fr.def : fl.def;
    const pShot = limitar(0.18 + (atk - def) * 0.008, 0.08, 0.36);
    if(rand() < pShot){
      const tirador = elegirJugador(ataca, rand);
      stats[ataca].tiros++;
      const pOn = limitar(0.40 + (atk - def) * 0.006, 0.28, 0.58);
      if(rand() < pOn){
        stats[ataca].tirosAPuerta++;
        const pGol = limitar(0.34 + (atk - def) * 0.006 - (def - 92) * 0.003, 0.20, 0.46);
        if(rand() < pGol){
          stats[ataca].goles++;
          marcador[ataca]++;
          addEvento('gol', ataca, tirador ? tirador.nom : null, min,
            '¡GOL de ' + equipoNombre(ataca) + '! ' + (tirador ? tirador.nom : 'El atacante') + ' define y pone el ' +
            marcador.local + ' - ' + marcador.rival + '.', { zona: zonaGol(ataca), score: { local: marcador.local, rival: marcador.rival } });
        }else{
          const portero = porteroDe(defiende);
          stats[defiende].paradas++;
          addEvento('parada', defiende, portero ? portero.nom : null, min,
            'Paradón de ' + (portero ? portero.nom : 'el portero') + ' tras remate de ' + (tirador ? tirador.nom : 'el atacante') + '.', { zona: zonaGol(ataca), rematador: tirador ? tirador.nom : null });
          if(rand() < 0.30){
            stats[ataca].corners++;
            addEvento('corner', ataca, null, min, 'Córner para ' + equipoNombre(ataca) + '.', { zona: zonaAtaque(ataca) });
          }
        }
      }else{
        addEvento('tiro_fuera', ataca, tirador ? tirador.nom : null, min,
          'Tiro de ' + (tirador ? tirador.nom : 'el atacante') + ' que se va fuera.', { zona: zonaAtaque(ataca) });
        if(rand() < 0.22){
          stats[ataca].corners++;
          addEvento('corner', ataca, null, min, 'Córner para ' + equipoNombre(ataca) + '.', { zona: zonaAtaque(ataca) });
        }
      }
    }
  }

  addEvento('final', null, null, 90, 'Final. ' + nombreLocal + ' ' + marcador.local + ' - ' + marcador.rival + ' ' + nombreRival + '.', { zona: 'mid' });

  const posesionLocal = Math.round(posesionMin.local / 90 * 100);
  const posesionRival = 100 - posesionLocal;
  function salidaStats(s, posesion){
    return {
      posesion: posesion,
      tiros: s.tiros,
      tirosAPuerta: s.tirosAPuerta,
      paradas: s.paradas,
      corners: s.corners,
      faltas: s.faltas,
      amarillas: s.amarillas,
      rojas: s.rojas,
      expulsiones: s.expulsiones,
      fueraDeJuego: s.fueraDeJuego,
      pases: s.pases,
      precisionPases: s.pases ? Math.round(s.pasesBuenos / s.pases * 100) : 0,
      goles: s.goles
    };
  }

  return {
    seed: seed,
    formLocal: formLocal,
    formRival: formRival,
    ratings: { local: ratingsLocal, rival: ratingsRival },
    goles: { local: marcador.local, rival: marcador.rival },
    resultado: marcador.local > marcador.rival ? 'local' : (marcador.local < marcador.rival ? 'rival' : 'empate'),
    eventos: eventos,
    stats: {
      local: salidaStats(stats.local, posesionLocal),
      rival: salidaStats(stats.rival, posesionRival)
    }
  };
}

if(typeof module !== 'undefined' && module.exports){
  module.exports = { FORMACIONES_PARTIDO: FORMACIONES_PARTIDO, ratingsDeXI: ratingsDeXI, simularPartido: simularPartido, generarRivalXI: generarRivalXI };
}
