'use strict';
/* ════════════════════════════════════════════════════════════════
   SONIDO Y EFECTOS · WEBAUDIO + CANVAS
   ════════════════════════════════════════════════════════════════ */
let audioCtx = null, noiseBuf = null;
function actx(){
  if(!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if(audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}
function tone(freq, dur, type, vol, delay, glideTo){
  if(state.muted) return;
  try{
    const c = actx(), t = c.currentTime + (delay || 0);
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if(glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol || .12, t + .015);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t); o.stop(t + dur + .05);
  }catch(e){}
}
function noiseFx(dur, vol, delay, f1, f2){
  if(state.muted) return;
  try{
    const c = actx(), t = c.currentTime + (delay || 0);
    if(!noiseBuf){
      noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for(let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const src = c.createBufferSource(); src.buffer = noiseBuf;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = .8;
    bp.frequency.setValueAtTime(f1 || 300, t);
    bp.frequency.exponentialRampToValueAtTime(f2 || 2200, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol || .2, t + .05);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    src.connect(bp).connect(g).connect(c.destination);
    src.start(t); src.stop(t + dur + .05);
  }catch(e){}
}
const sClick = function(){ tone(340, .07, 'triangle', .08); };
const sWhoosh = function(){ noiseFx(.55, .3, 0, 220, 2400); };
function revealSound(ovr){
  if(ovr >= 96) fanfare(true);
  else if(ovr >= 88){ [523,659,784].forEach(function(f, i){ tone(f, .34, 'sine', .12, i * .08); }); }
  else if(ovr >= 75){ tone(523, .22, 'sine', .11); tone(659, .3, 'sine', .09, .09); }
  else tone(392, .22, 'sine', .1);
}
function fanfare(titan){
  [523,659,784,1046].forEach(function(f, i){ tone(f, .5, 'triangle', .15, i * .14); });
  tone(131, .9, 'sine', .22, 0, 60);
  noiseFx(1.1, .1, .15, 900, 3600);
  if(titan){
    tone(66, 1.2, 'sine', .3, .1, 36);
    [1318,1568,2093].forEach(function(f, i){ tone(f, .5, 'sine', .06, .7 + i * .12); });
  }
}

/* ════════════════════════════════════════════════════════════════
   EFECTOS VISUALES · PARTÍCULAS, CONFETI Y ESTRELLAS
   ════════════════════════════════════════════════════════════════ */
const fx = $('#fx-canvas'), fctx = fx.getContext('2d');
const bg = $('#bg-stars'), bgc = bg.getContext('2d');
let parts = [], stars = [], meteors = [], nextMeteor = performance.now() + 3500;
function resizeCanvases(){
  fx.width = innerWidth; fx.height = innerHeight;
  bg.width = innerWidth; bg.height = innerHeight;
  stars = Array.from({length:130}, function(){
    return { x:Math.random() * bg.width, y:Math.random() * bg.height, r:Math.random() * 1.4 + .3,
             p:Math.random() * Math.PI * 2, s:.4 + Math.random() * 1.2 };
  });
  if(RM){
    bgc.clearRect(0, 0, bg.width, bg.height);
    bgc.fillStyle = '#cfd6ff';
    stars.forEach(function(st){ bgc.globalAlpha = .5; bgc.beginPath(); bgc.arc(st.x, st.y, st.r, 0, 7); bgc.fill(); });
  }
}
function centerOf(el){
  const r = el.getBoundingClientRect();
  return { x:r.left + r.width / 2, y:r.top + r.height / 2 };
}
function flash(){
  if(RM) return;
  const f = $('#flash');
  if(!f) return;
  f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
}
function spawnBurst(x, y, o){
  if(RM) return;
  o = o || {};
  const count = o.count || 46, colors = o.colors || ['#ffe08a','#f6c445','#fff'],
        speed = o.speed || [2.5, 8.5], size = o.size || [1.5, 4],
        life = o.life || [35, 75], gravity = (o.gravity === undefined) ? .04 : o.gravity;
  for(let i = 0; i < count; i++){
    const a = Math.random() * Math.PI * 2, v = speed[0] + Math.random() * (speed[1] - speed[0]);
    parts.push({ x:x, y:y, vx:Math.cos(a) * v, vy:Math.sin(a) * v, g:gravity, life:0,
      max:life[0] + Math.random() * (life[1] - life[0]), size:size[0] + Math.random() * (size[1] - size[0]),
      color:colors[i % colors.length], shape:'spark', rot:Math.random() * 6.28, vr:(Math.random() - .5) * .3 });
  }
}
function confettiBurst(){
  if(RM) return;
  const colors = ['#f6c445','#a855f7','#22d3ee','#ffffff','#ff8fab'];
  for(let i = 0; i < 130; i++){
    parts.push({ x:Math.random() * innerWidth, y:-20 - Math.random() * 140,
      vx:(Math.random() - .5) * 2.4, vy:1.8 + Math.random() * 3, g:.055, life:0,
      max:130 + Math.random() * 80, size:4 + Math.random() * 5,
      color:colors[i % colors.length], shape:'confetti', rot:Math.random() * 6.28, vr:(Math.random() - .5) * .35 });
  }
}
function drawFx(){
  fctx.clearRect(0, 0, fx.width, fx.height);
  for(let i = parts.length - 1; i >= 0; i--){
    const p = parts[i];
    p.life++; p.vx *= .984; p.vy = p.vy * .984 + p.g;
    p.x += p.vx; p.y += p.vy; p.rot += p.vr;
    const a = 1 - p.life / p.max;
    if(a <= 0 || p.y > fx.height + 30){ parts.splice(i, 1); continue; }
    fctx.globalAlpha = Math.min(1, a * 1.4);
    fctx.fillStyle = p.color;
    if(p.shape === 'confetti'){
      fctx.save(); fctx.translate(p.x, p.y); fctx.rotate(p.rot);
      fctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      fctx.restore();
    }else{
      fctx.beginPath(); fctx.arc(p.x, p.y, p.size * (.6 + a * .6), 0, 7); fctx.fill();
    }
  }
  fctx.globalAlpha = 1;
}
function drawStars(t){
  bgc.clearRect(0, 0, bg.width, bg.height);
  bgc.fillStyle = '#cfd6ff';
  for(let i = 0; i < stars.length; i++){
    const st = stars[i];
    bgc.globalAlpha = .25 + .6 * Math.abs(Math.sin(t / 1000 * st.s + st.p));
    bgc.beginPath(); bgc.arc(st.x, st.y, st.r, 0, 7); bgc.fill();
  }
  bgc.globalAlpha = 1;
  if(t > nextMeteor){
    nextMeteor = t + 5000 + Math.random() * 7000;
    meteors.push({ x:bg.width * .1 + Math.random() * bg.width * .8, y:-20,
      vx:-(2 + Math.random() * 3), vy:4 + Math.random() * 3, life:70 });
  }
  for(let i = meteors.length - 1; i >= 0; i--){
    const m = meteors[i];
    m.x += m.vx * 2; m.y += m.vy * 2; m.life--;
    const grad = bgc.createLinearGradient(m.x, m.y, m.x - m.vx * 14, m.y - m.vy * 14);
    grad.addColorStop(0, 'rgba(255,240,200,.9)'); grad.addColorStop(1, 'rgba(255,240,200,0)');
    bgc.strokeStyle = grad; bgc.lineWidth = 1.6;
    bgc.beginPath(); bgc.moveTo(m.x, m.y); bgc.lineTo(m.x - m.vx * 14, m.y - m.vy * 14); bgc.stroke();
    if(m.life <= 0 || m.y > bg.height + 40) meteors.splice(i, 1);
  }
}
function tick(t){
  if(!RM) drawStars(t);
  drawFx();
  requestAnimationFrame(tick);
}

resizeCanvases();
window.addEventListener('resize', resizeCanvases);
requestAnimationFrame(tick);
