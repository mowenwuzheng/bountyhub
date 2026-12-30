/* BountyHub 原型外壳：按 body[data-variant] + body[data-page] 注入顶栏 / 侧栏，
   并追加右下角「原型浮条」用于返回总览、切换到另一版式。纯静态、无依赖，可直接 file:// 打开。 */
(function () {
  var body = document.body;
  var variant = body.getAttribute('data-variant') || 'a';
  var shell = body.getAttribute('data-shell') || variant;
  var mode = body.getAttribute('data-mode') || '';
  var page = (body.getAttribute('data-page') || '').toUpperCase();

  var PAGES = {
    N1: { layout: 'public', nav: 'hall', title: '悬赏大厅', crumb: '悬赏大厅' },
    N2: { layout: 'public', nav: 'hall', title: '悬赏详情', crumb: '悬赏大厅 / 悬赏详情' },
    N3: { layout: 'public', nav: 'hall', title: '个人主页', crumb: '悬赏大厅 / 个人主页' },
    N4: { layout: 'public', nav: 'board', title: '信誉排行榜', crumb: '排行榜' },
    L1: { layout: 'plain', title: '登录' },
    L2: { layout: 'plain', title: '注册' },
    M1: { layout: 'member', nav: 'pub', title: '我发布的', crumb: '工作台 / 我发布的' },
    M2: { layout: 'member', nav: 'app', title: '我申请的', crumb: '工作台 / 我申请的' },
    M3: { layout: 'member', nav: 'asg', title: '我承接的', crumb: '工作台 / 我承接的' },
    M4: { layout: 'member', nav: 'pub', title: '创建悬赏草稿', crumb: '工作台 / 发布悬赏' },
    M5: { layout: 'member', nav: 'pub', title: '编辑悬赏草稿', crumb: '工作台 / 编辑草稿' },
    M6: { layout: 'member', nav: 'asg', title: '交付工作区', crumb: '悬赏 / 交付工作区' },
    M7: { layout: 'member', nav: 'wallet', title: '钱包与流水', crumb: '我的 / 钱包' },
    M8: { layout: 'member', nav: 'notice', title: '通知中心', crumb: '我的 / 通知中心' },
    M9: { layout: 'member', nav: 'disputes', title: '我的争议', crumb: '我的 / 我的争议' },
    M10: { layout: 'member', nav: 'disputes', title: '争议详情', crumb: '我的 / 争议详情' },
    M11: { layout: 'member', nav: 'queue', title: '仲裁队列', crumb: '仲裁 / 仲裁队列' },
    M12: { layout: 'member', nav: 'settings', title: '个人设置', crumb: '我的 / 个人设置' },
    A1: { layout: 'admin', nav: 'a1', title: '管理概览', crumb: '管理后台 / 概览' },
    A2: { layout: 'admin', nav: 'a2', title: '分类管理', crumb: '管理后台 / 分类管理' },
    A3: { layout: 'admin', nav: 'a3', title: '用户管理', crumb: '管理后台 / 用户管理' },
    E1: { layout: 'plain', title: '403 无权限' },
    E2: { layout: 'plain', title: '404 未找到' }
  };

  var USERS = {
    linxz: { name: '林小舟', initial: '林', role: '成员', rep: 86, username: 'linxz' },
    zhouya: { name: '周予安', initial: '周', role: '仲裁员', rep: 142, username: 'zhouya' },
    admin: { name: 'admin', initial: 'A', role: '管理员', rep: 0, username: 'admin' }
  };

  var meta = PAGES[page] || { layout: 'plain', title: page, crumb: page };
  var layout = meta.layout;
  var userId = body.getAttribute('data-user') || (layout === 'admin' ? 'admin' : 'linxz');
  var user = USERS[userId] || USERS.linxz;
  var noticeCount = body.getAttribute('data-notice') || '3';

  var ICON = {
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>'
  };

  function brand(href) {
    return '<a class="brand' + (variant === 'b' ? ' brand--b' : '') + '" href="' + (href || 'N1.html') + '">' +
      '<span class="brand-mark">B</span><span>BountyHub</span></a>';
  }

  function publicHeader() {
    var activeHall = meta.nav === 'hall' ? ' is-active' : '';
    var activeBoard = meta.nav === 'board' ? ' is-active' : '';
    var nav = '<nav class="' + (variant === 'a' ? 'a-nav' : 'b-nav') + '">' +
      '<a class="' + activeHall + '" href="N1.html">悬赏大厅</a>' +
      '<a class="' + activeBoard + '" href="N4.html">排行榜</a>' +
      '</nav>';
    var right = '<div class="nav-right">' +
      '<a class="btn btn--ghost btn--sm" href="L1.html">登录</a>' +
      '<a class="btn btn--primary btn--sm" href="L2.html">注册</a>' +
      '</div>';
    if (variant === 'a') {
      return '<header class="a-topnav"><div class="a-topnav__in">' + brand() + nav + right + '</div></header>';
    }
    return '<header class="b-top"><div class="b-top__in">' + brand() + nav + right + '</div></header>';
  }

  function memberMenu() {
    var isArbiter = user.role === '仲裁员' || user.role === '管理员';
    var groups = [
      { label: '工作台', items: [
        ['pub', '我发布的', 'M1.html', ''],
        ['app', '我申请的', 'M2.html', ''],
        ['asg', '我承接的', 'M3.html', '']
      ] },
      { label: '我的', items: [
        ['wallet', '钱包与流水', 'M7.html', ''],
        ['notice', '通知中心', 'M8.html', '<span class="count">' + noticeCount + '</span>'],
        ['disputes', '我的争议', 'M9.html', ''],
        ['settings', '个人设置', 'M12.html', '']
      ] }
    ];
    if (isArbiter) groups.push({ label: '仲裁', items: [['queue', '仲裁队列', 'M11.html', '']] });
    return groups.map(function (g) {
      return '<div class="side-label">' + g.label + '</div>' + g.items.map(function (it) {
        return '<a class="side-link' + (meta.nav === it[0] ? ' is-active' : '') + '" href="' + it[2] + '"><span>' + it[1] + '</span>' + it[3] + '</a>';
      }).join('');
    }).join('');
  }

  function memberFoot() {
    return '<div class="side-foot"><span class="avatar">' + user.initial + '</span>' +
      '<span class="who"><b>' + user.name + '</b><span>' + user.role + (user.role === '成员' ? ' · 信誉 ' + user.rep : '') + '</span></span></div>';
  }

  function adminMenu() {
    return '<div class="side-label">管理后台</div>' +
      '<a class="side-link' + (meta.nav === 'a1' ? ' is-active' : '') + '" href="A1.html"><span>管理概览</span></a>' +
      '<a class="side-link' + (meta.nav === 'a2' ? ' is-active' : '') + '" href="A2.html"><span>分类管理</span></a>' +
      '<a class="side-link' + (meta.nav === 'a3' ? ' is-active' : '') + '" href="A3.html"><span>用户管理</span></a>' +
      '<div class="side-label">快捷入口</div>' +
      '<a class="side-link" href="N1.html"><span>返回前台</span></a>' +
      '<div class="side-foot"><span class="avatar">A</span><span class="who"><b>admin</b><span>管理员</span></span></div>';
  }

  function bell() {
    return '<a class="icon-btn" href="M8.html" aria-label="通知中心">' + ICON.bell +
      '<span class="dot-badge">' + noticeCount + '</span></a>';
  }

  function buildShellA() {
    if (layout === 'public') {
      body.insertAdjacentHTML('afterbegin', publicHeader());
      return;
    }
    if (layout === 'member') {
      var main = document.querySelector('main.page');
      var frame = document.createElement('div');
      frame.className = 'a-frame';
      frame.innerHTML = '<aside class="a-side">' +
        '<a class="side-brand" href="N1.html"><span class="brand-mark">B</span><span>BountyHub</span></a>' +
        memberMenu() + memberFoot() + '</aside>' +
        '<div class="a-main"><header class="a-topbar"><div class="a-topbar__in">' +
        '<div class="crumb">' + meta.crumb + '</div>' +
        '<nav class="a-top-links" aria-label="快捷导航"><a href="N1.html">悬赏大厅</a><a href="N4.html">排行榜</a></nav>' +
        '<div class="nav-right"><a class="btn btn--primary btn--sm" href="M4.html">' + ICON.plus + '发布悬赏</a>' + bell() +
        '<span class="user-chip"><span class="avatar">' + user.initial + '</span><span class="name hide-sm">' + user.name + '</span></span>' +
        '</div></div></header></div>';
      body.insertBefore(frame, main);
      frame.querySelector('.a-main').appendChild(main);
      return;
    }
    if (layout === 'admin') {
      var mainA = document.querySelector('main.page');
      var frameA = document.createElement('div');
      frameA.className = 'a-frame a-frame--admin';
      frameA.innerHTML = '<aside class="a-side">' +
        '<a class="side-brand" href="N1.html"><span class="brand-mark">B</span><span>BountyHub</span><span class="admin-badge">管理</span></a>' +
        adminMenu() + '</aside>' +
        '<div class="a-main"><header class="a-topbar"><div class="a-topbar__in">' +
        '<div class="crumb">' + meta.crumb + '</div>' +
        '<div class="nav-right"><a class="btn btn--secondary btn--sm" href="N1.html">返回前台</a>' +
        '<span class="user-chip"><span class="avatar avatar--dark">A</span><span class="name hide-sm">admin</span></span></div>' +
        '</div></header></div>';
      body.insertBefore(frameA, mainA);
      frameA.querySelector('.a-main').appendChild(mainA);
    }
  }

  function buildShellB() {
    if (layout === 'public') {
      body.insertAdjacentHTML('afterbegin', publicHeader());
      return;
    }
    if (layout === 'member') {
      var main = document.querySelector('main.page');
      var isArbiter = user.role === '仲裁员' || user.role === '管理员';
      var sub = [
        ['pub', '工作台', 'M1.html'], ['wallet', '钱包', 'M7.html'], ['notice', '通知', 'M8.html'],
        ['disputes', '我的争议', 'M9.html']
      ];
      if (isArbiter) sub.push(['queue', '仲裁队列', 'M11.html']);
      sub.push(['settings', '设置', 'M12.html']);
      var subnav = '<div class="b-subnav"><div class="b-subnav__in">' + sub.map(function (it) {
        return '<a class="' + (meta.nav === it[0] ? 'is-active' : '') + '" href="' + it[2] + '">' + it[1] +
          (it[0] === 'notice' ? '<span class="count">' + noticeCount + '</span>' : '') + '</a>';
      }).join('') + '</div></div>';
      var header = '<header class="b-top"><div class="b-top__in">' + brand() +
        '<nav class="b-nav">' +
        '<a class="' + (meta.nav === 'pub' ? 'is-active' : '') + '" href="M1.html">工作台</a>' +
        '<a href="N1.html">悬赏大厅</a><a href="N4.html">排行榜</a>' +
        '</nav><div class="nav-right">' +
        '<a class="btn btn--primary btn--sm" href="M4.html">' + ICON.plus + '发布悬赏</a>' + bell() +
        '<span class="avatar avatar--ring">' + user.initial + '</span></div></div></header>';
      main.insertAdjacentHTML('beforebegin', header + subnav);
      return;
    }
    if (layout === 'admin') {
      var mainA = document.querySelector('main.page');
      var frame = document.createElement('div');
      frame.className = 'b-rail-frame';
      frame.innerHTML = '<aside class="b-rail">' +
        '<a class="brand" href="N1.html" aria-label="BountyHub"><span class="brand-mark">B</span></a>' +
        '<a class="b-rail__item' + (meta.nav === 'a1' ? ' is-active' : '') + '" href="A1.html" title="管理概览">概</a>' +
        '<a class="b-rail__item' + (meta.nav === 'a2' ? ' is-active' : '') + '" href="A2.html" title="分类管理">类</a>' +
        '<a class="b-rail__item' + (meta.nav === 'a3' ? ' is-active' : '') + '" href="A3.html" title="用户管理">用</a>' +
        '<span class="b-rail__spacer"></span>' +
        '<a class="b-rail__back" href="N1.html" title="返回前台">返回前台</a>' +
        '</aside><div class="b-admin-main"><div class="b-admin-bar"><div class="crumb">' + meta.crumb + '</div>' +
        '<div class="nav-right"><a class="btn btn--secondary btn--sm" href="N1.html">返回前台</a>' +
        '<span class="user-chip"><span class="avatar avatar--dark">A</span><span class="name">admin</span></span></div>' +
        '</div></div>';
      body.insertBefore(frame, mainA);
      frame.querySelector('.b-admin-main').appendChild(mainA);
    }
  }

  function addProtoBadge() {
    var badge = document.createElement('div');
    badge.className = 'proto-badge';
    if (mode === 'final') {
      badge.innerHTML = '<b>终选版</b><span>·</span><span>' + page + ' ' + meta.title + '</span>' +
        '<span>·</span><a href="../index.html">总览</a><span>·</span><a href="#" data-app-reset>重置演示</a>';
      body.appendChild(badge);
      return;
    }
    var other = variant === 'a' ? 'b' : 'a';
    var label = variant === 'a' ? 'A 版 · 墨蓝工作台' : 'B 版 · 清岚卡片流';
    var otherLabel = variant === 'a' ? '看 B 版' : '看 A 版';
    var link = variant === 'a' ? '../v2/' + page + '.html' : '../v1/' + page + '.html';
    badge.innerHTML = '<b>' + label + '</b><span>·</span><span>' + page + ' ' + meta.title + '</span>' +
      '<span>·</span><a href="' + link + '">' + otherLabel + ' →</a>' +
      '<a href="../index.html">总览</a>';
    body.appendChild(badge);
  }

  if (shell === 'b') buildShellB(); else buildShellA();
  addProtoBadge();
})();
