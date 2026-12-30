/* ui.js — أيقونات وقطع الواجهة المشتركة */
(function () {
  'use strict';

  var P = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V20h13V9.5"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 20c0-3 2.5-5 5.5-5s5.5 2 5.5 5"/><path d="M16 5.5a3 3 0 0 1 0 5.8"/><path d="M17.5 15c2 .6 3 2.4 3 5"/>',
    check: '<rect x="3.5" y="4.5" width="17" height="15" rx="4"/><path d="m8 12 2.6 2.6L16 9.5"/>',
    wallet: '<rect x="3" y="6" width="18" height="13" rx="3.5"/><path d="M3 10h18"/><circle cx="16.5" cy="14.5" r="1.2"/>',
    more: '<circle cx="6" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18" cy="12" r="1.4"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    back: '<path d="m14 6-6 6 6 6"/>',
    next: '<path d="m10 6 6 6-6 6"/>',
    qr: '<rect x="3.5" y="3.5" width="6" height="6" rx="1.5"/><rect x="14.5" y="3.5" width="6" height="6" rx="1.5"/><rect x="3.5" y="14.5" width="6" height="6" rx="1.5"/><path d="M14.5 14.5h2.5v2.5h-2.5zM20.5 14.5v6h-6"/>',
    scan: '<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><path d="M4 12h16"/>',
    phone: '<path d="M6.5 3.5h3l1.5 4-2 1.5a12 12 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 5.7 2 2 0 0 1 6.5 3.5Z"/>',
    msg: '<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7A2.5 2.5 0 0 1 17.5 16H10l-4.5 4v-4H6.5A2.5 2.5 0 0 1 4 13.5Z"/>',
    chart: '<path d="M4 20V9M10 20V4M16 20v-7M22 20H2"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M4.5 7.2l2 1.2M17.5 15.6l2 1.2M4.5 16.8l2-1.2M17.5 8.4l2-1.2"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    money: '<path d="M12 3v18M16.5 7.5c0-1.7-2-3-4.5-3s-4.5 1.3-4.5 3S9.5 11 12 11s4.5 1.3 4.5 3-2 3-4.5 3-4.5-1.3-4.5-3"/>',
    star: '<path d="m12 4 2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.6-4.8 2.6.9-5.4L4.2 9.7l5.4-.8Z"/>',
    x: '<path d="m6 6 12 12M18 6 6 18"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/>'
  };

  function icon(name, cls) {
    var p = P[name] || '';
    return '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  }

  function ring(pct, opts) {
    opts = opts || {};
    var p = pct === null || pct === undefined ? 0 : Math.max(0, Math.min(100, pct));
    var cls = 'ring' + (opts.small ? ' sm' : '') + (opts.honey ? ' honey' : '');
    return '<div class="' + cls + '" style="--p:' + p + '">' +
      '<svg viewBox="0 0 120 120"><circle class="track" cx="60" cy="60" r="52"/>' +
      '<circle class="bar" cx="60" cy="60" r="52" style="stroke-dasharray:' + (p * 3.267) + ' 400"/></svg>' +
      '<div class="val num">' + (pct === null || pct === undefined ? '—' : p + '%') + '</div>' +
      (opts.cap ? '<div class="cap">' + opts.cap + '</div>' : '') + '</div>';
  }

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function money(n) {
    n = Number(n || 0);
    return n.toLocaleString('en-US').replace(/,/g, ',');
  }

  function initials(name) {
    var parts = String(name || '').trim().split(/\s+/);
    return (parts[0] || '؟').slice(0, 1) + (parts[1] ? parts[1].slice(0, 1) : '');
  }

  var DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  function dayName(iso) {
    var d = new Date(iso + 'T12:00:00');
    return isNaN(d) ? '' : DAYS[d.getDay()];
  }
  function fullDate(iso) { return niceDate(iso); }
  function niceDate(iso) {
    if (!iso) return '';
    var p = String(iso).split('-');
    if (p.length < 3) return iso;
    return ('0' + Number(p[2])).slice(-2) + '/' + ('0' + Number(p[1])).slice(-2) + '/' + p[0];
  }
  function time12(t) {
    if (!t) return '';
    var p = String(t).split(':');
    var h = Number(p[0]);
    if (isNaN(h)) return String(t);
    var m = (p[1] || '00').slice(0, 2);
    var ap = h < 12 ? 'ص' : 'م';
    var hh = h % 12; if (hh === 0) hh = 12;
    return hh + ':' + m + ' ' + ap;
  }
  function dateTime(v) {
    if (!v) return '';
    var d = new Date(v);
    if (isNaN(d)) return String(v);
    var iso = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
    return niceDate(iso) + ' · ' + time12(('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2));
  }
  function todayISO() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }

  function toast(text) {
    var host = document.querySelector('.toast');
    if (!host) {
      host = document.createElement('div');
      host.className = 'toast';
      document.body.appendChild(host);
    }
    host.textContent = '';
    var box = document.createElement('div');
    box.textContent = String(text == null ? '' : text);
    host.appendChild(box);
    host.classList.add('on');
    clearTimeout(host._t);
    host._t = setTimeout(function () { host.classList.remove('on'); }, 2200);
  }

  function sheet(html) {
    var mask = document.querySelector('.mask');
    var sh = document.querySelector('.sheet');
    if (!mask || !sh) return;
    sh.innerHTML = '<button class="sheet-x" type="button" aria-label="إغلاق" onclick="UI.closeSheet()">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg></button>' +
      '<div class="grab"></div>' + html;
    mask.classList.add('on');
    sh.classList.add('on');
    mask.onclick = closeSheet;
  }
  function confirmSheet(title, text, onYes) {
    sheet('<h3>' + title + '</h3><div class="muted small" style="margin:6px 0 14px">' + text + '</div>' +
      '<div class="grid2"><button class="btn ghost" onclick="UI.closeSheet()">رجوع</button>' +
      '<button class="btn primary" id="cf_yes" style="background:var(--red);border-color:transparent;color:#fff">امسح</button></div>');
    var b = document.getElementById('cf_yes');
    if (b) b.onclick = function () { closeSheet(); onYes(); };
  }

  function closeSheet() {
    var mask = document.querySelector('.mask');
    var sh = document.querySelector('.sheet');
    if (mask) mask.classList.remove('on');
    if (sh) sh.classList.remove('on');
  }

  function statusChip(s) {
    if (s === 'حاضر') return '<span class="chip ok">حاضر</span>';
    if (s === 'غائب') return '<span class="chip no">غائب</span>';
    if (s === 'معتذر') return '<span class="chip warn">معتذر</span>';
    return '<span class="chip off">لم يُسجَّل</span>';
  }

  window.UI = {
    icon: icon, ring: ring, money: money, esc: esc, initials: initials, dayName: dayName, niceDate: niceDate, fullDate: fullDate, time12: time12, dateTime: dateTime,
    todayISO: todayISO, toast: toast, sheet: sheet, closeSheet: closeSheet, confirmSheet: confirmSheet, statusChip: statusChip,
    DAYS: DAYS, MONTHS: MONTHS
  };
})();
