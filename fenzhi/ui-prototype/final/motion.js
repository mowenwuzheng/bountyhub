/* BountyHub 终选版 · 动效控制（无外部依赖；在 app.js 之后加载） */
(function () {
  'use strict';

  var docEl = document.documentElement;
  var reduce = false;
  try { reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var hasIO = 'IntersectionObserver' in window;
  var page = (document.body.getAttribute('data-page') || '').toUpperCase();

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ---------- 1. 漂浮气泡背景 ---------- */
  function addOrbs(host, count, mode) {
    if (!host) return;
    if (mode === 'page' && !/^(N1|N2|N4|M1|M2|M3|M4|M5|M6|M7|M8|M9|M10|M11|M12|A1|A2|A3)$/.test(page)) return;
    // 页面背景气泡只在成员/管理/公开列表页加，登录注册和异常页走面板气泡
    var wrap = document.createElement('div');
    wrap.className = 'motion-orbs' + (mode && mode !== 'page' ? ' motion-orbs--' + mode : '');
    wrap.setAttribute('aria-hidden', 'true');
    var isPanel = mode === 'panel' || mode === 'banner';
    for (var i = 0; i < count; i++) {
      var b = document.createElement('i');
      var size = isPanel ? (34 + ((i * 23) % 70)) : (16 + ((i * 13) % 42));
      var top = isPanel ? (25 + ((i * 17) % 55)) : (12 + ((i * 19) % 70));
      var left = isPanel ? (8 + ((i * 29) % 78)) : (4 + ((i * 31) % 88));
      b.style.setProperty('--size', size + 'px');
      b.style.setProperty('--top', top + '%');
      b.style.setProperty('--left', left + '%');
      b.style.setProperty('--dur', (isPanel ? 11 + (i % 5) * 2 : 15 + (i % 4) * 3) + 's');
      b.style.setProperty('--delay', (-(i * 2.3)) + 's');
      b.style.setProperty('--rise', (isPanel ? 220 + (i % 4) * 70 : 110 + (i % 4) * 45) + 'px');
      b.style.setProperty('--drift', ((i % 2 ? 1 : -1) * (12 + (i * 5) % 24)) + 'px');
      wrap.appendChild(b);
    }
    host.insertBefore(wrap, host.firstChild);
  }

  function initOrbs() {
    if (page === 'L1' || page === 'L2') {
      addOrbs($('.auth-b__brand'), 7, 'panel');
      return;
    }
    if (page === 'N3') {
      addOrbs($('.b-profile-banner'), 6, 'banner');
      return;
    }
    var main = $('main.page');
    if (main) addOrbs(main, 7, 'page');
  }

  /* ---------- 2. 滚动渐显 ---------- */
  function initReveal() {
    if (!hasIO || reduce) return;
    var blockSel = [
      '.page-head', '.tabs', '.a-list-toolbar', '.filters',
      '.card', '.a-bounty', '.stat', '.podium__card',
      '.b-profile-banner', '.auth-a__card', '.auth-b__form', '.auth-b__quote',
      '.err-a > div'
    ].join(',');
    var rowSel = '.table tbody tr, .timeline .tl-item, .m8-list .notif-row';

    function skip(el) {
      if (!el || el.closest('.app-modal, .app-toast-wrap, .proto-badge')) return true;
      if (el.matches('a, button, input, select, textarea')) return false;
      return false;
    }
    var blocks = $$(blockSel).filter(function (el) { return !skip(el); });
    var chosen = [];
    blocks.forEach(function (el) {
      // 跳过已被选中祖先包含的嵌套块（如卡片里的卡片 / callout），避免重复隐藏
      if (chosen.some(function (p) { return p !== el && p.contains(el); })) return;
      chosen.push(el);
    });
    var rows = $$(rowSel).filter(function (el) {
      return !el.closest('.app-modal, .proto-badge') && !!el.closest('.card');
    });

    var items = [];
    chosen.forEach(function (el) { el.classList.add('reveal-item'); items.push(el); });
    rows.forEach(function (el) {
      if (!el.classList.contains('reveal-item')) { el.classList.add('reveal-item', 'reveal-row'); items.push(el); }
    });
    if (!items.length) return;

    docEl.classList.add('has-motion');

    function reveal(el, delay) {
      el.style.transitionDelay = (delay || 0) + 'ms';
      el.classList.add('is-in');
    }
    var obs = new IntersectionObserver(function (entries) {
      var batch = 0;
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        reveal(el, Math.min(batch, 6) * 55);
        batch++;
        obs.unobserve(el);
      });
    }, { threshold: 0.06, rootMargin: '0px 0px -6% 0px' });
    items.forEach(function (el) { obs.observe(el); });

    // 首屏内的元素立即排队触发，避免等待 observer 的下一帧延迟
    requestAnimationFrame(function () {
      var vh = window.innerHeight || 800;
      var already = 0;
      items.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < vh * 0.92 && r.bottom > 0 && !el.classList.contains('is-in')) {
          reveal(el, Math.min(already, 7) * 50);
          already++;
          obs.unobserve(el);
        }
      });
    });
  }

  /* ---------- 3. 数字滚动与进度条 ---------- */
  function animateNumber(el) {
    if (!el || el.getAttribute('data-counted') === '1') return;
    var first = el.firstChild;
    if (!first || first.nodeType !== 3) return;
    var raw = first.nodeValue.trim();
    if (!/^\d[\d,]*$/.test(raw)) return;
    var target = parseInt(raw.replace(/,/g, ''), 10);
    if (!isFinite(target) || target <= 0) return;
    el.setAttribute('data-counted', '1');
    var started = null;
    var dur = 680;
    function tick(ts) {
      if (!started) started = ts;
      var p = Math.min(1, (ts - started) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      var val = Math.round(target * eased);
      if (el.firstChild && el.firstChild.nodeType === 3) el.firstChild.nodeValue = val.toLocaleString('en-US');
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  function initCountersAndBars() {
    if (reduce) return;
    if (hasIO) {
      var nums = $$('.stat__value');
      var bars = $$('.bar i[style*="width"]');
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var el = entry.target;
          if (el.classList.contains('stat__value')) animateNumber(el);
          else if (el.style.getPropertyValue('--w-target')) {
            el.style.width = el.style.getPropertyValue('--w-target');
          }
          io.unobserve(el);
        });
      }, { threshold: 0.3 });
      nums.forEach(function (el) { io.observe(el); });
      bars.forEach(function (el) {
        var w = el.style.width;
        el.setAttribute('data-w-target', w);
        el.style.setProperty('--w-target', w);
        el.style.width = '0%';
        io.observe(el);
      });
    } else {
      $$('.stat__value').forEach(animateNumber);
    }
  }

  /* ---------- 4. 按钮 / 筛选项点击水波 ---------- */
  function initRipple() {
    if (reduce) return;
    document.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      var target = e.target.closest('.btn, .m8-filter__item, .a-top-links a, .a-side .side-link, .b-nav a, .b-subnav a, .chip');
      if (!target) return;
      if (target.classList.contains('is-disabled') || target.getAttribute('aria-disabled') === 'true') return;
      var rect = target.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var size = Math.max(rect.width, rect.height) * 2;
      var span = document.createElement('span');
      span.className = 'motion-ripple';
      span.style.width = span.style.height = size + 'px';
      span.style.left = (e.clientX - rect.left - size / 2) + 'px';
      span.style.top = (e.clientY - rect.top - size / 2) + 'px';
      target.appendChild(span);
      span.addEventListener('animationend', function () { if (span.parentNode) span.parentNode.removeChild(span); });
    }, { passive: true });
  }

  /* ---------- 5. 顶栏滚动阴影 ---------- */
  function initScrollShadow() {
    var bars = $$('.a-topbar, .a-topnav, .b-top');
    if (!bars.length) return;
    var ticking = false;
    function update() {
      var on = (window.scrollY || window.pageYOffset || 0) > 6;
      bars.forEach(function (b) { b.classList.toggle('is-scrolled', on); });
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    }, { passive: true });
    update();
  }

  try {
    initOrbs();
    initReveal();
    initCountersAndBars();
    initRipple();
    initScrollShadow();
  } catch (err) {
    if (window.console) console.error(err);
  }
})();
