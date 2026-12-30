/* login.js — دخول بإيميل وباسورد على قاعدة البيانات (سوبابيز).
   مفيش تسجيل حساب من هنا: الأدمن هو اللي بيعمل حساب كل مساعد من جوه البرنامج. */
(function () {
  'use strict';

  function state(text, isErr) {
    var el = document.getElementById('state');
    if (!el) return;
    el.textContent = text || '';
    el.style.color = isErr ? 'var(--red)' : 'var(--muted)';
  }

  function errText(code) {
    var c = String(code || '');
    if (/invalid login credentials/i.test(c)) return 'الإيميل أو الباسورد غلط.';
    if (/email not confirmed/i.test(c)) return 'الحساب لسه مش متأكد. كلّم الأدمن.';
    if (/no session|no_session/i.test(c)) return 'محتاج تدخل تاني.';
    if (/failed to fetch|network/i.test(c)) return 'النت مش واصل. جرّب تاني.';
    return 'مش عارفين ندخّلك دلوقتي. جرّب تاني.';
  }

  async function submit(e) {
    if (e) e.preventDefault();
    var email = (document.getElementById('email').value || '').trim();
    var pass = document.getElementById('password').value || '';
    if (!email || !pass) return state('اكتب الإيميل والباسورد.', true);
    var btn = document.getElementById('enter');
    btn.disabled = true;
    state('بندخلك…');
    try {
      await SB.signIn(email, pass);
      location.replace('app.html');
    } catch (err) {
      state(errText(err && (err.code || err.message)), true);
      btn.disabled = false;
    }
  }

  function boot() {
    if (!SB.isLive()) {
      state('الإعدادات لسه مش متوصلة بقاعدة البيانات. كلّم الأدمن.', true);
      var f = document.getElementById('loginform');
      if (f) f.classList.add('hide');
      return;
    }
    if (SB.session()) {
      // فيه جلسة محفوظة: بنتأكد منها قبل ما نعدي
      SB.select('staff', 'select=id&limit=1').then(function () { location.replace('app.html'); })
        .catch(function () { SB.signOut(); });
    }
    var form = document.getElementById('loginform');
    if (form) form.addEventListener('submit', submit);
    var em = document.getElementById('email');
    if (em) em.focus();
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
