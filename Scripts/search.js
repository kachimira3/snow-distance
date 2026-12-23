/* 站内搜索：jQuery + AJAX（$.getJSON），无后端 */
(function () {
  'use strict';
  var $ = window.jQuery;
  if (!$) return;

  var $form = $('#search-form');
  var $input = $('#search-input');
  if (!$form.length || !$input.length) return;
  var $status = $('#search-status');
  var $results = $('#search-results');
  var all = null;
  var loadError = false;

  function setStatus(text) { $status.text(text); }

  function escapeRegExp(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  function makeTitle(title, q) {
    if (!q) return $('<span>').text(title);
    try {
      var re = new RegExp('(' + escapeRegExp(q) + ')', 'ig');
      var parts = title.split(re);
      var $span = $('<span>');
      parts.forEach(function (part) {
        if (part.toLowerCase() === q.toLowerCase()) {
          $span.append($('<mark>').text(part));
        } else {
          $span.append(document.createTextNode(part));
        }
      });
      return $span;
    } catch (err) { return $('<span>').text(title); }
  }

  function render(list, q) {
    $results.empty();
    list.forEach(function (item) {
      var $li = $('<li>');
      $li.append($('<span class="search-result-meta">').text(item.column));
      var $a = $('<a class="search-result-title">').attr('href', item.href).append(makeTitle(item.title, q));
      $li.append($a);
      $li.append($('<p class="search-result-desc">').text(item.desc));
      $results.append($li);
    });
  }

  function run(q) {
    q = $.trim(q || '');
    if (!all) {
      if (loadError) setStatus('搜索索引没有加载成功。请用本地服务器打开本站（例如在项目目录运行 python -m http.server），不要直接双击 file:// 打开。');
      return;
    }
    if (!q) {
      render(all, '');
      setStatus('共 ' + all.length + ' 个页面。输入关键词，可以缩小范围。');
      return;
    }
    var needle = q.toLowerCase();
    var hits = all.filter(function (item) {
      return (item.title + ' ' + item.desc + ' ' + item.column).toLowerCase().indexOf(needle) !== -1;
    });
    render(hits, q);
    if (hits.length) setStatus('找到 ' + hits.length + ' 个与「' + q + '」相关的页面。');
    else setStatus('没有找到与「' + q + '」相关的页面。换一个词试试：雪晶、江雪、冰川、雪人。');
  }

  function syncUrl(q) {
    try {
      var url = q ? (window.location.pathname + '?q=' + encodeURIComponent(q)) : window.location.pathname;
      window.history.replaceState(null, '', url);
    } catch (err) {}
  }

  var initial = '';
  try { initial = new URLSearchParams(window.location.search).get('q') || ''; } catch (err) {}
  $input.val(initial);

  $form.on('submit', function (event) {
    event.preventDefault();
    var q = $.trim($input.val());
    syncUrl(q);
    run(q);
  });

  var timer = 0;
  $input.on('input', function () {
    window.clearTimeout(timer);
    timer = window.setTimeout(function () {
      var q = $.trim($input.val());
      syncUrl(q);
      run(q);
    }, 220);
  });

  $.getJSON('data/search-index.json').done(function (data) {
    all = data;
    run(initial);
  }).fail(function () {
    loadError = true;
    setStatus('搜索索引加载失败。请用本地服务器打开本站，不要直接双击 file:// 打开。');
  });
})();
