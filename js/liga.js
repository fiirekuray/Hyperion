'use strict';
/* ════════════════════════════════════════════════════════════════
   LIGA ABIERTA · VISTA DE EJEMPLO (FASE 1A)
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

const LIGA_ONLINE = [
  { nombre:'Aurelio', liga:'premier', equipo:'Liverpool' },
  { nombre:'Nyx',     liga:'seriea',  equipo:'Inter' },
  { nombre:'Isolda',  liga:'argentina', equipo:'River Plate' }
];

function ptsDe(p){ return p.g * 3 + p.e; }
function dgDe(p){ return p.gf - p.gc; }
function ratioDe(p){ return p.pj ? ptsDe(p) / p.pj : 0; }

function crestRowHTML(p){
  const img = imgEquipo(p.liga, p.equipo);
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
      '<div><span class="pname">' + p.nombre + '</span><small>' + p.equipo + '</small></div>' +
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

function renderLiga(){
  const body = document.getElementById('standingsBody');
  const prov = document.getElementById('provisionalBody');
  const lobby = document.getElementById('lobby');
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

  if(lobby){
    lobby.innerHTML = LIGA_ONLINE.map(function(p){
      return '<div class="lobby-row">' +
        crestRowHTML(p) +
        '<div class="lname">' + p.nombre + '<span class="lteam">' + p.equipo + '</span></div>' +
        '<span class="online-dot"></span>' +
        '<button type="button" class="btn ghost small retar" data-nombre="' + p.nombre + '">RETAR</button>' +
      '</div>';
    }).join('');
    $$('.retar').forEach(function(b){
      b.addEventListener('click', function(){
        toast('Los retos online llegan en la Fase 7 · ' + b.dataset.nombre);
        sClick();
      });
    });
  }
}

document.addEventListener('DOMContentLoaded', renderLiga);
