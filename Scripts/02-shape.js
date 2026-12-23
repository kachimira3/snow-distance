/* 02 · 雪的样子 · 旋转雪晶
   上下俯仰 + 左右环绕（两轴）；不是自由拖拽，不做缩放。
   支持：指针悬停 / 触摸拖动 / 键盘方向键 / 自动旋转 / 复位。 */
(function () {
  'use strict';

  var stage = document.getElementById('c02-stage');
  var crystal = document.getElementById('c02-crystal');
  if (!stage || !crystal) return;

  var autoBtn = document.getElementById('c02-auto');
  var resetBtn = document.getElementById('c02-reset');
  var readout = document.getElementById('c02-readout');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var HOME_Y = -16, HOME_X = 2;
  var curY = HOME_Y, curX = HOME_X;
  var targetY = HOME_Y, targetX = HOME_X;
  var auto = false;
  var pointing = false;
  var lastRead = 0;

  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function normY(deg) { return ((deg % 360) + 360) % 360; }
  function signedY(deg) { var n = normY(deg); return n > 180 ? n - 360 : n; }
  function render() {
    crystal.style.transform = 'rotateX(' + curX.toFixed(2) + 'deg) rotateY(' + curY.toFixed(2) + 'deg)';
    if (readout) {
      readout.textContent = '左右 ' + signedY(Math.round(curY)) + '° · 上下 ' + Math.round(curX) + '°';
    }
  }

  function loop(ts) {
    if (auto && !pointing) targetY += 22 / 60; // 约 22°/秒
    // 缓动
    var k = reduce ? 1 : .11;
    curY += (targetY - curY) * k;
    curX += (targetX - curX) * k;
    if (Math.abs(targetY - curY) < .005) curY = targetY;
    if (Math.abs(targetX - curX) < .005) curX = targetX;
    render();
    window.requestAnimationFrame(loop);
  }

  stage.addEventListener('pointermove', function (event) {
    if (event.pointerType === 'touch' && event.buttons === 0) return;
    var r = stage.getBoundingClientRect();
    var nx = clamp(((event.clientX - r.left) / r.width) * 2 - 1, -1, 1);
    var ny = clamp(((event.clientY - r.top) / r.height) * 2 - 1, -1, 1);
    pointing = true;
    targetY = nx * 180;
    targetX = -ny * 40;
    stage.classList.add('is-touched');
  });

  stage.addEventListener('pointerleave', function () {
    pointing = false;
    if (!auto) { targetY = HOME_Y; targetX = HOME_X; }
  });

  stage.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'touch') { try { stage.setPointerCapture(e.pointerId); } catch (err) {} }
  });
  stage.addEventListener('pointerup', function () { pointing = false; });

  stage.addEventListener('keydown', function (e) {
    var step = 12;
    if (e.key === 'ArrowLeft') { targetY -= step; pointing = true; e.preventDefault(); }
    else if (e.key === 'ArrowRight') { targetY += step; pointing = true; e.preventDefault(); }
    else if (e.key === 'ArrowUp') { targetX = clamp(targetX - 8, -40, 40); e.preventDefault(); }
    else if (e.key === 'ArrowDown') { targetX = clamp(targetX + 8, -40, 40); e.preventDefault(); }
    else if (e.key === 'Home') { reset(); e.preventDefault(); }
    stage.classList.add('is-touched');
  });
  stage.addEventListener('blur', function () { pointing = false; });

  function reset() {
    auto = false;
    if (autoBtn) autoBtn.setAttribute('aria-pressed', 'false');
    pointing = false;
    targetY = HOME_Y;
    targetX = HOME_X;
  }
  if (resetBtn) resetBtn.addEventListener('click', reset);
  if (autoBtn) {
    if (reduce) autoBtn.disabled = true;
    autoBtn.addEventListener('click', function () {
      auto = !auto;
      autoBtn.setAttribute('aria-pressed', String(auto));
      if (auto) pointing = false;
    });
  }

  render();
  window.requestAnimationFrame(loop);
})();
