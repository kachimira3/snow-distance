/* 首页 · 首屏飘雪与滚动入场 */
(function () {
  'use strict';

  var hero = document.getElementById('home-hero');
  var canvas = document.getElementById('hero-snow');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- 首屏的雪 ---- */
  if (hero && canvas && canvas.getContext) {
    var ctx = canvas.getContext('2d');
    var W = 0, H = 0;
    var flakes = [];
    var rafId = 0;
    var lastTs = 0;
    var t = 0;
    var inView = true;

    function rand(a, b) { return a + Math.random() * (b - a); }

    function build() {
      var count = Math.max(50, Math.min(150, Math.round(W * H / 9500)));
      flakes = [];
      for (var i = 0; i < count; i++) {
        var big = i < count * .13;
        flakes.push({
          x: Math.random() * W,
          y: Math.random() * H,
          r: big ? rand(2.8, 4.2) : rand(.7, 2.2),
          vy: rand(14, 38) + (big ? 10 : 0),
          amp: rand(4, 18),
          freq: rand(.3, .9),
          phase: rand(0, Math.PI * 2),
          alpha: big ? rand(.28, .58) : rand(.1, .45),
          big: big
        });
      }
    }

    function resize() {
      var rect = hero.getBoundingClientRect();
      var w = Math.max(1, Math.floor(rect.width));
      var h = Math.max(1, Math.floor(rect.height));
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = w; H = h;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
      if (reduce) drawStatic();
    }

    function drawFlake(f) {
      ctx.fillStyle = 'rgba(226,245,255,' + f.alpha + ')';
      if (f.big) {
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.strokeStyle = 'rgba(229,247,255,' + f.alpha + ')';
        ctx.lineWidth = 1.1;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (var k = 0; k < 6; k++) {
          var a = k * Math.PI / 3 + f.phase * .05;
          ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * f.r, Math.sin(a) * f.r);
        }
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function drawAll() {
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < flakes.length; i++) drawFlake(flakes[i]);
    }

    function drawStatic() {
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < flakes.length; i++) drawFlake(flakes[i]);
    }

    function tick(ts) {
      if (!inView || document.hidden) { rafId = 0; lastTs = 0; return; }
      if (!lastTs) lastTs = ts;
      var dt = Math.min(.05, (ts - lastTs) / 1000);
      lastTs = ts;
      t += dt;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += f.vy * dt;
        f.x += Math.sin(t * f.freq + f.phase) * f.amp * dt;
        if (f.y - f.r > H + 5) { f.y = -f.r - 5; f.x = Math.random() * W; }
        if (f.x < -15) f.x = W + 15;
        else if (f.x > W + 15) f.x = -15;
        drawFlake(f);
      }
      rafId = requestAnimationFrame(tick);
    }

    function start() {
      if (reduce || rafId) return;
      rafId = requestAnimationFrame(tick);
    }
    function stop() {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    }

    window.addEventListener('resize', function () {
      window.clearTimeout(window.__homeSnowResize);
      window.__homeSnowResize = window.setTimeout(function () {
        resize();
        if (reduce) drawStatic();
      }, 140);
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop();
      else if (inView) start();
    });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting;
        if (inView) start(); else stop();
      }, { threshold: 0 }).observe(hero);
    }

    resize();
    if (reduce) drawStatic(); else start();
  }

  /* ---- 滚动时淡入 ---- */
  var reveals = document.querySelectorAll('.reveal');
  if (reveals.length && 'IntersectionObserver' in window && !reduce) {
    document.documentElement.classList.add('js-reveal');
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: .16 });
    for (var j = 0; j < reveals.length; j++) revealObserver.observe(reveals[j]);
  }
})();
