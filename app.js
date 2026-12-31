/* app.js — الراوتر والهيكل */
(function () {
  'use strict';
  var S = window.Screens;
  var I = UI.icon;

  var ROUTES = [
    { re: /^\/home$/, fn: 'home', part: null, tab: 'home', title: 'الرئيسية' },
    { re: /^\/students$/, fn: 'students', part: 'students', tab: 'students', title: 'الطلاب' },
    { re: /^\/student\/(.+)$/, fn: 'student', part: 'students', title: 'كرت الطالب' },
    { re: /^\/edit\/(.+)$/, fn: 'studentEdit', part: 'students', title: 'تعديل الطالب' },
    { re: /^\/grades\/(.+)$/, fn: 'grades', part: 'grades', title: 'الدرجات' },
    { re: /^\/qr\/(.+)$/, fn: 'qr', part: 'students', title: 'كود الطالب' },
    { re: /^\/scan$/, fn: 'scan', part: 'students', title: 'مسح الكود' },
    { re: /^\/attendance$/, fn: 'attendance', part: 'attendance', tab: 'attendance', title: 'تسجيل الحضور' },
    { re: /^\/attlog$/, fn: 'attLog', part: 'attendance', title: 'سجل الحضور' },
    { re: /^\/absences$/, fn: 'absences', part: 'absences', title: 'الغياب والتعويضات' },
    { re: /^\/online$/, fn: 'online', part: 'absences', title: 'تعويضات أونلاين' },
    { re: /^\/session$/, fn: 'session', part: 'attendance', title: 'حصة' },
    { re: /^\/record\/(.+)$/, fn: 'record', part: 'students', title: 'سجل الطالب' },
    { re: /^\/missing$/, fn: 'missing', part: 'grades', title: 'حصص ناقصة' },
    { re: /^\/exams$/, fn: 'exams', part: 'grades', title: 'الامتحانات' },
    { re: /^\/cards$/, fn: 'cards', part: 'students', title: 'طباعة الكروت' },
    { re: /^\/exam\/(.+)$/, fn: 'exam', part: 'grades', title: 'امتحان' },
    { re: /^\/payments$/, fn: 'payments', part: 'payments', tab: 'money', title: 'المدفوعات' },
    { re: /^\/payfollow$/, fn: 'payfollow', part: 'payfollow', title: 'متابعة الدفع' },
    { re: /^\/messages$/, fn: 'messages', part: 'messages', title: 'الرسائل' },
    { re: /^\/messages\/(.+)$/, fn: 'messages', part: 'messages', title: 'الرسائل' },
    { re: /^\/contact$/, fn: 'contact', part: 'contact', title: 'متابعة التواصل' },
    { re: /^\/groups$/, fn: 'groups', part: 'students', title: 'المجموعات' },
    { re: /^\/reports$/, fn: 'reports', admin: true, title: 'التقارير' },
    { re: /^\/audit$/, fn: 'audit', admin: true, title: 'السجل' },
    { re: /^\/perms$/, fn: 'perms', admin: true, title: 'الصلاحيات' },
    { re: /^\/requests$/, fn: 'requests', admin: true, title: 'الطلبات' },
    { re: /^\/settings$/, fn: 'settings', part: null, title: 'الإعدادات' },
    { re: /^\/more$/, fn: 'more', part: null, tab: 'more', title: 'المزيد' }
  ];

  var TABS = [
    { key: 'home', href: '#/home', icon: 'home', label: 'الرئيسية', part: null },
    { key: 'students', href: '#/students', icon: 'users', label: 'الطلاب', part: 'students' },
    { key: 'attendance', href: '#/attendance', icon: 'check', label: 'الحضور', part: 'attendance' },
    { key: 'money', href: '#/payments', icon: 'wallet', label: 'الفلوس', part: 'payments' },
    { key: 'more', href: '#/more', icon: 'more', label: 'المزيد', part: null }
  ];

  function parse() {
    var raw = (location.hash || '#/home').replace(/^#/, '');
    var q = {};
    var path = raw;
    var qi = raw.indexOf('?');
    if (qi !== -1) {
      path = raw.slice(0, qi);
      raw.slice(qi + 1).split('&').forEach(function (kv) {
        if (!kv) return;
        var p = kv.split('=');
        q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || '');
      });
    }
    return { path: path, q: q };
  }

  function match(path) {
    for (var i = 0; i < ROUTES.length; i++) {
      var m = path.match(ROUTES[i].re);
      if (m) return { route: ROUTES[i], params: m.slice(1) };
    }
    return null;
  }

  function allowed(route, u) {
    if (route.admin) return Store.isAdmin(u);
    if (!route.part) return true;
    return Store.can(u, route.part);
  }

  function tabbar(active, u) {
    var items = TABS.filter(function (t) { return !t.part || Store.can(u, t.part); });
    if (!items.length) return '';
    return '<div class="tabbar"><div class="in">' + items.map(function (t) {
      return '<a class="tab ' + (t.key === active ? 'on' : '') + '" href="' + t.href + '">' + I(t.icon) + '<span>' + t.label + '</span></a>';
    }).join('') + '</div></div>';
  }

  var App = {
    render: function () {
      var u = Store.currentUser();
      if (!u) { location.replace('index.html'); return; }
      try { UI.closeSheet(); } catch (e) {}
      var p = parse();
      var m = match(p.path) || match('/home');
      var route = m.route;
      var view = document.getElementById('view');
      var params = {};

      if (!allowed(route, u)) {
        view.innerHTML = '<div class="top"><div><div class="hi">' + (Store.isAdmin(u) ? 'أدمن' : 'مساعد') + '</div>' +
          '<div class="name">' + u.name + '</div></div><a class="avatar" href="#/settings">' + UI.initials(u.name) + '</a></div>' +
          '<div class="card"><div class="card-head"><h3>الشاشة دي مش متاحة لحسابك</h3></div>' +
          '<div class="muted small">كلّم الأدمن لو محتاجها.</div></div>' +
          '<a class="btn ghost" href="#/home">رجوع للرئيسية</a>';
      } else {
        if (route.fn === 'student') params.code = m.params[0];
        if (route.fn === 'studentEdit') params.code = m.params[0];
        if (route.fn === 'grades' || route.fn === 'qr') params.code = m.params[0];
        if (route.fn === 'exam') params.id = m.params[0];
        if (route.fn === 'students') { params.q = p.q.q || ''; params.group = p.q.group || ''; }
        if (route.fn === 'attendance') { params.group = p.q.group || ''; params.date = p.q.date || ''; }
        if (route.fn === 'session') { params.group = p.q.group || ''; params.date = p.q.date || ''; }
        if (route.fn === 'record') params.code = m.params[0];
        if (route.fn === 'payments') params.code = p.q.code || '';
        if (route.fn === 'cards') params.group = p.q.group || '';
        if (route.fn === 'messages') params.code = (m.params && m.params[0]) || p.q.code || '';
        try {
          view.innerHTML = S[route.fn](params);
        } catch (err) {
          view.innerHTML = '<div class="card"><div class="card-head"><h3>حصلت مشكلة في الشاشة</h3></div>' +
            '<div class="muted small">' + (err && err.message ? err.message : '') + '</div></div>';
          console.error(err);
        }
      }

      var bar = document.getElementById('bar');
      bar.innerHTML = tabbar(route.tab, u);
      document.title = route.title + ' — ' + CONFIG.APP_NAME;
      window.scrollTo(0, 0);
      App.after(route, u);
    },

    after: function (route, u) {
      // الـQR
      var box = document.getElementById('qrbox');
      if (box && window.qrcode) {
        var code = (route.fn === 'qr' && (location.hash.split('/')[2] || '')) || '';
        try {
          var qr = qrcode(0, 'M');
          qr.addData('STUDENT:' + code);
          qr.make();
          box.innerHTML = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
          var svg = box.querySelector('svg');
          if (svg) { svg.style.width = '100%'; svg.style.height = 'auto'; svg.removeAttribute('height'); }
        } catch (e) { box.innerHTML = '<div class="empty">الكود مش جاهز</div>'; }
      }
      // البحث
      var q = document.getElementById('q');
      if (q) {
        var t = null;
        q.addEventListener('input', function () {
          clearTimeout(t);
          t = setTimeout(function () {
            var group = (location.hash.match(/group=([^&]+)/) || [])[1] || '';
            App._refocus = true;
            location.hash = '#/students?q=' + encodeURIComponent(q.value) + (group ? '&group=' + group : '');
          }, 350);
        });
        if (App._refocus) {
          App._refocus = false;
          try { q.focus(); var n = q.value.length; q.setSelectionRange(n, n); } catch (e) {}
        }
      }
      if (route.fn !== 'scan') { try { Screens.scanStop(); } catch (e) {} }
    },

    logout: function () {
      Store.clearSession();
      location.replace('index.html');
    },

    boot: function () {
      var live = window.SB && SB.isLive();
      if (!live) {
        if (!Store.currentUser()) { location.replace('index.html'); return; }
        var host0 = document.getElementById('mode');
        if (host0) host0.innerHTML = '<div class="banner"><b>نسخة تجريبية.</b> البيانات تجريبية في المتصفح — قاعدة البيانات مش موصولة.</div>';
        App.render();
        return;
      }
      if (!SB.session()) { location.replace('index.html'); return; }
      var view = document.getElementById('view');
      if (view) view.innerHTML = '<div class="empty">بيجيب البيانات…</div>';
      Store.load().then(function () {
        if (!Store.currentUser()) {
          // حساب مسجل في الدخول بس مش مضاف في البرنامج
          view.innerHTML = '<div class="card"><div class="card-head"><h3>الحساب ده مش مضاف في البرنامج</h3></div>' +
            '<div class="muted small">كلّم الأدمن يضيفك من «الموظفين والصلاحيات».</div></div>' +
            '<button class="btn ghost" onclick="App.logout()">خروج</button>';
          return;
        }
        App.render();
      }).catch(function (err) {
        view.innerHTML = '<div class="card"><div class="card-head"><h3>مش قادرين نجيب البيانات</h3></div>' +
          '<div class="muted small">' + (err && err.message ? err.message : '') + '</div></div>' +
          '<button class="btn ghost" onclick="App.logout()">خروج</button>';
      });
    }
  };

  window.App = App;
  window.addEventListener('hashchange', function () { App.render(); });
  document.addEventListener('DOMContentLoaded', function () { App.boot(); });
})();
