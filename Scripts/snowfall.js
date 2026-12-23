/* 《雪的距离》· 全站飘雪层
   用的页面只要在 <body> 上加 class="with-snow" 即可。
   它会在页面底部自动生成 canvas 和“雪落：开/关”按钮。
   - 背景固定在文字后面，pointer-events:none，不影响点击
   - 尊重系统“减少动态效果”设置；可手动开关
   - 标签页隐藏时暂停，省 CPU
*/
(function () {
  'use strict';

  if (!document.body.classList.contains('with-snow')) return;

  var layer = document.createElement('div');
  layer.className = 'snow-layer';
  layer.setAttribute('aria-hidden', 'true');
  var canvas = document.createElement('canvas');
  layer.appendChild(canvas);
  document.body.appendChild(layer);

  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'snow-toggle';
  toggle.setAttribute('aria-pressed', 'true');
  document.body.appendChild(toggle);

  var TAU = Math.PI * 2;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var stored = null;
  try { stored = window.localStorage.getItem('snow-distance:snow'); } catch (err) {}
  var enabled = stored === 'on' ? true : (stored === 'off' ? false : !reduced);

  var W = 0, H = 0, DPR = 1;
  var flakes = [];
  var running = false;
  var rafId = 0;
  var lastTs = 0;
  var t = 0;
  var lightFlakes = document.body.classList.contains('snow-light');

  function rand(a, b) { return a + Math.random() * (b - a); }

  function buildFlakes() {
    var count = Math.round(W * H / 15000);
    count = Math.max(26, Math.min(92, count));
    flakes = [];
    for (var i = 0; i < count; i++) {
      var tier = Math.random();
      var r = tier < 0.62 ? rand(0.7, 1.5) : (tier < 0.92 ? rand(1.5, 2.3) : rand(2.3, 3.1));
      flakes.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: r,
        vy: (18 + Math.random() * 34) * (H / 768) + r * 5,
        amp: rand(3, 15),
        freq: rand(0.35, 1.0),
        phase: rand(0, TAU),
        alpha: rand(0.16, 0.46)
      });
    }
  }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth || document.documentElement.clientWidth;
    H = window.innerHeight || document.documentElement.clientHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    buildFlakes();
    if (!running) ctx.clearRect(0, 0, W, H);
  }

  function drawFlake(flake) {
    var rgb = lightFlakes ? '255,255,255' : '66,104,130';
    ctx.fillStyle = 'rgba(' + rgb + ',' + flake.alpha + ')';
    ctx.beginPath();
    ctx.arc(flake.x, flake.y, flake.r, 0, TAU);
    ctx.fill();
    if (flake.r > 1.75) {
      ctx.strokeStyle = 'rgba(' + rgb + ',' + flake.alpha + ')';
      ctx.lineWidth = Math.max(0.55, flake.r * 0.28);
      ctx.beginPath();
      for (var j = 0; j < 3; j++) {
        var a = flake.phase + j * Math.PI / 3;
        var dx = Math.cos(a) * flake.r * 1.7;
        var dy = Math.sin(a) * flake.r * 1.7;
        ctx.moveTo(flake.x - dx, flake.y - dy);
        ctx.lineTo(flake.x + dx, flake.y + dy);
      }
      ctx.stroke();
    }
  }

  function tick(ts) {
    if (!running) return;
    if (!lastTs) lastTs = ts;
    var dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    t += dt;

    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.y += f.vy * dt;
      f.x += Math.sin(t * f.freq + f.phase) * f.amp * dt;
      if (f.y - f.r > H + 8) {
        f.y = -f.r - 8;
        f.x = Math.random() * W;
      }
      if (f.x < -20) f.x = W + 20;
      else if (f.x > W + 20) f.x = -20;
      drawFlake(f);
    }
    rafId = window.requestAnimationFrame(tick);
  }

  function sync() {
    var shouldRun = enabled && !document.hidden;
    if (shouldRun && !running) {
      running = true;
      lastTs = 0;
      rafId = window.requestAnimationFrame(tick);
    } else if (!shouldRun && running) {
      running = false;
      window.cancelAnimationFrame(rafId);
      rafId = 0;
      ctx.clearRect(0, 0, W, H);
    }
    toggle.setAttribute('aria-pressed', enabled ? 'true' : 'false');
    toggle.textContent = enabled ? '雪落：开' : '雪落：关';
    toggle.setAttribute('aria-label', enabled ? '关闭飘雪背景' : '开启飘雪背景');
  }

  toggle.addEventListener('click', function () {
    enabled = !enabled;
    try { window.localStorage.setItem('snow-distance:snow', enabled ? 'on' : 'off'); } catch (err) {}
    sync();
  });

  document.addEventListener('visibilitychange', sync);

  var resizeTimer = 0;
  window.addEventListener('resize', function () {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(resize, 150);
  });

  resize();
  sync();
})();
