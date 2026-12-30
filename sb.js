/* sb.js — عميل صغير لسوبابيز (بدون مكتبات). دخول بإيميل وباسورد + REST.
   كل اللي بيعمل: تسجيل دخول، تجديد التوكن، وطلبات REST عادية. */
(function () {
  'use strict';
  var URL = (window.CONFIG && CONFIG.SUPABASE_URL) || '';
  var KEY = (window.CONFIG && CONFIG.SUPABASE_ANON_KEY) || '';
  var SKEY = 'groupsapp.session.v1';

  function load() { try { return JSON.parse(localStorage.getItem(SKEY) || 'null'); } catch (e) { return null; } }
  function save(s) { try { s ? localStorage.setItem(SKEY, JSON.stringify(s)) : localStorage.removeItem(SKEY); } catch (e) {} }

  var session = load();

  function isLive() { return !!(URL && KEY); }

  function authHeaders() {
    return { apikey: KEY, Authorization: 'Bearer ' + (session ? session.access_token : KEY), 'Content-Type': 'application/json' };
  }

  async function authFetch(path, body) {
    var res = await fetch(URL + '/auth/v1' + path, {
      method: 'POST',
      headers: { apikey: KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {})
    });
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok) {
      var msg = data.error_description || data.msg || data.error || 'AUTH_FAILED';
      var err = new Error(msg); err.code = msg; throw err;
    }
    return data;
  }

  function storeSession(d) {
    session = {
      access_token: d.access_token,
      refresh_token: d.refresh_token,
      expires_at: Date.now() + (d.expires_in || 3600) * 1000,
      user: d.user || (session && session.user)
    };
    save(session);
    return session;
  }

  async function signIn(email, password) {
    var d = await authFetch('/token?grant_type=password', { email: email, password: password });
    return storeSession(d);
  }

  async function refresh() {
    if (!session || !session.refresh_token) throw new Error('NO_SESSION');
    var d = await authFetch('/token?grant_type=refresh_token', { refresh_token: session.refresh_token });
    return storeSession(d);
  }

  async function ensure() {
    if (!session) throw new Error('NO_SESSION');
    if (session.expires_at && Date.now() > session.expires_at - 60000) {
      try { await refresh(); } catch (e) { session = null; save(null); throw e; }
    }
    return session;
  }

  async function rest(path, opts) {
    await ensure();
    opts = opts || {};
    var res = await fetch(URL + '/rest/v1' + path, {
      method: opts.method || 'GET',
      headers: Object.assign(authHeaders(), opts.headers || {}),
      body: opts.body ? JSON.stringify(opts.body) : undefined
    });
    var text = await res.text();
    var data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
    if (!res.ok) {
      var msg = (data && (data.message || data.hint || data.details)) || ('HTTP ' + res.status);
      var err = new Error(msg); err.status = res.status; throw err;
    }
    return data;
  }

  async function rpc(fn, args) {
    await ensure();
    var res = await fetch(URL + '/rest/v1/rpc/' + fn, { method: 'POST', headers: authHeaders(), body: JSON.stringify(args || {}) });
    var text = await res.text();
    var data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
    if (!res.ok) {
      var msg = (data && (data.message || data.hint || data.details)) || ('HTTP ' + res.status);
      var err = new Error(msg); err.status = res.status; throw err;
    }
    return data;
  }

  function select(table, qs) { return rest('/' + table + (qs ? '?' + qs : '')); }
  function insert(table, rows) {
    var merge = String(table).indexOf('on_conflict=') !== -1;
    return rest('/' + table, {
      method: 'POST',
      headers: { Prefer: (merge ? 'resolution=merge-duplicates,' : '') + 'return=representation' },
      body: rows
    });
  }
  function update(table, qs, patch) {
    return rest('/' + table + '?' + qs, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: patch });
  }
  function remove(table, qs) { return rest('/' + table + '?' + qs, { method: 'DELETE' }); }

  async function callFunction(name, body) {
    await ensure();
    var res = await fetch(URL + '/functions/v1/' + name, {
      method: 'POST',
      headers: { apikey: KEY, Authorization: 'Bearer ' + session.access_token, 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {})
    });
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok) { var e = new Error(data.error || ('HTTP ' + res.status)); e.status = res.status; throw e; }
    return data;
  }

  window.SB = {
    isLive: isLive,
    url: function () { return URL; },
    session: function () { return session; },
    user: function () { return session && session.user; },
    signIn: signIn,
    signOut: function () { session = null; save(null); },
    select: select, insert: insert, update: update, remove: remove, rpc: rpc, callFunction: callFunction
  };
})();
