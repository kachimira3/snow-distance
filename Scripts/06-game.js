/* 06 · 接雪小游戏
   200 行左右的 Canvas 2D 小游戏，不依赖任何引擎。
   规则：小雪花 +1，大雪花 +2；接满 10 格 → 走到左边雪堆 → 按空格 → 堆雪人。
   运行用时按“累加 dt”计算，标签页隐藏时不会偷偷计时。 */
(function () {
  'use strict';

  var canvas = document.getElementById('c06-canvas');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  var W = 960, H = 600, GROUND = 540;
  var TAU = Math.PI * 2;
  var TARGET = 10;
  var CATCH_Y = GROUND - 90;    // 篮子口的高度
  var SPAWN_EVERY = 0.52;       // 雪花的间隔（秒）
  var BUILD_SECONDS = 1.25;     // 堆雪人的动画时长
  var MOVE_SPEED = 520;         // 小人移动速度（逻辑像素/秒）

  /* ---------- DOM 引用 ---------- */
  var startScreen = document.getElementById('c06-start-screen');
  var startBtn = document.getElementById('c06-start');
  var promptBox = document.getElementById('c06-prompt');
  var actBtn = document.getElementById('c06-act');
  var winBar = document.getElementById('c06-winbar');
  var againBtn = document.getElementById('c06-again');
  var resetBtn = document.getElementById('c06-reset');
  var toast = document.getElementById('c06-toast');
  var statusEl = document.getElementById('c06-status');
  var pipsEl = document.getElementById('c06-pips');
  var progressEl = document.getElementById('c06-progress-text');
  var timeEl = document.getElementById('c06-time');
  var bestEl = document.getElementById('c06-best');
  var winTimeEl = document.getElementById('c06-win-time');
  var touchLeft = document.getElementById('c06-touch-left');
  var touchRight = document.getElementById('c06-touch-right');

  /* ---------- 常量：雪花的序列（小=1，大=2） ---------- */
  var VALUES = [1, 1, 2, 1, 1, 2, 1, 1];   // 前 8 朵刚好 = 10
  var START_X = [430, 520, 350, 590, 450, 390, 570, 510, 420, 560, 370, 600];
  var best = null;
  try {
    var savedBest = parseFloat(window.localStorage.getItem('snow-distance:catch-best'));
    if (isFinite(savedBest) && savedBest > 0) best = savedBest;
  } catch (err) {}

  /* ---------- 状态 ---------- */
  var phase = 'ready';  // ready | playing | goEdge | prompt | build | win
  var progress = 0;
  var elapsed = 0;
  var spawnCount = 0;
  var spawnTimer = 0;
  var buildElapsed = 0;
  var flakes = [];
  var pops = [];
  var snowStars = [];
  var kid = { x: W / 2 };
  var keys = { left: false, right: false };
  var lastTs = 0;
  var rafId = 0;
  var deterministicPhase = 0;

  for (var i = 0; i < 46; i++) {
    snowStars.push({
      x: (i * 197 + 53) % W,
      y: 24 + ((i * 113 + 37) % 260),
      r: 0.7 + (i % 5) * 0.38,
      a: .18 + (i % 4) * .07
    });
  }

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function setStatus(text) { if (statusEl) statusEl.textContent = text; }

  /* ---------- 画布尺寸与 DPR ---------- */
  function resizeCanvas() {
    var rect = canvas.getBoundingClientRect();
    var cssW = rect.width || W;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssW * (H / W) * dpr);
    var sx = canvas.width / W, sy = canvas.height / H;
    ctx.setTransform(sx, 0, 0, sy, 0, 0);
  }

  /* ---------- HUD ---------- */
  function updateHud() {
    if (pipsEl) {
      var pips = pipsEl.children;
      for (var i = 0; i < pips.length; i++) {
        pips[i].className = 'c06-pip' + (i < progress ? ' is-on' : '');
      }
    }
    if (progressEl) progressEl.textContent = progress + ' / ' + TARGET + ' 格';
    if (timeEl) timeEl.textContent = (phase === 'ready' ? 0 : elapsed).toFixed(1);
    if (bestEl) bestEl.textContent = best ? best.toFixed(1) + ' 秒' : '—';
  }

  /* ---------- 开始 / 重置 ---------- */
  function startGame() {
    phase = 'playing';
    progress = 0;
    elapsed = 0;
    spawnCount = 0;
    spawnTimer = 0.38;
    buildElapsed = 0;
    flakes = [];
    pops = [];
    kid.x = W / 2;
    keys.left = false; keys.right = false;
    if (startScreen) startScreen.hidden = true;
    if (promptBox) promptBox.hidden = true;
    if (winBar) winBar.hidden = true;
    if (toast) toast.hidden = true;
    setStatus('开始接雪。用左右方向键移动小人，接住雪花。');
    updateHud();
  }

  function resetGame() {
    phase = 'ready';
    progress = 0;
    elapsed = 0;
    spawnCount = 0;
    spawnTimer = 0;
    buildElapsed = 0;
    flakes = [];
    pops = [];
    kid.x = W / 2;
    keys.left = false; keys.right = false;
    if (startScreen) startScreen.hidden = false;
    if (promptBox) promptBox.hidden = true;
    if (winBar) winBar.hidden = true;
    if (toast) toast.hidden = true;
    setStatus('准备开始。点击“开始接雪”。');
    updateHud();
  }

  /* ---------- 雪花 ---------- */
  function spawnFlake() {
    var value = VALUES[spawnCount % VALUES.length];
    var x = START_X[spawnCount % START_X.length];
    var big = value === 2;
    flakes.push({
      x: x,
      baseX: x,
      y: -34,
      r: big ? 24 : 11.5,
      value: value,
      vy: big ? 165 : 218,
      swayAmp: big ? 14 : 8,
      swayW: 1.4 + (spawnCount % 3) * 0.22,
      swayP: spawnCount * 1.9,
      rot: spawnCount * 0.73,
      rotSpeed: big ? -0.5 : 0.7,
      dead: false
    });
    spawnCount++;
  }

  function catchFlake(f) {
    progress = Math.min(TARGET, progress + f.value);
    pops.push({ x: f.x, y: f.y, text: '+' + f.value, life: 0.8, color: f.value === 2 ? '#ffe3a6' : '#e7f6ff' });
    f.dead = true;
  }

  function moveKid(dt) {
    var direction = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    kid.x = clamp(kid.x + direction * MOVE_SPEED * dt, 68, W - 68);
  }

  function updateFlakes(dt) {
    for (var i = flakes.length - 1; i >= 0; i--) {
      var f = flakes[i];
      f.y += f.vy * dt;
      f.x = f.baseX + Math.sin(elapsed * f.swayW + f.swayP) * f.swayAmp;
      f.rot += f.rotSpeed * dt;
      if (phase === 'playing' && !f.dead) {
        // 当雪花进入篮子口附近，且水平距离够得着，就算接住
        if (f.y + f.r * 0.25 >= CATCH_Y && f.y - f.r * 0.25 <= CATCH_Y + 28 && Math.abs(f.x - kid.x) <= 55 + f.r * 0.3) {
          catchFlake(f);
        }
      }
      if (f.dead || f.y - f.r > H + 20) flakes.splice(i, 1);
    }
    for (var p = pops.length - 1; p >= 0; p--) {
      pops[p].life -= dt;
      pops[p].y -= 34 * dt;
      if (pops[p].life <= 0) pops.splice(p, 1);
    }
  }

  function enterGoEdge() {
    phase = 'goEdge';
    if (toast) { toast.hidden = false; toast.textContent = '接满了！走到左边雪堆旁'; }
    setStatus('已经接满 10 格雪花。走到左边雪堆旁。');
  }

  function enterPrompt() {
    phase = 'prompt';
    keys.left = false; keys.right = false;
    if (toast) toast.hidden = true;
    if (promptBox) promptBox.hidden = false;
    setStatus('到雪堆旁了。按空格键堆雪人，也可以点击按钮。');
  }

  function beginBuild() {
    if (phase !== 'prompt') return;
    phase = 'build';
    buildElapsed = 0;
    if (promptBox) promptBox.hidden = true;
    setStatus('正在堆雪人……');
  }

  function finishWin() {
    phase = 'win';
    buildElapsed = BUILD_SECONDS;
    var isNewBest = false;
    if (!best || elapsed < best) { best = elapsed; isNewBest = true; }
    try { window.localStorage.setItem('snow-distance:catch-best', String(best)); } catch (err) {}
    if (winTimeEl) winTimeEl.textContent = elapsed.toFixed(1) + ' 秒';
    var newBestEl = document.getElementById('c06-new-best');
    if (newBestEl) newBestEl.hidden = !isNewBest;
    if (winBar) winBar.hidden = false;
    if (toast) { toast.hidden = false; toast.textContent = '通关！用时 ' + elapsed.toFixed(1) + ' 秒'; }
    setStatus('通关！用时 ' + elapsed.toFixed(1) + ' 秒，雪人堆好了。');
    updateHud();
  }

  /* ---------- 主更新 ---------- */
  function update(dt, ts) {
    if (phase === 'playing' || phase === 'goEdge') {
      elapsed += dt;
      moveKid(dt);
    } else if (phase === 'prompt') {
      elapsed += dt;
    } else if (phase === 'build') {
      elapsed += dt;
      buildElapsed += dt;
    }

    if (phase !== 'win' && phase !== 'ready') updateFlakes(dt);

    if (phase === 'playing') {
      spawnTimer -= dt;
      var guard = 0;
      while (spawnTimer <= 0 && guard < 4) {
        spawnFlake();
        spawnTimer += SPAWN_EVERY;
        guard++;
      }
      if (progress >= TARGET) enterGoEdge();
    } else if (phase === 'goEdge') {
      if (kid.x <= 132) enterPrompt();
    } else if (phase === 'prompt') {
      // 只有在这个阶段按空格才进入建造；键盘监听里处理
    } else if (phase === 'build') {
      if (buildElapsed >= BUILD_SECONDS) finishWin();
    }

    updateHud();
  }

  /* ---------- 画雪花 ---------- */
  function drawFlakeShape(x, y, r, rot, big) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.lineCap = 'round';
    ctx.strokeStyle = big ? '#d6efff' : '#f1faff';
    ctx.lineWidth = big ? 3.3 : 2.1;
    if (big) { ctx.shadowColor = 'rgba(159,217,246,.85)'; ctx.shadowBlur = 14; }
    ctx.beginPath();
    for (var a = 0; a < 6; a++) {
      var ang = a * Math.PI / 3;
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
      if (big) {
        var bx = Math.cos(ang) * r * .64, by = Math.sin(ang) * r * .64;
        var ba = ang + Math.PI / 3;
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(ba) * r * .25, by + Math.sin(ba) * r * .25);
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(ang - Math.PI / 3) * r * .25, by + Math.sin(ang - Math.PI / 3) * r * .25);
      }
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.16, 0, TAU);
    ctx.fillStyle = big ? '#d6efff' : '#fff';
    ctx.fill();
    ctx.restore();
  }

  /* ---------- 画背景 ---------- */
  function drawBackdrop() {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#061522');
    g.addColorStop(.55, '#113348');
    g.addColorStop(1, '#1d4b62');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // 月晕
    var moonGlow = ctx.createRadialGradient(806, 112, 5, 806, 112, 160);
    moonGlow.addColorStop(0, 'rgba(214,235,245,.24)');
    moonGlow.addColorStop(1, 'rgba(214,235,245,0)');
    ctx.fillStyle = moonGlow;
    ctx.fillRect(630, 0, 330, 330);
    ctx.fillStyle = '#e7efea';
    ctx.beginPath(); ctx.arc(806, 112, 48, 0, TAU); ctx.fill(); // 月亮
    ctx.fillStyle = 'rgba(186,204,208,.6)';
    ctx.beginPath(); ctx.arc(794, 101, 8, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(822, 126, 5, 0, TAU); ctx.fill();

    // 星星
    for (var i = 0; i < snowStars.length; i++) {
      var s = snowStars[i];
      ctx.fillStyle = 'rgba(223,242,251,' + s.a + ')';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill();
    }

    // 远山
    ctx.fillStyle = '#0b2637';
    ctx.beginPath();
    ctx.moveTo(0, 410); ctx.lineTo(120, 310); ctx.lineTo(230, 392); ctx.lineTo(380, 284);
    ctx.lineTo(520, 400); ctx.lineTo(650, 330); ctx.lineTo(790, 400); ctx.lineTo(900, 345);
    ctx.lineTo(960, 378); ctx.lineTo(960, 560); ctx.lineTo(0, 560); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(183,214,228,.28)'; ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(120, 310); ctx.lineTo(146, 327); ctx.lineTo(166, 319);
    ctx.moveTo(380, 284); ctx.lineTo(410, 312); ctx.lineTo(436, 298);
    ctx.moveTo(650, 330); ctx.lineTo(672, 347);
    ctx.stroke();

    // 雪地
    ctx.fillStyle = '#dcebf2';
    ctx.beginPath();
    ctx.moveTo(0, 508);
    ctx.bezierCurveTo(180, 490, 360, 522, 548, 514);
    ctx.bezierCurveTo(730, 506, 840, 518, 960, 494);
    ctx.lineTo(960, 600); ctx.lineTo(0, 600); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(159,190,207,.32)';
    ctx.beginPath(); ctx.ellipse(480, 560, 400, 24, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(48,84,103,.2)';
    ctx.beginPath(); ctx.ellipse(480, 590, 300, 12, 0, 0, TAU); ctx.fill();
  }

  function drawSnowPile(ts) {
    var px = 104;
    // 雪堆
    ctx.save();
    ctx.fillStyle = '#eef8fd';
    ctx.beginPath(); ctx.ellipse(px, GROUND - 12, 62, 28, 0, Math.PI, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(147,183,202,.5)';
    ctx.beginPath(); ctx.ellipse(px + 16, GROUND - 10, 44, 20, 0, Math.PI, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(238,248,253,.95)';
    ctx.beginPath(); ctx.ellipse(px, GROUND - 12, 62, 28, 0, Math.PI, TAU); ctx.fill();
    ctx.fillStyle = '#3a5e75';
    ctx.font = '600 17px "Noto Serif SC", "Songti SC", "SimSun", serif';
    ctx.textAlign = 'center';
    ctx.fillText('雪 堆', px, GROUND - 52);
    if (phase === 'goEdge' || phase === 'prompt') {
      var pulse = (Math.sin(ts / 220) + 1) / 2;
      ctx.strokeStyle = 'rgba(255,225,160,' + (0.45 + pulse * 0.45) + ')';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(px, GROUND - 8, 77 + pulse * 6, 34, 0, 0, TAU); ctx.stroke();
    }
    ctx.restore();
  }

  /* ---------- 画小人 ---------- */
  function drawKid(x, scale, yBase) {
    ctx.save();
    ctx.translate(x, yBase == null ? GROUND : yBase);
    ctx.scale(scale || 1, scale || 1);
    // 影子
    ctx.fillStyle = 'rgba(7,22,32,.35)';
    ctx.beginPath(); ctx.ellipse(0, 6, 54, 10, 0, 0, TAU); ctx.fill();

    // 腿和鞋
    ctx.fillStyle = '#172f44';
    ctx.fillRect(-21, -50, 17, 48);
    ctx.fillRect(5, -50, 17, 48);
    ctx.fillStyle = '#2c4a62';
    ctx.beginPath(); ctx.ellipse(-12, 0, 15, 7, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(16, 0, 15, 7, 0, 0, TAU); ctx.fill();

    // 外套
    ctx.fillStyle = '#a44a34';
    ctx.strokeStyle = '#321c17';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-24, -155);
    ctx.quadraticCurveTo(-47, -110, -42, -47);
    ctx.lineTo(42, -47);
    ctx.quadraticCurveTo(47, -110, 24, -155);
    ctx.quadraticCurveTo(0, -165, -24, -155);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#dfc998';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-39, -93); ctx.quadraticCurveTo(0, -82, 39, -93); ctx.stroke();

    // 围巾
    ctx.fillStyle = '#e5cd98';
    ctx.fillRect(-27, -166, 54, 13);
    ctx.fillRect(16, -158, 12, 36);

    // 手臂
    ctx.strokeStyle = '#a44a34'; ctx.lineWidth = 12; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-26, -131); ctx.quadraticCurveTo(-45, -118, -42, -98); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(26, -131); ctx.quadraticCurveTo(45, -118, 42, -98); ctx.stroke();

    // 头
    ctx.fillStyle = '#f0d9c2';
    ctx.strokeStyle = '#26343f'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, -184, 23, 0, TAU); ctx.fill(); ctx.stroke();

    // 帽子
    ctx.fillStyle = '#4b7b93';
    ctx.beginPath(); ctx.arc(0, -192, 25, Math.PI, TAU); ctx.fill();
    ctx.fillRect(-25, -198, 50, 9);
    ctx.beginPath(); ctx.arc(0, -222, 8, 0, TAU); ctx.fill();
    ctx.fillStyle = '#dceff8';
    ctx.beginPath(); ctx.arc(0, -222, 8, 0, TAU); ctx.fill();

    // 眼睛、嘴
    ctx.fillStyle = '#26343f';
    ctx.beginPath(); ctx.arc(-8, -187, 2.4, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(8, -187, 2.4, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#7b4a3b'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, -179, 6, .15, Math.PI - .15); ctx.stroke();

    // 篮子
    ctx.fillStyle = '#c5a065'; ctx.strokeStyle = '#563b1f'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-56, -98); ctx.lineTo(56, -98); ctx.lineTo(41, -44); ctx.lineTo(-41, -44); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(86,59,31,.55)'; ctx.lineWidth = 1.6;
    for (var k = -35; k <= 35; k += 17) { ctx.beginPath(); ctx.moveTo(k, -95); ctx.lineTo(k * .8, -47); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-45, -76); ctx.lineTo(45, -76); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-42, -60); ctx.lineTo(42, -60); ctx.stroke();
    ctx.strokeStyle = '#563b1f'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(0, -98, 56, 8, 0, Math.PI, TAU); ctx.stroke();
    ctx.restore();
  }

  /* ---------- 画雪人 ---------- */
  function drawSnowman(x, yBase, scale, p) {
    if (p <= 0) return;
    ctx.save();
    ctx.translate(x, yBase);
    ctx.scale(scale, scale);

    ctx.fillStyle = 'rgba(7,22,32,.32)';
    ctx.beginPath(); ctx.ellipse(0, 2, 66, 13, 0, 0, TAU); ctx.fill();

    function ball(cy, r, prog) {
      if (prog <= 0) return;
      var e = easeOut(clamp(prog, 0, 1));
      ctx.save();
      ctx.translate(0, cy);
      ctx.scale(0.5 + 0.5 * e, 0.5 + 0.5 * e);
      var gr = ctx.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r * 1.15);
      gr.addColorStop(0, '#ffffff');
      gr.addColorStop(.7, '#f3faff');
      gr.addColorStop(1, '#cbdde7');
      ctx.fillStyle = gr;
      ctx.strokeStyle = '#8caec2'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    ball(-56, 55, p / .36);
    ball(-122, 42, (p - .25) / .36);
    ball(-182, 30, (p - .55) / .3);

    if (p > .5) {
      // 树枝手臂
      ctx.strokeStyle = '#6f5a42'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-34, -125); ctx.lineTo(-88, -156); ctx.lineTo(-104, -177);
      ctx.moveTo(-78, -150); ctx.lineTo(-94, -138);
      ctx.moveTo(34, -125); ctx.lineTo(88, -156); ctx.lineTo(104, -177);
      ctx.moveTo(78, -150); ctx.lineTo(94, -138);
      ctx.stroke();
    }
    if (p > .72) {
      // 围巾
      ctx.fillStyle = '#b04a32';
      ctx.fillRect(-35, -158, 70, 11);
      ctx.fillRect(20, -153, 12, 42);
      // 帽子
      ctx.fillStyle = '#31596d';
      ctx.beginPath(); ctx.moveTo(-24, -201); ctx.lineTo(24, -201); ctx.lineTo(33, -227); ctx.lineTo(-33, -227); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#dceef6';
      ctx.fillRect(-34, -230, 68, 8);
    }
    if (p > .86) {
      // 五官
      ctx.fillStyle = '#24353f';
      ctx.beginPath(); ctx.arc(-10, -188, 2.6, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(10, -188, 2.6, 0, TAU); ctx.fill();
      ctx.fillStyle = '#e68a35';
      ctx.beginPath(); ctx.moveTo(0, -184); ctx.lineTo(20, -180); ctx.lineTo(0, -177); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#445c6b'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, -180, 9, .15, Math.PI - .15); ctx.stroke();
      ctx.fillStyle = '#3d596a';
      ctx.beginPath(); ctx.arc(0, -138, 3, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -122, 3, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -106, 3, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  /* ---------- 画完稿画面（定格） ---------- */
  function drawWinScene() {
    drawBackdrop();
    // 中心的一圈柔光
    var glow = ctx.createRadialGradient(480, 345, 20, 480, 345, 320);
    glow.addColorStop(0, 'rgba(220,240,251,.25)');
    glow.addColorStop(.5, 'rgba(220,240,251,.08)');
    glow.addColorStop(1, 'rgba(220,240,251,0)');
    ctx.fillStyle = glow; ctx.fillRect(160, 60, 640, 520);

    drawSnowman(478, GROUND + 22, 1.5, 1);
    ctx.save(); ctx.globalAlpha = .92;
    drawKid(650, .8, GROUND + 22);
    ctx.restore();

    // 几颗亮晶晶的星
    var stars = [[250,200,5],[690,150,4],[380,110,3],[760,270,4],[200,300,3]];
    ctx.strokeStyle = 'rgba(235,249,255,.75)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      ctx.beginPath();
      ctx.moveTo(s[0] - s[2], s[1]); ctx.lineTo(s[0] + s[2], s[1]);
      ctx.moveTo(s[0], s[1] - s[2]); ctx.lineTo(s[0], s[1] + s[2]);
      ctx.stroke();
    }
    // 在雪人上方落下的几笔小雪花，定格
    ctx.fillStyle = 'rgba(240,250,255,.55)';
    for (var j = 0; j < 16; j++) {
      ctx.beginPath(); ctx.arc((j * 173) % W, 60 + (j * 89) % 380, 1.6 + (j % 3), 0, TAU); ctx.fill();
    }
  }

  function drawPops() {
    for (var i = 0; i < pops.length; i++) {
      var p = pops[i];
      ctx.save();
      ctx.globalAlpha = clamp(p.life / .8, 0, 1);
      ctx.fillStyle = p.color;
      ctx.font = '700 26px "Noto Serif SC", "Songti SC", "SimSun", serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.text, p.x, p.y);
      ctx.restore();
    }
  }

  function draw(ts) {
    ctx.clearRect(0, 0, W, H);
    if (phase === 'win') { drawWinScene(); return; }

    drawBackdrop();
    drawSnowPile(ts);

    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      drawFlakeShape(f.x, f.y, f.r, f.rot, f.value === 2);
    }

    drawKid(kid.x, 1, GROUND);

    // 在雪堆旁等按键的时候，在人物头上画一个小小的提示泡
    if (phase === 'prompt') {
      ctx.save();
      ctx.fillStyle = 'rgba(255,248,224,.93)';
      ctx.strokeStyle = '#c29a54'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(kid.x - 82, GROUND - 252, 164, 46, 16); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(kid.x - 12, GROUND - 207); ctx.lineTo(kid.x, GROUND - 189); ctx.lineTo(kid.x + 12, GROUND - 207); ctx.fill();
      ctx.fillStyle = '#364e5f';
      ctx.font = '600 19px "Noto Sans SC", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('按 空格 堆雪人', kid.x, GROUND - 222);
      ctx.restore();
    }

    if (phase === 'build') {
      drawSnowman(104, GROUND, 1, buildElapsed / BUILD_SECONDS);
    }

    drawPops();

    // 在 goEdge 阶段在屏幕左边给一个醒目的指向
    if (phase === 'goEdge') {
      ctx.save();
      var bob = Math.sin(ts / 250) * 5;
      ctx.fillStyle = '#ffe4a8';
      ctx.font = '600 24px "Noto Serif SC", "Songti SC", "SimSun", serif';
      ctx.textAlign = 'left';
      ctx.fillText('← 走到雪堆旁', 208, 310 + bob);
      ctx.restore();
    }
  }

  /* ---------- 主循环 ---------- */
  function loop(ts) {
    if (!lastTs) lastTs = ts;
    var dt = Math.min(.05, (ts - lastTs) / 1000);
    lastTs = ts;
    update(dt, ts);
    draw(ts);
    rafId = requestAnimationFrame(loop);
  }

  /* ---------- 输入 ---------- */
  function keyIsLeft(e) { return e.code === 'ArrowLeft' || e.code === 'KeyA' || e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A'; }
  function keyIsRight(e) { return e.code === 'ArrowRight' || e.code === 'KeyD' || e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D'; }

  window.addEventListener('keydown', function (e) {
    if (phase === 'playing' || phase === 'goEdge') {
      if (keyIsLeft(e)) { keys.left = true; e.preventDefault(); return; }
      if (keyIsRight(e)) { keys.right = true; e.preventDefault(); return; }
    }
    if ((e.code === 'Space' || e.key === ' ' || e.key === 'Spacebar')) {
      if (phase === 'prompt') { e.preventDefault(); beginBuild(); }
      else if (phase === 'ready') { e.preventDefault(); startGame(); }
    }
  });
  window.addEventListener('keyup', function (e) {
    if (keyIsLeft(e)) keys.left = false;
    if (keyIsRight(e)) keys.right = false;
  });
  window.addEventListener('blur', function () { keys.left = false; keys.right = false; });

  function bindHold(btn, which) {
    if (!btn) return;
    btn.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      keys[which] = true;
      try { btn.setPointerCapture(e.pointerId); } catch (err) {}
    });
    function up(e) { keys[which] = false; }
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('lostpointercapture', up);
    btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }
  bindHold(touchLeft, 'left');
  bindHold(touchRight, 'right');

  if (startBtn) startBtn.addEventListener('click', startGame);
  if (actBtn) actBtn.addEventListener('click', beginBuild);
  if (againBtn) againBtn.addEventListener('click', startGame);
  if (resetBtn) resetBtn.addEventListener('click', resetGame);

  window.addEventListener('resize', resizeCanvas);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) lastTs = 0; // 回来时重置计时，避免 dt 跳一下
  });

  resizeCanvas();
  resetGame();
  rafId = requestAnimationFrame(loop);

  /* 调试用：只读快照，供自动化测试读取（不参与游戏逻辑） */
  window.__snowCatchDebug = function () {
    return {
      phase: phase, progress: progress, elapsed: elapsed, kidX: kid.x,
      flakes: flakes.map(function (f) { return { x: f.x, y: f.y, r: f.r, value: f.value }; })
    };
  };
})();
