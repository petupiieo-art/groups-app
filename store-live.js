/* store-live.js — نفس واجهة Store بس على قاعدة البيانات.
   بيتحمّل بعد store.js: لو الإعدادات فيها عنوان سوبابيز ومفتاحها، بياخد مكان الوضع التجريبي.
   الشاشات ما بتتغيرش: بتقرا من نفس الذاكرة، والتحميل والكتابة بيحصلوا هنا. */
(function () {
  'use strict';
  if (!window.SB || !SB.isLive()) return;

  var DB = {
    students: [], groups: [], attendance: [], grades: [], payments: [], dues: [], requests: [], sessions: [], makeups: [],
    users: [], settings: {}, log: [], session: null, loaded: false
  };
  var MAP = {}; // code -> student id, group name -> id

  function num(v) { return Number(v || 0); }
  function iso(d) { return d; }

  var MONTH_NAMES = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  function monthKey(d) { d = d || new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2); }
  function monthLabel(d) { d = d || new Date(); return MONTH_NAMES[d.getMonth()]; }
  function payMonth(p) { return String((p && (p.paid_on || p.date)) || '').slice(0, 7); }

  function buildMaps() {
    MAP = {};
    DB.students.forEach(function (s) { MAP[s.code] = s.id; });
    DB.groupIds = {};
    DB.groups.forEach(function (g) { DB.groupIds[g.name] = g.id; });
  }

  function myUser() {
    var u = SB.user();
    if (!u) return null;
    var email = (u.email || '').toLowerCase();
    return DB.users.filter(function (x) { return x.email.toLowerCase() === email; })[0] || null;
  }

  async function load(only) {
    var want = function (k) { return !only || only.indexOf(k) !== -1; };
    var res = await Promise.all([
      want('groups') ? SB.select('groups', 'select=*&order=name') : null,
      want('students') ? SB.select('students', 'select=*&order=code') : null,
      want('attendance') ? SB.select('attendance', 'select=*,sessions(session_date,group_id),students(code,name)') : null,
      want('grades') ? SB.select('grades', 'select=*,exams(kind,title,exam_date,max_score,group_id),students(code,name)') : null,
      want('payments') ? SB.select('payments', 'select=*,students(code,name,group_id)&order=paid_on.desc') : null,
      want('staff') ? SB.select('staff', 'select=*,permissions(part,level),staff_groups(group_id)') : null,
      want('settings') ? SB.select('settings', 'select=key,value') : null,
      want('log') ? SB.select('audit_log', 'select=*&order=at.desc&limit=60') : null,
      want('exams') ? SB.select('exams', 'select=*,exam_groups(group_id),grades(student_id)&order=exam_date.desc') : null,
      want('requests') ? SB.select('requests', 'select=*&order=created_at.desc&limit=100') : null,
      want('dues') ? SB.select('dues', 'select=*') : null,
      want('sessions') ? SB.select('sessions', 'select=id,group_id,session_date&order=session_date') : null,
      want('makeups') ? SB.select('makeups', 'select=*&order=created_at.desc') : null
    ]);

    if (want('groups')) DB.groups = (res[0] || []).map(function (g) {
      return { id: g.id, name: g.name, day: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][g.day_of_week] || '', time: (g.start_time || '').slice(0, 5), place: g.place || '' };
    });

    if (want('students')) DB.students = (res[1] || []).map(function (s) {
      var g = DB.groups.filter(function (x) { return x.id === s.group_id; })[0];
      return { id: s.id, code: s.code, name: s.name, phone: s.phone || '', parent: s.parent_phone || '', grade: s.grade || '', group: g ? g.name : '', groupId: s.group_id, joined: s.joined_on, status: s.status,
        paySystem: s.pay_system || 'monthly', customPrice: s.custom_price === null || s.custom_price === undefined ? null : num(s.custom_price) };
    });

    if (want('attendance')) DB.attendance = (res[2] || []).map(function (a) {
      var g = DB.groups.filter(function (x) { return x.id === (a.sessions && a.sessions.group_id); })[0];
      return { id: a.id, date: a.sessions ? a.sessions.session_date : '', group: g ? g.name : '', code: a.students ? a.students.code : '', name: a.students ? a.students.name : '', status: a.status === 'present' ? 'حاضر' : a.status === 'absent' ? 'غائب' : 'معتذر', by: '', at: a.recorded_at };
    });

    if (want('grades')) DB.grades = (res[3] || []).map(function (x) {
      var e = x.exams || {};
      return { id: x.id, examId: x.exam_id, date: e.exam_date || '', group: '', code: x.students ? x.students.code : '', name: x.students ? x.students.name : '', score: num(x.score), max: num(e.max_score), exam: e.title || '', kind: e.kind === 'session' ? 'session' : e.kind === 'makeup' ? 'makeup' : 'full', by: '' };
    });

    if (want('payments')) DB.payments = (res[4] || []).map(function (p) {
      var g = DB.groups.filter(function (x) { return x.id === (p.students && p.students.group_id); })[0];
      return { id: p.id, date: p.paid_on, code: p.students ? p.students.code : '', name: p.students ? p.students.name : '', group: g ? g.name : '', month: MONTH_NAMES[Number(String(p.paid_on || '').slice(5, 7)) - 1] || '', amount: num(p.amount), method: p.method || 'كاش', receipt: p.receipt_no || '', note: p.note || '', by: '' };
    });

    if (want('staff')) DB.users = (res[5] || []).map(function (s) {
      return {
        id: s.id, email: s.email, name: s.full_name, role: s.role === 'admin' ? 'ADMIN' : 'ASSISTANT',
        parts: (s.permissions || []).map(function (p) { return p.part; }),
        level: (s.permissions || [])[0] ? (s.permissions[0].level || 'view') : 'view',
        scope: (function () {
          var names = (s.staff_groups || []).map(function (g) { return (DB.groups.filter(function (x) { return x.id === g.group_id; })[0] || {}).name; }).filter(Boolean);
          var all = DB.groups.length > 0 && names.length >= DB.groups.length;
          return { type: all ? 'all' : (names.length ? 'groups' : 'none'), groups: names };
        })(),
        active: s.active
      };
    });

    if (want('settings')) {
      DB.settings = {};
      (res[6] || []).forEach(function (r) { DB.settings[r.key] = r.value; });
      DB.settings.monthPrice = num(DB.settings.month_price || 250);
      DB.settings.sessionPrice = num(DB.settings.session_price || 80);
      DB.settings.alertAfter = num(DB.settings.alert_after || 3);
    }

    if (want('exams')) DB.exams = (res[8] || []).map(function (e) {
      var names = (e.exam_groups || []).map(function (eg) {
        var g = DB.groups.filter(function (x) { return x.id === eg.group_id; })[0];
        return g ? g.name : null;
      }).filter(Boolean);
      return { id: e.id, kind: e.kind, title: e.title || '', date: e.exam_date, max: num(e.max_score),
        details: e.details || '', groups: names, graded: (e.grades || []).length };
    });

    if (want('requests')) DB.requests = (res[9] || []).map(function (r) {
      var pl = r.payload || {};
      return { id: r.id, kind: r.kind, table: r.target_table, targetId: r.target_id, payload: pl, label: pl.label || '', reason: r.reason || '', status: r.status, by: r.requested_by, at: r.created_at };
    });
    if (want('dues')) DB.dues = (res[10] || []).map(function (d) {
      return { id: d.id, student_id: d.student_id, period: d.period, kind: d.kind, amount: num(d.amount), sessions_total: d.sessions_total, sessions_used: d.sessions_used };
    });

    if (want('sessions')) DB.sessions = (res[11] || []).map(function (x) { return { id: x.id, group_id: x.group_id, date: x.session_date }; });
    if (want('makeups')) DB.makeups = (res[12] || []).map(function (m) {
      return { id: m.id, student_id: m.student_id, mode: m.mode, group_id: m.group_id, date: m.session_date, status: m.status, note: m.note || '' };
    });
    if (want('log')) DB.log = (res[7] || []).map(function (l) { return { id: l.id, at: l.at || '', by: l.actor_email || '', email: l.actor_email, action: l.action, detail: l.detail || '' }; });
    DB.loaded = true;
    buildMaps();
    return true;
  }

  // بعد أي كتابة: نعيد تحميل الجداول اللي اتغيرت بس، وبعدها نعيد رسم الشاشة.
  async function refresh(only) {
    await load(only);
    try { if (window.App && App.render) App.render(); } catch (e) {}
  }

  async function sessionUpsert(groupName, date) {
    var gid = DB.groupIds[groupName];
    if (!gid) throw new Error('مفيش مجموعة بالاسم ده');
    var rows = await SB.insert('sessions', [{ group_id: gid, session_date: date }]);
    return rows[0].id;
  }
  async function sessionId(groupName, date) {
    var gid = DB.groupIds[groupName];
    var rows = await SB.select('sessions', 'select=id&group_id=eq.' + gid + '&session_date=eq.' + date);
    if (rows && rows.length) return rows[0].id;
    return sessionUpsert(groupName, date);
  }

  async function logWrite(action, detail) {
    try {
      await SB.rpc('log_action', { p_action: action, p_detail: detail || '' });
    } catch (e) {
      try {
        var u = myUser();
        await SB.insert('audit_log', [{ actor_email: u ? u.email : (SB.user() || {}).email, action: action, detail: detail || '' }]);
      } catch (e2) { /* السجل مايوقفش الشغل */ }
    }
  }

  // فلوس الطالب: سعر خاص لو موجود، وإلا سعر الحصة لنظام «بالحصة»، وإلا الشهري.
  // ولو في مستحق متسجل في جدول dues للشهر ده، هو اللي بيحكم. والباكدج بيتحسب بالحصص الباقية.
  function monthAttended(code) {
    var mk = monthKey();
    return DB.attendance.filter(function (a) {
      return String(a.code) === String(code) && a.status === 'حاضر' && String(a.date || '').slice(0, 7) === mk;
    }).length;
  }
  // الشهر عند المجموعة = 4 حصص. الباكدج بيغطي دورة المجموعة الحالية، والحصص الباقية بتخلص بنهايتها.
  function groupCycle(groupId) {
    var dates = (DB.sessions || []).filter(function (x) { return String(x.group_id) === String(groupId); })
      .map(function (x) { return x.date; }).sort();
    if (!dates.length) { var t = UI.todayISO(); return { start: t, end: t, dates: [] }; }
    var idx = Math.floor((dates.length - 1) / 4) * 4;
    return { start: dates[idx], end: dates[idx + 3] || dates[idx], dates: dates.slice(idx, idx + 4) };
  }
  function cycleKey(groupId, start) { return 'cyc:' + String(groupId) + ':' + String(start); }
  function usedInCycle(s, groupId, start, end) {
    var present = (DB.attendance || []).filter(function (a) {
      return String(a.code) === String(s.code) && a.status === 'حاضر' && a.date >= start && a.date <= end && a.group === s.group;
    }).length;
    var mk = (DB.grades || []).filter(function (g) {
      return String(g.code) === String(s.code) && g.kind === 'makeup' && g.date >= start && g.date <= end;
    }).length;
    return present + mk;
  }
  function duesFor(s) {
    var cyc = groupCycle(s.groupId);
    var key = cycleKey(s.groupId, cyc.start);
    var rows = (DB.dues || []).filter(function (d) { return String(d.student_id) === String(s.id); });
    var pkg = rows.filter(function (d) { return d.kind === 'package' && d.period === key; })[0] || null;
    var expired = !pkg && rows.filter(function (d) { return d.kind === 'package'; }).length > 0;
    var used = pkg ? Math.min(num(pkg.sessions_total), usedInCycle(s, s.groupId, cyc.start, cyc.end)) : 0;
    var perSession = s.paySystem === 'session';
    var unit = (s.customPrice !== null && s.customPrice !== undefined && s.customPrice > 0)
      ? num(s.customPrice) : (perSession ? num(DB.settings.sessionPrice) : num(DB.settings.monthPrice));
    var attended = monthAttended(s.code);
    var amount = pkg ? num(pkg.amount) : (perSession ? unit * attended : unit);
    return { pkg: pkg, expired: expired, cycle: cyc, used: used, perSession: perSession, unit: unit, amount: amount, attended: attended };
  }

  async function applyRequest(r) {
    var ch = (r.payload && r.payload.changes) || null;
    if (r.table === 'payments') {
      if (ch && Object.keys(ch).length) await SB.update('payments', 'id=eq.' + r.targetId, ch);
      else await SB.remove('payments', 'id=eq.' + r.targetId);
    } else if (r.table === 'attendance') {
      await SB.remove('attendance', 'id=eq.' + r.targetId);
    } else if (r.table === 'grades') {
      await SB.remove('grades', 'id=eq.' + r.targetId);
    } else if (r.table === 'students' && ch) {
      await SB.update('students', 'id=eq.' + r.targetId, ch);
    }
  }

  /* ---------- نفس واجهة Store ---------- */
  var Store = {
    PARTS: window.PARTS, LEVELS: window.LEVELS,
    isAdmin: function (u) { return u && u.role === 'ADMIN'; },
    can: function (u, part) { if (!u) return false; if (u.role === 'ADMIN') return true; return (u.parts || []).indexOf(part) !== -1; },
    canWrite: function (u) { return !!u && (u.role === 'ADMIN' || u.level === 'add' || u.level === 'edit'); },
    canEdit: function (u) { return !!u && (u.role === 'ADMIN' || u.level === 'edit'); },
    inScope: function (u, group) { if (!u) return false; if (u.role === 'ADMIN') return true; if (!group) return true; var sc = u.scope || {}; if (sc.type === 'all') return true; return (sc.groups || []).indexOf(group) !== -1; },

    load: load,
    loaded: function () { return DB.loaded; },
    currentUser: myUser,
    session: function () { return SB.session(); },
    setSession: function () {},
    clearSession: function () { SB.signOut(); },
    reset: function () {},

    settings: function () { return DB.settings; },
    monthKey: function () { return monthKey(); },
    monthLabel: function () { return monthLabel(); },
    allGroups: function () { return DB.groups.slice(); },
    groups: function () { var u = myUser(); var self = this; return DB.groups.filter(function (g) { return self.inScope(u, g.name); }); },
    users: function () { return DB.users.slice(); },

    students: function (q, group) {
      var u = myUser(), self = this;
      var list = DB.students.filter(function (s) { return self.inScope(u, s.group); });
      if (group) list = list.filter(function (s) { return s.group === group; });
      if (q) { var t = String(q).trim(); list = list.filter(function (s) { return s.name.indexOf(t) !== -1 || String(s.code).indexOf(t) !== -1 || (s.phone || '').indexOf(t) !== -1; }); }
      return list.slice().sort(function (a, b) {
        var x = Number(a.code), y = Number(b.code);
        if (!isNaN(x) && !isNaN(y) && x !== y) return x - y;
        return String(a.code).localeCompare(String(b.code), 'ar');
      });
    },

    student: function (code) {
      var s = DB.students.filter(function (x) { return String(x.code) === String(code); })[0];
      if (!s) return null;
      var a = DB.attendance.filter(function (x) { return String(x.code) === String(code); });
      var present = a.filter(function (x) { return x.status === 'حاضر'; }).length;
      var absent = a.filter(function (x) { return x.status === 'غائب'; }).length;
      var excused = a.filter(function (x) { return x.status === 'معتذر'; }).length;
      var total = a.length;
      var mk = monthKey();
      var p = DB.payments.filter(function (x) { return String(x.code) === String(code) && payMonth(x) === mk; })
        .sort(function (a, b) { return String(b.date) < String(a.date) ? -1 : String(b.date) > String(a.date) ? 1 : 0; });
      var paid = p.reduce(function (t, x) { return t + num(x.amount); }, 0);
      var dd = duesFor(s);
      var due = dd.amount;
      var pkgLeft = dd.pkg ? Math.max(0, num(dd.pkg.sessions_total) - dd.used) : null;
      var pkgTotal = dd.pkg ? num(dd.pkg.sessions_total) : null;
      var openAmt = pkgLeft !== null ? 0 : Math.max(0, due - paid);
      var g = DB.grades.filter(function (x) { return String(x.code) === String(code); });
      var sessions = g.filter(function (x) { return x.kind === 'session'; })
        .sort(function (a, b) { return String(b.date) < String(a.date) ? -1 : String(b.date) > String(a.date) ? 1 : 0; });
      var full = g.filter(function (x) { return x.kind === 'full'; })
        .sort(function (a, b) { return String(b.date) < String(a.date) ? -1 : String(b.date) > String(a.date) ? 1 : 0; });
      var makeups = (DB.makeups || []).filter(function (m) { return String(m.student_id) === String(s.id) && m.status === 'done'; }).length;
      var openAbsences = Math.max(0, absent - makeups);
      var avg = sessions.length ? sessions.reduce(function (t, x) { return t + num(x.score); }, 0) / sessions.length : null;
      return {
        student: s,
        stats: { present: present, absent: absent, excused: excused, makeups: makeups, openAbsences: openAbsences, total: total, pct: total ? Math.round((present / total) * 100) : null, rows: a },
        money: { paid: paid, rows: p, due: due, open: openAmt, monthsPaid: {},
          pkgLeft: pkgLeft, pkgTotal: pkgTotal, pkgExpired: dd.expired, cycleStart: dd.cycle.start, cycleEnd: dd.cycle.end,
          perSession: dd.perSession, unit: dd.unit, attended: dd.attended },
        grades: { sessions: sessions, full: full, avg: avg, pct: avg === null ? null : Math.round((avg / (sessions[0] ? sessions[0].max : 20)) * 100) }
      };
    },

    dashboard: function () {
      var u = myUser(), self = this;
      var st = DB.students.filter(function (s) { return self.inScope(u, s.group); });
      var groups = DB.groups.filter(function (g) { return self.inScope(u, g.name); });
      var mk = monthKey();
      var expected = 0, collected = 0;
      st.forEach(function (s) { var r = self.student(s.code); expected += r.money.paid + r.money.open; collected += r.money.paid; });
      var att = DB.attendance.filter(function (a) { return st.some(function (s) { return String(s.code) === String(a.code); }); });
      var present = att.filter(function (a) { return a.status === 'حاضر'; }).length;
      var pct = att.length ? Math.round((present / att.length) * 100) : null;
      var follow = [];
      st.forEach(function (s) {
        var r = self.student(s.code);
        if (r.stats.openAbsences >= num(DB.settings.alertAfter)) follow.push({ code: s.code, name: s.name, kind: 'غياب', detail: r.stats.openAbsences + ' غياب', tone: 'red' });
        else if (r.money.open > 0 && r.money.paid === 0) follow.push({ code: s.code, name: s.name, kind: 'فلوس', detail: 'ناقص ' + r.money.due + ' ج.م', tone: 'amber' });
      });
      var absentCount = 0, unpaidCount = 0;
      st.forEach(function (s) {
        var r = self.student(s.code);
        if (r.stats.openAbsences >= num(DB.settings.alertAfter)) absentCount++;
        if (r.money.open > 0) unpaidCount++;
      });
      var todayName = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][new Date().getDay()];
      var todaySessions = groups.filter(function (g) { return g.day === todayName; }).map(function (g) {
        var rows = DB.attendance.filter(function (a) { return a.group === g.name && a.date === UI.todayISO(); });
        return { group: g.name, time: g.time, place: g.place, done: rows.length > 0, count: rows.length, total: st.filter(function (s) { return s.group === g.name; }).length };
      });
      var perGroup = groups.map(function (g) {
        var ss = st.filter(function (s) { return s.group === g.name; });
        var a = DB.attendance.filter(function (x) { return x.group === g.name; });
        var pr = a.filter(function (x) { return x.status === 'حاضر'; }).length;
        var paid = 0, exp = 0;
        ss.forEach(function (s) { var r = self.student(s.code); paid += r.money.paid; exp += r.money.paid + r.money.open; });
        return { name: g.name, students: ss.length, pct: a.length ? Math.round((pr / a.length) * 100) : null, collected: paid, expected: exp, share: exp ? Math.round((paid / exp) * 100) : 0 };
      });
      return { students: st.length, groups: groups.length, expected: expected, collected: collected, open: Math.max(0, expected - collected), collectPct: expected ? Math.round((collected / expected) * 100) : 0, attendPct: pct, follow: follow.slice(0, 6), followCount: follow.length, absentCount: absentCount, unpaidCount: unpaidCount, todaySessions: todaySessions, perGroup: perGroup, month: monthLabel() };
    },

    attendanceDay: function (group, date) {
      var u = myUser(), self = this;
      var list = self.students('', group);
      var rows = list.map(function (s) {
        var r = DB.attendance.filter(function (x) { return x.date === date && String(x.code) === String(s.code); })[0];
        return { id: r ? r.id : '', code: s.code, name: s.name, status: r ? r.status : '', by: r ? r.by : '' };
      });
      // طلاب التعويض الموجّهين للحصة دي: بيظهروا في الحصة دي بس، ومش بيبقوا من المجموعة
      var gid = DB.groupIds[group];
      var have = rows.map(function (r) { return String(r.code); });
      (DB.makeups || []).filter(function (m) {
        return m.status === 'pending' && String(m.group_id) === String(gid) && String(m.date) === String(date);
      }).forEach(function (m) {
        var st = DB.students.filter(function (x) { return String(x.id) === String(m.student_id); })[0];
        if (!st || have.indexOf(String(st.code)) !== -1) return;
        var r = DB.attendance.filter(function (x) { return x.date === date && String(x.code) === String(st.code); })[0];
        rows.push({ id: r ? r.id : '', code: st.code, name: st.name, status: r ? r.status : '', makeupId: m.id });
      });
      // أي تسجيل حضور في الحصة دي لطالب مش من المجموعة (تعويض خلص، أو طالب اتنقل) لازم يظهر برضه
      DB.attendance.filter(function (x) { return x.group === group && x.date === date; }).forEach(function (x) {
        if (have.indexOf(String(x.code)) !== -1) return;
        var st = DB.students.filter(function (y) { return String(y.code) === String(x.code); })[0];
        var mk = (DB.makeups || []).filter(function (m) {
          return st && String(m.student_id) === String(st.id) && String(m.group_id) === String(gid) && String(m.date) === String(date);
        })[0];
        rows.push({ id: x.id, code: x.code, name: st ? st.name : (x.name || ''), status: x.status, by: x.by, makeupId: mk ? mk.id : '' });
        have.push(String(x.code));
      });
      return rows;
    },

    saveAttendance: async function (group, date, rows) {
      var sid = await sessionId(group, date);
      var body = rows.filter(function (r) { return r.status; }).map(function (r) {
        return { session_id: sid, student_id: MAP[r.code], status: r.status === 'حاضر' ? 'present' : r.status === 'غائب' ? 'absent' : 'excused' };
      });
      if (body.length) await SB.insert('attendance?on_conflict=session_id,student_id', body);
      var clears = rows.filter(function (r) { return r.id && !r.status; });
      for (var i = 0; i < clears.length; i++) await SB.remove('attendance', 'id=eq.' + clears[i].id);
      // التعويض: حاضر = خلص، غايب أو فاضي = يفضل مستني
      var mkRows = rows.filter(function (r) { return r.makeupId; });
      for (var k = 0; k < mkRows.length; k++) {
        await SB.update('makeups', 'id=eq.' + mkRows[k].makeupId, { status: mkRows[k].status === 'حاضر' ? 'done' : 'pending' });
      }
      // الباكدج: كل حصة حضور بتتخصم من حصص الشهر
      var pkgIds = rows.map(function (r) { return DB.students.filter(function (x) { return String(x.code) === String(r.code); })[0]; })
        .filter(function (st) { return st && st.paySystem === 'monthly'; })
        .map(function (st) { return st.id; });
      for (var j = 0; j < pkgIds.length; j++) { try { await SB.rpc('sync_package_usage', { p_student: pkgIds[j] }); } catch (e) {} }
      logWrite('حفظ حضور', group + ' — ' + body.length + ' طالب' + (clears.length ? ' · مسح ' + clears.length : ''));
      await refresh(['attendance', 'dues', 'sessions', 'makeups', 'log']);
      return true;
    },

    saveGrade: async function (code, date, score, max, kind, exam) {
      var s = DB.students.filter(function (x) { return String(x.code) === String(code); })[0];
      if (!s) return false;
      var kindDb = kind === 'full' ? 'comprehensive' : kind === 'makeup' ? 'makeup' : 'session';
      var title = exam || '';
      var exId = null;
      var found = await SB.select('exams', 'select=id&kind=eq.' + kindDb + '&exam_date=eq.' + date + '&group_id=eq.' + s.groupId + '&title=eq.' + encodeURIComponent(title) + '&limit=1');
      if (found && found.length) exId = found[0].id;
      else {
        var ex = await SB.insert('exams', [{ kind: kindDb, title: title, exam_date: date, group_id: s.groupId, max_score: num(max || 20) }]);
        exId = ex[0].id;
      }
      await SB.insert('grades?on_conflict=exam_id,student_id', [{ exam_id: exId, student_id: s.id, score: num(score) }]);
      logWrite('تسجيل درجة', s.name + ' — ' + score + '/' + (max || 20));
      await refresh(['grades', 'log']);
      return true;
    },

    savePayment: async function (code, paidOnIn, amount, method, receipt, note) {
      var s = DB.students.filter(function (x) { return String(x.code) === String(code); })[0];
      if (!s) return false;
      var paidOn = (paidOnIn && /^\d{4}-\d{2}-\d{2}$/.test(String(paidOnIn))) ? String(paidOnIn) : UI.todayISO();
      var rows = await SB.insert('payments', [{ student_id: s.id, amount: num(amount), paid_on: paidOn, method: method || 'كاش', receipt_no: receipt || null, note: note || '' }]);
      var p = (rows && rows[0]) || {};
      DB.payments.unshift({ id: p.id, date: p.paid_on || paidOn, code: String(s.code), name: s.name, group: s.group, month: MONTH_NAMES[Number(String(p.paid_on || paidOn).slice(5, 7)) - 1] || '', amount: num(amount), method: method || 'كاش', receipt: receipt || '', note: note || '', by: '' });
      try { if (window.App && App.render) App.render(); } catch (e) {}
      logWrite('تسجيل دفعة', s.name + ' — ' + amount + ' ج.م').then(function () { return load(['log']); }).catch(function () {});
      return true;
    },

    saveStudent: async function (s) {
      var gid = DB.groupIds[s.group];
      var price = (s.customPrice === '' || s.customPrice === null || s.customPrice === undefined) ? null : num(s.customPrice);
      var sys = s.paySystem === 'session' ? 'session' : 'monthly';
      if (s.id) await SB.update('students', 'id=eq.' + s.id, { name: s.name, phone: s.phone, parent_phone: s.parent, grade: s.grade, group_id: gid, pay_system: sys, custom_price: price });
      else await SB.insert('students', [{ code: s.code, name: s.name, phone: s.phone, parent_phone: s.parent, grade: s.grade, group_id: gid, joined_on: s.joined, pay_system: sys, custom_price: price }]);
      logWrite('حفظ طالب', s.name);
      await refresh(['students', 'log']);
      return true;
    },

    saveUser: async function (u) {
      var row = DB.users.filter(function (x) { return x.email === u.email; })[0];
      var staffId = row && row.id;
      if (!staffId) {
        // الوظيفة على السيرفر بتكون عملت صف الموظف خلاص، فبنعمل upsert مش insert
        var ins = await SB.insert('staff?on_conflict=email', [{ email: u.email, full_name: u.name }]);
        staffId = (ins && ins[0] && ins[0].id) || null;
        if (!staffId) {
          var found = await SB.select('staff', 'select=id&email=eq.' + encodeURIComponent(u.email));
          staffId = found && found[0] ? found[0].id : null;
        }
        if (!staffId) throw new Error('مش لاقيين صف الموظف بعد الإنشاء');
      } else {
        await SB.update('staff', 'id=eq.' + staffId, { full_name: u.name });
      }
      await SB.remove('permissions', 'staff_id=eq.' + staffId);
      if ((u.parts || []).length) await SB.insert('permissions', u.parts.map(function (p) { return { staff_id: staffId, part: p, level: u.level || 'view' }; }));
      await SB.remove('staff_groups', 'staff_id=eq.' + staffId);
      // «كل المجموعات» بقت صفوف صريحة لكل مجموعة: صفر صفوف = مفيش صلاحية خالص
      var scopeNames = (u.scope && u.scope.type === 'all') ? DB.groups.map(function (g) { return g.name; }) : ((u.scope && u.scope.groups) || []);
      var gs = scopeNames.map(function (n) { return DB.groupIds[n]; }).filter(Boolean);
      if (gs.length) await SB.insert('staff_groups', gs.map(function (id) { return { staff_id: staffId, group_id: id }; }));
      logWrite('تعديل صلاحيات', u.name);
      await refresh(['staff', 'log']);
      return true;
    },

    removeUser: async function (email) {
      await SB.rpc('admin_delete_assistant', { p_email: email });
      await refresh(['staff', 'log']);
      return true;
    },

    saveMakeup: async function (code, mode, groupName, date) {
      var s = DB.students.filter(function (x) { return String(x.code) === String(code); })[0];
      if (!s) throw new Error('مفيش طالب بالكود ده');
      var online = mode === 'online';
      var gid = online ? null : DB.groupIds[groupName];
      if (!online && !gid) throw new Error('اختار المجموعة اللي هيعوّض فيها');
      if (!date) throw new Error('اختار تاريخ الحصة');
      await SB.insert('makeups', [{ student_id: s.id, mode: online ? 'online' : 'center', group_id: gid, session_date: date, status: 'pending' }]);
      logWrite('تعويض', s.name + ' — ' + (online ? 'أونلاين' : groupName) + ' — ' + date);
      await refresh(['makeups', 'log']);
      return true;
    },
    onlineMakeups: function () {
      return (DB.makeups || []).filter(function (m) { return m.mode === 'online'; }).map(function (m) {
        var st = DB.students.filter(function (x) { return String(x.id) === String(m.student_id); })[0];
        return { id: m.id, code: st ? st.code : '', name: st ? st.name : '', group: st ? st.group : '', date: m.date, status: m.status };
      }).sort(function (a, b) { return String(a.date) < String(b.date) ? 1 : -1; });
    },
    studentRecord: function (code) {
      var s = DB.students.filter(function (x) { return String(x.code) === String(code); })[0];
      if (!s) return null;
      var att = DB.attendance.filter(function (a) { return String(a.code) === String(code); })
        .sort(function (a, b) { return String(a.date) < String(b.date) ? 1 : -1; });
      var mk = (DB.makeups || []).filter(function (m) { return String(m.student_id) === String(s.id); }).map(function (m) {
        var g = DB.groups.filter(function (x) { return String(x.id) === String(m.group_id); })[0];
        return { id: m.id, mode: m.mode, group: g ? g.name : '', date: m.date, status: m.status };
      }).sort(function (a, b) { return String(a.date) < String(b.date) ? 1 : -1; });
      var gr = DB.grades.filter(function (x) { return String(x.code) === String(code); })
        .sort(function (a, b) { return String(a.date) < String(b.date) ? 1 : -1; });
      return { student: s, attendance: att, makeups: mk, grades: gr };
    },
    pendingMakeups: function (code) {
      var s = DB.students.filter(function (x) { return String(x.code) === String(code); })[0];
      if (!s) return [];
      return (DB.makeups || []).filter(function (m) { return String(m.student_id) === String(s.id) && m.status === 'pending'; })
        .map(function (m) {
          var g = DB.groups.filter(function (x) { return String(x.id) === String(m.group_id); })[0];
          return { id: m.id, mode: m.mode, group: g ? g.name : '', date: m.date };
        });
    },
    setMakeup: async function (id, mode, groupName, date) {
      var online = mode === 'online';
      var gid = online ? null : DB.groupIds[groupName];
      await SB.update('makeups', 'id=eq.' + id, { mode: online ? 'online' : 'center', group_id: gid, session_date: date || null });
      await refresh(['makeups', 'log']);
      return true;
    },
    completeMakeup: async function (id) {
      await SB.update('makeups', 'id=eq.' + id, { status: 'done' });
      await refresh(['makeups', 'log']);
      return true;
    },

    payments: function () { var u = myUser(), self = this; var codes = DB.students.filter(function (s) { return self.inScope(u, s.group); }).map(function (s) { return String(s.code); }); return DB.payments.filter(function (p) { return codes.indexOf(String(p.code)) !== -1; }); },
    payFollow: function () {
      var self = this;
      return this.students().map(function (s) {
        var m = self.student(s.code).money;
        return { code: s.code, name: s.name, group: s.group, due: m.due, paid: m.paid, open: m.open, pkgLeft: m.pkgLeft };
      }).sort(function (a, b) { return b.open - a.open; });
    },
    attendanceLog: function () { return DB.attendance.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }); },
    absences: function () {
      var self = this;
      return this.students().map(function (s) {
        var r = self.student(s.code);
        return { code: s.code, name: s.name, group: s.group, parent: s.parent, absent: r.stats.absent, makeups: r.stats.makeups, open: r.stats.openAbsences, status: r.stats.openAbsences >= 3 ? 'متابعة عاجلة' : r.stats.openAbsences ? 'متابعة' : 'منتظم', last: (r.stats.rows.filter(function (x) { return x.status === 'غائب'; })[0] || {}).date || '' };
      }).filter(function (r) { return r.absent > 0 || (self.pendingMakeups(r.code) || []).length > 0; }).sort(function (a, b) { return b.absent - a.absent; });
    },
    missingSessions: function () {
      var out = [], self = this;
      this.groups().forEach(function (g) {
        var dates = {};
        DB.attendance.forEach(function (a) { if (a.group === g.name) dates[a.date] = 1; });
        Object.keys(dates).forEach(function (d) {
          var ss = self.students('', g.name);
          var missing = ss.filter(function (s) { return !DB.grades.some(function (x) { return String(x.code) === String(s.code) && x.date === d && x.kind === 'session'; }); });
          if (missing.length) out.push({ group: g.name, date: d, count: missing.length, students: missing });
        });
      });
      return out.sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    },
    contact: function () {
      var self = this;
      return this.students().map(function (s) {
        var r = self.student(s.code);
        return { code: s.code, name: s.name, group: s.group, phone: s.phone, parent: s.parent, absent: r.stats.absent, open: r.money.open, lastContact: '' };
      });
    },
    reports: function () { var d = this.dashboard(); return { month: d.month, perGroup: d.perGroup, total: d }; },
    audit: function () { return DB.log.slice(); },
    messageText: function (code, kind) {
      var r = this.student(code); if (!r) return '';
      var s = r.student, st = r.stats, m = r.money;
      var first = s.name.split(' ')[0];
      var attStu = st.total ? ('حضورك ' + (st.pct === null ? '—' : st.pct + '%') + ' (' + st.present + ' حاضر من ' + st.total + ').\n') : 'لسه مسجلناش حضور ليك.\n';
      var attPar = st.total ? ('حضور ' + first + ' ' + (st.pct === null ? '—' : st.pct + '%') + '، وغياب ' + st.absent + ' حصة.\n') : ('لسه مفيش حضور متسجل لـ ' + first + '.\n');
      if (kind === 'student') {
        return 'أهلاً ' + first + ' 👋\n' + attStu + (r.grades.avg ? 'متوسط درجاتك ' + r.grades.avg.toFixed(1) + ' من 20.\n' : '') + (m.open > 0 ? 'فاضل عليك ' + m.open + ' ج.م.\n' : '') + 'أي حاجة محتاجها كلّمني.';
      }
      return 'أهلاً ولي أمر ' + s.name + '،\n' + attPar + (m.open > 0 ? 'فاضل ' + m.open + ' ج.م.\n' : 'الاشتراك مسدد.\n') + 'لو في أي استفسار أنا موجود.';
    },
    exams: function () { return (DB.exams || []).slice(); },

    saveExam: async function (e) {
      var rows = await SB.insert('exams', [{ kind: 'comprehensive', title: e.title, exam_date: e.date, max_score: num(e.max), details: e.details || '' }]);
      var examId = rows[0].id;
      var gs = (e.groups || []).map(function (n) { return DB.groupIds[n]; }).filter(Boolean);
      if (gs.length) await SB.insert('exam_groups', gs.map(function (id) { return { exam_id: examId, group_id: id }; }));
      logWrite('إضافة امتحان', e.title + ' — ' + (e.groups || []).join('، '));
      await refresh(['exams', 'log']);
      return examId;
    },

    examRoster: function (examId) {
      var e = (DB.exams || []).filter(function (x) { return String(x.id) === String(examId); })[0];
      if (!e) return [];
      var out = [];
      this.students().filter(function (s) { return (e.groups || []).indexOf(s.group) !== -1; }).forEach(function (s) {
        var g = DB.grades.filter(function (x) { return String(x.code) === String(s.code) && x.examId === examId; })[0];
        out.push({ code: s.code, name: s.name, group: s.group, score: g ? g.score : null });
      });
      return out;
    },

    saveExamGrade: async function (examId, code, score) {
      var s = DB.students.filter(function (x) { return String(x.code) === String(code); })[0];
      if (!s) throw new Error('مفيش طالب بالكود ده');
      var ex = (DB.exams || []).filter(function (x) { return String(x.id) === String(examId); })[0];
      await SB.remove('grades', 'exam_id=eq.' + examId + '&student_id=eq.' + s.id);
      if (score !== null && score !== undefined && score !== '') {
        await SB.insert('grades', [{ exam_id: examId, student_id: s.id, score: num(score) }]);
        logWrite('درجة امتحان', s.name + ' — ' + score + '/' + (ex ? ex.max : '') + (ex && ex.title ? ' — ' + ex.title : ''));
      } else {
        logWrite('مسح درجة امتحان', s.name + (ex && ex.title ? ' — ' + ex.title : ''));
      }
      await refresh(['grades', 'log']);
      return true;
    },

    deletePayment: async function (id) {
      var p = DB.payments.filter(function (x) { return String(x.id) === String(id); })[0];
      if (!p) return false;
      await SB.remove('payments', 'id=eq.' + id);
      DB.payments = DB.payments.filter(function (x) { return String(x.id) !== String(id); });
      await logWrite('مسح دفعة', (p.name || '') + ' — ' + p.amount + ' ج.م');
      await load(['log']);
      try { if (window.App && App.render) App.render(); } catch (e) {}
      return true;
    },

    deleteGrade: async function (id) {
      var g = DB.grades.filter(function (x) { return String(x.id) === String(id); })[0];
      if (!g) return false;
      await SB.remove('grades', 'id=eq.' + id);
      await logWrite('مسح درجة', (g.name || '') + ' — ' + g.score + '/' + g.max + (g.exam ? ' — ' + g.exam : ''));
      await refresh(['grades', 'exams', 'log']);
      return true;
    },

    deleteAttendance: async function (id) {
      var a = DB.attendance.filter(function (x) { return String(x.id) === String(id); })[0];
      if (!a) return false;
      await SB.remove('attendance', 'id=eq.' + id);
      await logWrite('مسح حضور', (a.name || '') + ' — ' + a.date + ' (' + a.status + ')');
      await refresh(['attendance', 'log']);
      return true;
    },

    requests: function () { return (DB.requests || []).slice(); },
    pendingRequests: function () { return (DB.requests || []).filter(function (r) { return r.status === 'pending'; }); },
    createRequest: async function (kind, table, targetId, payload, reason) {
      var u = myUser();
      await SB.insert('requests', [{ kind: kind, target_table: table, target_id: targetId, payload: payload || {}, reason: reason || '', requested_by: u ? u.id : null }]);
      await logWrite('طلب ' + (kind === 'cancel' ? 'مسح' : 'تعديل'), (payload && payload.label) || table);
      await refresh(['requests', 'log']);
      return true;
    },
    decideRequest: async function (req, approve) {
      if (approve) await applyRequest(req);
      await SB.update('requests', 'id=eq.' + req.id, { status: approve ? 'approved' : 'rejected', decided_by: (myUser() || {}).id || null, decided_at: new Date().toISOString() });
      await logWrite(approve ? 'موافقة على طلب' : 'رفض طلب', req.label || req.table);
      await refresh(['requests', 'payments', 'attendance', 'grades', 'students', 'log']);
      return true;
    },

    sellPackage: async function (code, amount, sessions, method, receipt) {
      var s = DB.students.filter(function (x) { return String(x.code) === String(code); })[0];
      if (!s) throw new Error('مفيش طالب بالكود ده');
      var total = num(sessions) > 0 ? num(sessions) : 4;
      var amt = num(amount);
      if (!amt) throw new Error('اكتب سعر الباكدج');
      var cyc = groupCycle(s.groupId);
      var period = cycleKey(s.groupId, cyc.start);
      var rows = await SB.insert('dues?on_conflict=student_id,period,kind', [{ student_id: s.id, period: period, kind: 'package', amount: amt, sessions_total: total, sessions_used: 0 }]);
      var dueId = rows && rows[0] ? rows[0].id : null;
      await SB.insert('payments', [{ student_id: s.id, due_id: dueId, amount: amt, paid_on: UI.todayISO(), method: method || 'كاش', receipt_no: receipt || null, note: 'باكدج ' + total + ' حصص' }]);
      try { await SB.rpc('sync_package_usage', { p_student: s.id }); } catch (e) {}
      logWrite('بيع باكدج', s.name + ' — ' + total + ' حصص · ' + amt + ' ج.م');
      await refresh(['dues', 'payments', 'students', 'log']);
      return true;
    },

    saveSettings: async function (patch) {
      var rows = Object.keys(patch).map(function (k) { return { key: k === 'monthPrice' ? 'month_price' : k === 'sessionPrice' ? 'session_price' : k === 'alertAfter' ? 'alert_after' : k, value: String(patch[k]) }; });
      await SB.insert('settings?on_conflict=key', rows);
      DB.settings.monthPrice = num(patch.monthPrice != null ? patch.monthPrice : DB.settings.monthPrice);
      DB.settings.sessionPrice = num(patch.sessionPrice != null ? patch.sessionPrice : DB.settings.sessionPrice);
      DB.settings.alertAfter = num(patch.alertAfter != null ? patch.alertAfter : DB.settings.alertAfter);
      try { if (window.App && App.render) App.render(); } catch (e) {}
      return true;
    }
  };

  window.Store = Store;
  window.DB_LIVE = DB;
})();
