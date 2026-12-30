/* store.js — البيانات كلها بتعدي من هنا.
   دلوقتي: وضع تجريبي (localStorage) لأن طبقة التخزين لسه بتتحدد.
   لما تتحدد: بنحط عنوان الـAPI في config.js والوضع بيتحول لـlive لوحده،
   وكل الشاشات بتفضل زي ما هي لأنها بتكلم Store بس. */
(function () {
  'use strict';

  var KEY = 'groupsapp.v1';
  var GROUPS = [
    { name: 'نيو ابيكس جانكليز', day: 'الثلاثاء', time: '4:00 م', place: 'نيو ابيكس' },
    { name: 'الزهراوي فيكتوريا', day: 'الثلاثاء', time: '6:00 م', place: 'الزهراوي' },
    { name: 'دار العلوم سيدي بشر', day: 'الثلاثاء', time: '7:30 م', place: 'دار العلوم' },
    { name: 'الصخرة ميامي', day: 'الأربعاء', time: '5:00 م', place: 'الصخرة' },
    { name: 'نولدج محرم بيه _ الأحد', day: 'الأحد', time: '4:30 م', place: 'نولدج' },
    { name: 'نولدج محرم بيه _ التلات', day: 'الثلاثاء', time: '6:30 م', place: 'نولدج' },
    { name: 'اصاله ميامي', day: 'الخميس', time: '5:30 م', place: 'اصاله' },
    { name: 'الاقصي بلازا', day: 'السبت', time: '4:00 م', place: 'الاقصي' }
  ];

  // الطلاب الحقيقيين من شيت الطلاب (الأسماء والكود والمجموعة). باقي الأرقام تجريبية.
  // بيانات تجريبية بالكامل: أسماء وأرقام وهمية. أسماء المجموعات الحقيقية بس (مش بيانات شخصية).
  var RAW = [
    ['1','أحمد سمير فتحي','01000000001','01000000101','نيو ابيكس جانكليز'],
    ['2','منى خالد الشريف','01000000002','01000000102','نولدج محرم بيه _ الأحد'],
    ['3','يوسف عماد الدين','01000000003','01000000103','الاقصي بلازا'],
    ['4','سارة حسام عابد','01000000004','01000000104','الصخرة ميامي'],
    ['5','كريم مصطفى زكي','01000000005','01000000105','نيو ابيكس جانكليز'],
    ['6','نورهان سيد عبد الله','01000000006','01000000106','دار العلوم سيدي بشر'],
    ['7','مازن طارق حجازي','01000000007','01000000107','الصخرة ميامي'],
    ['8','هبة أشرف سليم','01000000008','01000000108','نيو ابيكس جانكليز'],
    ['9','زياد وليد منصور','01000000009','01000000109','الصخرة ميامي'],
    ['10','رنا إبراهيم فؤاد','01000000010','01000000110','نيو ابيكس جانكليز'],
    ['11','عمرو صلاح الدين','01000000011','01000000111','دار العلوم سيدي بشر'],
    ['12','لميس عادل رشدي','01000000012','01000000112','الاقصي بلازا'],
    ['13','حسن علي مبروك','01000000013','01000000113','نيو ابيكس جانكليز'],
    ['14','دنيا مجدي شوقي','01000000014','01000000114','نولدج محرم بيه _ التلات'],
    ['15','طارق نبيل عثمان','01000000015','01000000115','نيو ابيكس جانكليز'],
    ['16','شيماء رامي قنديل','01000000016','01000000116','دار العلوم سيدي بشر'],
    ['17','إياد فتحي الجندي','01000000017','01000000117','الزهراوي فيكتوريا'],
    ['18','بسنت هاني مرسي','01000000018','01000000118','نولدج محرم بيه _ الأحد'],
    ['19','مروان أحمد بدوي','01000000019','01000000119','دار العلوم سيدي بشر'],
    ['20','جنى شريف البنا','01000000020','01000000120','الصخرة ميامي'],
    ['21','آدم خالد سعيد','01000000021','01000000121','الزهراوي فيكتوريا'],
    ['22','روان أيمن غانم','01000000022','01000000122','اصاله ميامي'],
    ['23','سيف الدين ماهر','01000000023','01000000123','نيو ابيكس جانكليز'],
    ['24','ميار حسين عوض','01000000024','01000000124','اصاله ميامي'],
    ['25','حمزة إسلام رفعت','01000000025','01000000125','نيو ابيكس جانكليز'],
    ['26','فاطمة ياسر الحلواني','01000000026','01000000126','دار العلوم سيدي بشر'],
    ['27','أنس محمود صابر','01000000027','01000000127','الصخرة ميامي'],
    ['28','ليلى وائل الشامي','01000000028','01000000128','الاقصي بلازا'],
    ['29','معاذ أحمد الغزالي','01000000029','01000000129','نولدج محرم بيه _ التلات'],
    ['30','سلمى عاطف زهران','01000000030','01000000130','نولدج محرم بيه _ التلات'],
  ];

  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function shift(days) {
    var d = new Date(); d.setDate(d.getDate() - days);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function uid(p) { return (p || 'id') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  function seed() {
    var students = RAW.map(function (r, i) {
      return {
        code: r[0], name: r[1], phone: r[2], parent: r[3],
        grade: 'تالته ثانوي', group: r[4],
        joined: '2026-10-' + pad(2 + (i % 20)),
        status: 'منتظم'
      };
    });

    var users = [
      { email: 'petupiieo@gmail.com', name: 'ياسين اشرف', role: 'ADMIN', active: true, parts: [], scope: { type: 'all', groups: [] }, level: 'edit' },
      { email: 'yasmin@assist.local', name: 'ياسمين', role: 'ASSISTANT', active: true,
        parts: ['students', 'attendance', 'grades'], scope: { type: 'groups', groups: ['نيو ابيكس جانكليز'] }, level: 'edit' },
      { email: 'mahmoud@assist.local', name: 'محمود', role: 'ASSISTANT', active: true,
        parts: ['payments', 'payfollow'], scope: { type: 'all', groups: [] }, level: 'add' },
      { email: 'sara@assist.local', name: 'سارة', role: 'ASSISTANT', active: true,
        parts: ['contact', 'messages'], scope: { type: 'groups', groups: ['دار العلوم سيدي بشر'] }, level: 'add' }
    ];

    // حضور تجريبي لآخر 4 حصص لكل مجموعة (عشان الشاشات تبان حية، ومكتوب إنها تجريبية)
    var att = [];
    [shift(7), shift(14), shift(21), shift(28)].forEach(function (d, di) {
      GROUPS.forEach(function (g) {
        students.filter(function (s) { return s.group === g.name; }).forEach(function (s, si) {
          var r = (si * 7 + di * 3) % 11;
          var status = r === 3 ? 'غائب' : r === 8 ? 'معتذر' : 'حاضر';
          att.push({ id: uid('att'), date: d, group: g.name, code: s.code, name: s.name, status: status, by: 'ياسين اشرف', at: d + ' 18:00' });
        });
      });
    });

    var grades = [];
    students.forEach(function (s, si) {
      [shift(7), shift(14), shift(21), shift(28)].forEach(function (d, di) {
        if ((si + di) % 9 === 4) return; // حصة من غير درجة = ناقصة
        grades.push({ id: uid('gr'), date: d, group: s.group, code: s.code, name: s.name,
          score: 12 + ((si * 3 + di * 5) % 9), max: 20, exam: 'درجة الحصة', kind: 'session', by: 'ياسين اشرف' });
      });
    });
    students.slice(0, 12).forEach(function (s, i) {
      grades.push({ id: uid('gr'), date: shift(20), group: s.group, code: s.code, name: s.name,
        score: 55 + ((i * 7) % 45), max: 100, exam: 'الامتحان الشامل — ديسمبر', kind: 'full', by: 'ياسين اشرف' });
    });

    var payments = [];
    students.forEach(function (s, i) {
      if (i % 5 === 2) return; // لسه ما دفعش
      var amount = 250;
      payments.push({ id: uid('pay'), date: shift(5 + (i % 9)), code: s.code, name: s.name, group: s.group,
        month: 'ديسمبر', amount: amount, method: i % 3 === 0 ? 'كاش' : 'فودافون كاش', note: '', by: 'ياسين اشرف' });
    });

    var log = [
      { id: uid('lg'), at: shift(1) + ' 19:12', by: 'ياسمين', email: 'yasmin@assist.local', action: 'حفظ حضور', detail: 'نيو ابيكس جانكليز — 8 طلاب' },
      { id: uid('lg'), at: shift(1) + ' 19:40', by: 'محمود', email: 'mahmoud@assist.local', action: 'تسجيل دفعة', detail: 'سارة محمد — 250 ج.م — ديسمبر' },
      { id: uid('lg'), at: shift(2) + ' 20:05', by: 'ياسين اشرف', email: 'petupiieo@gmail.com', action: 'تعديل صلاحيات', detail: 'سارة: متابعة التواصل والرسائل — دار العلوم سيدي بشر' }
    ];

    return {
      mode: 'demo',
      settings: { monthPrice: 250, sessionPrice: 80, alertAfter: 3, yearStart: '2026-09-01' },
      groups: GROUPS,
      students: students,
      users: users,
      attendance: att,
      grades: grades,
      payments: payments,
      log: log,
      messages: [],
      session: null
    };
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    var s = seed();
    save(s);
    return s;
  }
  function save(db) {
    try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {}
  }
  function reset() { try { localStorage.removeItem(KEY); } catch (e) {} }

  /* ---------- الصلاحيات ---------- */
  var PARTS = [
    { key: 'students', label: 'الطلاب' },
    { key: 'attendance', label: 'تسجيل الحضور' },
    { key: 'absences', label: 'الغياب والتعويضات' },
    { key: 'grades', label: 'الدرجات' },
    { key: 'payments', label: 'المدفوعات' },
    { key: 'payfollow', label: 'متابعة الدفع' },
    { key: 'contact', label: 'متابعة التواصل' },
    { key: 'messages', label: 'الرسائل' },
    { key: 'reports', label: 'التقارير' },
    { key: 'log', label: 'السجل' }
  ];
  var LEVELS = [
    { key: 'view', label: 'يشوف بس' },
    { key: 'add', label: 'يشوف ويضيف' },
    { key: 'edit', label: 'يشوف ويضيف ويعدل' }
  ];

  function isAdmin(u) { return u && u.role === 'ADMIN'; }
  function can(u, part) {
    if (!u) return false;
    if (isAdmin(u)) return true;
    return (u.parts || []).indexOf(part) !== -1;
  }
  function inScope(u, group) {
    if (!u) return false;
    if (isAdmin(u)) return true;
    if (!group) return true;
    var sc = u.scope || { type: 'all', groups: [] };
    if (sc.type === 'all') return true;
    return (sc.groups || []).indexOf(group) !== -1;
  }
  function canWrite(u) { return !!u && (isAdmin(u) || (u.level === 'add' || u.level === 'edit')); }
  function canEdit(u) { return !!u && (isAdmin(u) || u.level === 'edit'); }

  /* ---------- واجهة البيانات ---------- */
  var DB = load();

  function session() { return DB.session; }
  function setSession(s) { DB.session = s; save(DB); }
  function clearSession() { DB.session = null; save(DB); }

  function currentUser() {
    var s = DB.session;
    if (!s) return null;
    var u = DB.users.filter(function (x) { return x.email.toLowerCase() === String(s.email).toLowerCase(); })[0];
    return u || null;
  }

  function visibleStudents() {
    var u = currentUser();
    return DB.students.filter(function (s) { return inScope(u, s.group); });
  }

  function scopedGroups() {
    var u = currentUser();
    return DB.groups.filter(function (g) { return inScope(u, g.name); });
  }

  function attendanceFor(date, group) {
    return DB.attendance.filter(function (a) { return a.date === date && a.group === group; });
  }

  function studentStats(code) {
    var a = DB.attendance.filter(function (x) { return x.code === code; });
    var present = a.filter(function (x) { return x.status === 'حاضر'; }).length;
    var absent = a.filter(function (x) { return x.status === 'غائب'; }).length;
    var excused = a.filter(function (x) { return x.status === 'معتذر'; }).length;
    var total = a.length;
    var pct = total ? Math.round((present / total) * 100) : null;
    return { present: present, absent: absent, excused: excused, total: total, pct: pct, rows: a };
  }

  function studentMoney(code) {
    var p = DB.payments.filter(function (x) { return x.code === code; });
    var paid = p.reduce(function (t, x) { return t + Number(x.amount || 0); }, 0);
    var due = Number(DB.settings.monthPrice || 0);
    var monthsPaid = {};
    p.forEach(function (x) { monthsPaid[x.month] = (monthsPaid[x.month] || 0) + Number(x.amount || 0); });
    return { paid: paid, rows: p, due: due, monthsPaid: monthsPaid, open: Math.max(0, due - paid) };
  }

  function studentGrades(code) {
    var g = DB.grades.filter(function (x) { return x.code === code; });
    var sessions = g.filter(function (x) { return x.kind === 'session'; });
    var full = g.filter(function (x) { return x.kind === 'full'; });
    var avg = sessions.length ? sessions.reduce(function (t, x) { return t + Number(x.score); }, 0) / sessions.length : null;
    var pct = avg === null ? null : Math.round((avg / (sessions[0] ? sessions[0].max : 20)) * 100);
    return { sessions: sessions, full: full, avg: avg, pct: pct };
  }

  function monthCollected() {
    var rows = DB.payments.filter(function (p) { return p.month === 'ديسمبر'; });
    return { amount: rows.reduce(function (t, p) { return t + Number(p.amount || 0); }, 0), count: rows.length };
  }

  function dashboard() {
    var st = visibleStudents();
    var groups = scopedGroups();
    var expected = st.length * Number(DB.settings.monthPrice || 0);
    var collected = 0;
    st.forEach(function (s) {
      DB.payments.forEach(function (p) { if (p.code === s.code && p.month === 'ديسمبر') collected += Number(p.amount || 0); });
    });
    var att = DB.attendance.filter(function (a) { return st.some(function (s) { return s.code === a.code; }); });
    var present = att.filter(function (a) { return a.status === 'حاضر'; }).length;
    var pct = att.length ? Math.round((present / att.length) * 100) : null;

    // محتاجين متابعة: غياب بدون تعويض 3 أو أكتر، أو متبقي فلوس
    var follow = [];
    st.forEach(function (s) {
      var a = studentStats(s.code);
      var m = studentMoney(s.code);
      if (a.absent >= Number(DB.settings.alertAfter || 3)) {
        follow.push({ code: s.code, name: s.name, kind: 'غياب', detail: a.absent + ' غياب بدون تعويض', tone: 'red' });
      } else if (m.open > 0 && m.paid === 0) {
        follow.push({ code: s.code, name: s.name, kind: 'فلوس', detail: 'ناقص ' + m.due + ' ج.م — ديسمبر', tone: 'amber' });
      }
    });

    var todayName = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][new Date().getDay()];
    var todaySessions = groups.filter(function (g) { return g.day === todayName; }).map(function (g) {
      var rows = attendanceFor(today(), g.name);
      return { group: g.name, time: g.time, place: g.place, done: rows.length > 0, count: rows.length,
        total: st.filter(function (s) { return s.group === g.name; }).length };
    });

    var perGroup = groups.map(function (g) {
      var ss = st.filter(function (s) { return s.group === g.name; });
      var a = DB.attendance.filter(function (x) { return x.group === g.name; });
      var pr = a.filter(function (x) { return x.status === 'حاضر'; }).length;
      var paid = 0;
      ss.forEach(function (s) { DB.payments.forEach(function (p) { if (p.code === s.code && p.month === 'ديسمبر') paid += Number(p.amount || 0); }); });
      var exp = ss.length * Number(DB.settings.monthPrice || 0);
      return { name: g.name, students: ss.length, pct: a.length ? Math.round((pr / a.length) * 100) : null,
        collected: paid, expected: exp, share: exp ? Math.round((paid / exp) * 100) : 0 };
    });

    return {
      students: st.length, groups: groups.length,
      expected: expected, collected: collected, open: Math.max(0, expected - collected),
      collectPct: expected ? Math.round((collected / expected) * 100) : 0,
      attendPct: pct, follow: follow.slice(0, 6), followCount: follow.length,
      todaySessions: todaySessions, perGroup: perGroup, month: 'ديسمبر'
    };
  }

  /* ---------- عمليات الكتابة (تجريبية) ---------- */
  function logIt(action, detail) {
    var u = currentUser();
    DB.log.unshift({ id: uid('lg'), at: today() + ' ' + new Date().toTimeString().slice(0, 5),
      by: u ? u.name : '—', email: u ? u.email : '', action: action, detail: detail || '' });
    save(DB);
  }

  var Store = {
    PARTS: PARTS, LEVELS: LEVELS,
    isAdmin: isAdmin, can: can, canWrite: canWrite, canEdit: canEdit, inScope: inScope,
    session: session, setSession: setSession, clearSession: clearSession, currentUser: currentUser,
    reset: function () { reset(); DB = load(); },
    settings: function () { return DB.settings; },
    saveSettings: function (patch) {
      Object.keys(patch || {}).forEach(function (k) { DB.settings[k] = patch[k]; });
      logIt('تعديل الإعدادات', 'اشتراك ' + DB.settings.monthPrice + ' · حصة ' + DB.settings.sessionPrice);
      save(DB); return true;
    },
    groups: function () { return scopedGroups(); },
    allGroups: function () { return DB.groups.slice(); },
    users: function () { return DB.users.slice(); },
    students: function (q, group) {
      var list = visibleStudents();
      if (group) list = list.filter(function (s) { return s.group === group; });
      if (q) {
        var t = String(q).trim();
        list = list.filter(function (s) { return s.name.indexOf(t) !== -1 || String(s.code).indexOf(t) !== -1 || (s.phone || '').indexOf(t) !== -1; });
      }
      return list.slice();
    },
    student: function (code) {
      var s = DB.students.filter(function (x) { return String(x.code) === String(code); })[0];
      if (!s) return null;
      return { student: s, stats: studentStats(code), money: studentMoney(code), grades: studentGrades(code) };
    },
    dashboard: dashboard,
    attendanceDay: function (group, date) {
      var list = visibleStudents().filter(function (s) { return s.group === group; });
      var rows = attendanceFor(date, group);
      return list.map(function (s) {
        var r = rows.filter(function (x) { return String(x.code) === String(s.code); })[0];
        return { code: s.code, name: s.name, status: r ? r.status : '', by: r ? r.by : '' };
      });
    },
    saveAttendance: function (group, date, rows) {
      DB.attendance = DB.attendance.filter(function (a) { return !(a.date === date && a.group === group); });
      var u = currentUser();
      rows.forEach(function (r) {
        if (!r.status) return;
        DB.attendance.push({ id: uid('att'), date: date, group: group, code: r.code, name: r.name,
          status: r.status, by: u ? u.name : '', at: today() });
      });
      logIt('حفظ حضور', group + ' — ' + rows.filter(function (r) { return r.status; }).length + ' طالب');
      return true;
    },
    saveGrade: function (code, date, score, max, kind, exam) {
      var s = DB.students.filter(function (x) { return String(x.code) === String(code); })[0];
      if (!s) return false;
      DB.grades = DB.grades.filter(function (g) { return !(g.code === code && g.date === date && g.kind === kind); });
      DB.grades.push({ id: uid('gr'), date: date, group: s.group, code: code, name: s.name,
        score: Number(score), max: Number(max || 20), exam: exam || (kind === 'full' ? 'امتحان شامل' : 'درجة الحصة'),
        kind: kind || 'session', by: (currentUser() || {}).name || '' });
      logIt('تسجيل درجة', s.name + ' — ' + score + '/' + (max || 20));
      return true;
    },
    savePayment: function (code, month, amount, method, note) {
      var s = DB.students.filter(function (x) { return String(x.code) === String(code); })[0];
      if (!s) return false;
      DB.payments.push({ id: uid('pay'), date: today(), code: code, name: s.name, group: s.group,
        month: month || 'ديسمبر', amount: Number(amount), method: method || 'كاش', note: note || '',
        by: (currentUser() || {}).name || '' });
      logIt('تسجيل دفعة', s.name + ' — ' + amount + ' ج.م — ' + (month || 'ديسمبر'));
      return true;
    },
    saveStudent: function (s) {
      var ex = DB.students.filter(function (x) { return String(x.code) === String(s.code); })[0];
      if (ex) Object.keys(s).forEach(function (k) { ex[k] = s[k]; });
      else DB.students.push(s);
      logIt(ex ? 'تعديل طالب' : 'إضافة طالب', s.name);
      save(DB);
      return true;
    },
    saveUser: function (u) {
      var ex = DB.users.filter(function (x) { return x.email === u.email; })[0];
      if (ex) Object.keys(u).forEach(function (k) { ex[k] = u[k]; });
      else DB.users.push(u);
      logIt(ex ? 'تعديل صلاحيات' : 'إضافة مساعد', u.name + ' — ' + (u.parts || []).length + ' جزء');
      save(DB);
      return true;
    },
    removeUser: function (email) {
      DB.users = DB.users.filter(function (x) { return x.email !== email; });
      logIt('حذف مساعد', email); save(DB); return true;
    },
    payments: function () {
      var codes = visibleStudents().map(function (s) { return String(s.code); });
      return DB.payments.filter(function (p) { return codes.indexOf(String(p.code)) !== -1; })
        .sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    },
    payFollow: function () {
      var st = visibleStudents();
      var month = 'ديسمبر';
      return st.map(function (s) {
        var paid = 0;
        DB.payments.forEach(function (p) { if (String(p.code) === String(s.code) && p.month === month) paid += Number(p.amount || 0); });
        var due = Number(DB.settings.monthPrice || 0);
        return { code: s.code, name: s.name, group: s.group, due: due, paid: paid, open: Math.max(0, due - paid) };
      }).sort(function (a, b) { return b.open - a.open; });
    },
    attendanceLog: function () {
      var codes = visibleStudents().map(function (s) { return String(s.code); });
      return DB.attendance.filter(function (a) { return codes.indexOf(String(a.code)) !== -1; })
        .slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    },
    absences: function () {
      return visibleStudents().map(function (s) {
        var st = studentStats(s.code);
        return { code: s.code, name: s.name, group: s.group, parent: s.parent,
          absent: st.absent, excused: st.excused, open: st.absent, status: st.absent >= 3 ? 'متابعة عاجلة' : st.absent ? 'متابعة' : 'منتظم',
          last: (st.rows.filter(function (r) { return r.status === 'غائب'; })[0] || {}).date || '' };
      }).filter(function (r) { return r.absent > 0; }).sort(function (a, b) { return b.absent - a.absent; });
    },
    missingSessions: function () {
      // حصص المجموعة اللي ما اتسجلش فيها درجة
      var out = [];
      scopedGroups().forEach(function (g) {
        var dates = {};
        DB.attendance.forEach(function (a) { if (a.group === g.name) dates[a.date] = 1; });
        Object.keys(dates).forEach(function (d) {
          var ss = visibleStudents().filter(function (s) { return s.group === g.name; });
          var missing = ss.filter(function (s) {
            return !DB.grades.some(function (x) { return x.code === s.code && x.date === d && x.kind === 'session'; });
          });
          if (missing.length) out.push({ group: g.name, date: d, count: missing.length, students: missing });
        });
      });
      return out.sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    },
    contact: function () {
      return visibleStudents().map(function (s) {
        var st = studentStats(s.code);
        var m = studentMoney(s.code);
        return { code: s.code, name: s.name, group: s.group, phone: s.phone, parent: s.parent,
          absent: st.absent, open: m.open, lastContact: '' };
      });
    },
    reports: function () {
      var d = dashboard();
      return { month: d.month, perGroup: d.perGroup, total: d };
    },
    audit: function () { return DB.log.slice(); },
    messageText: function (code, kind) {
      var r = this.student(code); if (!r) return '';
      var s = r.student, st = r.stats, m = r.money;
      if (kind === 'student') {
        return 'أهلاً ' + s.name.split(' ')[0] + ' 👋\n' +
          'حضورك ' + (st.pct === null ? '—' : st.pct + '%') + ' (' + st.present + ' حاضر من ' + st.total + ').\n' +
          (r.grades.avg ? 'متوسط درجاتك ' + r.grades.avg.toFixed(1) + ' من 20.\n' : '') +
          (m.open > 0 ? 'فاضل عليك ' + m.open + ' ج.م لشهر ' + 'ديسمبر' + '.\n' : '') +
          'أي حاجة محتاجها كلّمني.';
      }
      return 'أهلاً ولي أمر ' + s.name + '،\n' +
        'حضور ' + s.name.split(' ')[0] + ' ' + (st.pct === null ? '—' : st.pct + '%') + '، وغياب ' + st.absent + ' حصة.\n' +
        (m.open > 0 ? 'فاضل ' + m.open + ' ج.م لشهر ديسمبر.\n' : 'الاشتراك مسدد لشهر ديسمبر.\n') +
        'لو في أي استفسار أنا موجود.';
    }
  };

  window.Store = Store;
  window.PARTS = PARTS;
  window.LEVELS = LEVELS;
})();
