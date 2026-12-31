/* screens-b.js — الحضور، الغياب، الفلوس، الرسائل، التقارير، السجل، الصلاحيات */
(function () {
  'use strict';
  var S = window.Screens = window.Screens || {};
  var I = UI.icon;

  /* ---------- تسجيل الحضور ---------- */
  S.attendance = function (params) {
    var groups = Store.groups();
    if (!groups.length) return '<div class="empty">مفيش مجموعات مفتوحة لحسابك</div>';
    var todayName = UI.dayName(UI.todayISO());
    var todaysGroup = groups.filter(function (g) { return g.day === todayName; })[0];
    var group = params.group || (todaysGroup ? todaysGroup.name : (Store._attGroup || groups[0].name));
    Store._attGroup = group;
    var date = params.date || Store._attDate || UI.todayISO();
    Store._attDate = date;
    var key = group + '|' + date;
    var rows;
    if (Store._attKey === key && Store._attRows) rows = Store._attRows;
    else { rows = Store.attendanceDay(group, date); Store._attKey = key; Store._attRows = rows; }
    var counts = { 'حاضر': 0, 'غائب': 0, 'معتذر': 0, '': 0 };
    rows.forEach(function (r) { counts[r.status || '']++; });

    var out = '<div class="page-title">تسجيل الحضور</div><div class="page-sub">اختار المجموعة والتاريخ وبعدها سجّل كل طالب</div>';
    out += '<div class="card tight"><div class="card-head" style="margin-bottom:8px">' +
      '<select class="input" style="max-width:60%" onchange="Screens.attChange(this.value,\'' + date + '\')">' +
      groups.map(function (g) { return '<option ' + (g.name === group ? 'selected' : '') + '>' + UI.esc(g.name) + '</option>'; }).join('') +
      '</select>' +
      '<input class="input" type="date" style="max-width:38%" value="' + date + '" onchange="Screens.attChange(\'' + group + '\',this.value)"></div>' +
      '<div class="muted small">' + UI.dayName(date) + ' ' + UI.fullDate(date) + ' · ' + rows.length + ' طالب</div></div>';

    out += '<div class="stats">' +
      '<div class="stat"><div class="k">حاضر</div><div class="v num teal">' + counts['حاضر'] + '</div></div>' +
      '<div class="stat"><div class="k">غايب</div><div class="v num" style="color:var(--red)">' + counts['غائب'] + '</div></div>' +
      '<div class="stat"><div class="k">معتذر</div><div class="v num honey">' + counts['معتذر'] + '</div></div></div>';

    out += '<div class="list">';
    rows.forEach(function (r, i) {
      out += '<div class="li" style="cursor:default"><div class="code num">' + r.code + '</div>' +
        '<div class="nm"><b>' + UI.esc(r.name) + '</b>' + (r.makeupId ? ' <span class="chip warn sm">تعويض</span>' : '') + '</div>' +
        '<div class="chips">' +
        ['حاضر', 'غائب', 'معتذر'].map(function (st) {
          var cls = r.status === st ? (st === 'حاضر' ? 'ok' : st === 'غائب' ? 'no' : 'warn') : '';
          return '<button class="chip ' + cls + ' sm" onclick="Screens.setStatus(' + i + ',\'' + st + '\')">' + st + '</button>';
        }).join('') +
        (Store.isAdmin(Store.currentUser()) ? '<button class="chip no sm" data-name="' + UI.esc(r.name) + '" onclick="Screens.delAtt(\'' + r.id + '\', this.dataset.name)">مسح</button>' :
          (Store.can(Store.currentUser(), 'attendance') && r.id ? '<button class="chip sm" data-name="' + UI.esc(r.name) + '" onclick="Screens.delAtt(\'' + r.id + '\', this.dataset.name)">طلب مسح</button>' : '')) + '</div></div>';
    });
    out += '</div>';
    out += '<div class="note">أي غياب بيتسجل لوحده في «الغياب والتعويضات»، ولو الطالب وصل 3 غياب من غير تعويض بيطلع «متابعة عاجلة».</div>';
    out += '<div style="margin-top:12px"><button class="btn primary" onclick="Screens.saveAtt(\'' + group + '\',\'' + date + '\')">حفظ حضور ' + group + '</button></div>';
    return out;
  };

  S.delPay = function (id, name) {
    if (!Store.isAdmin(Store.currentUser()) && Store.createRequest) {
      return UI.confirmSheet('طلب مسح دفعة؟', 'هيبعت طلب للأدمن يمسح دفعة ' + UI.esc(name) + '.', function () {
        Store.createRequest('cancel', 'payments', id, { label: 'مسح دفعة ' + name }, '')
          .then(function () { UI.toast('اتبعث الطلب للأدمن'); })
          .catch(function (e) { UI.toast('مش عارفين: ' + (e && e.message ? e.message : '')); });
      });
    }
    UI.confirmSheet('مسح الدفعة؟', 'هتتشال دفعة ' + UI.esc(name) + ' من السجل والحساب يرجع زي ما كان.', function () {
      Store.deletePayment(id).then(function () { UI.toast('اتمسحت الدفعة'); })
        .catch(function (e) { UI.toast('مش عارفين نمسح: ' + (e && e.message ? e.message : '')); });
    });
  };

  S.delAtt = function (id, name) {
    if (!Store.isAdmin(Store.currentUser()) && Store.createRequest) {
      return UI.confirmSheet('طلب مسح حضور؟', 'هيبعت طلب للأدمن يمسح حضور ' + UI.esc(name) + ' للحصة دي.', function () {
        Store.createRequest('cancel', 'attendance', id, { label: 'مسح حضور ' + name }, '')
          .then(function () { UI.toast('اتبعث الطلب للأدمن'); })
          .catch(function (e) { UI.toast('مش عارفين: ' + (e && e.message ? e.message : '')); });
      });
    }
    UI.confirmSheet('مسح الحضور؟', 'هيتشال تسجيل حضور ' + UI.esc(name) + ' للحصة دي.', function () {
      Store.deleteAttendance(id).then(function () { UI.toast('اتمسح الحضور'); })
        .catch(function (e) { UI.toast('مش عارفين نمسح: ' + (e && e.message ? e.message : '')); });
    });
  };

  S.attChange = function (group, date) {
    Store._attGroup = group; Store._attDate = date;
    App.render();
  };
  S.setStatus = function (i, st) {
    var rows = Store._attRows || [];
    rows[i].status = rows[i].status === st ? '' : st;
    App.render();
  };
  S.saveAtt = function (group, date) {
    UI.toast('بنحفظ…');
    Store.saveAttendance(group, date, Store._attRows || []).then(function () {
      UI.toast('اتحفظ حضور ' + group);
      Store._attKey = null; Store._attRows = null;
      location.hash = '#/home';
    }).catch(function (e) { UI.toast('مش عارفين نحفظ: ' + (e && e.message ? e.message : '')); });
  };

  /* ---------- سجل الحضور ---------- */
  S.attLog = function () {
    var rows = Store.attendanceLog();
    var byKey = {};
    rows.forEach(function (r) { var k = r.group + '|' + r.date; (byKey[k] = byKey[k] || []).push(r); });
    var keys = Object.keys(byKey).sort(function (a, b) { return a.split('|')[1] < b.split('|')[1] ? 1 : -1; }).slice(0, 20);
    var out = '<div class="page-title">سجل الحضور</div><div class="page-sub">' + rows.length + ' تسجيل · اضغط الحصة تشوف مين حضر</div>';
    if (!keys.length) out += '<div class="empty">مفيش تسجيلات</div>';
    keys.forEach(function (k) {
      var list = byKey[k], g = list[0].group, d = list[0].date;
      var p = list.filter(function (x) { return x.status === 'حاضر'; }).length;
      out += '<a class="card" href="#/session?group=' + encodeURIComponent(g) + '&date=' + d + '">' +
        '<div class="card-head"><h3>' + UI.dayName(d) + ' ' + UI.niceDate(d) + '</h3>' +
        '<span class="badge teal">' + p + '/' + list.length + '</span></div>' +
        '<div class="row" style="border-top:0"><div class="grow"><div class="t1">' + UI.esc(g) + '</div>' +
        '<div class="t2">' + list.slice(0, 3).map(function (x) { return UI.esc(x.name); }).join(' · ') + (list.length > 3 ? ' و' + (list.length - 3) : '') + '</div></div>' + I('next', 'go') + '</div></a>';
    });
    return out;
  };

  /* ---------- حصة واحدة: مين حضر ---------- */
  S.session = function (params) {
    var group = params.group || '', date = params.date || '';
    if (!group || !date) return '<div class="empty">اختار حصة من سجل الحضور</div>';
    var rows = Store.attendanceDay(group, date);
    var out = '<a class="back" href="#/attlog">' + I('back') + ' سجل الحضور</a>' +
      '<div class="page-title">حصة ' + UI.esc(group) + '</div><div class="page-sub">' + UI.dayName(date) + ' ' + UI.niceDate(date) + '</div>';
    var present = rows.filter(function (r) { return r.status === 'حاضر'; });
    var absent = rows.filter(function (r) { return r.status === 'غائب'; });
    var excused = rows.filter(function (r) { return r.status === 'معتذر'; });
    out += '<div class="stats"><div class="stat"><div class="k">حاضر</div><div class="v num teal">' + present.length + '</div></div>' +
      '<div class="stat"><div class="k">غايب</div><div class="v num" style="color:var(--red)">' + absent.length + '</div></div>' +
      '<div class="stat"><div class="k">معتذر</div><div class="v num honey">' + excused.length + '</div></div></div>';
    out += '<div class="card"><div class="card-head"><h3>اللي حضروا</h3><span class="badge teal">' + present.length + '</span></div>';
    if (!present.length) out += '<div class="empty">محدش اتسجل حاضر</div>';
    present.forEach(function (r) {
      out += '<div class="row"><div class="grow"><div class="t1">' + UI.esc(r.name) + '</div><div class="t2">كود ' + r.code + '</div></div>' +
        (r.makeupId ? '<div class="end"><span class="chip warn sm">تعويض</span></div>' : '') + '</div>';
    });
    out += '</div>';
    out += '<div class="card"><div class="card-head"><h3>الباقي</h3></div>';
    rows.filter(function (r) { return r.status !== 'حاضر'; }).forEach(function (r) {
      out += '<div class="row"><div class="grow"><div class="t1">' + UI.esc(r.name) + '</div><div class="t2">كود ' + r.code + '</div></div>' +
        '<div class="end">' + UI.statusChip(r.status) + '</div></div>';
    });
    out += '</div>';
    out += '<a class="btn ghost" href="#/attendance?group=' + encodeURIComponent(group) + '&date=' + date + '">افتح تسجيل الحضور</a>';
    return out;
  };

  /* ---------- تعويضات أونلاين ---------- */
  S.online = function () {
    var rows = Store.onlineMakeups ? Store.onlineMakeups() : [];
    var pending = rows.filter(function (r) { return r.status === 'pending'; });
    var done = rows.filter(function (r) { return r.status === 'done'; });
    var out = '<div class="page-title">تعويضات أونلاين</div><div class="page-sub">' + pending.length + ' مستني · ' + done.length + ' اتعمل</div>';
    if (!rows.length) out += '<div class="empty">مفيش تعويضات أونلاين</div>';
    rows.forEach(function (r) {
      out += '<div class="card tight"><div class="row" style="border-top:0">' +
        '<div class="grow" onclick="location.hash=\'#/record/' + r.code + '\'"><div class="t1">' + UI.esc(r.name) + '</div>' +
        '<div class="t2">كود ' + r.code + ' · ' + UI.esc(r.group) + '</div></div>' +
        '<div class="end"><span class="chip ' + (r.status === 'done' ? 'ok' : 'warn') + ' sm">' + (r.status === 'done' ? 'اتعمل' : 'مستني') + '</span></div></div>' +
        '<div class="small dim" style="margin-top:6px">حصة أونلاين · ' + UI.niceDate(r.date) + '</div>' +
        (r.status === 'pending' ? '<div style="display:flex;gap:8px;margin-top:8px">' +
          '<button class="chip sm" data-id="' + r.id + '" data-code="' + r.code + '" onclick="Screens.repoint(this.dataset.id, this.dataset.code)">غيّر الوجهة</button>' +
          '<button class="chip ok sm" data-id="' + r.id + '" onclick="Screens.doneMakeup(this.dataset.id)">تم</button></div>' : '') +
        '</div>';
    });
    return out;
  };

  /* ---------- الغياب والتعويضات ---------- */
  S.absences = function () {
    var rows = Store.absences();
    var out = '<div class="page-title">الغياب والتعويضات</div><div class="page-sub">' + rows.length + ' طالب عندهم غياب</div>';
    if (!rows.length) out += '<div class="empty">مفيش غياب مسجل</div>';
    rows.forEach(function (r) {
      var pend = Store.pendingMakeups ? Store.pendingMakeups(r.code) : [];
      out += '<div class="card tight"><div class="row" style="border-top:0">' +
        '<div class="grow" onclick="location.hash=\'#/student/' + r.code + '\'"><div class="t1">' + UI.esc(r.name) + '</div>' +
        '<div class="t2">' + UI.esc(r.group) + ' · ' + (r.last ? 'آخر غياب ' + UI.niceDate(r.last) : '') + '</div></div>' +
        '<div class="end"><span class="chip ' + (r.open >= 3 ? 'no' : 'warn') + ' sm">' + r.open + ' غياب مفتوح</span></div></div>' +
        (r.makeups ? '<div class="small dim" style="margin-top:6px">اتعمل ' + r.makeups + ' تعويض من ' + r.absent + ' غياب</div>' : '') +
        pend.map(function (p) {
          return '<div class="small" style="margin-top:6px;display:flex;gap:6px;align-items:center;flex-wrap:wrap">' +
            '<span class="chip warn sm">' + (p.mode === 'online' ? 'أونلاين' : UI.esc(p.group)) + ' · ' + UI.niceDate(p.date) + '</span>' +
            '<button class="chip sm" data-id="' + p.id + '" data-code="' + r.code + '" onclick="Screens.repoint(this.dataset.id, this.dataset.code)">غيّر الوجهة</button>' +
            '<button class="chip ok sm" data-id="' + p.id + '" onclick="Screens.doneMakeup(this.dataset.id)">تم</button></div>';
        }).join('') +
        '<div style="display:flex;gap:8px;margin-top:8px">' +
        '<button class="btn ghost sm" onclick="Screens.makeup(\'' + r.code + '\')">حصة تعويض</button>' +
        '<a class="btn ghost sm" href="#/messages/' + r.code + '">رسالة لولي الأمر</a></div></div>';
    });
    return out;
  };
  S.makeup = function (code) {
    var groups = Store.allGroups();
    var r = Store.student(code);
    var cur = r ? r.student.group : (groups[0] && groups[0].name);
    Store._mkMode = 'center';
    UI.sheet('<h3>حصة تعويض</h3><div class="muted small" style="margin-bottom:10px">التعويض بيروح لحصة واحدة بس: أونلاين أو في مجموعة تانية. لازم يتسجل حاضر في الحصة دي عشان يتقفل.</div>' +
      '<div class="seg" id="mk_mode"><button class="on" onclick="Screens.mkMode(this,\'center\')">سنتر تاني</button>' +
      '<button onclick="Screens.mkMode(this,\'online\')">أونلاين</button></div>' +
      '<div id="mk_group_box"><label class="field"><span>المجموعة</span><select class="input" id="mk_group">' +
      groups.map(function (g) { return '<option ' + (g.name === cur ? 'selected' : '') + '>' + UI.esc(g.name) + '</option>'; }).join('') +
      '</select></label></div>' +
      '<label class="field"><span>تاريخ الحصة</span><input class="input" type="date" id="mk_date" value="' + UI.todayISO() + '"></label>' +
      '<button class="btn primary" onclick="Screens.saveMakeup(\'' + code + '\')">حفظ التعويض</button>');
  };
  S.mkMode = function (btn, mode) {
    Array.prototype.forEach.call(btn.parentNode.children, function (b) { b.classList.remove('on'); });
    btn.classList.add('on');
    Store._mkMode = mode;
    var box = document.getElementById('mk_group_box');
    if (box) box.style.display = mode === 'online' ? 'none' : '';
  };
  S.saveMakeup = function (code) {
    var mode = Store._mkMode || 'center';
    var d = (document.getElementById('mk_date') || {}).value;
    var g = (document.getElementById('mk_group') || {}).value;
    if (!d) return UI.toast('اختار تاريخ الحصة');
    var editId = Store._mkEditId || null;
    UI.toast('بنحفظ…');
    var pr = editId ? Store.setMakeup(editId, mode, g, d) : Store.saveMakeup(code, mode, g, d);
    pr.then(function () {
      Store._mkEditId = null;
      UI.closeSheet();
      UI.toast(editId ? 'اتغيّرت وجهة التعويض' : (mode === 'online' ? 'اتسجل تعويض أونلاين' : 'اتسجل التعويض في ' + g));
      App.render();
    }).catch(function (e) { UI.toast('مش عارفين نحفظ: ' + (e && e.message ? e.message : '')); });
  };
  S.repoint = function (id, code) {
    Store._mkEditId = id;
    S.makeup(code);
  };
  S.doneMakeup = function (id) {
    UI.confirmSheet('التعويض اتعمل؟', 'هيتقفل التعويض ويقل الغياب المفتوح.', function () {
      Store.completeMakeup(id).then(function () { UI.toast('اتقفل التعويض'); App.render(); })
        .catch(function (e) { UI.toast('مش عارفين: ' + (e && e.message ? e.message : '')); });
    });
  };

  /* ---------- الحصص الناقصة ---------- */
  S.missing = function () {
    var rows = Store.missingSessions();
    var out = '<div class="page-title">حصص ناقصة</div><div class="page-sub">حصص اتسجل حضورها ولسه من غير درجات</div>';
    if (!rows.length) out += '<div class="empty">كله متسجل</div>';
    rows.forEach(function (r) {
      out += '<div class="card tight"><div class="row" style="border-top:0">' +
        '<div class="grow"><div class="t1">' + UI.esc(r.group) + '</div><div class="t2">' + UI.niceDate(r.date) + ' · ' + r.count + ' طالب</div></div>' +
        '<div class="end"><span class="chip warn sm">ناقصة</span></div></div>' +
        '<div class="small dim" style="margin-top:6px">' + r.students.slice(0, 3).map(function (s) { return UI.esc(s.name); }).join(' · ') +
        (r.students.length > 3 ? ' و' + (r.students.length - 3) : '') + '</div></div>';
    });
    return out;
  };

  /* ---------- المدفوعات ---------- */
  S.payments = function (params) {
    var rows = Store.payments();
    if (params.code) rows = rows.filter(function (p) { return String(p.code) === String(params.code); });
    var total = rows.reduce(function (t, p) { return t + Number(p.amount || 0); }, 0);
    var out = '<div class="page-title">المدفوعات</div><div class="page-sub">' + rows.length + ' دفعة · ' + UI.money(total) + ' ج.م</div>';
    out += '<div class="card tight"><div class="card-head" style="margin-bottom:8px"><h3>تسجيل دفعة</h3></div>' +
      '<div style="display:flex;gap:8px"><input class="input" id="pay_code" inputmode="numeric" placeholder="كود الطالب">' +
      '<input class="input" id="pay_amount" inputmode="numeric" placeholder="المبلغ" value="' + Store.settings().monthPrice + '"></div>' +
      '<div style="display:flex;gap:8px;margin-top:8px">' +
      '<select class="input" id="pay_method"><option>كاش</option><option>فودافون كاش</option><option>إنستاباي</option><option>تحويل بنكي</option><option>فيزا</option></select>' +
      '<input class="input" id="pay_date" type="date" value="' + UI.todayISO() + '"></div>' +
      '<div style="margin-top:8px"><input class="input" id="pay_receipt" placeholder="رقم الإيصال (اختياري)"></div>' +
      '<div class="btn-row"><button class="btn primary" onclick="Screens.savePay()">حفظ الدفعة</button></div></div>';
    out += '<div class="list">';
    if (!rows.length) out += '<div class="empty">مفيش دفعات</div>';
    rows.slice(0, 30).forEach(function (p) {
      out += '<div class="li" onclick="location.hash=\'#/student/' + p.code + '\'"><div class="code num">' + p.code + '</div>' +
        '<div class="nm"><b>' + UI.esc(p.name) + '</b><small>' + p.month + ' · ' + (p.method || 'كاش') + ' · ' + UI.niceDate(p.date) + (p.receipt ? ' · إيصال ' + UI.esc(p.receipt) : '') + '</small></div>' +
        '<div class="end"><b class="num">' + UI.money(p.amount) + '</b></div>' +
        (Store.isAdmin(Store.currentUser()) ? '<button class="chip no sm" data-name="' + UI.esc(p.name) + '" onclick="event.stopPropagation();Screens.delPay(\'' + p.id + '\', this.dataset.name)">مسح</button>' :
          '<button class="chip sm" data-name="' + UI.esc(p.name) + '" onclick="event.stopPropagation();Screens.delPay(\'' + p.id + '\', this.dataset.name)">طلب مسح</button>') + '</div>';
    });
    out += '</div>';
    return out;
  };
  S.savePay = function () {
    var code = (document.getElementById('pay_code').value || '').trim();
    var amount = document.getElementById('pay_amount').value;
    var method = (document.getElementById('pay_method') || {}).value || 'كاش';
    var paidOn = (document.getElementById('pay_date') || {}).value || UI.todayISO();
    var receipt = ((document.getElementById('pay_receipt') || {}).value || '').trim();
    if (!code || !amount) return UI.toast('اكتب الكود والمبلغ');
    if (!Store.student(code)) return UI.toast('مفيش طالب بالكود ده');
    UI.toast('بنحفظ…');
    Store.savePayment(code, paidOn, amount, method, receipt, '').then(function () {
      UI.toast('اتسجلت الدفعة'); App.render();
    }).catch(function (e) { UI.toast('مش عارفين نحفظ: ' + (e && e.message ? e.message : '')); });
  };

  /* ---------- متابعة الدفع ---------- */
  S.payfollow = function () {
    var rows = Store.payFollow();
    var open = rows.reduce(function (t, r) { return t + r.open; }, 0);
    var out = '<div class="page-title">متابعة الدفع</div><div class="page-sub">شهر ' + Store.monthLabel() + ' · متبقي ' + UI.money(open) + ' ج.م</div>';
    out += '<div class="list">';
    rows.forEach(function (r) {
      out += '<div class="li" onclick="location.hash=\'#/student/' + r.code + '\'">' +
        '<div class="code num">' + r.code + '</div>' +
        '<div class="nm"><b>' + UI.esc(r.name) + '</b><small>' + UI.esc(r.group) + ' · مدفوع ' + UI.money(r.paid) + ' من ' + UI.money(r.due) + '</small></div>' +
        '<span class="chip ' + (r.open === 0 ? 'ok' : r.paid > 0 ? 'warn' : 'no') + ' sm">' +
        (r.open === 0 ? 'مسدد' : UI.money(r.open)) + '</span></div>';
    });
    out += '</div>';
    return out;
  };

  /* ---------- الرسائل ---------- */
  function waNum(p) {
    var d = String(p || '').replace(/\D/g, '');
    if (!d) return '';
    if (d.indexOf('00') === 0) d = d.slice(2);
    if (d.indexOf('20') === 0 && d.length >= 12) return d;
    d = d.replace(/^0+/, '');
    return d ? '20' + d : '';
  }
  S.messages = function (params) {
    var list = Store.students();
    var code = params.code || (list[0] && list[0].code);
    var r = code ? Store.student(code) : null;
    var out = '<div class="page-title">الرسائل</div><div class="page-sub">رسالتين جاهزين: واحدة للطالب وواحدة لولي الأمر</div>';
    out += '<div class="card tight"><label class="field"><span>الطالب</span><select class="input" onchange="location.hash=\'#/messages/\'+this.value">' +
      list.map(function (s) { return '<option value="' + UI.esc(s.code) + '" ' + (String(s.code) === String(code) ? 'selected' : '') + '>' + UI.esc(s.name) + '</option>'; }).join('') +
      '</select></label></div>';
    if (r) {
      out += '<div class="seg" id="msgseg"><button class="on" onclick="Screens.msgKind(this,\'student\')">للطالب</button>' +
        '<button onclick="Screens.msgKind(this,\'parent\')">لولي الأمر</button></div>';
      out += '<div class="card"><div class="muted small" style="margin-bottom:6px">النص</div>' +
        '<div id="msgtext" style="white-space:pre-line;font-size:14px">' + Store.messageText(code, 'student') + '</div></div>';
      out += '<div class="grid2"><button class="btn ghost" onclick="Screens.copyMsg()">انسخ النص</button>' +
        '<a class="btn primary" id="wasend" href="#">' + I('msg') + ' ابعت واتساب</a></div>';
      out += '<div class="note">مفيش أي رسالة بتتبعت لوحدها. انت اللي بتختار وبتضغط إرسال.</div>';
      Store._msgCode = code; Store._msgKind = 'student';
      setTimeout(Screens.wireMsg, 0);
    }
    return out;
  };
  S.msgKind = function (btn, kind) {
    Array.prototype.forEach.call(btn.parentNode.children, function (b) { b.classList.remove('on'); });
    btn.classList.add('on');
    Store._msgKind = kind;
    document.getElementById('msgtext').textContent = Store.messageText(Store._msgCode, kind);
    Screens.wireMsg();
  };
  S.wireMsg = function () {
    var a = document.getElementById('wasend');
    if (!a) return;
    var r = Store.student(Store._msgCode);
    var phone = Store._msgKind === 'student' ? r.student.phone : r.student.parent;
    var txt = encodeURIComponent(Store.messageText(Store._msgCode, Store._msgKind));
    var num = waNum(phone);
    a.href = num ? 'https://wa.me/' + num + '?text=' + txt : '#';
    if (!num) { a.onclick = function (e) { e.preventDefault(); UI.toast('مفيش رقم مسجل'); }; }
  };
  S.copyMsg = function () {
    var t = document.getElementById('msgtext').textContent;
    if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { UI.toast('اتنسخ'); });
    else UI.toast('انسخه بإيدك');
  };

  /* ---------- متابعة التواصل ---------- */
  S.contact = function () {
    var rows = Store.contact();
    var out = '<div class="page-title">متابعة التواصل</div><div class="page-sub">مين محتاج مكالمة أو رسالة</div>';
    out += '<div class="list">';
    rows.filter(function (r) { return r.absent > 0 || r.open > 0; }).forEach(function (r) {
      out += '<div class="li" onclick="location.hash=\'#/messages/' + r.code + '\'">' +
        '<div class="code num">' + r.code + '</div><div class="nm"><b>' + UI.esc(r.name) + '</b><small>' + UI.esc(r.group) + ' · ' +
        (r.absent ? r.absent + ' غياب' : '') + (r.absent && r.open ? ' · ' : '') + (r.open ? 'متبقي ' + UI.money(r.open) : '') + '</small></div>' +
        '<span class="chip on sm">تواصل</span></div>';
    });
    out += '</div>';
    return out;
  };

  /* ---------- المجموعات ---------- */
  S.groups = function () {
    var gs = Store.groups();
    var out = '<div class="page-title">المجموعات</div><div class="page-sub">' + gs.length + ' مجموعة</div>';
    gs.forEach(function (g) {
      var ss = Store.students('', g.name);
      var att = Store.dashboard().perGroup.filter(function (x) { return x.name === g.name; })[0] || {};
      out += '<div class="card"><div class="card-head"><h3>' + UI.esc(g.name) + '</h3><span class="badge">' + ss.length + ' طالب</span></div>' +
        '<div class="kv"><span class="muted">الميعاد</span><b>' + UI.esc(g.day) + ' · ' + UI.time12(g.time) + '</b></div>' +
        '<div class="kv"><span class="muted">المكان</span><b>' + UI.esc(g.place) + '</b></div>' +
        '<div class="kv"><span class="muted">الحضور</span><b>' + (att.pct === null || att.pct === undefined ? '—' : att.pct + '%') + '</b></div>' +
        '<div class="btn-row"><a class="btn ghost sm" href="#/attendance?group=' + encodeURIComponent(g.name) + '">حضور النهارده</a>' +
        '<a class="btn ghost sm" href="#/students?group=' + encodeURIComponent(g.name) + '">الطلاب</a></div></div>';
    });
    return out;
  };

  /* ---------- التقارير ---------- */
  S.reports = function () {
    var d = Store.dashboard();
    var out = '<div class="page-title">التقارير</div><div class="page-sub">' + d.month + ' · كل المجموعات</div>';
    out += '<div class="hero"><div style="flex:1"><div class="label">تحصيل ' + d.month + '</div>' +
      '<div class="big num">' + UI.money(d.collected) + '<small>ج.م</small></div>' +
      '<div class="sub">من ' + UI.money(d.expected) + ' · فاضل <b>' + UI.money(d.open) + '</b></div></div>' +
      UI.ring(d.collectPct, { cap: 'التحصيل' }) + '</div>';
    out += '<div class="card"><div class="card-head"><h3>تحصيل المجموعات</h3></div>';
    d.perGroup.forEach(function (g) {
      out += '<div class="row"><div class="grow"><div class="t1">' + UI.esc(g.name) + '</div>' +
        '<div class="t2">' + g.students + ' طالب · حضور ' + (g.pct === null ? '—' : g.pct + '%') + '</div></div>' +
        '<div class="end"><b class="num">' + UI.money(g.collected) + '</b><div class="t2 num">من ' + UI.money(g.expected) + '</div></div></div>';
    });
    out += '</div>';
    return out;
  };

  /* ---------- السجل ---------- */
  S.audit = function () {
    var rows = Store.audit();
    var out = '<div class="page-title">السجل</div><div class="page-sub">مين عمل إيه وامتى</div>';
    out += '<div class="list">';
    if (!rows.length) out += '<div class="empty">مفيش حركة</div>';
    rows.slice(0, 40).forEach(function (r) {
      out += '<div class="li" style="cursor:default"><div class="code">' + UI.esc(UI.initials(r.by)) + '</div>' +
        '<div class="nm"><b>' + UI.esc(r.action) + '</b><small>' + UI.esc(r.detail || '') + '</small></div>' +
        '<div class="end t2">' + UI.esc(r.by) + '<br>' + UI.dateTime(r.at) + '</div></div>';
    });
    out += '</div>';
    return out;
  };

  /* ---------- الإعدادات ---------- */
  S.settings = function () {
    var s = Store.settings();
    var u = Store.currentUser();
    var out = '<div class="page-title">الإعدادات</div><div class="page-sub">' + UI.esc(u.name) + ' · ' + (Store.isAdmin(u) ? 'أدمن' : 'مساعد') + '</div>';
    if (Store.isAdmin(u)) {
      out += '<div class="card"><div class="card-head"><h3>الأسعار</h3></div>' +
        '<label class="field"><span>الاشتراك الشهري (ج.م)</span><input class="input" id="s_month" inputmode="numeric" value="' + s.monthPrice + '"></label>' +
        '<label class="field"><span>سعر الحصة (ج.م)</span><input class="input" id="s_session" inputmode="numeric" value="' + s.sessionPrice + '"></label>' +
        '<label class="field"><span>تنبيه الغياب العاجل بعد كام غياب</span><input class="input" id="s_alert" inputmode="numeric" value="' + s.alertAfter + '"></label>' +
        '<button class="btn primary" onclick="Screens.saveSettings()">حفظ الإعدادات</button></div>';
    } else {
      out += '<div class="card"><div class="card-head"><h3>الأسعار</h3></div>' +
        '<div class="kv"><span class="muted">الاشتراك الشهري</span><b>' + s.monthPrice + ' ج.م</b></div>' +
        '<div class="kv"><span class="muted">سعر الحصة</span><b>' + s.sessionPrice + ' ج.م</b></div>' +
        '<div class="kv"><span class="muted">تنبيه الغياب العاجل</span><b>بعد ' + s.alertAfter + ' غياب</b></div>' +
        '<div class="note">الأسعار بيعدّلها الأدمن بس.</div></div>';
    }
    if (Store.isAdmin(u)) {
      out += '<div class="card"><div class="card-head"><h3>الأدمن</h3></div>' +
        '<a class="li" href="#/perms" style="border-radius:12px">' + I('users') +
        '<div class="nm"><b>الموظفين والصلاحيات</b><small>مين يفتح إيه وفي أنهي مجموعات</small></div>' + I('next', 'go') + '</a>' +
        '<a class="li" href="#/audit" style="border-radius:12px">' + I('clock') +
        '<div class="nm"><b>السجل</b><small>كل حركة ووقتها</small></div>' + I('next', 'go') + '</a></div>';
    }
    out += '<div class="card"><div class="card-head"><h3>تغيير الباسورد</h3></div>' +
      '<label class="field"><span>الباسورد الجديد (8 حروف على الأقل)</span><input class="input" type="password" id="npw" autocomplete="new-password"></label>' +
      '<button class="btn primary" onclick="Screens.savePassword()">حفظ الباسورد</button>' +
      '<div class="note">الباسورد بيتغير على حسابك أنت. لو أنت أدمن، تقدر كمان تعمل حساب مساعد من «الموظفين والصلاحيات».</div></div>';

    out += '<div class="card"><div class="card-head"><h3>' + UI.esc((window.CONFIG && CONFIG.APP_NAME) || 'مدار') + '</h3></div>' +
      '<div class="t2 muted">كل حاجة بتدور حواليه</div>' +
      '<div class="note">حضور، درجات، وفلوس مجموعاتك في مكان واحد.</div></div>';
    out += '<div class="card"><div class="card-head"><h3>الحساب</h3></div>' +
      '<div class="kv"><span class="muted">الإيميل</span><b>' + UI.esc(u.email) + '</b></div>' +
      '<div class="kv"><span class="muted">الدور</span><b>' + (Store.isAdmin(u) ? 'أدمن — صاحب المكان' : 'مساعد') + '</b></div>' +
      '<div class="btn-row"><button class="btn ghost" onclick="App.logout()">خروج</button>' +
      (window.SB && SB.isLive() ? '' : '<button class="btn ghost" onclick="Screens.resetDemo()">رجّع البيانات التجريبية</button>') + '</div></div>';
    out += '<div class="note">البيانات دي حقيقية ومحفوظة في قاعدة بياناتك، وأي تعديل بيتسجل في السجل باسمك.</div>';
    return out;
  };
  S.saveSettings = function () {
    var s = Store.settings();
    UI.toast('بنحفظ…');
    Store.saveSettings({
      monthPrice: Number(document.getElementById('s_month').value || s.monthPrice),
      sessionPrice: Number(document.getElementById('s_session').value || s.sessionPrice),
      alertAfter: Number(document.getElementById('s_alert').value || s.alertAfter)
    }).then(function () {
      UI.toast('اتحفظت الإعدادات'); App.render();
    }).catch(function (e) { UI.toast('مش عارفين نحفظ: ' + (e && e.message ? e.message : '')); });
  };
  S.savePassword = function () {
    var el = document.getElementById('npw');
    var pw = el ? el.value : '';
    if (!pw || pw.length < 8) return UI.toast('الباسورد لازم 8 حروف على الأقل');
    var u = Store.currentUser();
    UI.toast('بنحفظ…');
    SB.callFunction('admin-set-password', { email: u.email, password: pw }).then(function () {
      el.value = '';
      UI.toast('اتغير الباسورد');
    }).catch(function (e) {
      UI.toast('مش عارفين نغيّره: ' + (e && e.message ? e.message : ''));
    });
  };

  S.resetDemo = function () { Store.reset(); UI.toast('رجعت البيانات التجريبية'); App.render(); };

  /* ---------- الصلاحيات ---------- */
  S.perms = function () {
    var users = Store.users();
    var out = '<div class="page-title">مين بيفتح إيه</div><div class="page-sub">الأدمن بس هو اللي بيعدل هنا</div>';
    users.forEach(function (u) {
      var isA = u.role === 'ADMIN';
      var on = isA ? PARTS.length : (u.parts || []).length;
      out += '<div class="card"><div class="card-head"><h3>' + UI.esc(u.name) + '</h3>' +
        '<span class="badge ' + (isA ? '' : 'grey') + '">' + (isA ? 'أدمن' : on + ' أجزاء') + '</span></div>' +
        '<div class="t2 muted" style="margin-bottom:8px">' + (isA ? 'صاحب المكان' : 'مساعد') + '</div>' +
        '<div class="chips">' + PARTS.map(function (p) {
          var has = isA || (u.parts || []).indexOf(p.key) !== -1;
          return '<span class="chip sm ' + (has ? 'ok' : 'off') + '">' + (has ? '✓ ' : '+ ') + p.label + '</span>';
        }).join('') + '</div>' +
        '<div class="t2 muted" style="margin-top:8px">' + on + ' مفعّلة · ' + (PARTS.length - on) + ' مقفولة</div>' +
        (isA ? '<div class="note">هو الوحيد اللي بيضيف مساعدين ويوافق على طلبات التعديل.</div>' :
          '<div class="note">النطاق: ' + ((u.scope || {}).type === 'all' ? 'كل المجموعات' : ((u.scope || {}).type === 'none' ? 'مفيش مجموعات — مش هيشوف حاجة' : ((u.scope || {}).groups || []).join('، '))) +
          ' · المستوى: ' + (LEVELS.filter(function (l) { return l.key === u.level; })[0] || {}).label +
          '</div><div class="btn-row"><button class="btn ghost sm" data-email="' + UI.esc(u.email) + '" onclick="Screens.editUser(this.dataset.email)">تعديل</button>' +
          '<button class="btn ghost sm" data-email="' + UI.esc(u.email) + '" onclick="Screens.delUser(this.dataset.email)">حذف</button></div>') +
        '</div>';
    });
    out += '<button class="btn ghost" onclick="Screens.editUser(\'\')">' + I('plus') + ' إضافة مساعد</button>';
    out += '<div class="note">الجزء اللي المساعد مش مسموح له بيه مش بيظهرله خالص، مش بيظهر مقفول. وأي تعديل أو إلغاء لحاجة اتسجلت قبل كده بيبقى طلب موافقة للأدمن.</div>';
    return out;
  };

  S.editUser = function (email) {
    var u = Store.users().filter(function (x) { return x.email === email; })[0] ||
      { email: '', name: '', role: 'ASSISTANT', active: true, parts: [], scope: { type: 'groups', groups: [] }, level: 'view' };
    var groups = Store.allGroups();
    UI.sheet('<h3>' + (email ? 'تعديل ' + u.name : 'إضافة مساعد') + '</h3>' +
      '<label class="field"><span>الاسم</span><input class="input" id="u_name" value="' + UI.esc(u.name) + '"></label>' +
      '<label class="field"><span>الإيميل</span><input class="input" id="u_email" value="' + UI.esc(u.email) + '" ' + (email ? 'readonly' : '') + '></label>' +
      (email ? '' : '<label class="field"><span>باسورد الحساب (8 حروف على الأقل)</span><input class="input" type="password" id="u_pass" autocomplete="new-password"></label>' +
        '<div class="note" style="margin-bottom:10px">الحساب بيتعمل هنا على طول. ابعت الباسورد للمساعد بنفسك، واول ما يدخل يقدر يغيّره من الإعدادات.</div>') +
      '<div class="muted small" style="margin:8px 0 6px">الأجزاء</div>' +
      '<div class="chips" id="u_parts">' + PARTS.map(function (p) {
        var has = (u.parts || []).indexOf(p.key) !== -1;
        return '<button class="chip sm ' + (has ? 'ok' : '') + '" data-k="' + p.key + '" onclick="this.classList.toggle(\'ok\')">' + p.label + '</button>';
      }).join('') + '</div>' +
      '<div class="muted small" style="margin:10px 0 6px">النطاق</div>' +
      '<div class="chips" id="u_scope">' +
      '<button class="chip sm ' + (u.scope.type === 'all' ? 'ok' : '') + '" data-all="1" onclick="Screens.scopeAll(this)">كل المجموعات</button>' +
      groups.map(function (g) {
        var has = u.scope.type === 'groups' && (u.scope.groups || []).indexOf(g.name) !== -1;
        return '<button class="chip sm ' + (has ? 'ok' : '') + '" data-g="' + UI.esc(g.name) + '" onclick="this.classList.toggle(\'ok\');Screens.scopeClearAll()">' + UI.esc(g.name) + '</button>';
      }).join('') + '</div>' +
      '<div class="muted small" style="margin:10px 0 6px">المستوى</div>' +
      '<div class="chips" id="u_level">' + LEVELS.map(function (l) {
        return '<button class="chip sm ' + (u.level === l.key ? 'ok' : '') + '" data-l="' + l.key + '" onclick="Screens.pickLevel(this)">' + l.label + '</button>';
      }).join('') + '</div>' +
      '<div style="margin-top:14px"><button class="btn primary" data-email="' + UI.esc(email) + '" onclick="Screens.saveUser(this.dataset.email)">حفظ</button></div>');
  };
  S.scopeAll = function (b) {
    var on = !b.classList.contains('ok');
    Array.prototype.forEach.call(document.querySelectorAll('#u_scope [data-g]'), function (x) { x.classList.remove('ok'); });
    b.classList.toggle('ok', on);
  };
  S.scopeClearAll = function () {
    var all = document.querySelector('#u_scope [data-all]');
    if (all) all.classList.remove('ok');
  };
  S.pickLevel = function (b) {
    Array.prototype.forEach.call(document.querySelectorAll('#u_level [data-l]'), function (x) { x.classList.remove('ok'); });
    b.classList.add('ok');
  };
  S.saveUser = function (email) {
    var parts = Array.prototype.map.call(document.querySelectorAll('#u_parts .ok'), function (x) { return x.dataset.k; });
    var all = document.querySelector('#u_scope [data-all]');
    var groups = Array.prototype.map.call(document.querySelectorAll('#u_scope [data-g].ok'), function (x) { return x.dataset.g; });
    var level = (document.querySelector('#u_level .ok') || {}).dataset;
    var u = {
      email: (document.getElementById('u_email').value || '').trim(),
      name: (document.getElementById('u_name').value || '').trim(),
      role: 'ASSISTANT', active: true, parts: parts,
      scope: all && all.classList.contains('ok') ? { type: 'all', groups: [] } : { type: 'groups', groups: groups },
      level: level ? level.l : 'view'
    };
    if (!u.email || !u.name) return UI.toast('الاسم والإيميل مطلوبين');
    var passEl = document.getElementById('u_pass');
    var pass = passEl ? passEl.value : '';
    var isNew = !email;
    if (isNew && (!pass || pass.length < 8)) return UI.toast('اكتب باسورد 8 حروف على الأقل');
    var done = function () {
      Store.saveUser(u).then(function () {
        UI.closeSheet(); UI.toast(isNew ? 'اتعمل الحساب والصلاحيات' : 'اتحفظت الصلاحيات'); App.render();
      }).catch(function (e) { UI.toast('مش عارفين نحفظ: ' + (e && e.message ? e.message : '')); });
    };
    if (!isNew) return done();
    UI.toast('بنعمل الحساب…');
    SB.callFunction('admin-set-password', { email: u.email, password: pass, full_name: u.name })
      .then(done)
      .catch(function (e) { UI.toast('مش عارفين نعمل الحساب: ' + (e && e.message ? e.message : '')); });
  };
  S.delUser = function (email) {
    UI.sheet('<h3>حذف مساعد</h3><div class="muted small" style="margin-bottom:12px">هيتشال حسابه بالكامل: الدخول والصلاحيات، ومش هيقدر يدخل تاني. السجل بيفضل زي ما هو.</div>' +
      '<button class="btn primary" data-email="' + UI.esc(email) + '" onclick="Screens.doDel(this.dataset.email)">احذف</button>');
  };
  S.doDel = function (email) {
    UI.closeSheet();
    Store.removeUser(email).then(function () { UI.toast('اتحذف حسابه بالكامل'); App.render(); })
      .catch(function (e) { UI.toast('مش عارفين نحذف: ' + (e && e.message ? e.message : '')); });
  };

  /* ---------- الطلبات ---------- */
  function decideReq(id, ok) {
    var r = (Store.requests ? Store.requests() : []).filter(function (x) { return String(x.id) === String(id); })[0];
    if (!r) return UI.toast('الطلب مش موجود');
    UI.toast(ok ? 'بننفّذ…' : 'بنرفض…');
    Store.decideRequest(r, ok).then(function () {
      UI.toast(ok ? 'اتوافق واتنفّذ' : 'اترفض');
      App.render();
    }).catch(function (e) { UI.toast('مش عارفين: ' + (e && e.message ? e.message : '')); });
  }
  S.approveReq = function (id) { decideReq(id, true); };
  S.rejectReq = function (id) { decideReq(id, false); };
  S.requests = function () {
    var rows = Store.requests ? Store.requests() : [];
    var pending = rows.filter(function (r) { return r.status === 'pending'; });
    var done = rows.filter(function (r) { return r.status !== 'pending'; }).slice(0, 20);
    var out = '<div class="page-title">الطلبات</div><div class="page-sub">' + pending.length + ' طلب مستني موافقتك</div>';
    if (!pending.length) out += '<div class="empty">مفيش طلبات مستنية</div>';
    pending.forEach(function (r) {
      out += '<div class="card"><div class="card-head"><h3>' + UI.esc(r.label || (r.kind === 'cancel' ? 'مسح' : 'تعديل')) + '</h3>' +
        '<span class="badge warn">' + (r.kind === 'cancel' ? 'مسح' : 'تعديل') + '</span></div>' +
        '<div class="kv"><span class="muted">النوع</span><b>' + UI.esc(r.table) + '</b></div>' +
        (r.reason ? '<div class="note">' + UI.esc(r.reason) + '</div>' : '') +
        '<div class="btn-row"><button class="btn primary sm" data-id="' + r.id + '" onclick="Screens.approveReq(this.dataset.id)">موافقة</button>' +
        '<button class="btn ghost sm" data-id="' + r.id + '" onclick="Screens.rejectReq(this.dataset.id)">رفض</button></div></div>';
    });
    if (done.length) {
      out += '<div class="card"><div class="card-head"><h3>اتقرر فيها</h3></div>';
      done.forEach(function (r) {
        out += '<div class="row"><div class="grow"><div class="t1">' + UI.esc(r.label || r.table) + '</div>' +
          '<div class="t2">' + (r.status === 'approved' ? 'اتوافق' : 'اترفض') + ' · ' + UI.dateTime(r.at) + '</div></div></div>';
      });
      out += '</div>';
    }
    return out;
  };

  /* ---------- المزيد ---------- */
  S.more = function () {
    var u = Store.currentUser();
    var items = [
      ['#/attendance', 'check', 'تسجيل الحضور', 'attendance'],
      ['#/attlog', 'clock', 'سجل الحضور', 'attendance'],
      ['#/absences', 'users', 'الغياب والتعويضات', 'absences'],
      ['#/missing', 'star', 'حصص ناقصة', 'grades'],
      ['#/groups', 'users', 'المجموعات', 'students'],
      ['#/payments', 'wallet', 'المدفوعات', 'payments'],
      ['#/payfollow', 'money', 'متابعة الدفع', 'payfollow'],
      ['#/contact', 'msg', 'متابعة التواصل', 'contact'],
      ['#/online', 'moon', 'تعويضات أونلاين', 'absences'],
      ['#/messages', 'msg', 'الرسائل', 'messages'],
      ['#/scan', 'scan', 'مسح الكود', 'students']
    ];
    var out = '<div class="page-title">المزيد</div><div class="page-sub">' + UI.esc(u.name) + ' · ' + (Store.isAdmin(u) ? 'أدمن' : 'مساعد') + '</div>';
    out += '<div class="list">';
    items.forEach(function (it) {
      if (!Store.can(u, it[3])) return;
      out += '<a class="li" href="' + it[0] + '"><span class="code">' + I(it[1]) + '</span>' +
        '<div class="nm"><b>' + it[2] + '</b></div>' + I('next', 'go') + '</a>';
    });
    if (Store.isAdmin(u)) {
      var pend = Store.pendingRequests ? Store.pendingRequests().length : 0;
      out += '<a class="li" href="#/requests"><span class="code">' + I('check') + '</span><div class="nm"><b>الطلبات</b>' +
        (pend ? '<small>' + pend + ' طلب مستني موافقتك</small>' : '<small>مفيش طلبات مستنية</small>') + '</div>' + I('next', 'go') + '</a>' +
        '<a class="li" href="#/reports"><span class="code">' + I('chart') + '</span><div class="nm"><b>التقارير</b></div>' + I('next', 'go') + '</a>' +
        '<a class="li" href="#/perms"><span class="code">' + I('users') + '</span><div class="nm"><b>الموظفين والصلاحيات</b></div>' + I('next', 'go') + '</a>' +
        '<a class="li" href="#/audit"><span class="code">' + I('clock') + '</span><div class="nm"><b>السجل</b></div>' + I('next', 'go') + '</a>';
    }
    if (Store.can(u, 'grades')) {
      out += '<a class="li" href="#/exams"><span class="code">' + I('star') + '</span><div class="nm"><b>الامتحانات</b><small>امتحان لكل مجموعة أو شامل</small></div>' + I('next', 'go') + '</a>';
    }
    if (Store.can(u, 'students')) {
      out += '<a class="li" href="#/cards"><span class="code">' + I('qr') + '</span><div class="nm"><b>طباعة كروت الطلاب</b><small>ورقة كروت فيها الـQR</small></div>' + I('next', 'go') + '</a>';
    }
    out += '<a class="li" href="#/settings"><span class="code">' + I('gear') + '</span><div class="nm"><b>الإعدادات</b></div>' + I('next', 'go') + '</a>';
    out += '</div>';
    return out;
  };
})();
