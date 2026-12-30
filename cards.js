/* cards.js — طباعة كروت الـQR: ورقة فيها كروت الطلاب، كل كارت فيه الاسم والكود والـQR والمجموعة.
   زرار طباعة في الشاشة، وستايل طباعة أبيض على ورق A4. */
(function () {
  'use strict';
  var S = window.Screens = window.Screens || {};
  var I = UI.icon;

  function qrSvg(text, size) {
    try {
      var qr = qrcode(0, 'M');
      qr.addData(text);
      qr.make();
      return qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
    } catch (e) { return ''; }
  }

  S.cards = function (params) {
    var groups = Store.groups();
    var group = params.group || (groups[0] && groups[0].name) || '';
    var list = group === '*' ? Store.students('', '') : (group ? Store.students('', group) : []);
    var out = '<div class="page-title">طباعة كروت الطلاب</div><div class="page-sub">كل كارت فيه اسم الطالب وكوده والـQR</div>';

    out += '<div class="chips" style="margin-bottom:12px">' +
      '<a class="chip ' + (group === '*' ? 'on' : '') + '" href="#/cards?group=*">الكل</a>' + groups.map(function (g) {
      return '<a class="chip ' + (g.name === group ? 'on' : '') + '" href="#/cards?group=' + encodeURIComponent(g.name) + '">' + g.name + '</a>';
    }).join('') + '</div>';

    out += '<div class="btn-row" style="margin-bottom:14px">' +
      '<button class="btn primary" onclick="Screens.printCards()">' + I('qr') + ' اطبع ' + (list.length ? list.length + ' كارت' : '') + '</button>' +
      '</div>';

    if (!list.length) return out + '<div class="empty">مفيش طلاب في المجموعة دي</div>';

    out += '<div id="cardsheet" class="cardsheet">';
    list.forEach(function (s) {
      out += '<div class="pcard">' +
        '<div class="pqr">' + qrSvg('STUDENT:' + s.code) + '</div>' +
        '<div class="pinfo"><div class="pname">' + s.name + '</div>' +
        '<div class="pcode">كود ' + s.code + '</div>' +
        '<div class="pgroup">' + s.group + '</div></div></div>';
    });
    out += '</div>';
    out += '<div class="note">الكارت بيتقص على الخطوط ويطلع مع الطالب. نفس الكود بيفتح كرت الطالب وبيتسجل بيه الحضور.</div>';
    return out;
  };

  S.printCards = function () { window.print(); };

  // ستايل الورقة (بيتضاف مرة واحدة)
  (function styles() {
    if (document.getElementById('cards-css')) return;
    var css = document.createElement('style');
    css.id = 'cards-css';
    css.textContent =
      '.cardsheet{display:grid;grid-template-columns:1fr 1fr;gap:10px}' +
      '.pcard{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:10px;display:flex;gap:8px;align-items:center}' +
      '.pqr{width:74px;height:74px;background:#fff;border-radius:8px;padding:4px;flex:0 0 auto}' +
      '.pqr svg{width:100%;height:100%;display:block}' +
      '.pinfo{min-width:0}.pname{font-size:12.5px;font-weight:700;line-height:1.3;margin-bottom:3px}' +
      '.pcode{font-size:11px;color:var(--honey);font-weight:700}.pgroup{font-size:10px;color:var(--muted);margin-top:2px}' +
      '@media print{' +
      '  @page{size:A4;margin:10mm}' +
      '  body{background:#fff!important;color:#000!important}' +
      '  .tabbar,#bar,.btn,.btn-row,.page-sub,.chips,.note,.banner,.back,#mode,.search,.toast,.mask,.sheet{display:none!important}' +
      '  .app{max-width:none;padding:0}' +
      '  .page-title{color:#000;font-size:16px;margin:0 0 8px}' +
      '  .cardsheet{grid-template-columns:repeat(2,1fr);gap:6mm}' +
      '  .pcard{border:1px dashed #999;background:#fff;color:#000;break-inside:avoid;padding:3mm;height:36mm}' +
      '  .pname{color:#000;font-size:11pt}.pcode{color:#000;font-size:9pt}.pgroup{color:#444;font-size:8pt}' +
      '  .pqr{padding:0;width:26mm;height:26mm}' +
      '}';
    document.head.appendChild(css);
  })();

  // رابط في «المزيد»
  var baseMore = S.more;
  if (baseMore) {
    S.more = function () {
      var html = baseMore();
      var item = '<a class="li" href="#/cards"><span class="code">' + I('qr') + '</span>' +
        '<div class="nm"><b>طباعة كروت الطلاب</b><small>ورقة كروت فيها الـQR</small></div>' + I('next', 'go') + '</a>';
      var i = html.lastIndexOf('</div>');
      return i === -1 ? html + item : html.slice(0, i) + item + html.slice(i);
    };
  }
})();
