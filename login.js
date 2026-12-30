/* login.js — الدخول بإيميل Google.
   دلوقتي: بنقرا الإيميل من التوكن في المتصفح ونطابقه على مستخدمين البرنامج.
   لما تتحدد طبقة التخزين: نفس التوكن بيتبعت للسيرفر وهو اللي بيأكد الهوية والدور. */
(function () {
  'use strict';

  function state(text, isErr) {
    var el = document.getElementById('state');
    if (!el) return;
    el.textContent = text || '';
    el.style.color = isErr ? 'var(--red)' : 'var(--muted)';
  }

  function decodeJwt(token) {
    try {
      var part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      var json = decodeURIComponent(atob(part).split('').map(function (c) {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
      }).join(''));
      return JSON.parse(json);
    } catch (e) { return null; }
  }

  function enter(email, name) {
    var users = Store.users();
    var u = users.filter(function (x) { return String(x.email).toLowerCase() === String(email).toLowerCase(); })[0];
    if (!u) {
      state('الإيميل ده مش مسجل في البرنامج. كلّم الأدمن يضيفك.', true);
      return;
    }
    Store.setSession({ email: u.email, name: u.name, token: Store._token || '', at: Date.now() });
    location.replace('app.html');
  }

  function renderButton() {
    var host = document.getElementById('gsi');
    if (!host) return;
    if (!window.google || !window.google.accounts || !window.google.accounts.id) {
      state('تسجيل الدخول من Google مش محمّل. تقدر تجرب من تحت.');
      demoButton();
      return;
    }
    google.accounts.id.initialize({
      client_id: CONFIG.GOOGLE_CLIENT_ID,
      callback: function (r) {
        var p = decodeJwt(r.credential);
        if (!p) return state('مش عارفين نقرا حسابك. جرّب تاني.', true);
        Store._token = r.credential;
        state('بنتأكد من حسابك…');
        enter(p.email, p.name);
      },
      auto_select: false,
      cancel_on_tap_outside: true
    });
    google.accounts.id.renderButton(host, {
      theme: 'filled_black', size: 'large', shape: 'pill', text: 'signin_with',
      logo_alignment: 'center', locale: 'ar', width: 300
    });
    demoButton();
  }

  function demoButton() {
    var host = document.getElementById('demo');
    if (!host || host.dataset.done) return;
    host.dataset.done = '1';
    var users = Store.users();
    host.innerHTML = '<div class="muted tiny" style="text-align:center;margin-bottom:8px">أو ادخل على النسخة التجريبية</div>' +
      '<div class="chips" style="justify-content:center">' + users.map(function (u) {
        return '<button class="chip ' + (u.role === 'ADMIN' ? 'on' : '') + '" data-e="' + u.email + '">' +
          u.name + ' · ' + (u.role === 'ADMIN' ? 'أدمن' : 'مساعد') + '</button>';
      }).join('') + '</div>';
    Array.prototype.forEach.call(host.querySelectorAll('[data-e]'), function (b) {
      b.onclick = function () {
        var u = users.filter(function (x) { return x.email === b.dataset.e; })[0];
        Store.setSession({ email: u.email, name: u.name, token: '', at: Date.now(), demo: true });
        location.replace('app.html');
      };
    });
  }

  function boot() {
    if (Store.currentUser()) { location.replace('app.html'); return; }
    var tries = 0;
    (function wait() {
      if (window.google && window.google.accounts && window.google.accounts.id) return renderButton();
      if (++tries > 40) { state('تعذّر تحميل دخول Google. جرّب تحديث الصفحة.'); return demoButton(); }
      setTimeout(wait, 150);
    })();
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
