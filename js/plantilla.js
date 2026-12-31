'use strict';
/* ════════════════════════════════════════════════════════════════
   PLANTILLA / XI · CARTAS DE LA COLECCIÓN
   ════════════════════════════════════════════════════════════════ */
let formXI = '4-3-3';
let xi = new Array(11).fill(null);
let slotSel = 0;

function personaDe(c){ return c.personaje || c.nom; }

function tarjetasColeccion(){
  const keys = new Set(leerColeccion());
  return CARTAS.filter(function(c){ return keys.has(claveCarta(c)); });
}

function tarjetasDisponibles(){
  const enXI = new Set(xi.filter(Boolean).map(function(c){ return claveCarta(c); }));
  return tarjetasColeccion().filter(function(c){ return !enXI.has(claveCarta(c)); });
}

function cargarXI(){
  const owned = tarjetasColeccion();
  const porClave = new Map();
  owned.forEach(function(c){ porClave.set(claveCarta(c), c); });

  const saved = leerXI();
  formXI = (saved && FORMACIONES[saved.form]) ? saved.form : '4-3-3';
  const slots = new Array(11).fill(null);
  if(saved && Array.isArray(saved.slots)){
    const personajes = new Set();
    saved.slots.slice(0, 11).forEach(function(key, i){
      const c = porClave.get(key);
      if(!c) return;
      const per = personaDe(c);
      if(personajes.has(per)) return;
      personajes.add(per);
      slots[i] = c;
    });
  }
  xi = slots;
}

function ratingsXI(){
  const zonas = { POR:[], DEF:[], MED:[], DEL:[] };
  FORMACIONES[formXI].forEach(function(s, i){
    if(xi[i]) zonas[s.z].push(ovrDe(xi[i]));
  });
  const avg = function(a){ return a.length ? Math.round(a.reduce(function(x,y){ return x + y; }, 0) / a.length) : 0; };
  const r = { POR:avg(zonas.POR), DEF:avg(zonas.DEF), MED:avg(zonas.MED), ATA:avg(zonas.DEL) };
  r.TOTAL = Math.round((r.POR + r.DEF + r.MED + r.ATA) / 4);
  return r;
}

function renderXI(){
  const pitch = document.getElementById('xiPitch');
  const bench = document.getElementById('xiBench');
  const ratings = document.getElementById('xiRatings');
  if(!pitch || !bench || !ratings) return;

  pitch.innerHTML = FORMACIONES[formXI].map(function(s, i){
    const c = xi[i];
    const etiqueta = s.z + (c ? ' · ' + c.nom : ' vacío');
    return '<button type="button" class="slot' + (slotSel === i ? ' sel' : '') + '" style="left:' + s.x + '%;top:' + s.y + '%" data-i="' + i + '" aria-label="' + etiqueta + '">' +
      (c ? miniCardHTML(c) : '<span class="slot-empty">' + s.z + '</span>') +
      '<span class="slot-zone">' + s.z + '</span>' +
    '</button>';
  }).join('');

  const r = ratingsXI();
  ratings.innerHTML =
    '<span class="rating-pill">POR <b>' + r.POR + '</b></span>' +
    '<span class="rating-pill">DEF <b>' + r.DEF + '</b></span>' +
    '<span class="rating-pill">MED <b>' + r.MED + '</b></span>' +
    '<span class="rating-pill">ATA <b>' + r.ATA + '</b></span>' +
    '<span class="rating-pill" style="border-color:rgba(246,196,69,.5)">TOTAL <b>' + r.TOTAL + '</b></span>';

  const disponibles = tarjetasDisponibles();
  const total = tarjetasColeccion().length;
  bench.innerHTML = disponibles.length
    ? disponibles.map(function(c){
        return '<button type="button" class="bench-item" data-clave="' + claveCarta(c) + '" title="' + c.nom + '">' + miniCardHTML(c) + '</button>';
      }).join('')
    : '<p class="empty-state">' + (total ? 'Todas tus cartas están en el XI.' : 'Aún no tienes cartas. Abre sobres para empezar.') + '</p>';

  $$('.slot').forEach(function(el){
    el.addEventListener('click', function(){ slotSel = parseInt(el.dataset.i, 10); renderXI(); sClick(); });
  });
  $$('.bench-item').forEach(function(el){
    el.addEventListener('click', function(){ asignarCarta(el.dataset.clave); });
  });
}

function asignarCarta(clave){
  const c = tarjetasColeccion().find(function(x){ return claveCarta(x) === clave; });
  if(!c){ toast('Esa carta no está en tu colección'); return; }
  const per = personaDe(c);
  const repetido = xi.some(function(x, i){ return i !== slotSel && x && personaDe(x) === per; });
  if(repetido){ toast('Ya tienes una variante de ese personaje en el XI'); return; }
  xi[slotSel] = c;
  sClick();
  renderXI();
  toast('Carta colocada en ' + FORMACIONES[formXI][slotSel].z);
}

function guardarAlineacion(){
  const llenos = xi.filter(Boolean).length;
  guardarXI({
    form: formXI,
    slots: xi.map(function(c){ return c ? claveCarta(c) : null; }),
    savedAt: new Date().toISOString()
  });
  sClick();
  toast('XI guardado · ' + llenos + ' / 11');
  if(typeof onlineGuardarEquipo === 'function' && llenos === 11){
    onlineGuardarEquipo().then(function(r){
      if(r && !r.ok && !r.local) toast('XI guardado en local · no se pudo sincronizar');
      else if(r && r.ok) toast('XI sincronizado para retos online');
    });
  }
}

function initPlantilla(){
  cargarXI();

  $$('.form-btn').forEach(function(b){
    b.classList.toggle('active', b.dataset.form === formXI);
    b.addEventListener('click', function(){
      formXI = b.dataset.form;
      $$('.form-btn').forEach(function(x){ x.classList.toggle('active', x === b); });
      renderXI();
      sClick();
    });
  });

  const guardar = document.getElementById('guardarXI');
  if(guardar) guardar.addEventListener('click', guardarAlineacion);

  renderXI();
}

document.addEventListener('DOMContentLoaded', initPlantilla);
