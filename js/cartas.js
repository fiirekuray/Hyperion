'use strict';
/* ════════════════════════════════════════════════════════════════
   RENDER DE CARTAS · IMAGEN FINAL O CARTA CSS LEGACY
   ════════════════════════════════════════════════════════════════ */
function ovrDe(c){
  return (c.ovr != null) ? c.ovr : c.val;
}
function estiloDe(c){
  return c.estilo || 'clasico';
}
function nombreEstilo(e){
  if(e === 'dorado') return 'Set Dorado';
  if(e === 'clasico') return 'Set Clásico';
  return 'Set ' + String(e).charAt(0).toUpperCase() + String(e).slice(1);
}
function claseCarta(c){
  return c.img ? 'img-card' : ('r-' + c.rareza);
}
/* Clave estable para la colección: distingue variantes del mismo personaje */
function claveCarta(c){
  return estiloDe(c) + '|' + c.nom;
}

/* Frente de la carta para la apertura y el resumen */
function frontHTML(c){
  if(c.img){
    return '<div class="card-img-wrap"><img class="card-image" src="' + c.img + '" alt="' + c.nom + '"></div>';
  }
  const r = RAREZAS[c.rareza];
  const ico = CLASES_ICONO[c.cls] || '✦';
  const stats = Object.keys(c.st).map(function(k){
    return '<div class="stat"><b>' + c.st[k] + '</b><i>' + k + '</i></div>';
  }).join('');
  return '<div class="card-shine"></div>' +
    '<div class="card-top"><div class="card-rating"><span class="num">' + c.val + '</span><span class="cls">' + c.cls + '</span></div>' +
    '<div class="card-gem">' + ico + '</div></div>' +
    '<div class="card-portrait"><span>' + c.nom.charAt(0) + '</span></div>' +
    '<div class="card-name">' + c.nom + '</div>' +
    '<div class="card-stats">' + stats + '</div>' +
    '<div class="card-tier">' + '◆'.repeat(r.nivel) + '</div>';
}

/* Tarjeta de la colección (170×227) */
function cardTileHTML(c){
  const img = c.img
    ? '<div class="tile-frame"><img src="' + c.img + '" alt="' + c.nom + '" loading="lazy" decoding="async"></div>'
    : '<div class="tile-frame"><div class="tile-scene"><div class="card-scene"><div class="card"><div class="card-face front ' + claseCarta(c) + '">' + frontHTML(c) + '</div></div></div></div></div>';
  return '<button type="button" class="card-tile" data-clave="' + claveCarta(c) + '" data-nom="' + c.nom + '" title="' + c.nom + '" aria-label="' + c.nom + ', OVR ' + ovrDe(c) + ', ' + nombreEstilo(estiloDe(c)) + '">' + img +
    '<span class="tile-name">' + c.nom + '</span>' +
    '<span class="tile-meta">' + ovrDe(c) + ' OVR · ' + nombreEstilo(estiloDe(c)) + '</span>' +
  '</button>';
}

/* Mini-carta para el XI y el campo */
function miniCardHTML(c){
  const nombre = String(c.nom).split(',')[0];
  if(c.img){
    return '<span class="mini-card">' +
      '<img class="mini-img" src="' + c.img + '" alt="' + c.nom + '" decoding="async">' +
      '<span class="mini-ovr">' + ovrDe(c) + '</span>' +
      '<span class="mini-name">' + nombre + '</span>' +
    '</span>';
  }
  return '<span class="mini-card mini-css">' +
    '<span class="mini-class">' + (CLASES_ICONO[c.cls] || '✦') + '</span>' +
    '<span class="mini-ovr">' + ovrDe(c) + '</span>' +
    '<span class="mini-name">' + nombre + '</span>' +
  '</span>';
}

/* Tarjeta del resumen de apertura */
function summaryMiniHTML(c, best){
  if(c.img){
    return '<div class="mini-slot' + (best ? ' best' : '') + '"><img class="mini-img-full" src="' + c.img + '" alt="' + c.nom + '"></div>';
  }
  return '<div class="mini-slot' + (best ? ' best' : '') + '">' +
    '<div class="card-scene mini"><div class="card">' +
      '<div class="card-face front ' + claseCarta(c) + '">' + frontHTML(c) + '</div>' +
    '</div></div>' +
  '</div>';
}
