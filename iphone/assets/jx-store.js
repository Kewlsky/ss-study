/* jx-store.js · Jarvis's memory bank (ES5). Source and tests: prototypes/native-engine (tests.html, sql_check.py).

   One API, three homes:
   - native: the Android app's SQLite database (JarvisStore.java) through SSApp.jxs (answers come back in JXS._done)
     and SSApp.jxsNow (small reads at start-up). No size cap; kept in the app's private storage, so it survives a
     downloaded update opening the page at a new address or the page's storage being wiped;
   - local: the page's localStorage (the website). Capped at EV_CAP learning events, oldest dropped;
   - memory: nothing kept (tests, storage blocked).

   Learning events wait in an outbox in the page's storage until the store confirms them, so a killed app loses nothing.
   Memory rule: what the student told Jarvis ('told') is never overwritten by what Jarvis worked out ('inferred').
   Jarvis's own settings and memory keys in localStorage (MIRROR) get a native copy, like the app's progress already
   does (SSApp.keep): if the page opens with none of them, they come back. */
(function () {
  'use strict';
  var SCHEMA = 1, EV_CAP = 4000, OUT_CAP = 2000, BATCH = 200, FLUSH_MS = 800, CALL_MS = 15000, PAGE = 1000, MIRROR_MS = 20000;
  var TYPES = ['working', 'episodic', 'semantic', 'misconception', 'preference', 'procedural', 'prospective'];
  var MIRROR = ['jx-mind', 'jx-mem', 'jx-cfg', 'jv-voice', 'jv-speaker', 'jv-dot', 'jx-spot', 'jx-pos', 'jx-elv', 'jx-sense', 'jx-mission', 'jx-exam2', 'jx-intent'];
  var BY = { lid: 1, qid: 1, kind: 1, mode: 1, cid: 1 };
  var FILTERS = ['lid', 'qid', 'kind', 'mode', 'cid'];

  function uid(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function str(v, n) { return v == null ? null : String(v).slice(0, n || 120); }
  function num(v, lo, hi) { v = +v; return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : null; }
  function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function later(cb, err, r) { if (cb) setTimeout(function () { cb(err, r); }, 0); }

  /* ---------- shapes ---------- */
  // a learning event: one thing the student did (answered, revealed a card, examined a patient...)
  function cleanEvent(e) {
    e = e || {};
    var o = { id: str(e.id, 80) || uid('e'), ts: Math.round(num(e.ts, 0, 9e15) || Date.now()), kind: str(e.kind, 24) || 'answer' }, x;
    ['sess', 'qid', 'lid', 'cid', 'mode', 'cv'].forEach(function (k) { if (e[k] != null && e[k] !== '') o[k] = str(e[k]); });
    if (e.concepts) o.concepts = [].concat(e.concepts).slice(0, 20).map(function (c) { return str(c, 80); });
    if (e.ok != null) { x = e.ok === true ? 1 : e.ok === false ? 0 : num(e.ok, 0, 1); if (x != null) o.ok = x; }   // 1 right, 0 wrong, between: part marks
    if (e.ms != null) { x = num(e.ms, 0, 600000); if (x != null) o.ms = Math.round(x); }
    if (e.hints != null) { x = num(e.hints, 0, 50); if (x != null) o.hints = Math.round(x); }
    if (e.conf != null) { x = num(e.conf, 1, 5); if (x != null) o.conf = Math.round(x); }   // the student's own rating: 1 guessed … 5 sure
    if (e.extra != null) { x = JSON.stringify(e.extra); if (x && x.length <= 2000) o.extra = e.extra; }
    return o;
  }
  function checkRec(r) {
    if (!r || TYPES.indexOf(r.type) < 0) return 'bad type';
    if (r.key == null || String(r.key) === '') return 'no key';
    var v = JSON.stringify(r.value === undefined ? null : r.value);
    if (v.length > 4000) return 'value too big';
    return '';
  }
  function cmpEv(x, y) { return x.ts - y.ts || (x.id < y.id ? -1 : x.id > y.id ? 1 : 0); }

  /* ---------- the same operations JarvisStore.java runs in SQL, over plain arrays (website, tests) ---------- */
  function LocalOps(box) {   // box: { get(k), set(k, v) -> bool } holding JSON-able values
    var ev, mem, kv, seen;
    function load() {
      ev = box.get('jxs-ev') || []; mem = box.get('jxs-mem') || []; kv = box.get('jxs-kv') || {}; seen = {};
      ev.forEach(function (e) { seen[e.id] = 1; });
    }
    load();
    function keep(k) { if (!box.set('jxs-' + k, k === 'ev' ? ev : k === 'mem' ? mem : kv)) { load(); throw new Error('storage full'); } }
    function match(e, f) {
      if (f.since != null && !(e.ts >= f.since)) return false;
      if (f.until != null && !(e.ts < f.until)) return false;
      for (var i = 0; i < FILTERS.length; i++) { var k = FILTERS[i]; if (f[k] != null && f[k] !== '' && e[k] !== f[k]) return false; }
      return true;
    }
    function memMatch(m, f) { return (!f.type || m.type === f.type) && (f.key == null || m.key === String(f.key)) && (!f.id || m.id === f.id) && (!f.source || m.source === f.source); }
    var ops = {
      'ev.add': function (a) {
        var n = 0, dropped = 0;
        (a.events || []).forEach(function (e) { if (!seen[e.id]) { seen[e.id] = 1; ev.push(e); n++; } });
        if (n) {
          ev.sort(cmpEv);
          if (ev.length > EV_CAP) { dropped = ev.length - EV_CAP; ev.splice(0, dropped).forEach(function (e) { delete seen[e.id]; }); }
          keep('ev');
        }
        return { added: n, dropped: dropped };
      },
      'ev.query': function (a) {
        var lim = Math.min(Math.max(1, +a.limit || 100), PAGE), off = Math.max(0, +a.offset || 0), out = [];
        for (var i = ev.length - 1; i >= 0 && out.length < lim + off; i--) if (match(ev[i], a)) out.push(ev[i]);
        return out.slice(off);
      },
      'ev.stats': function (a) {   // per lecture / question / kind: answers, right, wrong, mean mark, last time, mean time
        if (!BY[a.by]) throw new Error('bad by');
        var g = {}, list = [];
        ev.forEach(function (e) {
          if (!match(e, a)) return;
          var k = e[a.by] == null ? null : e[a.by], id = k == null ? '\u0000' : 'k' + k, s = g[id];
          if (!s) { s = g[id] = { key: k, n: 0, right: 0, wrong: 0, okN: 0, okSum: 0, last: 0, msN: 0, msSum: 0 }; list.push(s); }
          s.n++; if (e.ts > s.last) s.last = e.ts;
          if (e.ok != null) { s.okN++; s.okSum += e.ok; if (e.ok >= 1) s.right++; else s.wrong++; }
          if (e.ms != null) { s.msN++; s.msSum += e.ms; }
        });
        list.sort(function (x, y) { return y.last - x.last || (x.key == null ? -1 : y.key == null ? 1 : x.key < y.key ? -1 : x.key > y.key ? 1 : 0); });
        return list.map(function (s) { return { key: s.key, n: s.n, right: s.right, wrong: s.wrong, score: s.okN ? s.okSum / s.okN : null, last: s.last, avgMs: s.msN ? s.msSum / s.msN : null }; });
      },
      'mem.put': function (a) {
        var r = a.rec, i;
        mem = mem.filter(function (m) { return m.id === r.id || !(m.type === r.type && m.key === r.key); });   // one record per type + key
        for (i = 0; i < mem.length && mem[i].id !== r.id; i++) {}
        mem[i] = r; keep('mem'); return r;
      },
      'mem.query': function (a) {
        return mem.filter(function (m) { return memMatch(m, a); }).sort(function (x, y) { return y.updated - x.updated || (x.id < y.id ? 1 : -1); }).slice(0, Math.min(Math.max(1, +a.limit || 200), PAGE));
      },
      'mem.del': function (a) {
        var n = mem.length;
        if (a.id) mem = mem.filter(function (m) { return m.id !== a.id; });
        else if (a.type) mem = mem.filter(function (m) { return m.type !== a.type; });
        else if (a.expiredBefore) mem = mem.filter(function (m) { return !(m.expires > 0 && m.expires < a.expiredBefore); });
        else if (a.all === true) mem = [];
        else throw new Error('say what to delete');
        if (mem.length !== n) keep('mem');
        return n - mem.length;
      },
      'kv.get': function (a) { return own(kv, a.k) ? kv[a.k] : null; },
      'kv.set': function (a) { kv[a.k] = a.v == null ? null : String(a.v); keep('kv'); return true; },
      'kv.del': function (a) { var had = own(kv, a.k); delete kv[a.k]; keep('kv'); return had ? 1 : 0; },
      'kv.keys': function () { return Object.keys(kv).sort(); },
      'reset': function (a) {
        var w = a.what || 'all';
        if (w !== 'all' && w !== 'events' && w !== 'memory' && w !== 'kv') throw new Error('bad what');
        if (w === 'all' || w === 'events') { ev = []; seen = {}; keep('ev'); }
        if (w === 'all' || w === 'memory') { mem = []; keep('mem'); }
        if (w === 'all' || w === 'kv') { kv = {}; keep('kv'); }
        return true;
      },
      'info': function () { return { schema: SCHEMA, events: ev.length, memory: mem.length, kv: Object.keys(kv).length, cap: EV_CAP }; }
    };
    return function (op, a) { if (!own(ops, op)) throw new Error('bad op ' + op); return ops[op](a || {}); };
  }

  /* ---------- where things are kept ---------- */
  function lsBox(ls) {
    return {
      get: function (k) { try { return JSON.parse(ls.getItem(k) || 'null'); } catch (e) { return null; } },
      set: function (k, v) { try { ls.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
      del: function (k) { try { ls.removeItem(k); } catch (e) {} }
    };
  }
  function memBox() { var m = {}; return { get: function (k) { return own(m, k) ? JSON.parse(m[k]) : null; }, set: function (k, v) { m[k] = JSON.stringify(v); return true; }, del: function (k) { delete m[k]; } }; }
  function safeLS() { try { var k = '__jxs'; window.localStorage.setItem(k, '1'); window.localStorage.removeItem(k); return window.localStorage; } catch (e) { return null; } }

  function localBackend(box, name) {
    var run = LocalOps(box);
    return {
      name: name,
      call: function (op, a, cb) { var r, err = null; try { r = run(op, a); } catch (e) { err = e.message || 'error'; } later(cb, err, r); },
      now: function (op, a) { try { return run(op, a); } catch (e) { return null; } }
    };
  }
  function nativeBackend(app, reg, callMs) {
    return {
      name: 'native',
      call: function (op, a, cb) {
        var id = uid('c'), t = setTimeout(function () { if (reg[id]) { delete reg[id]; cb('timeout'); } }, callMs || CALL_MS);
        reg[id] = function (err, r) { clearTimeout(t); cb(err, r); };
        try { app.jxs(JSON.stringify({ id: id, op: op, args: a || {} })); } catch (e) { delete reg[id]; clearTimeout(t); later(cb, 'bridge'); }
      },
      now: function (op, a) {
        try { var j = JSON.parse(app.jxsNow(JSON.stringify({ op: op, args: a || {} })) || 'null'); return j && j.ok ? j.r : null; } catch (e) { return null; }
      }
    };
  }

  /* ---------- one store ---------- */
  function make(o) {
    o = o || {};
    var ls = own(o, 'storage') ? o.storage : safeLS();   // a Storage-like object, or null for nothing kept
    var box = ls ? lsBox(ls) : memBox(), reg = {};
    var be = o.native && typeof o.native.jxs === 'function' ? nativeBackend(o.native, reg, o.callMs) : localBackend(box, ls ? 'local' : 'memory');
    var out = box.get('jxs-out') || [], busy = false, waiting = [], ft = 0, fails = 0, lastMirror = {}, timers = [];

    function saveOut() { return box.set('jxs-out', out); }
    function schedule(ms) { if (!ft) ft = setTimeout(function () { ft = 0; flush(); }, ms == null ? FLUSH_MS : ms); }
    function settle(err) { var w = waiting; waiting = []; w.forEach(function (f) { f(err, out.length); }); }
    function flush(cb) {
      if (cb) waiting.push(cb);
      if (busy) return;
      clearTimeout(ft); ft = 0;
      if (!out.length) return settle(null);
      busy = true;
      var batch = out.slice(0, BATCH);
      be.call('ev.add', { events: batch }, function (err) {
        busy = false;
        if (err) { fails++; schedule(Math.min(60000, 1000 * Math.pow(2, fails))); return settle(err); }
        fails = 0;
        var sent = {}; batch.forEach(function (e) { sent[e.id] = 1; });
        out = out.filter(function (e) { return !sent[e.id]; }); saveOut();
        if (out.length) flush(); else settle(null);
      });
    }

    /* the website version's data, left in this page's storage before the app had its database: moved in once */
    function moveLocal() {
      if (be.name !== 'native') return;
      var ev = box.get('jxs-ev'), mem = box.get('jxs-mem'), kv = box.get('jxs-kv'), n = 0, bad = false;
      if (ev && ev.length) { out = out.concat(ev); if (saveOut() !== false) box.del('jxs-ev'); schedule(); }   // into the outbox first, so nothing is lost on the way
      else if (ev) box.del('jxs-ev');
      function one(err) { if (err) bad = true; if (--n === 0 && !bad) { box.del('jxs-mem'); box.del('jxs-kv'); } }
      (mem || []).forEach(function (r) { n++; be.call('mem.put', { rec: r }, one); });
      Object.keys(kv || {}).forEach(function (k) { n++; be.call('kv.set', { k: k, v: kv[k] }, one); });
      if (!n && (mem || kv)) { box.del('jxs-mem'); box.del('jxs-kv'); }
    }

    var S = {
      backend: be.name,
      TYPES: TYPES.slice(),
      /* learning events */
      log: function (e) {
        var c = cleanEvent(e);
        out.push(c);
        if (out.length > OUT_CAP) out.splice(0, out.length - OUT_CAP);   // the app's database unreachable for a long time: the oldest waiting answers go
        saveOut();
        if (out.length >= BATCH) flush(); else schedule();   // a full batch goes at once
        return c.id;
      },
      pending: function () { return out.length; },
      flush: function (cb) { flush(cb); },
      events: function (f, cb) { flush(function () { be.call('ev.query', f || {}, cb); }); },
      stats: function (f, cb) { flush(function () { be.call('ev.stats', f || {}, cb); }); },
      info: function (cb) { flush(function () { be.call('info', {}, function (err, r) { if (r) r.backend = be.name; cb(err, r); }); }); },
      importMindLog: function (log, cb) {   // jx-mind's last 600 answers: [ts, key, lid, ok, ms, mode, card]; safe to run twice
        (log || []).forEach(function (x) {
          if (!x || !x[0]) return;
          out.push(cleanEvent({ id: 'mind-' + x[0] + '-' + x[1], ts: x[0], kind: 'answer', qid: x[1], lid: x[2], ok: x[3] === true ? 1 : +x[3] || 0, ms: x[4] || null, mode: x[5], cid: x[6], extra: { from: 'jx-mind' } }));   // ok: 1, half marks .5, 0
        });
        saveOut();   // once, not once per answer
        flush(cb);
      },
      /* memory: typed records, one per type + key */
      mem: {
        put: function (r, cb) {
          var bad = checkRec(r);
          if (bad) return later(cb, bad);
          be.call('mem.query', { type: r.type, key: String(r.key), limit: 1 }, function (err, rows) {
            if (err) return later(cb, err);
            var old = rows && rows[0], t = Date.now();
            if (old && old.source === 'told' && r.source !== 'told' && !r.force) return later(cb, null, { rec: old, kept: 'told' });
            var rec = {
              id: old ? old.id : uid('m'), type: r.type, key: str(r.key), value: r.value === undefined ? null : r.value,
              source: r.source === 'told' ? 'told' : 'inferred',
              evidence: r.evidence ? [].concat(r.evidence).slice(0, 20) : [],
              conf: r.conf == null ? null : num(r.conf, 0, 1),
              concepts: r.concepts ? [].concat(r.concepts).slice(0, 20).map(function (c) { return str(c, 80); }) : [],
              created: old ? old.created : t, updated: t, expires: r.expires ? Math.round(+r.expires) || 0 : 0, v: old ? old.v + 1 : 1
            };
            be.call('mem.put', { rec: rec }, function (e2) { later(cb, e2 || null, e2 ? null : { rec: rec }); });
          });
        },
        list: function (f, cb) {
          var t = Date.now();
          be.call('mem.query', f || {}, function (err, rows) {
            if (err) return later(cb, err);
            var live = (rows || []).filter(function (m) { return !(m.expires > 0 && m.expires < t); });
            if (live.length < (rows || []).length) be.call('mem.del', { expiredBefore: t }, function () {});
            later(cb, null, live);
          });
        },
        get: function (type, key, cb) { S.mem.list({ type: type, key: String(key), limit: 1 }, function (err, rows) { later(cb, err, rows && rows[0] || null); }); },
        del: function (id, cb) { be.call('mem.del', { id: id }, cb || function () {}); },
        clear: function (type, cb) { be.call('mem.del', type ? { type: type } : { all: true }, cb || function () {}); }
      },
      /* small values (missions, plans, the settings copy) */
      kv: {
        get: function (k, cb) { be.call('kv.get', { k: k }, cb); },
        set: function (k, v, cb) { be.call('kv.set', { k: k, v: v == null ? null : String(v) }, cb || function () {}); },
        del: function (k, cb) { be.call('kv.del', { k: k }, cb || function () {}); }
      },
      /* Jarvis's settings and memory keys: a native copy, put back when the page opens with none of them */
      restore: function () {
        if (be.name !== 'native' || !ls) return [];
        var any = MIRROR.some(function (k) { return ls.getItem(k) != null; }), got = [];
        if (any) return got;   // the page kept its storage: nothing to put back (a key missing on purpose stays missing)
        MIRROR.forEach(function (k) {
          var v = be.now('kv.get', { k: 'ls:' + k });
          if (typeof v === 'string') { try { ls.setItem(k, v); lastMirror[k] = v; got.push(k); } catch (e) {} }
        });
        return got;
      },
      mirror: function () {
        if (be.name !== 'native' || !ls) return 0;
        var n = 0;
        MIRROR.forEach(function (k) {
          var v = ls.getItem(k);
          if (v === lastMirror[k]) return;
          lastMirror[k] = v; n++;
          var done = function (err) { if (err) delete lastMirror[k]; };
          if (v == null) be.call('kv.del', { k: 'ls:' + k }, done); else be.call('kv.set', { k: 'ls:' + k, v: v }, done);
        });
        return n;
      },
      watch: function (doc, win) {   // keep the copy fresh: every 20 s and whenever the app goes to the background
        var hide = function () { S.mirror(); flush(); };
        timers.push(setInterval(S.mirror, MIRROR_MS));
        if (doc) doc.addEventListener('visibilitychange', function () { if (doc.visibilityState === 'hidden') hide(); });
        if (win) win.addEventListener('pagehide', hide);
      },
      stop: function () { timers.forEach(clearInterval); timers = []; clearTimeout(ft); ft = 0; },
      /* export everything (the student's own copy) and reset */
      exportAll: function (cb) {
        flush(function () {
          var res = { schema: SCHEMA, at: Date.now(), backend: be.name, events: [], memory: [], kv: {} };
          (function page(off) {
            be.call('ev.query', { limit: PAGE, offset: off }, function (err, rows) {
              if (err) return cb(err);
              res.events = res.events.concat(rows || []);
              if (rows && rows.length === PAGE) return page(off + PAGE);
              be.call('mem.query', { limit: PAGE }, function (e2, mem) {
                if (e2) return cb(e2);
                res.memory = mem || [];
                be.call('kv.keys', {}, function (e3, keys) {
                  if (e3) return cb(e3);
                  var left = (keys || []).length;
                  if (!left) return cb(null, res);
                  keys.forEach(function (k) { be.call('kv.get', { k: k }, function (e4, v) { res.kv[k] = v; if (--left === 0) cb(null, res); }); });
                });
              });
            });
          })(0);
        });
      },
      reset: function (what, cb) {
        if (!what || what === 'all' || what === 'events') { out = []; saveOut(); }
        be.call('reset', { what: what || 'all' }, cb || function () {});
      },
      _done: function (id, json) {   // JarvisStore.java answers here
        var f = reg[id];
        if (!f) return;
        delete reg[id];
        var j;
        try { j = JSON.parse(json); } catch (e) { return f('bad answer'); }
        f(j && j.ok ? null : (j && j.err) || 'error', j ? j.r : null);
      }
    };
    moveLocal();
    return S;
  }

  window.JXSTORE = { make: make, cleanEvent: cleanEvent, SCHEMA: SCHEMA, EV_CAP: EV_CAP, OUT_CAP: OUT_CAP, TYPES: TYPES, MIRROR: MIRROR, _LocalOps: LocalOps, _memBox: memBox };
  if (!window.JXS_NO_AUTO) {   // the app's own store: put Jarvis's settings back first (before jarvis.js reads them), then keep the copy fresh
    window.JXS = make({ native: window.SSApp && window.SSApp.jxs ? window.SSApp : null });
    window.JXS.restored = window.JXS.restore();
    window.JXS.watch(document, window);
  }
})();
