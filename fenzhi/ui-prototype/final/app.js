/* BountyHub 终选版 · 交互增强
   纯静态原型：把按钮、表单、筛选、分页和跨页流程接起来；状态保存在 localStorage（不可用时回退 window.name）。 */
(function () {
  'use strict';

  var page = (document.body.getAttribute('data-page') || '').toUpperCase();
  var KEY = 'bh_final_demo_v1';
  var state = loadState();
  state.rulings = state.rulings || {};
  state.skills = state.skills || [];

  /* ------------------------------ 基础工具 ------------------------------ */
  function loadState() {
    try { var raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch (e) {}
    try { if (window.name && window.name.indexOf(KEY + ':') === 0) return JSON.parse(window.name.slice(KEY.length + 1)); } catch (e) {}
    return {};
  }
  function saveState() {
    var s = JSON.stringify(state);
    try { localStorage.setItem(KEY, s); } catch (e) {}
    try { window.name = KEY + ':' + s; } catch (e) {}
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function nowStamp() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function fmtDT(v) { return v ? String(v).replace('T', ' ') : '—'; }

  /* ------------------------------ 注入样式 ------------------------------ */
  (function () {
    var css = [
      '.app-toast-wrap{position:fixed;right:20px;bottom:64px;z-index:320;display:flex;flex-direction:column;gap:8px;align-items:flex-end;pointer-events:none}',
      '.app-toast{pointer-events:auto;max-width:360px;background:#0F172A;color:#F8FAFC;padding:10px 14px;border-radius:8px;font-size:13px;line-height:1.5;box-shadow:0 12px 28px rgba(15,23,42,.25);border-left:3px solid #2563EB;animation:appIn .18s ease-out}',
      '.app-toast--success{border-left-color:#16A34A}.app-toast--error{border-left-color:#DC2626}.app-toast--warn{border-left-color:#D97706}',
      '@keyframes appIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}',
      '.app-modal-backdrop{position:fixed;inset:0;background:rgba(15,23,42,.46);z-index:400;display:grid;place-items:center;padding:20px;backdrop-filter:blur(2px)}',
      '.app-modal{width:min(480px,100%);max-height:86vh;overflow:auto;background:#fff;border-radius:12px;box-shadow:0 24px 64px rgba(15,23,42,.3);color:#0F172A}',
      '.app-modal--wide{width:min(620px,100%)}',
      '.app-modal__head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 20px;border-bottom:1px solid #E2E8F0}',
      '.app-modal__head h3{margin:0;font-size:16px;font-weight:600}',
      '.app-modal__body{padding:18px 20px;font-size:14px;color:#334155;line-height:1.65}',
      '.app-modal__body p{margin:0 0 8px}',
      '.app-modal__foot{display:flex;justify-content:flex-end;gap:8px;padding:14px 20px;border-top:1px solid #E2E8F0;background:#F8FAFC;border-radius:0 0 12px 12px}',
      '.app-modal__x{width:28px;height:28px;border-radius:6px;border:0;background:transparent;font-size:18px;line-height:1;color:#64748B;cursor:pointer}',
      '.app-modal__x:hover{background:#F1F5F9;color:#0F172A}',
      '.app-empty{padding:36px 16px;text-align:center;color:#64748B;font-size:13px;border:1px dashed #CBD5E1;border-radius:8px;background:#F8FAFC}',
      '.app-flash{animation:appFlash 1.8s ease}',
      '@keyframes appFlash{0%{background:#DBEAFE}100%{background:transparent}}',
      '.chip{cursor:pointer}.switch{cursor:pointer}.dropzone{cursor:pointer}.m8-filter__item{cursor:pointer}.pg-list a.pg{cursor:pointer}',
      'body.modal-open{overflow:hidden}',
      '.app-lock{opacity:.65}'
    ].join('');
    var st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);
  })();

  /* ------------------------------ 提示与弹窗 ------------------------------ */
  function toast(msg, type) {
    var wrap = $('.app-toast-wrap');
    if (!wrap) { wrap = document.createElement('div'); wrap.className = 'app-toast-wrap'; document.body.appendChild(wrap); }
    var t = document.createElement('div');
    t.className = 'app-toast' + (type ? ' app-toast--' + type : '');
    t.textContent = msg;
    wrap.appendChild(t);
    setTimeout(function () {
      t.style.opacity = '0'; t.style.transition = 'opacity .2s';
      setTimeout(function () { t.remove(); }, 220);
    }, 2600);
  }
  function closeModal() {
    var m = $('.app-modal-backdrop');
    if (m) m.remove();
    document.body.classList.remove('modal-open');
  }
  function openModal(opts) {
    closeModal();
    var back = document.createElement('div');
    back.className = 'app-modal-backdrop';
    back.innerHTML = '<div class="app-modal' + (opts.wide ? ' app-modal--wide' : '') + '" role="dialog" aria-modal="true">' +
      '<div class="app-modal__head"><h3></h3><button type="button" class="app-modal__x" aria-label="关闭">×</button></div>' +
      '<div class="app-modal__body"></div><div class="app-modal__foot"></div></div>';
    back.querySelector('h3').textContent = opts.title || '';
    var bodyEl = back.querySelector('.app-modal__body');
    if (typeof opts.body === 'string') bodyEl.innerHTML = opts.body;
    else if (opts.body) bodyEl.appendChild(opts.body);
    var foot = back.querySelector('.app-modal__foot');
    (opts.buttons || []).forEach(function (b) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn ' + (b.className || 'btn--secondary');
      btn.textContent = b.label;
      btn.addEventListener('click', function () { if (b.onClick) b.onClick(back); });
      foot.appendChild(btn);
    });
    back.querySelector('.app-modal__x').addEventListener('click', closeModal);
    back.addEventListener('click', function (e) { if (e.target === back) closeModal(); });
    document.body.appendChild(back);
    document.body.classList.add('modal-open');
    return back;
  }
  function confirmModal(title, bodyHtml, confirmLabel, onConfirm, danger) {
    openModal({
      title: title,
      body: bodyHtml,
      buttons: [
        { label: '取消', className: 'btn--ghost', onClick: closeModal },
        { label: confirmLabel || '确认', className: danger ? 'btn--danger' : 'btn--primary', onClick: function () { closeModal(); onConfirm(); } }
      ]
    });
  }

  /* ------------------------------ 登录态与外壳 ------------------------------ */
  function displayName() {
    if (state.profile && state.profile.nick) return state.profile.nick;
    if (state.user && state.user.name) return state.user.name;
    return '';
  }
  function applyUserUI() {
    var name = displayName();
    if (name) {
      $$('.user-chip .name').forEach(function (n) { n.textContent = name; });
      $$('.side-foot .who b').forEach(function (n) { n.textContent = name; });
      var ini = name.trim().charAt(0) || '林';
      $$('.side-foot .avatar').forEach(function (a) { a.textContent = ini; });
    }
    var right = $('.a-topnav .nav-right, .b-top .nav-right');
    if (right && state.user && /L1\.html|L2\.html/.test(right.innerHTML)) {
      var home = state.user.role === 'admin' ? 'A1.html' : (state.user.role === 'arbiter' ? 'M11.html' : 'M1.html');
      right.innerHTML = '<a class="btn btn--ghost btn--sm" href="' + home + '">进入工作台</a>' +
        '<a class="btn btn--primary btn--sm" href="M12.html">' + esc(name || state.user.username) + '</a>' +
        '<a class="btn btn--ghost btn--sm" href="#" data-app-logout title="退出登录">退出</a>';
    }
    $$('.user-chip').forEach(function (chip) {
      chip.style.cursor = 'pointer';
      chip.title = '个人设置';
      if (!chip.getAttribute('data-bound')) {
        chip.setAttribute('data-bound', '1');
        chip.addEventListener('click', function (e) {
          if (e.target.closest('a')) return;
          location.href = 'M12.html';
        });
      }
    });
  }
  function clearStateAndReload() {
    try { localStorage.removeItem(KEY); } catch (e) {}
    try { window.name = ''; } catch (e) {}
    location.reload();
  }
  document.addEventListener('click', function (e) {
    var reset = e.target.closest('[data-app-reset]');
    if (reset) {
      e.preventDefault();
      confirmModal('重置演示状态？', '<p>将清除登录状态、申请、新发布悬赏、交付提交、已读通知、裁决记录与个人设置，所有页面恢复到初始演示数据。</p>', '确认重置', function () { clearStateAndReload(); }, true);
      return;
    }
    var lo = e.target.closest('[data-app-logout]');
    if (lo) {
      e.preventDefault();
      state.user = null;
      saveState();
      toast('已退出登录', 'success');
      setTimeout(function () { location.reload(); }, 350);
    }
  });

  /* ------------------------------ 通用：表格下拉筛选 ------------------------------ */
  function attachSelectFilter(sel, table) {
    if (!sel || !table) return { apply: function () {}, refresh: function () {} };
    function apply() {
      var v = sel.value;
      var rows = $$('tbody tr', table);
      var shown = 0;
      var skip = !v || v.indexOf('全部') === 0;
      rows.forEach(function (r) {
        if (r.getAttribute('data-ruled')) { r.style.display = 'none'; return; }
        var ok = skip || r.textContent.indexOf(v) >= 0;
        r.style.display = ok ? '' : 'none';
        if (ok) shown++;
      });
      var host = sel.closest('.a-list-toolbar') || sel.closest('section') || sel.parentNode;
      var count = host ? host.querySelector('.small.ter') : null;
      if (count) count.textContent = '共 ' + shown + ' 条';
      return shown;
    }
    // 选择“全部…”时补上所有条目文本判断；特殊选项映射
    sel.addEventListener('change', apply);
    return { apply: apply };
  }

  /* ============================== N1 悬赏大厅 ============================== */
  function initN1() {
    var grid = $('.grid.grid--2');
    if (!grid) return;
    var cards = $$('.a-bounty').map(function (el, i) {
      var catEl = el.querySelector('.a-bounty__meta span');
      var budgetTxt = el.querySelector('.budget') ? el.querySelector('.budget').childNodes[0].textContent : '0';
      return {
        el: el, i: i, html: el.innerHTML,
        text: el.textContent.toLowerCase(),
        cat: (catEl ? catEl.textContent : '').replace('分类：', '').trim(),
        status: (el.querySelector('.tag') ? el.querySelector('.tag').textContent : '').trim(),
        budget: parseInt(String(budgetTxt).replace(/[^\d]/g, ''), 10) || 0
      };
    });
    var search = $('.filters input[type="search"]');
    var sels = {};
    $$('.filters select').forEach(function (s) { sels[s.getAttribute('aria-label')] = s; });
    var empty = document.createElement('div');
    empty.className = 'app-empty';
    empty.style.gridColumn = '1 / -1';
    empty.textContent = '没有符合条件的悬赏，试试调整筛选条件或点击「重置」。';
    empty.style.display = 'none';
    grid.appendChild(empty);
    var infoLeft = $('.between.mb-3 .small.muted');
    var infoRight = $('.between.mb-3 .small.ter');

    function apply() {
      var kw = (search.value || '').trim().toLowerCase();
      var cat = sels['分类'] ? sels['分类'].value : '全部分类';
      var st = sels['状态'] ? sels['状态'].value.replace('状态：', '') : '';
      var bd = sels['预算'] ? sels['预算'].value : '预算：不限';
      var sort = sels['排序'] ? sels['排序'].value : '排序：最新发布';
      var arr = cards.slice().sort(function (a, b) {
        if (sort.indexOf('预算从高到低') >= 0) return b.budget - a.budget;
        return a.i - b.i;
      });
      arr.forEach(function (c) { grid.insertBefore(c.el, empty); });
      var shown = 0;
      cards.forEach(function (c) {
        var ok = true;
        if (kw && c.text.indexOf(kw) < 0) ok = false;
        if (cat !== '全部分类' && c.cat !== cat) ok = false;
        if (st && c.status !== st) ok = false;
        if (bd !== '预算：不限') {
          if (bd.indexOf('50–300') >= 0) ok = ok && c.budget >= 50 && c.budget <= 300;
          else if (bd.indexOf('301–800') >= 0) ok = ok && c.budget >= 301 && c.budget <= 800;
          else if (bd.indexOf('801–2000') >= 0) ok = ok && c.budget >= 801 && c.budget <= 2000;
          else if (bd.indexOf('2000') >= 0) ok = ok && c.budget > 2000;
        }
        c.el.style.display = ok ? '' : 'none';
        if (ok) shown++;
      });
      empty.style.display = shown ? 'none' : '';
      if (infoLeft) infoLeft.innerHTML = '共 <b class="strong">42</b> 条悬赏 · 当前显示 ' + shown + ' 条（演示数据）';
      if (infoRight) infoRight.textContent = sort;
    }
    [search].concat(Object.keys(sels).map(function (k) { return sels[k]; })).forEach(function (el) {
      if (!el) return;
      el.addEventListener('input', apply);
      el.addEventListener('change', apply);
    });
    var reset = $('.filters button');
    if (reset) {
      reset.addEventListener('click', function () {
        search.value = '';
        Object.keys(sels).forEach(function (k) { sels[k].selectedIndex = 0; });
        apply();
        toast('筛选条件已重置', 'success');
      });
    }
    $$('.pagination .pg-list a.pg').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var txt = a.textContent.trim();
        if (/^\d+$/.test(txt)) {
          $$('.pagination .pg-list .is-on').forEach(function (x) { x.classList.remove('is-on'); });
          a.classList.add('is-on');
          toast('已切换到第 ' + txt + ' 页（演示数据不变）', 'success');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          toast('演示环境仅提供第 1 页数据', 'warn');
        }
      });
    });
    var pub = $('.page-head__actions a[href="L1.html"]');
    if (pub) {
      pub.addEventListener('click', function (e) {
        e.preventDefault();
        location.href = state.user ? 'M4.html' : 'L1.html?next=M4.html';
      });
    }
    // 整张悬赏卡片可点击进入详情（点击卡片内任意非控件区域）
    cards.forEach(function (c) {
      c.el.style.cursor = 'pointer';
      c.el.addEventListener('click', function (e) {
        if (e.target.closest('a, button, input, select, textarea, label')) return;
        location.href = 'N2.html';
      });
    });
    apply();
  }

  /* ============================== N2 悬赏详情 ============================== */
  function initN2() {
    var applyLinks = $$('main a[href="L1.html"]');
    function markApplied() {
      applyLinks.forEach(function (a) { a.textContent = '已申请 · 查看我的申请'; a.setAttribute('href', 'M2.html'); });
      var card = $$('aside .card').filter(function (c) { return c.textContent.indexOf('当前申请人数') >= 0; })[0];
      if (card) {
        var strong = card.querySelector('.between .strong');
        if (strong) strong.textContent = '5 人';
        var hint = card.querySelector('.hint');
        if (hint) hint.textContent = '你已提交申请，等待发布者选定承接者。';
      }
    }
    function openApplyModal() {
      var wrap = document.createElement('div');
      wrap.innerHTML = '<p class="small muted" style="margin-bottom:10px">请填写申请说明（20–500 字）。发布者会看到这段说明并据此选定一名承接者。</p>' +
        '<div class="field"><label class="label" for="app-apply-text">申请说明 <span class="req">*</span></label>' +
        '<textarea class="textarea" id="app-apply-text" rows="4">有 3 年图标与品牌设计经验，可先出一枚样稿确认风格，再交付整套 12 枚图标，并按 24×24 网格与 2px 线宽输出。</textarea>' +
        '<span class="hint">20–500 字</span></div>';
      openModal({
        title: '申请承接：为 BountyHub 设计 12 枚线性功能图标',
        body: wrap,
        buttons: [
          { label: '取消', className: 'btn--ghost', onClick: closeModal },
          { label: '提交申请', className: 'btn--primary', onClick: function () {
            var ta = wrap.querySelector('textarea');
            var v = ta.value.trim();
            if (v.length < 20 || v.length > 500) { toast('申请说明需为 20–500 字', 'error'); ta.focus(); return; }
            state.applied = { text: v, at: nowStamp() };
            saveState();
            closeModal();
            markApplied();
            toast('申请已提交，可在「我申请的」查看', 'success');
          } }
        ]
      });
    }
    applyLinks.forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        if (state.applied) { location.href = 'M2.html'; return; }
        if (!state.user) { location.href = 'L1.html?next=N2.html&apply=1'; return; }
        openApplyModal();
      });
    });
    if (state.applied) markApplied();
    var params = new URLSearchParams(location.search);
    if (params.get('apply') === '1' && state.user && !state.applied) setTimeout(openApplyModal, 250);
  }

  /* ============================== L1 登录 / L2 注册 ============================== */
  function initL1() {
    var form = $('main form');
    if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var u = ($('#b-login-username') ? $('#b-login-username').value : '').trim();
      var p = $('#b-login-password') ? $('#b-login-password').value : '';
      if (!u || !p) { toast('请输入用户名和密码', 'error'); return; }
      var role = 'member', name = u;
      if (u === 'admin') { role = 'admin'; name = 'admin'; }
      else if (u === 'zhouya') { role = 'arbiter'; name = '周予安'; }
      else if (u === 'linxz') { name = '林小舟'; }
      state.user = { username: u, name: name, role: role };
      saveState();
      toast('登录成功，欢迎回来，' + name, 'success');
      var params = new URLSearchParams(location.search);
      var next = params.get('next');
      var apply = params.get('apply');
      setTimeout(function () {
        if (role === 'admin') location.href = 'A1.html';
        else if (role === 'arbiter') location.href = 'M11.html';
        else if (next) location.href = next + (apply ? (next.indexOf('?') >= 0 ? '&' : '?') + 'apply=1' : '');
        else location.href = 'M1.html';
      }, 420);
    });
  }
  function initL2() {
    var form = $('main form');
    if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var u = ($('#b-reg-username') ? $('#b-reg-username').value : '').trim();
      var em = ($('#b-reg-email') ? $('#b-reg-email').value : '').trim();
      var p1 = $('#b-reg-password') ? $('#b-reg-password').value : '';
      var p2 = $('#b-reg-confirm') ? $('#b-reg-confirm').value : '';
      if (!/^[A-Za-z0-9_]{3,20}$/.test(u)) { toast('用户名需为 3–20 位字母、数字或下划线', 'error'); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { toast('请输入正确的邮箱地址', 'error'); return; }
      if (p1.length < 8 || p1.length > 32 || !/[A-Za-z]/.test(p1) || !/\d/.test(p1)) { toast('密码需为 8–32 位且同时包含字母与数字', 'error'); return; }
      if (p1 !== p2) { toast('两次输入的密码不一致', 'error'); return; }
      state.user = { username: u, name: u, role: 'member', isNew: true };
      saveState();
      toast('注册成功，已赠送 1000 演示积分与 100 信誉分', 'success');
      setTimeout(function () { location.href = 'M1.html'; }, 500);
    });
  }

  /* ============================== M1 我发布的 ============================== */
  function initM1() {
    var table = $('table.table');
    var tbody = $('tbody', table);
    var sel = $('.a-list-toolbar select');
    var filter = attachSelectFilter(sel, table);

    function rowCount() { return $$('tbody tr', table).length; }
    function updateCounts() {
      var n = rowCount();
      var tabCount = $('.tabs a[href="M1.html"] .count');
      if (tabCount) tabCount.textContent = n;
      var info = $('.a-list-toolbar .row .small.ter');
      if (info && !sel.value.startsWith('全部')) info.textContent = '共 ' + $$('tbody tr', table).filter(function (r) { return r.style.display !== 'none'; }).length + ' 条';
      else if (info) info.textContent = '共 ' + n + ' 条';
      var pg = $('.pagination > span');
      if (pg) pg.textContent = '共 ' + n + ' 条';
      var pgNext = $('.pagination .pg-list .pg.is-off');
      if (pgNext) pgNext.textContent = '‹';
    }
    function applyPublished(row, data) {
      var tds = row.querySelectorAll('td');
      var titleA = tds[0].querySelector('.cell-title');
      if (titleA) { titleA.textContent = data.title; titleA.setAttribute('href', 'N2.html'); }
      var sub = tds[0].querySelector('.cell-sub');
      if (sub) sub.textContent = '已发布 · 等待申请';
      tds[1].innerHTML = '<span class="tag tag--blue">招募中</span>';
      if (data.cat) tds[2].textContent = data.cat;
      if (data.budget) tds[3].innerHTML = '<b>' + data.budget + '</b>';
      if (data.open) tds[4].textContent = fmtDT(data.open);
      if (sub) tds[4].classList.add('mono', 'small');
      tds[5].innerHTML = '0 轮';
      tds[6].innerHTML = '<div class="actions"><a class="link small" href="#">查看申请（0）</a><a class="link small" style="color:var(--danger-strong)" href="#">取消</a></div>';
    }
    function applyAssigned(row, name) {
      var tds = row.querySelectorAll('td');
      tds[1].innerHTML = '<span class="tag tag--teal">进行中</span>';
      var sub = tds[0].querySelector('.cell-sub');
      if (sub) sub.textContent = '承接者：' + name;
      tds[6].innerHTML = '<div class="actions"><a class="link small" href="M3.html">查看</a><a class="btn btn--secondary btn--sm" href="M6.html">交付工作区</a></div>';
    }
    function applyCancelled(row) {
      var tds = row.querySelectorAll('td');
      tds[1].innerHTML = '<span class="tag tag--gray">已取消</span>';
      var sub = tds[0].querySelector('.cell-sub');
      if (sub) sub.textContent = '已取消 · 冻结积分已退回';
      tds[6].innerHTML = '<div class="actions"><a class="link small" href="N2.html">查看</a></div>';
    }

    // 从状态恢复
    var rows = $$('tbody tr', table);
    // 原草稿行（第一行）
    var draftRow = rows[0];
    if (draftRow && state.m1DraftDeleted) draftRow.remove();
    else if (draftRow) {
      if (state.editedDraft) {
        var ed = state.editedDraft;
        var tA = draftRow.querySelector('.cell-title');
        if (tA) tA.textContent = ed.title;
        var tds = draftRow.querySelectorAll('td');
        tds[2].textContent = ed.cat || '前端开发';
        tds[3].innerHTML = '<b>' + ed.budget + '</b>';
      }
      if (state.draftPublished) applyPublished(draftRow, state.editedDraft || { title: draftRow.querySelector('.cell-title').textContent, budget: 500, cat: '前端开发', open: '2027-01-10T18:00' });
      if (state.m1Assigned) applyAssigned(draftRow, state.m1Assigned.name || '陈砚秋');
    }
    // 新建草稿行
    if (state.newDraft && !state.newBounty) {
      var nd = state.newDraft;
      var tr = document.createElement('tr');
      tr.setAttribute('data-new-draft', '1');
      tr.innerHTML = '<td><a class="cell-title" href="M5.html">' + esc(nd.title) + '</a><span class="cell-sub">草稿 · 刚刚保存</span></td>' +
        '<td><span class="tag tag--gray">草稿</span></td><td>' + esc(nd.cat || '前端开发') + '</td><td class="num"><b>' + nd.budget + '</b></td>' +
        '<td class="ter">—</td><td class="num ter">—</td>' +
        '<td><div class="actions"><a class="link small" href="M5.html">编辑</a><a class="link small" href="#">发布</a><a class="link small" style="color:var(--danger-strong)" href="#">删除</a></div></td>';
      tbody.insertBefore(tr, tbody.firstChild);
    }
    // 新发布悬赏行
    if (state.newBounty) {
      var nb = state.newBounty;
      var tr2 = document.createElement('tr');
      tr2.setAttribute('data-new-bounty', '1');
      tr2.innerHTML = '<td><a class="cell-title" href="N2.html">' + esc(nb.title) + '</a><span class="cell-sub">刚刚发布 · 等待申请</span></td>' +
        '<td><span class="tag tag--blue">招募中</span></td><td>' + esc(nb.cat || '前端开发') + '</td><td class="num"><b>' + nb.budget + '</b></td>' +
        '<td class="mono small">' + fmtDT(nb.open) + '</td><td class="num">0 轮</td>' +
        '<td><div class="actions"><a class="link small" href="#">查看申请（0）</a><a class="link small" style="color:var(--danger-strong)" href="#">取消</a></div></td>';
      tbody.insertBefore(tr2, tbody.firstChild);
    }
    updateCounts();
    filter.apply();
    updateCounts();

    tbody.addEventListener('click', function (e) {
      var a = e.target.closest('a');
      if (!a) return;
      var row = a.closest('tr');
      var txt = a.textContent.trim();
      var href = a.getAttribute('href') || '';
      if (href !== '#') return;
      e.preventDefault();
      var isNewDraft = row.getAttribute('data-new-draft') === '1';
      if (txt === '发布') {
        var data;
        if (isNewDraft && state.newDraft) {
          data = state.newDraft;
          state.newBounty = data;
          delete state.newDraft;
          row.removeAttribute('data-new-draft');
          row.setAttribute('data-new-bounty', '1');
        } else if (row === draftRow) {
          data = state.editedDraft || { title: row.querySelector('.cell-title').textContent, budget: 500, cat: '前端开发', open: '2027-01-10T18:00' };
          state.draftPublished = true;
        } else {
          data = { title: row.querySelector('.cell-title').textContent, budget: 500, cat: '前端开发', open: '2027-01-10T18:00' };
        }
        saveState();
        applyPublished(row, data);
        filter.apply();
        updateCounts();
        toast('草稿已发布，已冻结 ' + data.budget + ' 积分', 'success');
      } else if (txt === '删除') {
        confirmModal('删除草稿？', '<p>删除后不可恢复，草稿内容不会进入任何列表。</p>', '确认删除', function () {
          if (isNewDraft) { delete state.newDraft; }
          else if (row === draftRow) { state.m1DraftDeleted = true; }
          saveState();
          row.remove();
          filter.apply();
          updateCounts();
          toast('草稿已删除', 'success');
        }, true);
      } else if (txt.indexOf('查看申请') === 0) {
        var names = [['陈砚秋', '有 3 年文档与评审经验，可在一周内交付初稿。'], ['何知远', '熟悉同类悬赏，可先沟通验收标准。']];
        var wrap = document.createElement('div');
        wrap.innerHTML = names.map(function (n, i) {
          return '<div class="row row--between" style="padding:10px 0;border-bottom:1px solid var(--border)"><div><b>' + n[0] + '</b><div class="small muted">' + n[1] + '</div></div>' +
            '<button type="button" class="btn btn--primary btn--sm" data-pick="' + i + '">选定</button></div>';
        }).join('') + '<p class="hint mt-3">选定后悬赏进入「进行中」，其余申请自动关闭。</p>';
        var modal = openModal({ title: '申请列表（2）', body: wrap, buttons: [{ label: '关闭', className: 'btn--ghost', onClick: closeModal }] });
        wrap.addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-pick]');
          if (!b) return;
          var name = names[Number(b.getAttribute('data-pick'))][0];
          closeModal();
          state.m1Assigned = { name: name };
          saveState();
          applyAssigned(row, name);
          filter.apply();
          toast('已选定 ' + name + ' 为承接者，悬赏进入进行中', 'success');
        });
      } else if (txt === '取消') {
        confirmModal('取消悬赏？', '<p>取消后悬赏进入终态，冻结的预算将退回可用积分；该操作不可恢复。</p>', '确认取消悬赏', function () {
          applyCancelled(row);
          state.m1Cancelled = true;
          saveState();
          filter.apply();
          updateCounts();
          toast('悬赏已取消，冻结积分已退回（演示）', 'success');
        }, true);
      }
    });
  }

  /* ============================== M2 / M3 表格筛选 ============================== */
  function initM2() {
    var table = $('table.table');
    attachSelectFilter($('.a-list-toolbar select'), table).apply();
    if (state.applied) {
      var first = $('tbody tr', table);
      if (first) {
        var sub = first.querySelector('.cell-sub');
        if (sub) sub.textContent = '发布者 陈砚秋 · 你已提交申请';
        first.classList.add('app-flash');
      }
    }
  }
  function initM3() {
    attachSelectFilter($('.a-list-toolbar select'), $('table.table')).apply();
  }

  /* ============================== M4 / M5 悬赏表单 ============================== */
  function setDd(label, html) {
    $$('aside dt').forEach(function (dt) {
      if (dt.textContent.trim() === label && dt.nextElementSibling) dt.nextElementSibling.innerHTML = html;
    });
  }
  function initBountyForm(prefix, mode) {
    var title = $('#' + prefix + '-title');
    var desc = $('#' + prefix + '-desc');
    var budget = $('#' + prefix + '-budget');
    var rep = $('#' + prefix + '-rep');
    var rev = $('#' + prefix + '-rev');
    var open = $('#' + prefix + '-open');
    var due = $('#' + prefix + '-due');
    var cat = $('#' + prefix + '-cat');
    if (!title || !desc || !budget) return;

    function counter(el, max) {
      if (!el) return;
      var field = el.closest('.field');
      var c = field ? field.querySelector('.counter') : null;
      if (c) c.textContent = el.value.length + ' / ' + max;
    }
    function selectedSkills() {
      return $$('.chips .chip--on').map(function (c) { return c.textContent.trim(); });
    }
    function updateSummary() {
      var b = parseInt(budget.value, 10) || 0;
      var rv = parseInt(rev.value, 10);
      if (isNaN(rv)) rv = 2;
      setDd('悬赏预算', '<b class="strong">' + b + ' 积分</b>');
      setDd('发布后可用', (1250 - b) + ' 积分 <span class="small ter">（当前 1250）</span>');
      setDd('最多交付', (rv + 1) + ' 轮（上限 ' + rv + ' + 1）');
      var timeOk = open && due && open.value && due.value && open.value < due.value;
      setDd('时间窗口', timeOk ? '<span class="tag tag--green tag--plain">校验通过</span>' : '<span class="tag tag--red tag--plain">时间有误</span>');
      var pubBtn = $$('main a.btn--primary').filter(function (a) { return a.textContent.indexOf('发布') >= 0 || a.textContent.indexOf('保存并发布') >= 0; })[0];
      if (pubBtn && mode === 'M5' && pubBtn.getAttribute('href') !== 'M1.html') pubBtn.textContent = '发布悬赏（冻结 ' + b + ' 积分）';
    }
    function validate() {
      var t = title.value.trim(), d = desc.value.trim();
      var b = parseInt(budget.value, 10), rp = parseInt(rep.value, 10), rv = parseInt(rev.value, 10);
      if (t.length < 5 || t.length > 60) return { err: '标题需为 5–60 个字', el: title };
      if (d.length < 20 || d.length > 2000) return { err: '描述需为 20–2000 个字', el: desc };
      if (!(b >= 50 && b <= 10000)) return { err: '预算需为 50–10000 的整数', el: budget };
      if (b > 1250) return { err: '可用积分不足（当前 1250），请降低预算或去钱包查看余额', el: budget };
      if (!(rp >= 0 && rp <= 150)) return { err: '最低信誉要求需在 0–150 之间', el: rep };
      if (!(rv >= 0 && rv <= 3)) return { err: '修改轮次上限需在 0–3 之间', el: rev };
      if (!open.value || !due.value) return { err: '请填写招募截止与交付截止时间', el: open };
      if (open.value >= due.value) return { err: '交付截止时间需晚于招募截止时间', el: due };
      return { data: { title: t, desc: d, cat: cat ? cat.value : '前端开发', budget: b, rep: rp, rev: rv, open: open.value, due: due.value, skills: selectedSkills() } };
    }

    [title, desc].forEach(function (el) {
      el.addEventListener('input', function () { counter(title, 60); counter(desc, 2000); });
    });
    $$('#' + prefix + '-title, #' + prefix + '-desc').forEach(function (el) {
      el.addEventListener('input', function () { counter(el, el.id.indexOf('title') >= 0 ? 60 : 2000); });
    });
    [budget, rep, rev, open, due].forEach(function (el) {
      if (!el) return;
      el.addEventListener('input', updateSummary);
      el.addEventListener('change', updateSummary);
    });
    // 技能标签
    var chips = $$('.chips .chip');
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        if (chip.classList.contains('chip--on')) {
          chip.classList.remove('chip--on');
        } else {
          if ($$('.chips .chip--on').length >= 5) { toast('技能标签最多选择 5 个', 'warn'); return; }
          chip.classList.add('chip--on');
        }
        var opt = chip.closest('.field') ? chip.closest('.field').querySelector('.opt') : null;
        if (opt) opt.textContent = '已选 ' + $$('.chips .chip--on').length + ' / 5';
      });
    });
    updateSummary();

    var cancelBtn = $$('main a.btn').filter(function (a) { return a.textContent.trim() === '取消'; })[0];
    var saveBtn = $$('main a.btn').filter(function (a) { return a.textContent.trim() === '保存草稿'; })[0];
    var pubBtns = $$('main a.btn--primary').filter(function (a) { return a.textContent.indexOf('发布') >= 0 || a.textContent.indexOf('保存并发布') >= 0; });
    var pubBtn = pubBtns[0];
    if (cancelBtn) {
      cancelBtn.addEventListener('click', function (e) {
        e.preventDefault();
        confirmModal('放弃当前编辑？', '<p>尚未保存的修改将会丢失。</p>', '放弃并返回', function () { location.href = 'M1.html'; }, true);
      });
    }
    if (saveBtn) {
      saveBtn.addEventListener('click', function (e) {
        e.preventDefault();
        if (!title.value.trim()) { toast('请先填写标题', 'error'); title.focus(); return; }
        if (mode === 'M4') {
          state.newDraft = { title: title.value.trim(), desc: desc.value.trim(), cat: cat ? cat.value : '前端开发', budget: parseInt(budget.value, 10) || 50, rep: parseInt(rep.value, 10) || 0, rev: parseInt(rev.value, 10) || 0, open: open.value, due: due.value };
        } else {
          state.editedDraft = { title: title.value.trim(), desc: desc.value.trim(), cat: cat ? cat.value : '前端开发', budget: parseInt(budget.value, 10) || 500, rep: parseInt(rep.value, 10) || 0, rev: parseInt(rev.value, 10) || 0, open: open.value, due: due.value };
        }
        saveState();
        toast('草稿已保存，可在「我发布的」继续编辑', 'success');
        setTimeout(function () { location.href = 'M1.html'; }, 420);
      });
    }
    if (pubBtn) {
      pubBtn.addEventListener('click', function (e) {
        e.preventDefault();
        var res = validate();
        if (res.err) { toast(res.err, 'error'); if (res.el) res.el.focus(); return; }
        var data = res.data;
        confirmModal('发布悬赏并冻结积分？', '<p><b>' + esc(data.title) + '</b></p>' +
          '<p>预算 <b>' + data.budget + ' 积分</b>，发布后可用积分 1250 → <b>' + (1250 - data.budget) + '</b>。发布后核心字段不可再修改。</p>' +
          '<p class="hint">招募截止 ' + fmtDT(data.open) + ' · 交付截止 ' + fmtDT(data.due) + '</p>', '确认发布', function () {
            if (mode === 'M4') {
              state.newBounty = data;
              delete state.newDraft;
            } else {
              state.editedDraft = data;
              state.draftPublished = true;
            }
            saveState();
            toast('发布成功，已冻结 ' + data.budget + ' 积分', 'success');
            setTimeout(function () { location.href = 'M1.html'; }, 450);
          });
      });
    }
  }

  /* ============================== M6 交付工作区 ============================== */
  function initM6() {
    var note = $('#m6-note');
    var filesWrap = $('.card .col', document) && $$('.file-row').length ? $('.file-row').closest('.col') : null;
    var noteField = note ? note.closest('.field') : null;
    var fileField = filesWrap ? filesWrap.closest('.field') : null;

    function refreshFiles() {
      if (!filesWrap) return;
      var rows = $$('.file-row', filesWrap);
      var checked = rows.filter(function (r) { var c = r.querySelector('input[type=checkbox]'); return c && c.checked; }).length;
      var label = $('.field .label .opt');
      if (label && label.textContent.indexOf('已选') >= 0) label.textContent = '可选 · 已选 ' + checked + ' / 5';
      var counterEl = $('.field .between .counter');
      if (counterEl && counterEl.textContent.indexOf('待绑定') >= 0) counterEl.textContent = '待绑定 ' + rows.length + ' 个';
      var hint = $('.field .hint');
      if (rows.length === 0 && fileField && hint) hint.textContent = '暂未添加附件；不添加附件也可以提交。';
    }
    function applySubmitted() {
      var headTag = $('.page-head__actions .tag');
      if (headTag) { headTag.className = 'tag tag--amber'; headTag.textContent = '待验收'; }
      var firstCard = $('.col > section.card');
      if (!firstCard) return;
      var headRow = firstCard.querySelector('.card__head .row');
      if (headRow) headRow.innerHTML = '<h2 class="h2">第 2 轮交付已提交</h2><span class="tag tag--amber">待验收</span>';
      var body = firstCard.querySelector('.card__body');
      if (body) {
        body.innerHTML = '<div class="callout callout--success"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m5 12 4 4 10-10"/></svg><span>第 2 轮交付已提交，当前进入<b>待验收</b>。7 天内发布者未处理将自动验收通过；提交内容不可修改。</span></div>' +
          '<div class="row gap-2 mt-4"><a class="btn btn--primary" href="M3.html">返回「我承接的」</a><a class="btn btn--secondary" href="M1.html">回工作台</a></div>';
      }
      var foot = firstCard.querySelector('.card__foot');
      if (foot) foot.style.display = 'none';
    }
    if (state.deliverySubmitted) applySubmitted();

    if (note) {
      var counter = note.closest('.field').querySelector('.counter');
      note.addEventListener('input', function () { if (counter) counter.textContent = note.value.length + ' / 1000'; });
      if (counter) counter.textContent = note.value.length + ' / 1000';
    }
    if (filesWrap) {
      filesWrap.addEventListener('click', function (e) {
        var del = e.target.closest('.link--muted');
        if (!del) return;
        e.preventDefault();
        var row = del.closest('.file-row');
        var name = row ? row.querySelector('.strong').textContent : '附件';
        if (row) row.remove();
        refreshFiles();
        toast('已移除待绑定附件：' + name, 'success');
      });
      filesWrap.addEventListener('change', refreshFiles);
      refreshFiles();
    }
    // 模拟上传
    var dropzone = $('.dropzone');
    if (dropzone) {
      dropzone.addEventListener('click', function () {
        if (state.deliverySubmitted) return;
        if (!filesWrap) return;
        var rows = $$('.file-row', filesWrap);
        if (rows.length >= 5) { toast('单轮最多添加 5 个附件', 'warn'); return; }
        var names = ['交付补充说明.md', '接口对比截图.png', '验证记录.txt', '变更说明.docx'];
        var name = names[rows.length % names.length];
        var ext = name.split('.').pop().toLowerCase();
        var ico = ext === 'png' ? ['PNG', 'file-ico--png'] : (ext === 'txt' || ext === 'md' ? ['MD', ''] : ['DOC', 'file-ico--pdf']);
        var div = document.createElement('div');
        div.className = 'file-row';
        div.innerHTML = '<input type="checkbox" checked aria-label="随本轮提交：' + name + '">' +
          '<span class="file-ico ' + ico[1] + '">' + ico[0] + '</span>' +
          '<div class="grow"><div class="strong">' + name + '</div><div class="small ter">86 KB · 上传于 ' + nowStamp().slice(11) + ' · 24 小时内有效</div></div>' +
          '<a class="link link--muted small" href="#">删除</a>';
        filesWrap.appendChild(div);
        refreshFiles();
        toast('已模拟上传：' + name + '（进入待绑定）', 'success');
      });
    }
    // 提交交付
    var submitBtn = $$('main a.btn--primary').filter(function (a) { return a.textContent.indexOf('提交交付') >= 0; })[0];
    if (submitBtn) {
      submitBtn.addEventListener('click', function (e) {
        e.preventDefault();
        if (state.deliverySubmitted) return;
        var v = note ? note.value.trim() : '';
        if (v.length < 10 || v.length > 1000) { toast('交付说明需为 10–1000 个字', 'error'); if (note) note.focus(); return; }
        var rows = filesWrap ? $$('.file-row', filesWrap) : [];
        var checked = rows.filter(function (r) { var c = r.querySelector('input[type=checkbox]'); return c && c.checked; }).length;
        var link = $('#m6-link') ? $('#m6-link').value.trim() : '';
        if (link && !/^https?:\/\//.test(link)) { toast('交付链接需以 http:// 或 https:// 开头', 'error'); return; }
        confirmModal('确认提交第 2 轮交付？', '<p>本轮将提交 <b>' + checked + ' 个附件</b>、交付说明 <b>' + v.length + ' 字</b>' + (link ? '，并附交付链接。' : '。') + '</p>' +
          '<p>提交后进入「待验收」，内容不可修改；本轮为第 2 轮（最多 3 轮）。</p>', '确认提交', function () {
            state.deliverySubmitted = true;
            saveState();
            applySubmitted();
            toast('第 2 轮交付已提交，已进入待验收', 'success');
          });
      });
    }
    // 交付链接与下载
    $$('main a.link').forEach(function (a) {
      if (a.getAttribute('href') === '#' && /^https?:\/\//.test(a.textContent.trim())) {
        a.addEventListener('click', function (e) { e.preventDefault(); toast('演示环境不跳转外部链接：' + a.textContent.trim(), 'warn'); });
      }
    });
    $$('.file-row a.btn').forEach(function (a) {
      if (a.textContent.trim() === '下载') {
        a.addEventListener('click', function (e) {
          e.preventDefault();
          var name = a.closest('.file-row').querySelector('.strong').textContent;
          toast('已开始下载：' + name + '（演示）', 'success');
        });
      }
    });
  }

  /* ============================== M7 钱包与流水 ============================== */
  function initM7() {
    var table = $('table.table');
    attachSelectFilter($('.a-list-toolbar select'), table).apply();
    var disputeLink = $$('a.link').filter(function (a) { return a.textContent.indexOf('争议 D-2047') >= 0; })[0];
    if (disputeLink) disputeLink.setAttribute('href', 'M10.html?case=D-2047');
  }

  /* ============================== M8 通知中心 ============================== */
  function initM8() {
    var list = $('.m8-list');
    if (!list) return;
    var rows = $$('.notif-row', list);
    rows.forEach(function (row) {
      var tag = row.querySelector('.tag');
      var t = tag ? tag.textContent.trim() : '';
      var cat = '系统';
      if (t === '申请') cat = '申请';
      else if (t === '争议') cat = '争议';
      else if (t === '系统') cat = '系统';
      else cat = '交付';
      row.setAttribute('data-cat', cat);
      var dot = $$('span', row).filter(function (s) { return s.style && s.style.borderRadius === '50%' && s.style.width === '8px'; })[0];
      row.setAttribute('data-dot', dot ? '1' : '0');
      if (dot) dot.setAttribute('data-unread-dot', '1');
    });
    var filterItems = $$('.m8-filter__item');
    var unreadSwitch = $('.m8-filter__switch .switch');
    var unreadOnly = false;
    var current = '全部';
    var empty = document.createElement('div');
    empty.className = 'app-empty';
    empty.style.marginTop = '12px';
    empty.textContent = '暂无符合条件的通知';
    empty.style.display = 'none';
    list.parentNode.appendChild(empty);

    function markAllReadUI() {
      rows.forEach(function (row) {
        row.classList.remove('is-unread');
        var dot = row.querySelector('[data-unread-dot]');
        if (dot) dot.style.display = 'none';
      });
      var unreadBadge = filterItems[1] ? filterItems[1].querySelector('.badge-soft') : null;
      if (unreadBadge) { unreadBadge.textContent = '0'; unreadBadge.className = 'm8-filter__count'; }
      var badge = filterItems[0] ? filterItems[0].querySelector('.m8-filter__count') : null;
      if (badge) badge.textContent = String(rows.length);
    }
    function applyFilter() {
      var shown = 0;
      rows.forEach(function (row) {
        var ok = true;
        if (current === '未读') ok = row.classList.contains('is-unread');
        else if (current !== '全部') ok = row.getAttribute('data-cat') === current;
        if (unreadOnly) ok = ok && row.classList.contains('is-unread');
        row.style.display = ok ? '' : 'none';
        if (ok) shown++;
      });
      empty.style.display = shown ? 'none' : '';
    }
    filterItems.forEach(function (item) {
      item.addEventListener('click', function (e) {
        e.preventDefault();
        filterItems.forEach(function (x) { x.classList.remove('is-on'); });
        item.classList.add('is-on');
        current = item.querySelector('span') ? item.querySelector('span').textContent.trim() : '全部';
        applyFilter();
      });
    });
    if (unreadSwitch) {
      unreadSwitch.addEventListener('click', function () {
        unreadOnly = !unreadOnly;
        unreadSwitch.classList.toggle('is-on', unreadOnly);
        unreadSwitch.setAttribute('aria-label', '仅看未读：' + (unreadOnly ? '开启' : '关闭'));
        applyFilter();
      });
    }
    var markBtn = $('.page-head__actions a');
    if (markBtn) {
      markBtn.addEventListener('click', function (e) {
        e.preventDefault();
        state.notifsRead = true;
        saveState();
        markAllReadUI();
        applyFilter();
        toast('已全部标记为已读', 'success');
      });
    }
    if (state.notifsRead) markAllReadUI();
    applyFilter();
  }

  /* ============================== M9 我的争议 ============================== */
  function initM9() {
    var table = $('table.table');
    var tbody = $('tbody', table);
    // 标注争议 ID 并修正详情链接
    $$('tbody tr', table).forEach(function (row) {
      var idCell = row.querySelector('td');
      var id = idCell ? idCell.textContent.trim() : '';
      if (/^D-\d+/.test(id)) {
        row.setAttribute('data-case', id);
        row.querySelectorAll('a[href="M10.html"]').forEach(function (a) { a.setAttribute('href', 'M10.html?case=' + id); });
      }
      if (state.rulings && state.rulings[id]) {
        var tags = row.querySelectorAll('.tag');
        if (tags[0]) { tags[0].className = 'tag tag--green'; tags[0].textContent = '已裁决'; }
        var ratioCell = row.querySelectorAll('td')[6];
        if (ratioCell) ratioCell.innerHTML = '<b>' + state.rulings[id].ratio + '%</b>';
        row.classList.add('app-flash');
      }
    });
    var s1 = $('select[aria-label="按状态筛选"]');
    var s2 = $('select[aria-label="按来源筛选"]');
    function apply() {
      var v1 = s1 ? s1.value : '全部状态';
      var v2 = s2 ? s2.value : '全部来源';
      var shown = 0;
      $$('tbody tr', table).forEach(function (r) {
        var ok = true;
        if (v1 !== '全部状态' && r.textContent.indexOf(v1) < 0) ok = false;
        if (v2 !== '全部来源' && r.textContent.indexOf(v2) < 0) ok = false;
        r.style.display = ok ? '' : 'none';
        if (ok) shown++;
      });
      var count = $('.a-list-toolbar .row .small.ter');
      if (count) count.textContent = '共 ' + shown + ' 条';
    }
    [s1, s2].forEach(function (s) { if (s) s.addEventListener('change', apply); });
    apply();
  }

  /* ============================== M10 争议详情 ============================== */
  var CASES = {
    'D-2042': { title: '修复 MyBatis-Plus 分页在 Spring Boot 3.2 的兼容问题', budget: 1200, source: '承接者提起', plaintiff: '林小舟', pRole: '承接者', defendant: '苏晚晴', dRole: '发布者', created: '2026-12-29 09:12' },
    'D-2053': { title: '编写 OpenAPI 契约一致性校验脚本', budget: 900, source: '终局驳回', plaintiff: '顾明远', pRole: '承接者', defendant: '陈砚秋', dRole: '发布者', created: '2026-12-30 09:10' },
    'D-2052': { title: '补全 BountyHub 中文使用文档与快速上手教程', budget: 800, source: '承接者提起', plaintiff: '宋知夏', pRole: '承接者', defendant: '何知远', dRole: '发布者', created: '2026-12-29 22:40' },
    'D-2041': { title: '实现悬赏到期扫描的定时任务', budget: 700, source: '终局驳回', plaintiff: '顾明远', pRole: '承接者', defendant: '沈青禾', dRole: '发布者', created: '2026-12-28 17:05' },
    'D-2047': { title: '为按钮组件补充无障碍属性', budget: 500, source: '承接者提起', plaintiff: '林小舟', pRole: '承接者', defendant: '陈砚秋', dRole: '发布者', created: '2026-12-16 09:30' },
    'D-2044': { title: '编写接口幂等测试用例', budget: 600, source: '承接者提起', plaintiff: '顾明远', pRole: '承接者', defendant: '林小舟', dRole: '发布者', created: '2026-12-28 19:30' },
    'D-2039': { title: '升级 Vite 构建配置', budget: 400, source: '终局驳回', plaintiff: '顾明远', pRole: '承接者', defendant: '林小舟', dRole: '发布者', created: '2026-11-25 14:00' }
  };
  function setKv(card, label, html) {
    if (!card) return;
    $$('dt', card).forEach(function (dt) {
      if (dt.textContent.trim() === label && dt.nextElementSibling) dt.nextElementSibling.innerHTML = html;
    });
  }
  function initM10() {
    var params = new URLSearchParams(location.search);
    var id = params.get('case') || 'D-2042';
    if (!CASES[id]) id = 'D-2042';
    var c = CASES[id];
    var savedRuling = state.rulings[id] || null;
    var preSet = id === 'D-2047' ? { ratio: 25 } : (id === 'D-2039' ? { ratio: 0 } : null);
    var ruled = savedRuling || preSet;
    var ratio = ruled ? ruled.ratio : (id === 'D-2042' ? 60 : 60);
    var pageMain = $('main.page');

    document.title = '争议详情 #' + id + ' · BountyHub（终选版）';
    var crumbLast = $('.crumb span:last-child');
    if (crumbLast) crumbLast.textContent = '争议 #' + id;
    var h1 = $('.page-head .h1');
    if (h1) h1.textContent = '争议 #' + id;
    var sub = $('.page-head .sub');
    if (sub) sub.textContent = '悬赏「' + c.title + '」· 来源：' + c.source;
    var headTags = $$('.page-head__actions .tag');
    if (headTags[0]) {
      headTags[0].className = 'tag ' + (ruled ? 'tag--green' : 'tag--teal');
      headTags[0].textContent = ruled ? '已裁决' : '仲裁中';
    }
    if (headTags[1]) headTags[1].textContent = '来源：' + c.source;
    // 摘要
    var cards = $$('.col > section.card');
    var summary = cards[0];
    setKv(summary, '悬赏标题', '<a class="link" href="N2.html">' + esc(c.title) + '</a>');
    setKv(summary, '悬赏预算', '<b class="strong">' + c.budget + ' 积分</b>');
    setKv(summary, '悬赏状态', '<span class="tag ' + (ruled ? 'tag--green' : 'tag--red') + '">' + (ruled ? '已裁决' : '争议中') + '</span>');
    setKv(summary, '来源', esc(c.source));
    var kvs = summary ? $$('dl.kv', summary) : [];
    if (kvs[1]) {
      var dts = $$('dt', kvs[1]);
      if (dts[0]) dts[0].nextElementSibling.innerHTML = '<a class="link" href="N3.html">' + c.plaintiff + '</a> <span class="small ter">（' + c.pRole + '）</span>';
      if (dts[1]) dts[1].nextElementSibling.innerHTML = '<a class="link" href="N3.html">' + c.defendant + '</a> <span class="small ter">（' + c.dRole + '）</span>';
      if (dts[3]) dts[3].nextElementSibling.innerHTML = '<span class="tag ' + (ruled ? 'tag--green' : 'tag--teal') + '">' + (ruled ? '已裁决' : '仲裁中 · 待裁决') + '</span>';
    }
    if (summary) {
      var timeline = summary.querySelector('.row.row--wrap.gap-4.small');
      if (timeline) {
        timeline.innerHTML = timeline.innerHTML.replace('创建</span> ' + (id === 'D-2042' ? '2026-12-29 09:12' : /创建<\/span> [^<]+/), '创建</span> ' + c.created);
        if (ruled) timeline.innerHTML = timeline.innerHTML.replace('裁决</span> 待作出', '裁决</span> 已生效');
      }
    }
    // 证据链接
    $$('main a.link').forEach(function (a) {
      if (a.getAttribute('href') === '#' && /^https?:\/\//.test(a.textContent.trim())) {
        a.addEventListener('click', function (e) { e.preventDefault(); toast('演示环境不跳转外部链接：' + a.textContent.trim(), 'warn'); });
      }
    });
    // 裁决表单
    var ratioInput = $('#m10-ratio');
    var reason = $('#m10-reason');
    var reasonCounter = reason ? reason.closest('.field').querySelector('.counter') : null;
    var asideCard = $$('aside .card')[0];
    var amountEls = asideCard ? $$('.row--between b.num', asideCard) : [];
    var hintEl = asideCard ? asideCard.querySelector('.card--tint .hint') : null;
    function updateAmounts() {
      var pct = parseInt(ratioInput.value, 10);
      if (isNaN(pct)) pct = 0;
      pct = Math.max(0, Math.min(100, pct));
      var winner = Math.floor(c.budget * pct / 100);
      var backer = c.budget - winner;
      if (amountEls[0]) amountEls[0].textContent = winner + ' 积分';
      if (amountEls[1]) amountEls[1].textContent = backer + ' 积分';
      if (hintEl) hintEl.textContent = '按预算 ' + c.budget + ' × ' + pct + '% 向下取整计算，其余退回发布者。';
      return { pct: pct, winner: winner, backer: backer };
    }
    if (ratioInput) ratioInput.addEventListener('input', updateAmounts);
    if (reason && reasonCounter) {
      reason.addEventListener('input', function () { reasonCounter.textContent = reason.value.length + ' / 500'; });
      reasonCounter.textContent = reason.value.length + ' / 500';
    }
    var confirmLink = $$('aside a.btn--danger').filter(function (a) { return a.textContent.indexOf('确认裁决') >= 0; })[0];

    function applyRuledUI(ratioVal) {
      var pct = ratioVal == null ? ratio : ratioVal;
      if (ratioInput) { ratioInput.value = pct; ratioInput.disabled = true; ratioInput.classList.add('app-lock'); }
      if (reason) { reason.disabled = true; reason.classList.add('app-lock'); }
      if (headTags[0]) { headTags[0].className = 'tag tag--green'; headTags[0].textContent = '已裁决'; }
      if (kvs[1]) { var dts = $$('dt', kvs[1]); if (dts[3]) dts[3].nextElementSibling.innerHTML = '<span class="tag tag--green">已裁决</span>'; }
      setKv(summary, '悬赏状态', '<span class="tag tag--green">已裁决</span>');
      if (confirmLink) {
        confirmLink.textContent = '已作出裁决';
        confirmLink.removeAttribute('href');
        confirmLink.className = 'btn btn--secondary btn--block mt-4 is-disabled';
        confirmLink.style.pointerEvents = 'none';
        confirmLink.style.opacity = '.65';
      }
      if (asideCard && !asideCard.querySelector('.app-ruled-note')) {
        var note = document.createElement('div');
        var pctN = pct;
        note.className = 'callout callout--success mt-4 app-ruled-note';
        note.innerHTML = '<span><b>裁决已生效：</b>承接者可得 ' + Math.floor(c.budget * pctN / 100) + ' 积分，发布者退回 ' + (c.budget - Math.floor(c.budget * pctN / 100)) + ' 积分。裁决不可撤销、不可重裁。</span>';
        asideCard.querySelector('.card__body').appendChild(note);
      }
    }
    if (ruled) {
      if (ratioInput) ratioInput.value = ruled.ratio;
      updateAmounts();
      applyRuledUI(ruled.ratio);
    } else if (ratioInput) {
      updateAmounts();
    }

    if (confirmLink) {
      confirmLink.addEventListener('click', function (e) {
        e.preventDefault();
        if (ruled) return;
        var pct = parseInt(ratioInput.value, 10);
        if (isNaN(pct) || pct < 0 || pct > 100) { toast('分账比例需为 0–100 的整数', 'error'); ratioInput.focus(); return; }
        var rv = reason.value.trim();
        if (rv.length < 10 || rv.length > 500) { toast('裁决理由需为 10–500 个字', 'error'); reason.focus(); return; }
        var winner = Math.floor(c.budget * pct / 100);
        var backer = c.budget - winner;
        openModal({
          title: '确认裁决 #' + id + '？',
          body: '<p>分账比例：<b>' + pct + '%</b>（承接者可得 <b>' + winner + ' 积分</b>，发布者退回 <b>' + backer + ' 积分</b>）</p>' +
            '<p>裁决理由：' + esc(rv) + '</p>' +
            '<div class="callout callout--danger mt-3"><span>裁决提交后<b>不可撤销、不可重新裁决</b>，冻结积分将按比例结算并通知双方。</span></div>',
          buttons: [
            { label: '再想想', className: 'btn--ghost', onClick: closeModal },
            { label: '确认提交裁决', className: 'btn--danger', onClick: function () {
              closeModal();
              state.rulings[id] = { ratio: pct, reason: rv, at: nowStamp() };
              saveState();
              ruled = state.rulings[id];
              applyRuledUI(pct);
              toast('裁决已提交：承接者 ' + winner + ' 积分 / 发布者 ' + backer + ' 积分', 'success');
              var back = asideCard.querySelector('.app-ruled-note');
              if (back) {
                var link = document.createElement('a');
                link.className = 'btn btn--primary btn--block mt-3';
                link.href = 'M11.html';
                link.textContent = '返回仲裁队列';
                back.parentNode.insertBefore(link, back.nextSibling);
              }
            } }
          ]
        });
      });
    }
  }

  /* ============================== M11 仲裁队列 ============================== */
  function initM11() {
    var table = $('table.table');
    var tbody = $('tbody', table);
    if (!table || !tbody) return;
    function rowId(r) { var td = r.querySelector('td'); return td ? td.textContent.trim() : ''; }
    function setRowActive(r, id) {
      var tds = r.querySelectorAll('td');
      if (tds[3]) tds[3].innerHTML = '<span class="tag tag--teal">仲裁中</span>';
      if (tds[6]) tds[6].textContent = '周予安（我）';
      if (tds[8]) tds[8].innerHTML = '<div class="actions"><a class="btn btn--secondary btn--sm" href="M10.html?case=' + id + '">继续处理</a></div>';
    }
    // 移除已裁决案件；恢复已接单案件
    $$('tbody tr', table).forEach(function (r) {
      var id = rowId(r);
      if (state.rulings[id]) r.remove();
      else {
        if (state.accepted && state.accepted[id]) setRowActive(r, id);
        $$('a.btn', r).forEach(function (a) { a.setAttribute('href', 'M10.html?case=' + id); });
        var titleA = r.querySelector('.cell-title');
        if (titleA) { titleA.setAttribute('href', 'M10.html?case=' + id); titleA.addEventListener('click', function (e) { e.preventDefault(); location.href = 'M10.html?case=' + id; }); }
      }
    });
    var chips = $$('.a-list-toolbar .chip');
    var stats = $$('.stat .stat__value');
    var activeChip = chips[0] || null;

    function rows() { return $$('tbody tr', table); }
    function refreshStats() {
      var rs = rows();
      var pending = 0, active = 0;
      rs.forEach(function (r) {
        var tags = $$('.tag', r).map(function (t) { return t.textContent.trim(); });
        if (tags.indexOf('待仲裁') >= 0) pending++;
        else if (tags.indexOf('仲裁中') >= 0) active++;
      });
      if (stats[0]) stats[0].innerHTML = pending + '<small>件</small>';
      if (stats[1]) stats[1].innerHTML = active + '<small>件</small>';
      if (stats[2]) stats[2].innerHTML = (15 + Object.keys(state.rulings || {}).length) + '<small>件</small>';
      if (chips[0]) chips[0].textContent = '待仲裁 ' + pending;
      if (chips[1]) chips[1].textContent = '仲裁中 ' + active;
    }
    function applyChipFilter() {
      var on = chips.filter(function (ch) { return ch.classList.contains('chip--on'); })[0];
      var key = on ? on.textContent.trim().replace(/\s*\d+$/, '') : '';
      rows().forEach(function (r) {
        r.style.display = !key || r.textContent.indexOf(key) >= 0 ? '' : 'none';
      });
    }
    chips.forEach(function (ch) {
      ch.addEventListener('click', function () {
        if (ch.classList.contains('chip--on')) {
          ch.classList.remove('chip--on');
        } else {
          chips.forEach(function (x) { x.classList.remove('chip--on'); });
          ch.classList.add('chip--on');
        }
        applyChipFilter();
      });
    });
    tbody.addEventListener('click', function (e) {
      var a = e.target.closest('a');
      if (!a) return;
      var row = a.closest('tr');
      var id = rowId(row);
      var txt = a.textContent.trim();
      if (a.classList.contains('cell-title')) { e.preventDefault(); location.href = 'M10.html?case=' + id; return; }
      if (a.classList.contains('btn')) {
        e.preventDefault();
        if (txt.indexOf('接单') >= 0) {
          openModal({
            title: '确认接单 ' + id + '？',
            body: '<p>接单后你将成为本案<b>唯一仲裁员</b>，需在查明双方陈述后作出裁决。裁决提交后不可撤销、不可重裁。</p>',
            buttons: [
              { label: '取消', className: 'btn--ghost', onClick: closeModal },
              { label: '确认接单', className: 'btn--primary', onClick: function () {
                closeModal();
                state.accepted = state.accepted || {};
                state.accepted[id] = true;
                saveState();
                setRowActive(row, id);
                refreshStats();
                applyChipFilter();
                toast('已接单 ' + id + '，正在进入争议详情', 'success');
                setTimeout(function () { location.href = 'M10.html?case=' + id; }, 600);
              } }
            ]
          });
        } else {
          location.href = 'M10.html?case=' + id;
        }
      }
    });
    refreshStats();
    // 默认显示全部（去掉初始高亮，避免误以为隐藏了仲裁中）
    chips.forEach(function (ch) { ch.classList.remove('chip--on'); });
    applyChipFilter();
  }

  /* ============================== M12 个人设置 ============================== */
  function initM12() {
    var nick = $('#b12-nick');
    var bio = $('#b12-bio');
    var avatar = $('#b12-avatar');
    var chips = $$('.chips .chip');
    if (!nick) return;
    var defaults = { nick: '林小舟', bio: '前端开发者，喜欢把复杂的交互做得简单。', avatar: '', skills: ['Vue 3', 'TypeScript', 'UI 设计', '文档写作'] };
    var initial = state.profile || defaults;
    var previewName = $('aside .card .h2');
    var previewAvatar = $('aside .card .avatar--xl');
    var previewBio = $('aside .card .small.muted');
    var nickField = nick.closest('.field');
    var bioField = bio ? bio.closest('.field') : null;
    var nickCounter = nickField ? nickField.querySelector('.counter') : null;
    var bioCounter = bioField ? bioField.querySelector('.counter') : null;
    var skillOpt = chips.length ? chips[0].closest('.field').querySelector('.opt') : null;

    function syncPreview() {
      var n = nick.value.trim() || '林';
      if (previewName) previewName.textContent = n;
      if (previewAvatar) previewAvatar.textContent = n.charAt(0);
      if (previewBio && bio) previewBio.textContent = bio.value;
      if (nickCounter) nickCounter.textContent = nick.value.length + ' / 30';
      if (bioCounter && bio) bioCounter.textContent = bio.value.length + ' / 200';
      if (skillOpt) skillOpt.textContent = '已选 ' + $$('.chips .chip--on').length + ' / 10';
    }
    function loadValues(p) {
      nick.value = p.nick || '';
      if (bio) bio.value = p.bio || '';
      if (avatar) avatar.value = p.avatar || '';
      chips.forEach(function (c) { c.classList.toggle('chip--on', (p.skills || []).indexOf(c.textContent.trim()) >= 0); });
      syncPreview();
    }
    nick.addEventListener('input', syncPreview);
    if (bio) bio.addEventListener('input', syncPreview);
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        if (chip.classList.contains('chip--on')) chip.classList.remove('chip--on');
        else {
          if ($$('.chips .chip--on').length >= 10) { toast('技能标签最多选择 10 个', 'warn'); return; }
          chip.classList.add('chip--on');
        }
        syncPreview();
      });
    });
    var buttons = $$('.card__foot button');
    var resetBtn = buttons.filter(function (b) { return b.textContent.trim() === '重置'; })[0];
    var saveBtn = buttons.filter(function (b) { return b.textContent.trim() === '保存更改'; })[0];
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        loadValues(state.profile || initial);
        toast('已恢复为上次保存的内容', 'success');
      });
    }
    if (saveBtn) {
      saveBtn.addEventListener('click', function () {
        var n = nick.value.trim();
        var b = bio ? bio.value.trim() : '';
        if (n.length < 1 || n.length > 30) { toast('昵称需为 1–30 个字', 'error'); nick.focus(); return; }
        if (b.length > 200) { toast('简介最多 200 字', 'error'); bio.focus(); return; }
        var sk = $$('.chips .chip--on').map(function (c) { return c.textContent.trim(); });
        state.profile = { nick: n, bio: b, avatar: avatar ? avatar.value.trim() : '', skills: sk };
        saveState();
        syncPreview();
        applyUserUI();
        toast('个人设置已保存', 'success');
      });
    }
    loadValues(initial);
  }

  /* ============================== A1 管理概览 ============================== */
  function initA1() {
    var refresh = $('.page-head__actions a');
    if (refresh) refresh.addEventListener('click', function (e) { e.preventDefault(); toast('数据已刷新（演示）', 'success'); });
    $$('details button').forEach(function (b) {
      b.addEventListener('click', function () {
        var t = b.textContent.trim();
        b.disabled = true;
        b.classList.add('app-lock');
        toast('已触发：' + t + '（演示）', 'success');
        setTimeout(function () { b.disabled = false; b.classList.remove('app-lock'); }, 1500);
      });
    });
  }

  /* ============================== A2 分类管理 ============================== */
  function initA2() {
    var tbody = $('tbody');
    var addBtn = $('.page-head__actions a');
    var summary = $('.a-list-toolbar .small.ter');
    function refreshSummary() {
      var rows = $$('tbody tr');
      var enabled = rows.filter(function (r) { return r.textContent.indexOf('启用') >= 0 && r.querySelector('.tag--green'); }).length;
      if (summary) summary.textContent = '共 ' + rows.length + ' 个分类 · 启用 ' + enabled + ' 个 · 停用 ' + (rows.length - enabled) + ' 个';
    }
    if (addBtn) {
      addBtn.addEventListener('click', function (e) {
        e.preventDefault();
        var wrap = document.createElement('div');
        wrap.innerHTML = '<div class="field"><label class="label" for="app-cat-name">分类名称 <span class="req">*</span></label><input class="input" id="app-cat-name" type="text" placeholder="例如：数据分析"></div>' +
          '<div class="field"><label class="label" for="app-cat-sort">排序值 <span class="req">*</span></label><input class="input" id="app-cat-sort" type="number" value="100"><span class="hint">数值越小越靠前；不可与已有排序值重复。</span></div>';
        openModal({
          title: '新增分类',
          body: wrap,
          buttons: [
            { label: '取消', className: 'btn--ghost', onClick: closeModal },
            { label: '保存', className: 'btn--primary', onClick: function () {
              var name = wrap.querySelector('#app-cat-name').value.trim();
              var sort = wrap.querySelector('#app-cat-sort').value.trim() || '100';
              if (!name) { toast('请输入分类名称', 'error'); return; }
              if ($$('tbody tr td:nth-child(2)').some(function (td) { return td.textContent.trim() === name; })) { toast('分类名称已存在', 'error'); return; }
              var tr = document.createElement('tr');
              tr.innerHTML = '<td class="mono">' + esc(sort) + '</td><td><b class="strong">' + esc(name) + '</b></td><td><span class="tag tag--green">启用</span></td><td class="mono small">' + nowStamp() + '</td><td><div class="actions"><a class="link small" href="#">编辑</a><a class="link small" href="#">停用</a></div></td>';
              tbody.appendChild(tr);
              closeModal();
              refreshSummary();
              toast('分类「' + name + '」已新增', 'success');
            } }
          ]
        });
        setTimeout(function () { var i = $('#app-cat-name'); if (i) i.focus(); }, 30);
      });
    }
    tbody.addEventListener('click', function (e) {
      var a = e.target.closest('a');
      if (!a) return;
      e.preventDefault();
      var row = a.closest('tr');
      var txt = a.textContent.trim();
      var name = row.querySelector('td:nth-child(2)').textContent.trim();
      if (txt === '编辑') {
        var wrap = document.createElement('div');
        wrap.innerHTML = '<div class="field"><label class="label" for="app-cat-edit">分类名称 <span class="req">*</span></label><input class="input" id="app-cat-edit" type="text" value="' + esc(name) + '"></div>';
        openModal({
          title: '编辑分类',
          body: wrap,
          buttons: [
            { label: '取消', className: 'btn--ghost', onClick: closeModal },
            { label: '保存', className: 'btn--primary', onClick: function () {
              var v = wrap.querySelector('#app-cat-edit').value.trim();
              if (!v) { toast('请输入分类名称', 'error'); return; }
              row.querySelector('td:nth-child(2)').innerHTML = '<b class="strong">' + esc(v) + '</b>';
              closeModal();
              toast('分类已更新为「' + v + '」', 'success');
            } }
          ]
        });
      } else if (txt === '停用' || txt === '启用') {
        var statusCell = row.querySelector('td:nth-child(3)');
        if (txt === '停用') {
          statusCell.innerHTML = '<span class="tag tag--gray">停用</span>';
          a.textContent = '启用';
          toast('分类「' + name + '」已停用', 'success');
        } else {
          statusCell.innerHTML = '<span class="tag tag--green">启用</span>';
          a.textContent = '停用';
          toast('分类「' + name + '」已启用', 'success');
        }
        refreshSummary();
      }
    });
  }

  /* ============================== A3 用户管理 ============================== */
  function initA3() {
    var table = $('table.table');
    var tbody = $('tbody', table);
    var kw = $('.filters input[type="search"]');
    var roleSel = $('select[aria-label="角色"]');
    var statusSel = $('select[aria-label="状态"]');
    var queryBtn = $$('.filters button').filter(function (b) { return b.textContent.trim() === '查询'; })[0];
    var resetBtn = $$('.filters button').filter(function (b) { return b.textContent.trim() === '重置'; })[0];
    var totalLabel = $('.filters .small.ter');
    function apply() {
      var k = (kw.value || '').trim().toLowerCase();
      var role = roleSel.value;
      var status = statusSel.value;
      var shown = 0;
      $$('tbody tr', table).forEach(function (r) {
        var t = r.textContent.toLowerCase();
        var ok = true;
        if (k && t.indexOf(k) < 0) ok = false;
        if (role !== '全部角色') ok = ok && r.textContent.indexOf(role) >= 0;
        if (status !== '全部状态') ok = ok && r.textContent.indexOf(status) >= 0;
        r.style.display = ok ? '' : 'none';
        if (ok) shown++;
      });
      if (totalLabel) totalLabel.textContent = '共 128 位用户 · 当前显示 ' + shown;
    }
    if (queryBtn) queryBtn.addEventListener('click', function () { apply(); toast('已按条件筛选用户', 'success'); });
    if (kw) kw.addEventListener('input', apply);
    if (roleSel) roleSel.addEventListener('change', apply);
    if (statusSel) statusSel.addEventListener('change', apply);
    if (resetBtn) resetBtn.addEventListener('click', function () { kw.value = ''; roleSel.selectedIndex = 0; statusSel.selectedIndex = 0; apply(); toast('筛选条件已重置'); });

    tbody.addEventListener('click', function (e) {
      var a = e.target.closest('a');
      if (!a) return;
      e.preventDefault();
      var row = a.closest('tr');
      var txt = a.textContent.trim();
      var tds = row.querySelectorAll('td');
      var username = tds[1].textContent.trim();
      var statusCell = tds[5];
      var roleCell = tds[4];
      if (txt === '禁用') {
        confirmModal('禁用账号 ' + username + '？', '<p>禁用后该用户将无法登录，既有登录状态立即失效；可随时重新启用。</p>', '确认禁用', function () {
          statusCell.innerHTML = '<span class="tag tag--red">禁用</span>';
          a.textContent = '启用';
          a.style.color = '';
          toast('已禁用用户 ' + username, 'success');
        }, true);
      } else if (txt === '启用') {
        statusCell.innerHTML = '<span class="tag tag--green">正常</span>';
        a.textContent = '禁用';
        a.style.color = 'var(--danger-strong)';
        toast('已启用用户 ' + username, 'success');
      } else if (txt === '任命为仲裁员') {
        if (!roleCell.querySelector('.tag--teal')) {
          roleCell.insertAdjacentHTML('beforeend', '<span class="tag tag--teal" style="margin-left:4px">仲裁员</span>');
        }
        a.textContent = '撤销仲裁员';
        toast('已任命 ' + username + ' 为仲裁员（演示，实际需满足信誉等条件）', 'success');
      } else if (txt === '撤销仲裁员') {
        var tag = roleCell.querySelector('.tag--teal');
        if (tag) tag.remove();
        a.textContent = '任命为仲裁员';
        toast('已撤销 ' + username + ' 的仲裁员身份（演示）', 'success');
      }
    });
    $$('.pagination .pg-list a.pg').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var t = a.textContent.trim();
        if (/^\d+$/.test(t)) {
          $$('.pagination .pg-list .is-on').forEach(function (x) { x.classList.remove('is-on'); });
          a.classList.add('is-on');
          toast('已切换到第 ' + t + ' 页（演示数据不变）', 'success');
        } else toast('演示环境仅提供第 1 页数据', 'warn');
      });
    });
    apply();
  }

  /* ============================== 页面分发 ============================== */
  var inits = {
    N1: initN1, N2: initN2,
    L1: initL1, L2: initL2,
    M1: initM1, M2: initM2, M3: initM3,
    M4: function () { initBountyForm('m4', 'M4'); },
    M5: function () { initBountyForm('m5', 'M5'); },
    M6: initM6, M7: initM7, M8: initM8, M9: initM9, M10: initM10,
    M11: initM11, M12: initM12,
    A1: initA1, A2: initA2, A3: initA3
  };
  applyUserUI();
  try { if (inits[page]) inits[page](); } catch (err) { if (window.console) console.error(err); }

  // 保底：未接上的 href="#" 点击给出提示，不跳回页顶
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href="#"]');
    if (a && !e.defaultPrevented) {
      e.preventDefault();
      var p = a.closest('.proto-badge');
      if (!p) toast('演示环境：该入口未接入具体动作', 'warn');
    }
  });
})();
