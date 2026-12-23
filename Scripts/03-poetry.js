/* 03 · 雪的诗文
   1) AI 朗读按钮：全页共用一个 Audio，同一时间只播一段
   2) 「雪字飞花令」答题小游戏
*/
(function () {
  'use strict';

  /* ---------- 1. 朗读 ---------- */
  var listenButtons = Array.prototype.slice.call(document.querySelectorAll('.c03-listen'));
  if (listenButtons.length) {
    var player = new Audio();
    var activeBtn = null;
    var speech = window.speechSynthesis || null;

    function setBtn(btn, state) {
      if (!btn) return;
      var label = btn.querySelector('.c03-listen-label');
      var icon = btn.querySelector('.c03-listen-icon');
      if (state === 'playing') {
        btn.setAttribute('aria-pressed', 'true');
        btn.classList.add('is-playing');
        if (label) label.textContent = '暂停';
        if (icon) icon.textContent = '❚❚';
      } else {
        btn.setAttribute('aria-pressed', 'false');
        btn.classList.remove('is-playing');
        if (label) label.textContent = state === 'paused' ? '继续听' : '听朗读';
        if (icon) icon.textContent = '▶';
      }
    }

    function stopSpeech() {
      if (speech && speech.speaking) speech.cancel();
    }

    function speakFallback(btn) {
      if (!speech) { setBtn(btn, 'idle'); return; }
      var piece = btn.closest('.c03-poem');
      var text = piece ? piece.innerText.replace(/\n+/g, '，') : '';
      speech.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'zh-CN';
      u.rate = 0.9;
      u.onend = function () { activeBtn = null; setBtn(btn, 'idle'); };
      u.onerror = function () { activeBtn = null; setBtn(btn, 'idle'); };
      activeBtn = btn;
      setBtn(btn, 'playing');
      speech.speak(u);
    }

    player.addEventListener('ended', function () { setBtn(activeBtn, 'idle'); activeBtn = null; });
    player.addEventListener('error', function () {
      var btn = activeBtn;
      if (!btn) return;
      stopSpeech();
      speakFallback(btn);
    });

    listenButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (activeBtn === btn) {
          if (player.src && !player.paused) {
            player.pause();
            setBtn(btn, 'paused');
            return;
          }
          if (speech && speech.speaking) { speech.pause(); setBtn(btn, 'paused'); return; }
          if (speech && speech.paused) { speech.resume(); setBtn(btn, 'playing'); return; }
          if (player.src) { player.play().catch(function () { speakFallback(btn); }); setBtn(btn, 'playing'); }
          return;
        }
        if (activeBtn) setBtn(activeBtn, 'idle');
        stopSpeech();
        player.pause();
        activeBtn = btn;
        player.src = btn.getAttribute('data-audio');
        try { player.currentTime = 0; } catch (err) {}
        setBtn(btn, 'playing');
        var p = player.play();
        if (p && p.catch) p.catch(function () { speakFallback(btn); });
      });
    });
  }

  /* ---------- 2. 雪字飞花令 ---------- */
  var quiz = document.getElementById('c03-quiz');
  if (!quiz) return;

  var QUESTIONS = [
    { prompt: '孤舟蓑笠翁，______。', options: ['独钓寒江雪', '独听寒江雪', '独对寒江雪', '独宿寒江雪'], note: '柳宗元《江雪》。一个“独”字，是整首诗的题眼。' },
    { prompt: '______，北风吹雁雪纷纷。', options: ['千里黄云白日曛', '一片黄云白日曛', '千里黄云白日昏', '千里寒云白日曛'], note: '高适《别董大》。“曛”读 xūn，是昏暗的意思。' },
    { prompt: '柴门闻犬吠，______。', options: ['风雪夜归人', '风雪夜归舟', '风雨夜归人', '风雪待归人'], note: '刘长卿《逢雪宿芙蓉山主人》。一声犬吠，写出了夜归的暖。' },
    { prompt: '白雪却嫌春色晚，______。', options: ['故穿庭树作飞花', '却向庭前作雪花', '故作飞花上柳枝', '故使庭花作雪飞'], note: '韩愈《春雪》。雪变成飞花，是等不及春天了。' },
    { prompt: '夜深知雪重，______。', options: ['时闻折竹声', '时闻折柳声', '时听折竹声', '偶闻折竹声'], note: '白居易《夜雪》。“折竹声”从听觉写出雪重。' },
    { prompt: '遥知不是雪，______。', options: ['为有暗香来', '惟有暗香来', '似有暗香来', '为有清香来'], note: '王安石《梅花》。是“暗香”，让梅与雪分了开来。' },
    { prompt: '梅须逊雪三分白，______。', options: ['雪却输梅一段香', '雪却输梅一段芳', '雪却输梅一缕香', '雪却输梅百分香'], note: '卢钺《雪梅》。“三分白”对“一段香”，各有各的好。' },
    { prompt: '晚来天欲雪，______？', options: ['能饮一杯无', '能饮一杯吗', '可饮一杯无', '能醉一杯无'], note: '白居易《问刘十九》。一个“无”字，就是“吗”。' },
    { prompt: '最爱东山晴后雪，______。', options: ['软红光里涌银山', '软红光里见银山', '淡红光里涌银山', '软红霞里涌银山'], note: '杨万里《最爱东山晴后雪》。红与白相映，冷与暖相撞。' },
    { prompt: '已讶衾枕冷，______。', options: ['复见窗户明', '又见窗户明', '复看窗户明', '复见窗户外明'], note: '白居易《夜雪》。先从触觉，再从视觉写雪。' }
  ];

  var lineEl = document.getElementById('c03-quiz-line');
  var optionsEl = document.getElementById('c03-options');
  var feedbackEl = document.getElementById('c03-feedback');
  var progressEl = document.getElementById('c03-quiz-progress');
  var scoreEl = document.getElementById('c03-quiz-score');
  var nextBtn = document.getElementById('c03-next');
  var resultEl = document.getElementById('c03-quiz-result');
  var againBtn = document.getElementById('c03-again');
  var playEl = document.getElementById('c03-quiz-play');
  if (!lineEl || !optionsEl) return;

  var index = 0, score = 0, locked = false, done = false;

  function shuffle(a) {
    var arr = a.slice();
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  function setFeedback(text, tone) {
    feedbackEl.textContent = text || '';
    feedbackEl.className = 'c03-feedback' + (tone ? ' is-' + tone : '');
  }

  function renderQuestion() {
    var q = QUESTIONS[index];
    locked = false;
    lineEl.textContent = q.prompt;
    progressEl.textContent = '第 ' + (index + 1) + ' / ' + QUESTIONS.length + ' 题';
    scoreEl.textContent = '已答对 ' + score + ' 题';
    setFeedback('', '');
    nextBtn.hidden = true;
    nextBtn.textContent = index === QUESTIONS.length - 1 ? '看结果 →' : '下一题 →';
    optionsEl.innerHTML = '';
    shuffle(q.options).forEach(function (opt) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'c03-option';
      b.textContent = opt;
      b.addEventListener('click', function () { choose(b, opt, q); });
      optionsEl.appendChild(b);
    });
    lineEl.focus && false;
  }

  function choose(btn, opt, q) {
    if (locked || done) return;
    if (opt === q.options[0]) {
      locked = true;
      btn.classList.add('is-correct');
      Array.prototype.forEach.call(optionsEl.children, function (c) { c.disabled = true; });
      score++;
      scoreEl.textContent = '已答对 ' + score + ' 题';
      setFeedback('答对了！' + q.note, 'correct');
      nextBtn.hidden = false;
      nextBtn.focus();
    } else {
      btn.classList.add('is-wrong');
      btn.disabled = true;
      setFeedback('还不对，再读一遍试试。', 'wrong');
    }
  }

  function showResult() {
    done = true;
    quiz.classList.add('is-done');
    if (playEl) playEl.hidden = true;
    resultEl.hidden = false;
    var title = score === 10 ? '十题全中，雪字满席。' : (score >= 7 ? '雪意盎然，答得不错。' : '再去读两句，雪会记得的。');
    var msg = document.getElementById('c03-result-text');
    if (msg) msg.textContent = '你答对了 ' + score + ' / ' + QUESTIONS.length + ' 题。' + title;
  }

  nextBtn.addEventListener('click', function () {
    if (index < QUESTIONS.length - 1) {
      index++;
      renderQuestion();
    } else {
      showResult();
    }
  });

  if (againBtn) {
    againBtn.addEventListener('click', function () {
      index = 0; score = 0; done = false;
      quiz.classList.remove('is-done');
      resultEl.hidden = true;
      if (playEl) playEl.hidden = false;
      renderQuestion();
    });
  }

  renderQuestion();
})();
