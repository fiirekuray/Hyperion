'use strict';
/* ════════════════════════════════════════════════════════════════
   SOBRES · APERTURA Y RESUMEN (ÍNDICE)
   ════════════════════════════════════════════════════════════════ */
const screens = {
  packs: document.getElementById('screen-packs'),
  opening: document.getElementById('screen-opening'),
  summary: document.getElementById('screen-summary')
};
const packBig = $('#packBig'), packBigWrap = $('#packBigWrap'), revealArea = $('#revealArea'),
      card = $('#currentCard'), rays = $('#rays'), vignette = $('#vignette'),
      continueHint = $('#continueHint'), tapHint = $('#tapHint'), skipBtn = $('#skipBtn'),
      openingStage = $('#openingStage'), revealPackName = $('#revealPackName');

function showScreen(name){
  Object.keys(screens).forEach(function(k){
    if(screens[k]) screens[k].classList.toggle('active', k === name);
  });
  if(skipBtn) skipBtn.classList.add('hidden');
  window.scrollTo({ top: 0 });
}
function stopWalkoutFx(){
  if(rays) rays.classList.remove('on');
  if(vignette) vignette.classList.remove('on');
}

/* Sin rareza: se reparte del pool completo, con duplicados posibles */
function rollCards(pack){
  const out = [];
  for(let i = 0; i < pack.numCartas; i++){
    out.push(CARTAS[Math.floor(Math.random() * CARTAS.length)]);
  }
  return out;
}

function packArtHTML(p, big){
  const art = p.cover
    ? '<img class="pack-cover" src="' + p.cover + '" alt=""><div class="pack-cover-shade"></div>'
    : '<div class="pack-stripes"></div><div class="pack-emblem"><img src="imagenes/carta.png" alt=""></div>';
  return art +
    '<span class="pack-count">' + p.numCartas + ' CARTAS</span>' +
    '<span class="pack-rarity-tag">' + p.rango + '</span>' +
    '<div class="pack-shine' + (big ? ' auto-shine' : '') + '"></div>';
}

function renderPacks(){
  const grid = document.getElementById('packsGrid');
  if(!grid) return;
  grid.className = 'packs-grid single';
  grid.innerHTML = SOBRES.map(function(p){
    return '<article class="pack-card" data-id="' + p.id + '" style="--c1:' + p.c1 + ';--c2:' + p.c2 + ';--glow:' + hexToGlow(p.c1) + '">' +
      '<div class="pack-art">' + packArtHTML(p, false) + '</div>' +
      '<h3>' + p.nombre + '</h3>' +
      '<p class="pack-odds">' + p.desc + '</p>' +
      '<button class="pack-open">ABRIR SOBRE</button>' +
    '</article>';
  }).join('');
  $$('.pack-card').forEach(function(pc){
    if(!RM && HOVER){
      pc.addEventListener('mousemove', function(e){
        const r = pc.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5;
        const y = (e.clientY - r.top) / r.height - .5;
        pc.style.transform = 'perspective(900px) rotateY(' + (x*10) + 'deg) rotateX(' + (-y*8) + 'deg) translateY(-6px)';
      });
      pc.addEventListener('mouseleave', function(){ pc.style.transform = ''; });
    }
    pc.addEventListener('click', function(){ selectPack(pc.dataset.id); });
  });
}

function selectPack(id){
  const p = SOBRES.find(function(s){ return s.id === id; });
  if(!p) return;
  sClick();
  state.pack = p;
  state.queue = rollCards(p);
  state.idx = 0;
  state.mode = 'pack';
  state.opening = false;
  state.phase = 'ready';
  packBig.className = 'pack-big';
  packBig.style.setProperty('--c1', p.c1);
  packBig.style.setProperty('--c2', p.c2);
  packBig.style.setProperty('--glow', hexToGlow(p.c1, .6));
  packBig.innerHTML = packArtHTML(p, true);
  packBigWrap.classList.remove('hidden');
  revealArea.classList.remove('on');
  tapHint.textContent = 'TOCA EL SOBRE PARA ABRIRLO';
  showScreen('opening');
}

function openSequence(){
  if(state.mode !== 'pack' || state.opening) return;
  state.opening = true;
  sWhoosh();
  packBig.classList.add('shaking');
  setTimeout(function(){
    packBig.classList.remove('shaking');
    packBig.classList.add('burst');
    flash();
    const c = centerOf(packBig);
    spawnBurst(c.x, c.y, { count:70, colors:['#fff6d8','#ffe08a', state.pack.c1], speed:[3,10] });
    noiseFx(.5, .25, 0, 600, 3200);
  }, 560);
  setTimeout(function(){
    packBigWrap.classList.add('hidden');
    revealArea.classList.add('on');
    state.mode = 'reveal';
    state.opening = false;
    skipBtn.classList.remove('hidden');
    agregarColeccion(state.queue);
    showNextCard();
  }, 1120);
}

function showNextCard(){
  if(state.idx >= state.queue.length){ showSummary(); return; }
  const c = state.queue[state.idx];
  state.pendingWalk = false;
  state.phase = 'ready';
  state.allowClick = true;
  card.className = 'card enter';
  card.style.transform = '';
  card.innerHTML =
    '<div class="card-face back"><div class="back-inner">' + SUN_SVG + '<div class="back-brand">HYPERION</div></div></div>' +
    '<div class="card-face front ' + claseCarta(c) + '">' + frontHTML(c) + '</div>';
  revealPackName.textContent = state.pack.nombre + ' · Carta ' + (state.idx + 1) + ' / ' + state.queue.length;
  continueHint.style.opacity = 0;
}

function advance(){
  if(!state.allowClick) return;
  state.allowClick = false;
  if(state.phase === 'ready'){
    const c = state.queue[state.idx];
    if(state.pendingWalk) startWalkout(c); else doFlip(c);
    state.phase = 'shown';
    setTimeout(function(){
      state.allowClick = true;
      continueHint.style.opacity = 1;
    }, state.pendingWalk ? 1150 : 850);
  } else if(state.phase === 'shown'){
    continueHint.style.opacity = 0;
    stopWalkoutFx();
    card.style.setProperty('transform', state.pendingWalk ? 'scale(.68)' : 'scale(.68) rotateY(180deg)', 'important');
    card.classList.add('leave');
    setTimeout(function(){ state.idx++; showNextCard(); }, 270);
  }
}

function doFlip(c){
  card.classList.remove('enter');
  card.classList.add('flip');
  revealSound(ovrDe(c));
  setTimeout(function(){
    card.classList.add('glow');
    if(ovrDe(c) >= 88){
      const cc = centerOf(card);
      spawnBurst(cc.x, cc.y, { count: ovrDe(c) >= 96 ? 60 : 34,
        colors: ovrDe(c) >= 96 ? ['#fff3c4','#f6c445','#fff'] : ['#ffe08a','#f6c445','#fff6d8'],
        speed:[2,7], gravity:.02 });
    }
  }, 420);
}

function startWalkout(c){
  rays.classList.add('on');
  vignette.classList.add('on');
  openingStage.classList.add('stage-shake');
  setTimeout(function(){ openingStage.classList.remove('stage-shake'); }, 520);
  card.classList.remove('enter');
  card.classList.add('walkin', claseCarta(c));
  card.classList.add('glow');
  flash();
  fanfare(ovrDe(c) >= 96);
  setTimeout(function(){
    if(ovrDe(c) >= 96) confettiBurst();
    const cc = centerOf(card);
    spawnBurst(cc.x, cc.y, { count:60,
      colors: ovrDe(c) >= 96 ? ['#e9d5ff','#a855f7','#22d3ee','#fff'] : ['#fff3c4','#f6c445','#fff'],
      speed:[2,7], gravity:.02 });
  }, 650);
}

function showSummary(){
  stopWalkoutFx();
  revealArea.classList.remove('on');
  state.mode = 'summary';
  const best = state.queue.reduce(function(a, b){ return ovrDe(b) > ovrDe(a) ? b : a; });
  $('#summaryText').innerHTML =
    'Has abierto el <b>' + state.pack.nombre + '</b> — ' + state.queue.length + ' cartas · ★ Mejor carta: <b>' +
    best.nom + '</b> (OVR ' + ovrDe(best) + ')';
  $('#summaryGrid').innerHTML = state.queue.map(function(c){
    return summaryMiniHTML(c, c === best);
  }).join('');
  state.packs++;
  saveState();
  updateHUD();
  if(typeof onlineRegistrarSobre === 'function') onlineRegistrarSobre();
  if(ovrDe(best) >= 96) setTimeout(confettiBurst, 350);
  showScreen('summary');
}

/* Eventos del índice */
if(packBigWrap) packBigWrap.addEventListener('click', openSequence);
if(revealArea) revealArea.addEventListener('click', advance);
if(skipBtn) skipBtn.addEventListener('click', function(){
  if(state.mode === 'reveal'){ stopWalkoutFx(); showSummary(); }
});
const openAgain = document.getElementById('openAgain');
if(openAgain) openAgain.addEventListener('click', function(){ if(state.pack) selectPack(state.pack.id); });
const backToPacks = document.getElementById('backToPacks');
if(backToPacks) backToPacks.addEventListener('click', function(){ sClick(); showScreen('packs'); });

document.addEventListener('keydown', function(e){
  if(!screens.opening || !screens.opening.classList.contains('active')) return;
  if(e.code === 'Space' || e.key === 'Enter'){
    e.preventDefault();
    if(state.opening) return;
    if(state.mode === 'pack') openSequence();
    else if(state.mode === 'reveal') advance();
  } else if(e.key === 'Escape'){
    if(state.opening) return;
    if(state.mode === 'pack') showScreen('packs');
    else if(state.mode === 'reveal'){ stopWalkoutFx(); showSummary(); }
  }
});

renderPacks();
