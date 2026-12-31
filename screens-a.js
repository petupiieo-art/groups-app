/* screens-a.js — النهارده، الطلاب، كرت الطالب، الدرجات، QR، المسح */
(function () {
  'use strict';
  var S = window.Screens = window.Screens || {};
  var I = UI.icon;

  S.home = function () {
    var d = Store.dashboard();
    var u = Store.currentUser();
    var h = new Date().getHours();
    var hi = h < 12 ? 'صباح الخير' : h < 18 ? 'مساء الخير' : 'مساء الخير';

    var out = '<div class="top"><a class="avatar" href="#/settings">' + UI.initials(u.name) + '</a>' +
      '<div class="grow"><div class="hi">' + hi + '</div><div class="name">' + UI.esc(u.name) + '</div></div></div>';

    var pend = Store.pendingRequests ? Store.pendingRequests().length : 0;
    if (Store.isAdmin(u) && pend) {
      out += '<a class="card" href="#/requests" style="display:block;margin-bottom:12px"><div class="row" style="border-top:0">' +
        '<div class="grow"><div class="t1">طلبات مستنية موافقتك</div><div class="t2">اضغط تشوفها وتوافق أو ترفض</div></div>' +
        '<div class="end"><span class="chip warn">' + pend + '</span></div></div></a>';
    }

    out += '<div class="hero"><div class="grow" style="flex:1">' +
      '<div class="label">مدفوع ' + d.month + '</div>' +
      '<div class="big num">' + UI.money(d.collected) + '<small>ج.م</small></div>' +
      '<div class="sub">من ' + UI.money(d.expected) + ' · فاضل <b>' + UI.money(d.open) + '</b></div></div>' +
      UI.ring(d.collectPct, { cap: 'التحصيل' }) + '</div>';

    out += '<div class="stats two">' +
      '<div class="stat"><div class="k">طلاب</div><div class="v num">' + d.students + '</div></div>' +
      '<div class="stat"><div class="k">حضور</div><div class="v num">' + (d.attendPct === null ? '—' : d.attendPct + '%') + '</div></div>' +
      '<div class="stat"><div class="k">غياب متكرر</div><div class="v num">' + (d.absentCount || 0) + '</div></div>' +
      '<div class="stat alert"><div class="k">مش دفعوا</div><div class="v num">' + (d.unpaidCount || 0) + '</div></div></div>';

    out += '<div class="card"><div class="card-head"><h3>حصص النهارده</h3>' +
      '<a class="act" href="#/attendance">الجدول</a></div>';
    if (!d.todaySessions.length) {
      out += '<div class="empty">مفيش حصص النهارده</div>';
    } else {
      d.todaySessions.forEach(function (s) {
        out += '<div class="row"><span class="dot ' + (s.done ? '' : 'amber') + '"></span>' +
          '<div class="grow"><div class="t1">' + UI.esc(s.group) + '</div><div class="t2">' + UI.time12(s.time) + ' · ' + UI.esc(s.place) + '</div></div>' +
          '<div class="end">' + (s.done ? '<span class="chip ok sm">اتسجلت</span>'
            : '<a class="chip on sm" href="#/attendance?group=' + encodeURIComponent(s.group) + '">سجّل</a>') + '</div></div>';
      });
    }
    out += '</div>';

    out += '<div class="card"><div class="card-head"><h3>محتاجين متابعة</h3><a class="act" href="#/absences">الكل</a></div>';
    if (!d.follow.length) out += '<div class="empty">كل الطلاب تمام</div>';
    d.follow.forEach(function (f) {
      out += '<div class="row" onclick="location.hash=\'#/student/' + f.code + '\'">' +
        '<div class="grow"><div class="t1">' + UI.esc(f.name) + '</div><div class="t2">' + UI.esc(f.detail) + '</div></div>' +
        '<div class="end"><span class="chip ' + (f.tone === 'red' ? 'no' : 'warn') + ' sm">' + f.kind + '</span></div></div>';
    });
    out += '</div>';

    out += '<div class="card"><div class="card-head"><h3>تحصيل المجموعات</h3><a class="act teal" href="#/reports">التقارير</a></div>';
    d.perGroup.forEach(function (g) {
      out += '<div style="padding:7px 0"><div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:5px">' +
        '<span>' + UI.esc(g.name) + '</span><span class="num muted">' + g.share + '%</span></div>' +
        '<div class="bar"><i style="width:' + Math.min(100, g.share) + '%"></i></div></div>';
    });
    out += '</div>';
    return out;
  };

  S.students = function (params) {
    var q = params.q || '';
    var group = params.group || '';
    var list = Store.students(q, group);
    var groups = Store.groups();
    var out = '<div class="page-title">الطلاب <a href="#/cards' + (group ? '?group=' + encodeURIComponent(group) : '') + '" style="float:left;font-size:12px;font-weight:700;color:var(--honey);text-decoration:none;margin-top:6px">' + I('qr') + ' كروت الـQR</a></div><div class="page-sub">' + list.length + ' طالب' +
      (group ? ' في ' + group : '') + '</div>';
    out += '<div class="search">' + I('search') +
      '<input id="q" placeholder="دوّر بالاسم أو الكود أو الموبايل" value="' + q.replace(/"/g, '&quot;') + '"></div>';
    out += '<div class="chips scroll" style="margin-bottom:12px">' +
      '<a class="chip ' + (group ? 'off' : 'on') + '" href="#/students">الكل</a>' +
      groups.map(function (g) {
        return '<a class="chip ' + (group === g.name ? 'on' : '') + '" href="#/students?group=' +
          encodeURIComponent(g.name) + '">' + UI.esc(g.name) + '</a>';
      }).join('') + '</div>';

    out += '<div class="list">';
    if (!list.length) out += '<div class="empty">مفيش طالب بالاسم ده</div>';
    list.forEach(function (s) {
      var st = Store.student(s.code).stats;
      out += '<div class="li" onclick="location.hash=\'#/student/' + s.code + '\'">' +
        '<div class="code num">' + s.code + '</div>' +
        '<div class="nm"><b>' + UI.esc(s.name) + '</b><small>' + UI.esc(s.group) + ' · ' +
        (st.pct === null ? 'مفيش حضور' : st.pct + '% حضور') + '</small></div>' +
        '<span class="chip ' + (st.absent >= 3 ? 'no' : st.absent ? 'warn' : 'ok') + ' sm">' +
        (st.absent ? st.absent + ' غياب' : 'منتظم') + '</span>' +
        I('next', 'go') + '</div>';
    });
    out += '</div>';
    out += '<div style="margin-top:12px"><a class="btn ghost" href="#/student/new">' + I('plus') + ' إضافة طالب</a></div>';
    return out;
  };

  S.student = function (params) {
    if (params.code === 'new') return S.studentNew();
    var r = Store.student(params.code);
    if (!r) return '<div class="empty">مفيش طالب بالكود ده</div>';
    var s = r.student, st = r.stats, m = r.money, g = r.grades;

    var out = '<a class="back" href="#/students">' + I('back') + ' كل الطلاب</a>' +
      '<div class="page-title">' + UI.esc(s.name) + '</div><div class="page-sub">كود ' + s.code + ' · ' + UI.esc(s.group) + ' · <a href="#/edit/' + encodeURIComponent(s.code) + '" style="color:var(--honey);font-weight:700;text-decoration:none">تعديل البيانات</a></div>';

    out += '<div class="hero"><div style="flex:1">' +
      '<div class="label">' + UI.esc(s.group) + '</div>' +
      '<div style="font-size:17px;font-weight:700;margin:2px 0 4px">' + UI.esc(s.grade) + ' · كود ' + s.code + '</div>' +
      '<div class="sub">' + st.present + ' حاضر · ' + st.absent + ' غياب · ' + st.excused + ' معتذر</div></div>' +
      UI.ring(st.pct, { cap: 'حضور' }) + '</div>';

    out += '<div class="stats">' +
      '<div class="stat"><div class="k">مدفوع ' + Store.monthLabel() + '</div><div class="v num">' + UI.money(m.paid) + '</div></div>' +
      '<div class="stat"><div class="k">متبقي</div><div class="v num">' + UI.money(m.open) + '</div></div>' +
      '<div class="stat"><div class="k">غياب مفتوح</div><div class="v num">' + (st.openAbsences === undefined ? st.absent : st.openAbsences) + '</div></div></div>';

    out += '<div class="grid2" style="margin-bottom:12px">' +
      '<a class="btn ghost" href="tel:' + (s.phone || '') + '">' + I('phone') + ' كلّم الطالب</a>' +
      '<a class="btn primary" href="tel:' + (s.parent || '') + '">' + I('phone') + ' كلّم ولي الأمر</a></div>';

    out += '<div class="card"><div class="card-head"><h3>الدرجات</h3>' +
      '<a class="act" href="#/grades/' + encodeURIComponent(s.code) + '">كل الدرجات</a></div>';
    if (!g.sessions.length && !g.full.length) out += '<div class="empty">مفيش درجات مسجلة</div>';
    else if (!g.sessions.length) {
      var fe = g.full[0];
      out += '<div class="row"><div class="grow"><div class="t1">' + UI.esc(fe.exam || 'امتحان شامل') + ' · ' + UI.niceDate(fe.date) +
        '</div><div class="t2">من ' + fe.max + '</div></div><div class="end"><span class="chip ok">' + fe.score + '</span></div></div>';
    } else {
      var last = g.sessions[0];
      out += '<div class="row"><div class="grow"><div class="t1">آخر حصة ' + UI.niceDate(last.date) + '</div>' +
        '<div class="t2">من ' + last.max + ' · متوسط ' + g.avg.toFixed(1) + '</div></div>' +
        '<div class="end"><span class="chip ok">' + last.score + '</span></div></div>';
    }
    out += '</div>';

    out += '<div class="card"><div class="card-head"><h3>الفلوس</h3>' +
      '<a class="act" href="#/payments?code=' + s.code + '">كل المدفوعات</a></div>';
    if (m.pkgLeft !== null && m.pkgLeft !== undefined) {
      out += '<div class="row"><span class="dot"></span><div class="grow"><div class="t1">باكدج حصص</div>' +
        '<div class="t2">باقي ' + m.pkgLeft + ' حصة من ' + m.pkgTotal + ' · دورة ' + UI.niceDate(m.cycleStart) + '</div></div>' +
        '<div class="end"><span class="chip ' + (m.pkgLeft ? 'on' : 'no') + ' sm">' + (m.pkgLeft ? 'باكدج' : 'خلص') + '</span></div></div>';
    } else if (m.pkgExpired) {
      out += '<div class="row"><span class="dot grey"></span><div class="grow"><div class="t1">الباكدج خلص</div>' +
        '<div class="t2">خلصت الأربع حصص بتاعة الدورة · محتاج باكدج جديد</div></div>' +
        '<div class="end"><span class="chip off sm">منتهي</span></div></div>';
    }
    if (!m.rows.length) out += '<div class="empty">مفيش دفعات</div>';
    else {
      var p = m.rows[0];
      out += '<div class="row"><span class="dot"></span><div class="grow"><div class="t1">' + UI.esc(p.month) +
        ' · ' + UI.esc(p.method || 'كاش') + '</div><div class="t2">مدفوع ' + UI.money(p.amount) + ' ج.م · متبقي ' +
        UI.money(m.open) + '</div></div><div class="end"><span class="chip ok sm">مدفوع</span></div></div>';
    }
    if (m.perSession) out += '<div class="note">الحساب بالحصة: ' + UI.money(m.unit) + ' ج.م × ' + m.attended + ' حصة = ' + UI.money(m.due) + ' ج.م</div>';
    if (!m.perSession && (Store.isAdmin(Store.currentUser()) || Store.can(Store.currentUser(), 'payments'))) {
      out += '<div class="btn-row" style="margin-top:10px"><button class="btn ghost sm" data-code="' + s.code + '" onclick="Screens.sellPackage(this.dataset.code)">بيع باكدج</button></div>';
    }
    out += '</div>';

    out += '<div class="card"><div class="card-head"><h3>الغياب والتعويض</h3>' +
      '<a class="act teal" href="#/absences">السجل</a></div>';
    var abs = st.rows.filter(function (x) { return x.status !== 'حاضر'; });
    if (!abs.length) out += '<div class="empty">مفيش غياب</div>';
    abs.slice(0, 3).forEach(function (a) {
      out += '<div class="row"><span class="dot ' + (a.status === 'غائب' ? 'amber' : 'grey') + '"></span>' +
        '<div class="grow"><div class="t1">' + (a.status === 'غائب' ? 'غياب' : 'اعتذار') + ' ' + UI.niceDate(a.date) + '</div>' +
        '<div class="t2">' + (a.status === 'غائب' ? 'مستني حصة تعويض' : 'اتعذر قبل الحصة') + '</div></div></div>';
    });
    out += '</div>';

    out += '<a class="btn ghost" style="margin-bottom:12px" href="#/record/' + encodeURIComponent(s.code) + '">' + I('clock') + ' السجل الكامل</a>';
    out += '<div class="grid2"><a class="btn ghost" href="#/qr/' + encodeURIComponent(s.code) + '">' + I('qr') + ' كود الطالب</a>' +
      '<a class="btn ghost" href="#/messages/' + s.code + '">' + I('msg') + ' رسالة</a></div>';
    return out;
  };

  function esc(v) { return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }

  S.studentEdit = function (params) {
    var r = Store.student(params.code);
    if (!r) return '<div class="empty">مفيش طالب بالكود ده</div>';
    var s = r.student, groups = Store.allGroups();
    return '<a class="back" href="#/student/' + encodeURIComponent(s.code) + '">' + I('back') + ' ' + UI.esc(s.name) + '</a>' +
      '<div class="page-title">تعديل بيانات الطالب</div><div class="page-sub">كود ' + s.code + '</div>' +
      '<div class="card">' +
      '<label class="field"><span>اسم الطالب</span><input class="input" id="e_name" value="' + esc(s.name) + '"></label>' +
      '<label class="field"><span>موبايل الطالب</span><input class="input" id="e_phone" inputmode="tel" value="' + esc(s.phone) + '"></label>' +
      '<label class="field"><span>موبايل ولي الأمر</span><input class="input" id="e_parent" inputmode="tel" value="' + esc(s.parent) + '"></label>' +
      '<label class="field"><span>المجموعة</span><select class="input" id="e_group">' +
      groups.map(function (g) { return '<option ' + (g.name === s.group ? 'selected' : '') + '>' + UI.esc(g.name) + '</option>'; }).join('') +
      '</select></label>' +
      '<label class="field"><span>الصف</span><input class="input" id="e_grade" value="' + esc(s.grade) + '"></label>' +
      '<label class="field"><span>نظام الدفع</span><select class="input" id="e_pay">' +
      '<option value="monthly" ' + (s.paySystem === 'session' ? '' : 'selected') + '>باكدج شهري</option>' +
      '<option value="session" ' + (s.paySystem === 'session' ? 'selected' : '') + '>بالحصة</option></select></label>' +
      '<label class="field"><span>سعر خاص (اختياري)</span><input class="input" id="e_price" inputmode="numeric" value="' +
      (s.customPrice === null || s.customPrice === undefined ? '' : s.customPrice) + '" placeholder="فاضية = السعر العام"></label>' +
      '<button class="btn primary" onclick="Screens.saveEditStudent(\'' + s.code + '\')">حفظ التعديل</button>' +
      (Store.isAdmin(Store.currentUser()) ? '' : '<div class="note">تعديل بيانات طالب موجود بيتبعت طلب للأدمن، ومش بيتنفّذ غير لما يوافق.</div>') +
      '</div>';
  };

  S.saveEditStudent = function (code) {
    var r = Store.student(code);
    if (!r) return UI.toast('مفيش طالب بالكود ده');
    var s = r.student;
    var name = (document.getElementById('e_name').value || '').trim();
    if (!name) return UI.toast('اكتب اسم الطالب');
    var ph = egMobile(document.getElementById('e_phone').value);
    if (ph === null) return UI.toast('موبايل الطالب مش صح — 01 وبعده 8 أرقام، مثال 01012345678');
    var pa = egMobile(document.getElementById('e_parent').value);
    if (pa === null) return UI.toast('موبايل ولي الأمر مش صح — 01 وبعده 8 أرقام، مثال 01012345678');
    var pay = {
      name: name, phone: ph, parent: pa,
      group: document.getElementById('e_group').value,
      grade: (document.getElementById('e_grade').value || '').trim(),
      paySystem: (document.getElementById('e_pay') || {}).value || 'monthly',
      customPrice: (document.getElementById('e_price') || {}).value || ''
    };
    if (!Store.isAdmin(Store.currentUser()) && Store.createRequest) {
      var gid = (window.DB_LIVE && DB_LIVE.groupIds || {})[pay.group] || s.groupId;
      Store.createRequest('edit', 'students', s.id, {
        label: 'تعديل بيانات ' + pay.name,
        changes: { name: pay.name, phone: pay.phone, parent_phone: pay.parent, grade: pay.grade, group_id: gid,
          pay_system: pay.paySystem, custom_price: pay.customPrice === '' ? null : Number(pay.customPrice) }
      }, '').then(function () {
        UI.toast('اتبعث طلب تعديل للأدمن');
        location.hash = '#/student/' + code;
      }).catch(function (e) { UI.toast('مش عارفين نبعت الطلب: ' + (e && e.message ? e.message : '')); });
      return;
    }
    Store.saveStudent({
      id: s.id, code: s.code, name: pay.name, phone: pay.phone, parent: pay.parent,
      group: pay.group, grade: pay.grade, paySystem: pay.paySystem, customPrice: pay.customPrice,
      joined: s.joined, status: s.status
    }).then(function () {
      UI.toast('اتحفظ التعديل');
      location.hash = '#/student/' + code;
    }).catch(function (e) { UI.toast('مش عارفين نحفظ: ' + (e && e.message ? e.message : '')); });
  };

  S.delGrade = function (id, name) {
    if (!Store.isAdmin(Store.currentUser()) && Store.createRequest) {
      return UI.confirmSheet('طلب مسح الدرجة؟', 'هيبعت طلب للأدمن يمسح درجة ' + UI.esc(name) + '.', function () {
        Store.createRequest('cancel', 'grades', id, { label: 'مسح درجة ' + name }, '')
          .then(function () { UI.toast('اتبعث الطلب للأدمن'); })
          .catch(function (e) { UI.toast('مش عارفين: ' + (e && e.message ? e.message : '')); });
      });
    }
    UI.confirmSheet('مسح الدرجة؟', 'هتتشال درجة ' + UI.esc(name) + ' والمتوسط يتحدث لوحده.', function () {
      Store.deleteGrade(id).then(function () { UI.toast('اتمسحت الدرجة'); })
        .catch(function (e) { UI.toast('مش عارفين نمسح: ' + (e && e.message ? e.message : '')); });
    });
  };

  S.sellPackage = function (code) {
    var cfg = Store.settings();
    UI.sheet('<h3>بيع باكدج</h3><div class="muted small" style="margin-bottom:10px">باكدج حصص في الشهر. كل حصة حضور بتتخصم من حصص الباكدج.</div>' +
      '<label class="field"><span>عدد الحصص</span><input class="input" id="pk_sessions" inputmode="numeric" value="4"></label>' +
      '<label class="field"><span>السعر (ج.م)</span><input class="input" id="pk_amount" inputmode="numeric" value="' + cfg.monthPrice + '"></label>' +
      '<label class="field"><span>طريقة الدفع</span><select class="input" id="pk_method"><option>كاش</option><option>فودافون كاش</option><option>إنستاباي</option><option>تحويل بنكي</option><option>فيزا</option></select></label>' +
      '<label class="field"><span>رقم الإيصال (اختياري)</span><input class="input" id="pk_receipt"></label>' +
      '<button class="btn primary" data-code="' + code + '" onclick="Screens.savePackage(this.dataset.code)">تم البيع</button>');
  };
  S.savePackage = function (code) {
    var sessions = Number((document.getElementById('pk_sessions') || {}).value || 4);
    var amount = Number((document.getElementById('pk_amount') || {}).value || 0);
    if (!amount) return UI.toast('اكتب سعر الباكدج');
    UI.toast('بنحفظ…');
    Store.sellPackage(code, amount, sessions,
      (document.getElementById('pk_method') || {}).value || 'كاش',
      ((document.getElementById('pk_receipt') || {}).value || '').trim())
      .then(function () { UI.closeSheet(); UI.toast('اتسجل الباكدج والدفعة'); App.render(); })
      .catch(function (e) { UI.toast('مش عارفين نحفظ: ' + (e && e.message ? e.message : '')); });
  };

  S.record = function (params) {
    var r = Store.studentRecord ? Store.studentRecord(params.code) : null;
    if (!r) return '<div class="empty">مفيش طالب بالكود ده</div>';
    var s = r.student;
    var out = '<a class="back" href="#/student/' + encodeURIComponent(s.code) + '">' + I('back') + ' ' + UI.esc(s.name) + '</a>' +
      '<div class="page-title">سجل الطالب</div><div class="page-sub">كود ' + s.code + ' · ' + UI.esc(s.group) + '</div>';

    out += '<div class="card"><div class="card-head"><h3>الحصص اللي حضرها</h3><span class="badge teal">' + r.attendance.filter(function (a) { return a.status === 'حاضر'; }).length + '</span></div>';
    if (!r.attendance.length) out += '<div class="empty">مفيش حضور مسجل</div>';
    r.attendance.slice(0, 40).forEach(function (a) {
      out += '<div class="row"><span class="dot ' + (a.status === 'حاضر' ? '' : a.status === 'غائب' ? 'red' : 'amber') + '"></span>' +
        '<div class="grow"><div class="t1">' + UI.dayName(a.date) + ' ' + UI.niceDate(a.date) + '</div><div class="t2">' + UI.esc(a.group) + '</div></div>' +
        '<div class="end">' + UI.statusChip(a.status) + '</div></div>';
    });
    out += '</div>';

    var center = r.makeups.filter(function (m) { return m.mode === 'center'; });
    out += '<div class="card"><div class="card-head"><h3>تعويضات في سنتر تاني</h3><span class="badge">' + center.length + '</span></div>';
    if (!center.length) out += '<div class="empty">مفيش</div>';
    center.forEach(function (m) {
      out += '<div class="row"><span class="dot"></span><div class="grow"><div class="t1">' + UI.esc(m.group) + '</div>' +
        '<div class="t2">' + UI.niceDate(m.date) + '</div></div><div class="end"><span class="chip ' + (m.status === 'done' ? 'ok' : 'warn') + ' sm">' + (m.status === 'done' ? 'اتعمل' : 'مستني') + '</span></div></div>';
    });
    out += '</div>';

    var online = r.makeups.filter(function (m) { return m.mode === 'online'; });
    out += '<div class="card"><div class="card-head"><h3>تعويضات أونلاين</h3><span class="badge">' + online.length + '</span></div>';
    if (!online.length) out += '<div class="empty">مفيش</div>';
    online.forEach(function (m) {
      out += '<div class="row"><span class="dot"></span><div class="grow"><div class="t1">أونلاين</div>' +
        '<div class="t2">' + UI.niceDate(m.date) + '</div></div><div class="end"><span class="chip ' + (m.status === 'done' ? 'ok' : 'warn') + ' sm">' + (m.status === 'done' ? 'اتعمل' : 'مستني') + '</span></div></div>';
    });
    out += '</div>';

    out += '<div class="card"><div class="card-head"><h3>كل الدرجات</h3><span class="badge teal">' + r.grades.length + '</span></div>';
    if (!r.grades.length) out += '<div class="empty">مفيش درجات</div>';
    r.grades.forEach(function (g) {
      var label = g.kind === 'session' ? 'درجة حصة' : g.kind === 'makeup' ? 'حصة تعويض' : (g.exam || 'امتحان شامل');
      out += '<div class="row"><span class="dot"></span><div class="grow"><div class="t1">' + UI.esc(label) + '</div>' +
        '<div class="t2">' + UI.niceDate(g.date) + (g.kind === 'makeup' ? '' : ' · من ' + g.max) + '</div></div>' +
        '<div class="end"><span class="chip ' + (g.kind === 'makeup' ? 'warn' : 'ok') + '">' + (g.kind === 'makeup' ? 'تعويض' : g.score) + '</span></div></div>';
    });
    out += '</div>';
    return out;
  };

  S.studentNew = function () {
    var groups = Store.allGroups();
    return '<a class="back" href="#/students">' + I('back') + ' كل الطلاب</a>' +
      '<div class="page-title">إضافة طالب</div><div class="page-sub">الكود بيتولد لوحده لو سيبته فاضي</div>' +
      '<div class="card"><label class="field"><span>اسم الطالب</span><input class="input" id="f_name"></label>' +
      '<label class="field"><span>موبايل الطالب</span><input class="input" id="f_phone" inputmode="tel"></label>' +
      '<label class="field"><span>موبايل ولي الأمر</span><input class="input" id="f_parent" inputmode="tel"></label>' +
      '<label class="field"><span>المجموعة</span><select class="input" id="f_group">' +
      groups.map(function (g) { return '<option>' + UI.esc(g.name) + '</option>'; }).join('') + '</select></label>' +
      '<label class="field"><span>الصف</span><input class="input" id="f_grade" value="تالته ثانوي"></label>' +
      '<label class="field"><span>نظام الدفع</span><select class="input" id="f_pay">' +
      '<option value="monthly">باكدج شهري</option><option value="session">بالحصة</option></select></label>' +
      '<label class="field"><span>سعر خاص (اختياري)</span><input class="input" id="f_price" inputmode="numeric" placeholder="فاضية = السعر العام"></label>' +
      '<button class="btn primary" onclick="Screens.saveNewStudent()">حفظ الطالب</button></div>';
  };

  function egMobile(v) {
    var d = String(v || '').replace(/\D/g, '');
    if (!d) return '';
    if (d.indexOf('00') === 0) d = d.slice(2);
    if (d.indexOf('20') === 0 && d.length > 11) d = d.slice(2);
    if (d.length === 10 && d.charAt(0) === '1') d = '0' + d;
    return /^01[0125]\d{8}$/.test(d) ? d : null;
  }
  S.saveNewStudent = function () {
    var name = (document.getElementById('f_name').value || '').trim();
    if (!name) return UI.toast('اكتب اسم الطالب');
    var ph = egMobile(document.getElementById('f_phone').value);
    if (ph === null) return UI.toast('موبايل الطالب مش صح — 01 وبعده 8 أرقام، مثال 01012345678');
    var pa = egMobile(document.getElementById('f_parent').value);
    if (pa === null) return UI.toast('موبايل ولي الأمر مش صح — 01 وبعده 8 أرقام، مثال 01012345678');
    var max = 0;
    Store.students().forEach(function (s) { max = Math.max(max, Number(s.code) || 0); });
    UI.toast('بنحفظ…');
    Store.saveStudent({
      code: String(max + 1), name: name,
      phone: ph,
      parent: pa,
      group: document.getElementById('f_group').value,
      grade: (document.getElementById('f_grade').value || '').trim(),
      paySystem: (document.getElementById('f_pay') || {}).value || 'monthly',
      customPrice: (document.getElementById('f_price') || {}).value || '',
      joined: UI.todayISO(), status: 'منتظم'
    }).then(function () {
      UI.toast('اتحفظ الطالب');
      location.hash = '#/students';
    }).catch(function (e) {
      UI.toast('مش عارفين نحفظ: ' + (e && e.message ? e.message : ''));
    });
  };

  S.grades = function (params) {
    var r = Store.student(params.code);
    if (!r) return '<div class="empty">مفيش طالب</div>';
    var s = r.student, g = r.grades;
    var out = '<a class="back" href="#/student/' + encodeURIComponent(s.code) + '">' + I('back') + ' ' + UI.esc(s.name) + '</a>' +
      '<div class="page-title">الدرجات</div><div class="page-sub">' + UI.esc(s.group) + ' · مادة واحدة</div>';

    out += '<div class="hero"><div style="flex:1">' +
      '<div class="label">' + UI.esc(s.group) + '</div>' +
      '<div style="font-size:17px;font-weight:700;margin:2px 0 4px">' + g.sessions.length + ' حصة' + (g.sessions[0] ? ' · من ' + g.sessions[0].max : '') + '</div>' +
      '<div class="sub">' + (g.full.length ? 'الامتحان الشامل ' + g.full[0].score + ' من ' + g.full[0].max : 'مفيش امتحان شامل') + '</div></div>' +
      UI.ring(g.pct, { honey: true, cap: 'متوسط الحصص' }) + '</div>';

    out += '<div class="card"><div class="card-head"><h3>درجات الحصص</h3>' +
      '<a class="act" onclick="Screens.addGrade(\'' + s.code + '\',\'session\')">+ سجّل درجة</a></div>';
    if (!g.sessions.length) out += '<div class="empty">مفيش درجات</div>';
    g.sessions.forEach(function (x) {
      out += '<div class="row"><span class="dot"></span><div class="grow"><div class="t1">حصة ' + UI.niceDate(x.date) + '</div>' +
        '<div class="t2">من ' + x.max + '</div></div><div class="end"><span class="chip ok">' + x.score + '</span></div>' +
        (Store.isAdmin(Store.currentUser()) ? '<button class="chip no sm" data-name="' + UI.esc(s.name) + '" onclick="Screens.delGrade(\'' + x.id + '\', this.dataset.name)">مسح</button>' : '') + '</div>';
    });
    out += '<div class="note">الحصص أسبوعية وبتتأجل أحيانًا، والحصة اللي ما اتسجلتش بتفضل ظاهرة ناقصة.</div></div>';

    out += '<div class="card"><div class="card-head"><h3>الامتحانات الشاملة</h3>' +
      '<a class="act" onclick="Screens.addGrade(\'' + s.code + '\',\'full\')">+ امتحان جديد</a></div>';
    if (!g.full.length) out += '<div class="empty">مفيش امتحان شامل</div>';
    g.full.forEach(function (x) {
      out += '<div class="row"><span class="dot ' + (x.score >= x.max * 0.5 ? '' : 'grey') + '"></span>' +
        '<div class="grow"><div class="t1">' + x.exam + '</div><div class="t2">' + UI.niceDate(x.date) + ' · من ' + x.max + '</div></div>' +
        '<div class="end"><span class="chip ' + (x.score >= x.max * 0.5 ? 'on' : 'no') + '">' + x.score + '</span></div>' +
        (Store.isAdmin(Store.currentUser()) ? '<button class="chip no sm" data-name="' + UI.esc(s.name) + '" onclick="Screens.delGrade(\'' + x.id + '\', this.dataset.name)">مسح</button>' : '') + '</div>';
    });
    out += '</div>';
    return out;
  };

  S.addGrade = function (code, kind) {
    UI.sheet('<h3>' + (kind === 'full' ? 'امتحان شامل' : 'درجة حصة') + '</h3>' +
      '<label class="field"><span>التاريخ</span><input class="input" type="date" id="g_date" value="' + UI.todayISO() + '"></label>' +
      '<label class="field"><span>الدرجة</span><input class="input" id="g_score" inputmode="numeric"></label>' +
      '<label class="field"><span>من</span><input class="input" id="g_max" inputmode="numeric" value="' + (kind === 'full' ? 100 : 20) + '"></label>' +
      (kind === 'full' ? '<label class="field"><span>اسم الامتحان</span><input class="input" id="g_exam" value="الامتحان الشامل"></label>' : '') +
      '<button class="btn primary" onclick="Screens.saveGrade(\'' + code + '\',\'' + kind + '\')">حفظ</button>');
  };

  S.saveGrade = function (code, kind) {
    var score = document.getElementById('g_score').value;
    if (score === '') return UI.toast('اكتب الدرجة');
    var max = document.getElementById('g_max').value || (kind === 'full' ? 100 : 20);
    var exam = kind === 'full' ? (document.getElementById('g_exam').value || 'امتحان شامل') : 'درجة الحصة';
    Store.saveGrade(code, document.getElementById('g_date').value, score, max, kind, exam).then(function () {
      UI.closeSheet(); UI.toast('اتحفظت الدرجة'); App.render();
    }).catch(function (e) { UI.toast('مش عارفين نحفظ: ' + (e && e.message ? e.message : '')); });
  };

  S.qr = function (params) {
    var r = Store.student(params.code);
    if (!r) return '<div class="empty">مفيش طالب</div>';
    var s = r.student;
    return '<a class="back" href="#/student/' + encodeURIComponent(s.code) + '">' + I('back') + ' ' + UI.esc(s.name) + '</a>' +
      '<div class="page-title">كود الطالب</div><div class="page-sub">نفس الكود بيفتح الكرت وبيتسجل بيه الحضور</div>' +
      '<div class="card" style="text-align:center"><div class="qr" id="qrbox" style="max-width:260px"></div>' +
      '<div style="margin-top:14px;font-size:20px;font-weight:800">' + UI.esc(s.name) + '</div>' +
      '<div class="muted">كود ' + s.code + ' · ' + UI.esc(s.group) + '</div>' +
      '<div class="note">الكود ده ثابت للطالب. اطبعه أو صوّره، والمسح بيفتح الكرت على طول.</div></div>';
  };

  S.scan = function () {
    return '<div class="page-title">مسح الكود</div><div class="page-sub">وجّه الكاميرا على كود الطالب</div>' +
      '<div class="card tight"><div class="cam" id="cam"><video id="video" playsinline muted></video>' +
      '<div class="frame"></div><div class="hint">حط الكود جوه المربع</div></div>' +
      '<div class="btn-row"><button class="btn ghost" onclick="Screens.scanStop()">قفّل الكاميرا</button>' +
      '<button class="btn primary" onclick="Screens.scanStart()">شغّل الكاميرا</button></div></div>' +
      '<div class="card"><div class="card-head"><h3>أو اكتب الكود</h3></div>' +
      '<div style="display:flex;gap:8px"><input class="input" id="manual_code" inputmode="numeric" placeholder="كود الطالب">' +
      '<button class="btn primary" style="width:auto;padding:11px 16px" onclick="Screens.openCode()">افتح</button></div>' +
      '<div class="note">لو الكاميرا مش مسموحة، اكتب الكود وافتح الكرت.</div></div>';
  };

  S.openCode = function () {
    var c = (document.getElementById('manual_code').value || '').trim();
    if (!c) return UI.toast('اكتب الكود');
    var r = Store.student(c);
    if (!r) return UI.toast('مفيش طالب بالكود ده');
    location.hash = '#/student/' + c;
  };

  var stream = null, raf = null, detector = null;
  S.scanStart = function () {
    var v = document.getElementById('video');
    if (!v) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return UI.toast('الكاميرا مش متاحة على الجهاز ده');
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(function (st) {
      stream = st; v.srcObject = st; v.play();
      if ('BarcodeDetector' in window) {
        detector = new window.BarcodeDetector({ formats: ['qr_code'] });
        loop();
      } else {
        UI.toast('المتصفح ده مش بيفك الكود لوحده — اكتب الكود تحت');
      }
    }).catch(function () { UI.toast('لازم تسمح بالكاميرا'); });
  };
  function loop() {
    var v = document.getElementById('video');
    if (!v || !detector) return;
    detector.detect(v).then(function (codes) {
      if (codes && codes.length) {
        var val = codes[0].rawValue || '';
        var m = val.match(/(\d{1,6})/);
        S.scanStop();
        if (m && Store.student(m[1])) { UI.toast('اتفتح كرت الطالب'); location.hash = '#/student/' + m[1]; }
        else UI.toast('الكود مش لطالب عندنا');
        return;
      }
      raf = requestAnimationFrame(loop);
    }).catch(function () { raf = requestAnimationFrame(loop); });
  }
  S.scanStop = function () {
    if (raf) cancelAnimationFrame(raf);
    raf = null;
    if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
    stream = null;
  };
})();
