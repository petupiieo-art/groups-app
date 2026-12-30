/* exams.js — شاشة الامتحانات: الامتحان بيتعمل لوحده (اسم، مجموعات، الدرجة من كام، التاريخ، تفاصيل)،
   وبعدها بتتسجل درجات الطلاب عليه. درجة الحصة بتفضل على الحصة نفسها. */
(function () {
  'use strict';
  var S = window.Screens = window.Screens || {};
  var I = UI.icon;

  S.exams = function () {
    var list = Store.exams ? Store.exams() : [];
    var out = '<div class="page-title">الامتحانات</div><div class="page-sub">امتحان شامل لأكتر من مجموعة، أو امتحان لمجموعة واحدة</div>';
    out += '<button class="btn primary" onclick="Screens.examNew()">' + I('plus') + ' امتحان جديد</button>';
    if (!list.length) {
      out += '<div class="card" style="margin-top:12px"><div class="empty">مفيش امتحانات لسه</div>' +
        '<div class="note">اضغط «امتحان جديد» واكتب الاسم والمجموعات والدرجة من كام والتاريخ.</div></div>';
      return out;
    }
    list.forEach(function (e) {
      out += '<div class="card" onclick="location.hash=\'#/exam/' + e.id + '\'" style="cursor:pointer">' +
        '<div class="card-head"><h3>' + UI.esc(e.title || 'امتحان') + '</h3>' +
        '<span class="badge ' + (e.kind === 'comprehensive' ? '' : 'teal') + '">' +
        (e.kind === 'comprehensive' ? 'شامل' : 'حصة') + '</span></div>' +
        '<div class="kv"><span class="muted">التاريخ</span><b>' + UI.niceDate(e.date) + '</b></div>' +
        '<div class="kv"><span class="muted">من</span><b>' + e.max + '</b></div>' +
        '<div class="kv"><span class="muted">المجموعات</span><b>' + ((e.groups || []).join('، ') || '—') + '</b></div>' +
        '<div class="kv"><span class="muted">اتسجل</span><b>' + (e.graded || 0) + ' طالب</b></div>' +
        (e.details ? '<div class="note">' + UI.esc(e.details) + '</div>' : '') + '</div>';
    });
    return out;
  };

  S.examNew = function () {
    var groups = Store.groups();
    UI.sheet('<h3>امتحان جديد</h3>' +
      '<label class="field"><span>اسم الامتحان</span><input class="input" id="ex_title" placeholder="الامتحان الشامل — يناير"></label>' +
      '<label class="field"><span>الدرجة من كام</span><input class="input" id="ex_max" inputmode="numeric" value="100"></label>' +
      '<label class="field"><span>التاريخ</span><input class="input" type="date" id="ex_date" value="' + UI.todayISO() + '"></label>' +
      '<label class="field"><span>تفاصيل (اختياري)</span><input class="input" id="ex_details" placeholder="مثال: من أول الوحدة 3 لآخر الوحدة 5"></label>' +
      '<div class="muted small" style="margin:8px 0 6px">المجموعات اللي هتمتحن</div>' +
      '<div class="chips" id="ex_groups">' + groups.map(function (g) {
        return '<button class="chip sm" data-g="' + UI.esc(g.name) + '" onclick="this.classList.toggle(\'ok\')">' + UI.esc(g.name) + '</button>';
      }).join('') + '</div>' +
      '<div style="margin-top:14px"><button class="btn primary" onclick="Screens.saveExam()">حفظ الامتحان</button></div>');
  };

  S.saveExam = function () {
    var title = (document.getElementById('ex_title').value || '').trim();
    var max = Number(document.getElementById('ex_max').value || 0);
    var date = document.getElementById('ex_date').value;
    var details = (document.getElementById('ex_details').value || '').trim();
    var groups = Array.prototype.map.call(document.querySelectorAll('#ex_groups .ok'), function (x) { return x.dataset.g; });
    if (!title) return UI.toast('اكتب اسم الامتحان');
    if (!max) return UI.toast('اكتب الدرجة من كام');
    if (!groups.length) return UI.toast('اختار مجموعة على الأقل');
    UI.toast('بنحفظ…');
    Store.saveExam({ title: title, max: max, date: date, details: details, groups: groups }).then(function () {
      UI.closeSheet(); UI.toast('اتحفظ الامتحان'); App.render();
    }).catch(function (e) { UI.toast('مش عارفين نحفظ: ' + (e && e.message ? e.message : '')); });
  };

  S.exam = function (params) {
    var e = (Store.exams() || []).filter(function (x) { return String(x.id) === String(params.id); })[0];
    if (!e) return '<div class="empty">مفيش امتحان بالرقم ده</div>';
    var rows = Store.examRoster(e.id);
    var out = '<a class="back" href="#/exams">' + I('back') + ' الامتحانات</a>' +
      '<div class="page-title">' + UI.esc(e.title || 'امتحان') + '</div>' +
      '<div class="page-sub">' + UI.niceDate(e.date) + ' · من ' + e.max + ' · ' + ((e.groups || []).join('، ') || '—') + '</div>';
    if (e.details) out += '<div class="note" style="margin-bottom:12px">' + UI.esc(e.details) + '</div>';
    out += '<div class="card"><div class="card-head"><h3>الدرجات</h3><span class="badge teal">' +
      rows.filter(function (r) { return r.score !== null && r.score !== undefined && r.score !== ''; }).length + '/' + rows.length + '</span></div>';
    if (!rows.length) out += '<div class="empty">مفيش طلاب في المجموعات دي</div>';
    rows.forEach(function (r) {
      out += '<div class="row"><div class="grow"><div class="t1">' + UI.esc(r.name) + '</div><div class="t2">' + UI.esc(r.group) + ' · كود ' + r.code + '</div></div>' +
        '<div class="end" style="display:flex;gap:6px;align-items:center">' +
        '<input class="input" style="width:74px;padding:7px 8px;text-align:center" inputmode="numeric" value="' +
        (r.score === null || r.score === undefined ? '' : r.score) + '" data-exam="' + UI.esc(e.id) + '" data-code="' + UI.esc(r.code) + '" onchange="Screens.setExamScore(this.dataset.exam, this.dataset.code, this.value)">' +
        '<span class="dim small">/ ' + e.max + '</span></div></div>';
    });
    out += '<div class="note">الدرجة بتتحفظ أول ما تكتبها وتخرج من الخانة. الفاضي معناه لسه ما اتسجلش.</div></div>';
    return out;
  };


  S.setExamScore = function (examId, code, value) {
    if (!examId || !code) return UI.toast('مش عارفين نسجّل الدرجة — حدّث الصفحة وجرّب تاني');
    Store.saveExamGrade(examId, code, value === '' ? null : Number(value)).then(function (ok) {
      if (ok) UI.toast('اتحفظت');
      else UI.toast('الدرجة ما اتحفظتش — جرّب تاني');
    }).catch(function (err) { UI.toast('مش عارفين نحفظ: ' + (err && err.message ? err.message : '')); });
  };
})();
