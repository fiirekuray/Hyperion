'use strict';
/* ════════════════════════════════════════════════════════════════
   LAYOUT COMPARTIDO · HEADER, NAV, FONDO, FOOTER Y CAPAS FX
   ════════════════════════════════════════════════════════════════ */
(function(){
  const page = document.body.dataset.page || 'sobres';
  const activo = (page === 'partido') ? 'liga' : page;
  const LOGO = '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="4.2" fill="currentColor"/><g stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><line x1="12" y1="1.5" x2="12" y2="4.5"/><line x1="12" y1="19.5" x2="12" y2="22.5"/><line x1="1.5" y1="12" x2="4.5" y2="12"/><line x1="19.5" y1="12" x2="22.5" y2="12"/><line x1="4.6" y1="4.6" x2="6.7" y2="6.7"/><line x1="17.3" y1="17.3" x2="19.4" y2="19.4"/><line x1="19.4" y1="4.6" x2="17.3" y2="6.7"/><line x1="6.7" y1="17.3" x2="4.6" y2="19.4"/></g></svg>';
  const links = [
    ['sobres', 'index.html', 'SOBRES'],
    ['club', 'mi-club.html', 'MI CLUB'],
    ['coleccion', 'coleccion.html', 'COLECCIÓN'],
    ['plantilla', 'plantilla.html', 'PLANTILLA'],
    ['liga', 'liga.html', 'LIGA']
  ];
  const nav = links.map(function(l){
    const active = l[0] === activo;
    return '<a class="nav-btn' + (active ? ' active' : '') + '" data-nav="' + l[0] + '" href="' + l[1] + '"' + (active ? ' aria-current="page"' : '') + '>' + l[2] + '</a>';
  }).join('');
  const header = '<header class="topbar">' +
    '<a class="brand" href="index.html">' +
      '<span class="logo">' + LOGO + '</span>' +
      '<span class="brand-name">HYPERION</span>' +
      '<span class="brand-tag">COMUNIDAD</span>' +
    '</a>' +
    '<nav class="main-nav" aria-label="Secciones">' + nav + '</nav>' +
    '<div class="hud header-hud"><button class="icon-btn" id="muteBtn" title="Activar / silenciar sonido" aria-label="Activar o silenciar sonido"></button></div>' +
  '</header>';

  const host = document.getElementById('topbar');
  if(host) host.outerHTML = header;
  else document.body.insertAdjacentHTML('afterbegin', header);

  /* Fondo cósmico */
  document.body.insertAdjacentHTML('afterbegin',
    '<canvas id="bg-stars"></canvas>' +
    '<div class="nebula nebula-1"></div>' +
    '<div class="nebula nebula-2"></div>' +
    '<div class="nebula nebula-3"></div>'
  );

  /* Pie */
  if(!document.querySelector('footer')){
    document.body.insertAdjacentHTML('beforeend',
      '<footer><b>✦ HYPERION</b> · COMUNIDAD DE ROL · SOBRES DE LOS TITANES ✦<br>Hecho con la luz del titán</footer>'
    );
  }

  /* Capas de efectos */
  document.body.insertAdjacentHTML('beforeend',
    '<div id="flash"></div>' +
    '<div class="rays" id="rays"></div>' +
    '<div class="vignette" id="vignette"></div>' +
    '<canvas id="fx-canvas"></canvas>' +
    '<div id="toast" role="status" aria-live="polite" aria-atomic="true"></div>'
  );

  updateHUD();

  const mb = document.getElementById('muteBtn');
  if(mb){
    mb.addEventListener('click', function(){
      state.muted = !state.muted;
      saveState();
      updateHUD();
      if(!state.muted) sClick();
      toast(state.muted ? 'Sonido silenciado' : 'Sonido activado');
    });
  }
})();
