/* Effets visuels : confettis, étincelles, feux d'artifice (canvas plein écran).
 * Purement décoratif : Math.random ici ne sert qu'aux effets visuels, jamais au tirage. */
(function (root) {
  'use strict';
  var canvas, ctx, W = 0, H = 0, DPR = 1, raf = 0, parts = [], rockets = [], fwUntil = 0, fwRate = 0, lastFw = 0;
  var reduce = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var nav = root.navigator || {};
  // Mode « allégé » pour téléphones et appareils modestes : moins de particules, résolution réduite.
  var lite = (root.matchMedia && root.matchMedia('(pointer: coarse)').matches) || root.innerWidth < 760 || (nav.hardwareConcurrency || 8) <= 4;
  var small = function () { return lite || Math.min(W, H) < 700; };
  var MAX = function () { return reduce ? 120 : lite ? 280 : 800; };

  var PALETTES = {
    noel: ['#c9a45c', '#f0dca8', '#d9b872', '#f6f0e8', '#735b81', '#9a7535'],
    or: ['#ffd76a', '#f5c542', '#fff1b8', '#e0a526', '#ffffff', '#c81d25', '#ff3b3b'],
    feu: ['#ffe39a', '#f0dca8', '#fffaf2', '#e6c06a', '#d9b872', '#b48ad0', '#fff4d6']
  };
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }

  function ensure() {
    if (canvas) return;
    canvas = document.createElement('canvas');
    canvas.className = 'fx-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    ctx = canvas.getContext('2d');
    resize();
    root.addEventListener('resize', resize);
  }
  function resize() {
    if (!canvas) return;
    DPR = lite ? 1 : Math.min(root.devicePixelRatio || 1, 2);
    W = root.innerWidth; H = root.innerHeight;
    canvas.width = W * DPR; canvas.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  function start() { ensure(); if (!raf) { raf = root.requestAnimationFrame(loop); } }
  function room(n) { return Math.max(0, Math.min(n, MAX() - parts.length)); }

  function confetti(opts) {
    start();
    opts = opts || {};
    var n = room(Math.round((opts.count || 120) * (lite ? 0.5 : 1))), colors = PALETTES[opts.palette || 'noel'];
    var x = opts.x != null ? opts.x : W / 2, y = opts.y != null ? opts.y : H / 2;
    var spread = opts.spread || Math.PI * 2, angle = opts.angle != null ? opts.angle : -Math.PI / 2;
    var power = opts.power || 9;
    for (var i = 0; i < n; i++) {
      var a = angle + rnd(-spread / 2, spread / 2), v = rnd(power * 0.45, power);
      parts.push({ t: 'c', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, w: rnd(5, 11), h: rnd(3, 7),
        r: rnd(0, 6.28), vr: rnd(-0.3, 0.3), c: pick(colors), life: rnd(140, 240), sway: rnd(0, 6.28), shape: Math.random() < 0.25 ? 1 : 0 });
    }
  }
  function rain(opts) {
    start();
    opts = opts || {};
    var n = room(Math.round((opts.count || 160) * (lite ? 0.5 : 1))), colors = PALETTES[opts.palette || 'noel'];
    for (var i = 0; i < n; i++) {
      parts.push({ t: 'c', x: rnd(0, W), y: rnd(-H * 0.6, -10), vx: rnd(-1, 1), vy: rnd(1, 3.5), w: rnd(5, 11), h: rnd(3, 7),
        r: rnd(0, 6.28), vr: rnd(-0.2, 0.2), c: pick(colors), life: rnd(220, 360), sway: rnd(0, 6.28), shape: Math.random() < 0.25 ? 1 : 0 });
    }
  }
  function sparkle(x, y, opts) {
    start();
    opts = opts || {};
    var n = room(opts.count || 60), colors = PALETTES[opts.palette || 'or'];
    for (var i = 0; i < n; i++) {
      var a = rnd(0, 6.28), v = rnd(1, opts.power || 6);
      parts.push({ t: 's', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: pick(colors), life: rnd(40, 80), max: 80, g: 0.05, size: rnd(1.2, 2.6) });
    }
  }
  var lastBoom = 0;
  function explode(x, y, palette) {
    var t = performance.now();   // son de feu d'artifice, limité pour rester propre
    if (root.AQM_SOUND && t - lastBoom > 420) { lastBoom = t; root.AQM_SOUND.pop2(); }
    var colors = PALETTES[palette || 'feu'], c1 = pick(colors), c2 = pick(colors);
    var n = room(lite ? 42 : 110), ring = Math.random() < 0.3;
    for (var i = 0; i < n; i++) {
      var a = (i / n) * 6.28 + rnd(-0.05, 0.05), v = ring ? rnd(5.5, 6.2) : rnd(1, 7);
      parts.push({ t: 's', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: i % 3 ? c1 : c2, life: rnd(55, 95), max: 95, g: 0.06, size: rnd(1.4, 2.8), glitter: Math.random() < 0.3 });
    }
  }
  // Onde d'aura : anneau d'étincelles de la couleur du calendrier
  function ring(x, y, color) {
    start();
    var n = room(lite ? 26 : 48);
    for (var i = 0; i < n; i++) {
      var a = (i / n) * 6.283, v = lite ? 4.2 : 5;
      parts.push({ t: 's', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: i % 3 ? color : '#fff6d8', life: 46, max: 46, g: 0, size: lite ? 2 : 2.4 });
    }
  }
  function launch(palette) {
    start();
    rockets.push({ x: rnd(W * 0.12, W * 0.88), y: H + 10, vx: rnd(-1.2, 1.2), vy: -rnd(H / 75, H / 58), ty: rnd(H * 0.12, H * 0.45), p: palette || 'feu' });
  }
  function fireworks(ms, rate) {
    start();
    fwUntil = Math.max(fwUntil, performance.now() + (ms || 4000));
    fwRate = rate || (lite ? 700 : 420);
  }
  function stop() { parts = []; rockets = []; fwUntil = 0; }

  function loop(now) {
    raf = 0;
    ctx.clearRect(0, 0, W, H);
    if (fwUntil > now && now - lastFw > fwRate) { lastFw = now; launch(); if (!lite && Math.random() < 0.4) launch(); }
    // Fusées
    ctx.globalCompositeOperation = 'lighter';
    for (var i = rockets.length - 1; i >= 0; i--) {
      var k = rockets[i];
      k.x += k.vx; k.y += k.vy; k.vy += 0.12;
      ctx.strokeStyle = 'rgba(255,220,150,.9)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(k.x, k.y); ctx.lineTo(k.x - k.vx * 3, k.y - k.vy * 3); ctx.stroke();
      if (k.y <= k.ty || k.vy >= -1) { explode(k.x, k.y, k.p); rockets.splice(i, 1); }
    }
    // Particules
    for (var j = parts.length - 1; j >= 0; j--) {
      var p = parts[j];
      p.life--;
      if (p.life <= 0 || p.y > H + 40) { parts.splice(j, 1); continue; }
      if (p.t === 'c') {
        p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.16; p.sway += 0.08;
        p.x += p.vx + Math.sin(p.sway) * 0.6; p.y += p.vy; p.r += p.vr;
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = Math.min(1, p.life / 40);
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
        ctx.scale(1, Math.abs(Math.cos(p.sway * 0.7)) * 0.8 + 0.2);
        ctx.fillStyle = p.c;
        if (p.shape) { ctx.beginPath(); ctx.arc(0, 0, p.h * 0.7, 0, 6.28); ctx.fill(); }
        else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      } else {
        p.vx *= 0.975; p.vy = p.vy * 0.975 + p.g; p.x += p.vx; p.y += p.vy;
        var al = p.life / p.max;
        if (p.glitter && Math.random() < 0.4) al *= 0.2;
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = al;
        ctx.strokeStyle = p.c; ctx.lineWidth = p.size; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p.x - p.vx * 2.5, p.y - p.vy * 2.5); ctx.lineTo(p.x, p.y); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    if (parts.length || rockets.length || fwUntil > now) raf = root.requestAnimationFrame(loop);
    else ctx.clearRect(0, 0, W, H);
  }

  root.AQM_FX = { confetti: confetti, rain: rain, sparkle: sparkle, explode: function (x, y, p) { start(); explode(x, y, p); }, ring: ring, fireworks: fireworks, stop: stop, reduced: reduce, lite: lite };
})(window);
