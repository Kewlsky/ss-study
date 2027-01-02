/* Jarvis's student model (v3.1 Nexus): what you know, what you keep getting wrong, what is fading, and what to do next.
   Kept on this device (localStorage 'jx-mind'); it reads the app's own progress (ticks, Q bank misses, exam mistakes,
   exam dates) through HUBX and never changes it, except that a wrong Jarvis quiz answer joins Mistakes review.
   - Every answer given to Jarvis (quiz, Recall, Tutor, Emergency) is logged with its time and speed.
   - Spaced repetition: each item comes back after 1, 3, then ~2.5× more days while you get it right, sooner when not.
   - Mastery per lecture = 35% of its cards ticked + 65% of your answers on it (smoothed, so 1 answer can't make 100%),
     lowered by unfixed Q bank and exam mistakes. Every recommendation says why.
   - Tips come by themselves (an exam soon, mistakes due, a lecture just finished...) but rarely: cooldowns, at most four
     a day, never in quiet hours, during Focus or the Examiner, or over a test. They can be switched off. */
(function () {
  'use strict';
  var C = window.JXCORE, JX = window.JX;
  if (!C || !JX) return;
  var H = C.H, cfg = JX.cfg, esc = C.esc;

  /* ---------- the model ---------- */
  var M = (function () { try { var v = JSON.parse(localStorage.getItem('jx-mind') || 'null'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } })();
  ['q', 'ex', 'foc', 'days', 'tipAt', 'once'].forEach(function (k) { if (!M[k] || typeof M[k] !== 'object' || Array.isArray(M[k])) M[k] = {}; });
  if (!Array.isArray(M.log)) M.log = [];
  var saveT = 0;
  function save() { clearTimeout(saveT); saveT = setTimeout(function () { try { localStorage.setItem('jx-mind', JSON.stringify(M)); } catch (e) {} }, 200); }
  if (window.JXS && !M.movedLog) { JXS.importMindLog(M.log); M.movedLog = 1; save(); }   // the memory bank (jx-store.js) gets the answers kept so far, once
  function today() { var d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); }
  JX.today = today;
  JX.model = M;

  JX.record = function (o) {   // {kind, key, lid, card, ok: 0 | .5 | 1, ms, mode, skip}
    if (!o || !o.key) return;
    var d = today(), it = M.q[o.key] || (M.q[o.key] = { n: 0, r: 0, w: 0, s: 0, e: 2.3, iv: 0, due: d, lid: o.lid || '', card: o.card || '' });
    it.n++; it.r += o.ok; if (o.ok === 0) it.w++;
    if (o.lid) it.lid = o.lid; if (o.card) it.card = o.card;
    if (o.ok === 1) { it.s++; it.iv = it.s === 1 ? 1 : it.s === 2 ? 3 : Math.round(Math.max(it.iv, 1) * it.e); it.e = Math.min(2.8, it.e + .05); }
    else if (o.ok === .5) { it.s = 0; it.iv = Math.max(1, Math.round(it.iv * .5)); it.e = Math.max(1.3, it.e - .1); }
    else { it.s = 0; it.iv = 0; it.e = Math.max(1.3, it.e - .2); }
    it.due = d + (it.iv || 1);
    it.last = Date.now();
    if (o.ms > 0 && o.ms < 180000 && !o.skip) it.ms = it.ms ? Math.round(it.ms * .7 + o.ms * .3) : o.ms;
    M.log.push([Date.now(), o.key, o.lid || '', o.ok, o.skip ? 0 : Math.min(o.ms || 0, 180000), o.mode || '', o.card || '']);
    if (window.JXS) JXS.log({ kind: o.kind || 'answer', qid: o.key, lid: o.lid, cid: o.card, ok: o.ok, ms: o.skip ? null : o.ms, mode: o.mode, hints: o.hints || 0, conf: o.conf == null ? null : o.conf,
      concepts: o.concepts || (JX.cardEnts && o.card ? JX.cardEnts(o.card).map(function (e) { return e.id; }) : []), extra: o.pick != null || o.skip || o.attempt ? { pick: o.pick, ans: o.ans, skip: o.skip ? 1 : 0, attempt: o.attempt || 1 } : null });   // every answer, no cap (M.log keeps 600)
    if (M.log.length > 600) M.log.splice(0, M.log.length - 600);
    M.days[d] = (M.days[d] || 0) + 1;
    M.seen = Date.now();
    save();
  };
  JX.recordCase = function (id, score, lvl) {   // an Examiner case: best per level; Nexus prime at 90+ on five Final cases
    var e = M.ex[id] || (M.ex[id] = { n: 0, best: {}, last: 0 });
    e.n++; e.last = Date.now(); e.best[lvl] = Math.max(e.best[lvl] || 0, score);
    save();
    var finals = Object.keys(M.ex).filter(function (k) { return (M.ex[k].best.final || 0) >= 90; }).length;
    if (finals >= 5 && H.earnLook && H.earnLook('jarvis_nexus')) return 'nexus';
    return finals;
  };
  JX.finals90 = function () { return Object.keys(M.ex).filter(function (k) { return (M.ex[k].best.final || 0) >= 90; }).length; };
  JX.logFocus = function (mins) { var d = today(); M.foc[d] = (M.foc[d] || 0) + mins; save(); };
  JX.due = function (filter) {   // spaced-repetition items due today or earlier, most overdue first
    var d = today();
    return Object.keys(M.q).filter(function (k) { var it = M.q[k]; return it.due <= d && it.n > 0 && (!filter || filter(k, it)); }).sort(function (a, b) { return M.q[a].due - M.q[b].due; });
  };
  JX.item = function (k) { return M.q[k]; };

  /* ---------- mastery ---------- */
  function lecList() { var out = []; (H.cat() || []).forEach(function (s) { s.lectures.forEach(function (l) { out.push({ id: l.id, t: l.title, sid: s.id, sn: s.name, cards: l.cards || 0 }); }); }); return out; }
  function appMisses(prog) {   // unfixed Q bank and exam mistakes, by lecture (needs the Q bank loaded)
    var by = {};
    if (!window.EXAM) return by;
    var sub = {}; window.EXAM.forEach(function (s) { sub[s.id] = s; });
    Object.keys(prog.miss || {}).forEach(function (k) { var p = k.split(':'), q = sub[p[0]] && sub[p[0]].qs[+p[1]]; if (q && q.lk) by[q.lk[0]] = (by[q.lk[0]] || 0) + 1; });
    Object.keys(prog.qbMiss || {}).forEach(function (sid) { (prog.qbMiss[sid] || []).forEach(function (qi) { var q = sub[sid] && sub[sid].qs[qi]; if (q && q.lk) by[q.lk[0]] = (by[q.lk[0]] || 0) + 1; }); });
    return by;
  }
  function stats(filter, days) {   // answers in the log: n, right, accuracy, speed
    var since = Date.now() - (days || 60) * 864e5, n = 0, r = 0, ms = 0, mn = 0;
    M.log.forEach(function (x) { if (x[0] < since || !filter(x)) return; n++; r += x[3]; if (x[4] > 0) { ms += x[4]; mn++; } });
    return { n: n, r: r, acc: n ? r / n : null, ms: mn ? Math.round(ms / mn) : null };
  }
  function mastery(prog) {   // every lecture: {id, t, sid, sn, cards, done, cov, n, r, acc, miss, due, m (0-100), conf}
    prog = prog || H.progress();
    var miss = appMisses(prog), d = today();
    return lecList().map(function (l) {
      var done = Math.min(l.cards, prog.done[l.id] || 0), cov = l.cards ? done / l.cards : 0;
      var st = stats(function (x) { return x[2] === l.id; }, 60);
      var acc = st.n ? (st.r + 1) / (st.n + 2) : null;
      var m = acc == null ? 50 * cov : 100 * (.35 * cov + .65 * acc);
      var mi = miss[l.id] || 0;
      m = Math.max(0, Math.min(100, Math.round(m - Math.min(20, mi * 4))));
      var due = Object.keys(M.q).filter(function (k) { return M.q[k].lid === l.id && M.q[k].due <= d; }).length;
      return { id: l.id, t: l.t, sid: l.sid, sn: l.sn, cards: l.cards, done: done, cov: cov, n: st.n, r: st.r, acc: st.acc, ms: st.ms, miss: mi, due: due, m: m, conf: st.n >= 8 ? 'good' : st.n >= 3 ? 'some' : 'little' };
    });
  }
  JX.mastery = mastery;
  function overall(ms) { var c = 0, s = 0; ms.forEach(function (x) { c += x.cards; s += x.m * x.cards; }); return c ? Math.round(s / c) : 0; }
  function bySubject(ms) {
    var o = {}, order = [];
    ms.forEach(function (x) { if (!o[x.sid]) { o[x.sid] = { sid: x.sid, sn: x.sn, lecs: [] }; order.push(x.sid); } o[x.sid].lecs.push(x); });
    return order.map(function (k) { var s = o[k]; s.m = overall(s.lecs); var st = stats(function (y) { return s.lecs.some(function (l) { return l.id === y[2]; }); }, 60); s.n = st.n; s.acc = st.acc; s.ms = st.ms; return s; });
  }
  function weakEnts() {   // organisms / conditions answered wrong most (3+ answers)
    if (!JX.cardEnts) return [];
    var by = {};
    M.log.forEach(function (x) { if (!x[6]) return; JX.cardEnts(x[6]).forEach(function (e) { if (e.kind === 'topic') return; var b = by[e.id] || (by[e.id] = { e: e, n: 0, r: 0 }); b.n++; b.r += x[3]; }); });
    return Object.keys(by).map(function (k) { return by[k]; }).filter(function (b) { return b.n >= 3; }).map(function (b) { b.acc = b.r / b.n; return b; }).sort(function (a, b) { return a.acc - b.acc; });
  }
  function repeated() { return Object.keys(M.q).filter(function (k) { return M.q[k].w >= 2 && M.q[k].s < 2; }).sort(function (a, b) { return M.q[b].w - M.q[a].w; }); }
  JX.repeated = repeated;

  /* ---------- what to do next, and why ---------- */
  function recommend(prog, ms) {
    prog = prog || H.progress(); ms = ms || mastery(prog);
    var out = [], ex = prog.exams && prog.exams[0], dm = H.dueMistakes ? H.dueMistakes() : 0, due = JX.due().length, nx = H.nextLec();
    if (ex && ex.d <= 14) {
      var weak = ms.filter(function (l) { return l.m < 70; }).length;
      out.push({ p: ex.d <= 3 ? 98 : ex.d <= 7 ? 82 : 52, t: 'Emergency plan for ' + ex.name, why: ex.name + ' is ' + (ex.d === 0 ? 'today' : ex.d === 1 ? 'tomorrow' : 'in ' + ex.d + ' days') + (weak ? ', and ' + weak + ' lecture' + (weak === 1 ? ' is' : 's are') + ' below 70% mastery.' : '.'), cmd: 'exam emergency', min: 30 });
    }
    if (dm) out.push({ p: dm >= 3 ? 90 : 62, t: 'Review ' + dm + ' mistake' + (dm === 1 ? '' : 's'), why: 'Questions you got wrong come back until you get them right twice. ' + dm + (dm === 1 ? ' is' : ' are') + ' due today.', cmd: 'review my mistakes', min: Math.min(15, dm * 2) });
    if (due >= 3) out.push({ p: 76, t: 'Recall: ' + due + ' review' + (due === 1 ? '' : 's') + ' due', why: 'Spaced repetition: these are fading from memory today; a quick recall resets them.', cmd: 'recall due', min: Math.min(15, due) });
    var tested = ms.filter(function (l) { return l.n >= 3 && l.m < 65; }).sort(function (a, b) { return a.m - b.m; })[0];
    if (tested) out.push({ p: 72 - tested.m / 3, t: 'Tutor: ' + tested.t, why: 'Your weakest tested lecture: ' + Math.round((tested.acc || 0) * 100) + '% right (' + Math.round(tested.r) + ' of ' + tested.n + ')' + (tested.miss ? ', with ' + tested.miss + ' unfixed mistake' + (tested.miss === 1 ? '' : 's') : '') + '.', cmd: 'tutor me on ' + tested.t, min: 15 });
    var untested = ms.filter(function (l) { return l.cov >= 1 && l.n === 0; })[0];
    if (untested) out.push({ p: 66, t: 'Recall: ' + untested.t, why: 'You finished it but haven\'t tested yourself on it yet. Testing is what makes it stick.', cmd: 'recall ' + untested.t, min: 8 });
    if (nx) out.push({ p: 56, t: (nx.left === (ms.filter(function (l) { return l.id === nx.id; })[0] || {}).cards ? 'Start ' : 'Finish ') + nx.title, why: nx.left + ' card' + (nx.left === 1 ? '' : 's') + ' left' + (prog.last === nx.id ? ', and it\'s where you stopped last time.' : '.'), cmd: 'open ' + nx.title, min: Math.max(5, Math.round(nx.left * .45)) });
    var stale = ms.filter(function (l) { if (l.cov < 1 || l.m >= 85) return false; var lastAns = 0; M.log.forEach(function (x) { if (x[2] === l.id) lastAns = x[0]; }); return lastAns && Date.now() - lastAns > 7 * 864e5; })[0];
    if (stale) out.push({ p: 42, t: 'Refresh ' + stale.t, why: 'You haven\'t practised it for over a week, and it\'s at ' + stale.m + '%.', cmd: 'recall ' + stale.t, min: 8 });
    if (!Object.keys(M.ex).length) out.push({ p: 24, t: 'Try an Examiner case', why: 'A virtual patient pulls several lectures together: history, examination, tests, diagnosis and a viva.', cmd: 'examine me', min: 12 });
    return out.sort(function (a, b) { return b.p - a.p; });
  }
  JX.recommend = recommend;
  function plan(recs) {   // today's plan: the top recommendations that fit about 45 minutes
    var out = [], mins = 0;
    recs.forEach(function (r) { if (out.length < 4 && (mins + r.min <= 50 || !out.length)) { out.push(r); mins += r.min; } });
    return out;
  }
  JX.plan = plan;

  /* ---------- the dashboard ---------- */
  function sheet(cls, title, html) {   // a full-screen sheet over the app (dashboard, settings)
    closeSheet();
    var s = C.el('div', 'jx-sheet ' + cls, '<div class="jx-sh-card" role="dialog" aria-modal="true" aria-label="' + esc(title) + '"><div class="jx-sh-head"><span class="jx-sh-orb">' + C.orbHtml() + '</span><b>' + esc(title) + '</b>' +
      '<button type="button" class="jx-sh-x" aria-label="Close">✕</button></div><div class="jx-sh-body">' + html + '</div></div>');
    document.body.appendChild(s);
    s.addEventListener('click', function (e) { if (e.target === s || (e.target.closest && e.target.closest('.jx-sh-x'))) closeSheet(); });
    return s;
  }
  function closeSheet() { var s = document.querySelector('.jx-sheet'); if (s) s.parentNode.removeChild(s); }
  JX.sheet = sheet; JX.closeSheet = closeSheet;
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.querySelector('.jx-sheet')) { e.stopPropagation(); closeSheet(); } }, true);
  function pct(x) { return x == null ? '—' : Math.round(x * 100) + '%'; }
  function secs(ms) { return ms == null ? '—' : (ms / 1000).toFixed(ms < 10000 ? 1 : 0) + ' s'; }
  function bar(m) { return '<span class="jx-bar"><i style="width:' + m + '%;--h:' + Math.round(m * 1.2) + '"></i></span>'; }
  function ring(m) { var c = 2 * Math.PI * 42; return '<svg class="jx-ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42" class="bg"/><circle cx="50" cy="50" r="42" class="fg" style="stroke-dasharray:' + (c * m / 100).toFixed(1) + ' ' + c.toFixed(1) + '"/></svg><b>' + m + '%</b>'; }
  function qText(k) {   // an item's question, for the repeated-mistakes list
    var p = k.split(':');
    if (p[0] === 'c' || p[0] === 'z') { var l = JX.lec && JX.lec(p[1]); var it = l && (p[0] === 'c' ? l.checks : l.cloze)[+p[2]]; return it ? (it.q || it.t) : k; }
    var s = (window.QALL || window.EXAM || []).filter(function (x) { return x.id === p[0]; })[0], q = s && s.qs[+p[1]];
    return q ? q.q : k;
  }
  JX.dashboard = function () {
    C.needExam(function () { JX.know(function () { drawDash(); }); });
  };
  function drawDash() {
    var prog = H.progress(), ms = mastery(prog), subs = bySubject(ms), recs = recommend(prog, ms), pl = plan(recs), all = overall(ms);
    var wk = stats(function () { return true; }, 7), d = today(), fo = M.foc[d] || 0, due = JX.due().length, dm = H.dueMistakes ? H.dueMistakes() : 0;
    var h = '<div class="jx-dash-top"><div class="jx-ringbox">' + ring(all) + '<small>overall mastery</small></div><div class="jx-kpis">' +
      '<span><b>' + wk.n + '</b><small>answers this week</small></span><span><b>' + pct(wk.acc) + '</b><small>right this week</small></span>' +
      '<span><b>' + secs(wk.ms) + '</b><small>average answer time</small></span><span><b>' + due + '</b><small>reviews due</small></span>' +
      '<span><b>' + dm + '</b><small>mistakes due</small></span><span><b>' + fo + ' min</b><small>focus today</small></span></div></div>';
    h += '<h3>Today\'s plan</h3>' + (pl.length ? '<ol class="jx-plan">' + pl.map(function (r) {
      return '<li><div><b>' + esc(r.t) + '</b><small>~' + r.min + ' min · ' + esc(r.why) + '</small></div><button type="button" class="jx-go" data-jxdo="' + esc(r.cmd) + '">Start</button></li>'; }).join('') + '</ol>'
      : '<p class="jx-muted">Nothing urgent. Pick any lecture, or try an Examiner case.</p>');
    h += '<h3>By subject</h3><div class="jx-subs">' + subs.map(function (s) {
      return '<details class="jx-sub"><summary><span class="jx-sn">' + esc(s.sn) + '</span>' + bar(s.m) + '<b>' + s.m + '%</b></summary><table class="jx-lt"><tr><th>Lecture</th><th>Mastery</th><th>Cards</th><th>Right</th><th>Due</th><th></th></tr>' +
        s.lecs.map(function (l) {
          return '<tr><td>' + esc(l.t) + (l.conf === 'little' ? ' <i class="jx-conf" title="Few answers yet: this is a rough guess">rough</i>' : '') + '</td><td>' + bar(l.m) + ' ' + l.m + '%</td><td>' + l.done + '/' + l.cards + '</td><td>' + (l.n ? pct(l.acc) + ' <small>(' + l.n + ')</small>' : '—') + (l.miss ? ' <small class="jx-bad">' + l.miss + ' unfixed</small>' : '') + '</td><td>' + (l.due || '') + '</td>' +
            '<td class="jx-acts"><button type="button" data-jxdo="tutor me on ' + esc(l.t) + '">Tutor</button><button type="button" data-jxdo="recall ' + esc(l.t) + '">Recall</button></td></tr>';
        }).join('') + '</table></details>';
    }).join('') + '</div>';
    var we = weakEnts().slice(0, 5), rp = repeated().slice(0, 6);
    h += '<div class="jx-two"><div><h3>Weak topics</h3>' + (we.length ? '<ul class="jx-list">' + we.map(function (b) { return '<li><button type="button" class="linkish" data-jxdo="teach me ' + esc(b.e.sh) + '">' + esc(b.e.sh) + '</button> <small>' + pct(b.acc) + ' of ' + b.n + '</small></li>'; }).join('') + '</ul>'
      : '<p class="jx-muted">Answer a few more questions and I\'ll find them.</p>') + '</div>';
    h += '<div><h3>Repeated mistakes</h3>' + (rp.length ? '<ul class="jx-list">' + rp.map(function (k) { return '<li>' + esc(C.firstWords(qText(k), 14)) + ' <small class="jx-bad">wrong ' + M.q[k].w + '×</small></li>'; }).join('') + '</ul><button type="button" class="jx-go" data-jxdo="drill my repeated mistakes">Drill them</button>'
      : '<p class="jx-muted">None yet. A question you miss twice lands here.</p>') + '</div></div>';
    var fc = []; for (var i = 0; i < 7; i++) fc.push(Object.keys(M.q).filter(function (k) { return M.q[k].n && (i ? M.q[k].due === d + i : M.q[k].due <= d); }).length);
    var fmax = Math.max.apply(null, fc.concat([1]));
    h += '<div class="jx-two"><div><h3>Reviews coming up</h3><div class="jx-fc">' + fc.map(function (n, i) { return '<span><i style="height:' + Math.round(4 + 56 * n / fmax) + 'px"></i><b>' + n + '</b><small>' + (i ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(Date.now() + i * 864e5).getDay()] : 'Today') + '</small></span>'; }).join('') + '</div></div>';
    h += '<div><h3>Speed</h3><ul class="jx-list">' + subs.filter(function (s) { return s.ms; }).map(function (s) { return '<li>' + esc(s.sn) + ' <small>' + secs(s.ms) + ' per answer · ' + pct(s.acc) + ' right</small></li>'; }).join('') +
      (subs.some(function (s) { return s.ms; }) ? '' : '<li class="jx-muted">No timed answers yet.</li>') + '</ul></div></div>';
    var exN = Object.keys(M.ex).length, f9 = JX.finals90();
    h += '<h3>Examiner</h3><p class="jx-muted">' + (exN ? exN + ' case' + (exN === 1 ? '' : 's') + ' examined. ' : 'No cases yet. ') + 'Nexus prime (a Legacy ZENO look): ' + Math.min(5, f9) + ' of 5 Final cases at 90 or more.</p>';
    h += '<details class="jx-how"><summary>How I work this out</summary><p>Mastery = 35% your ticked cards + 65% your answers to me on that lecture (smoothed, so one answer can\'t make it 100%), minus 4% for each unfixed Q bank or exam mistake (up to 20%). ' +
      '"Rough" means fewer than 3 answers. Reviews follow spaced repetition: right answers come back after 1, 3, then more days; wrong ones tomorrow. Answers count from the last 60 days. All of it stays on this device.</p></details>';
    var s = sheet('jx-dash', 'Your study brain', h);
    s.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-jxdo]'); if (!b) return; closeSheet(); if (C.pane.hidden) C.open(false); C.hear(b.getAttribute('data-jxdo')); });
  }

  /* ---------- settings ---------- */
  JX.settings = function () {
    var dot = localStorage.getItem('jv-dot') !== '0', looks = H.looks ? H.looks() : [], lk = H.look ? H.look() : 'jarvis_classic';
    var pers = [['professional', 'Professional', 'Calm and precise.'], ['friendly', 'Friendly', 'Warm and encouraging.'], ['strict', 'Strict', 'No excuses, keeps you moving.'], ['sarcastic', 'Sarcastic', 'Teases you, kindly.']];
    var opt = function (n, v, lab, on) { return '<label class="jx-opt' + (on ? ' on' : '') + '"><input type="radio" name="' + n + '" value="' + v + '"' + (on ? ' checked' : '') + '>' + lab + '</label>'; };
    var hrs = function (n, v) { var s = '<select data-jxcfg="' + n + '">'; for (var i = 0; i < 24; i++) s += '<option value="' + i + '"' + (i === v ? ' selected' : '') + '>' + (i < 10 ? '0' : '') + i + ':00</option>'; return s + '</select>'; };
    var h = '<h3>Personality</h3><div class="jx-pers">' + pers.map(function (p) { return '<label class="jx-pcard' + (cfg.pers === p[0] ? ' on' : '') + '"><input type="radio" name="jx-pers" value="' + p[0] + '"' + (cfg.pers === p[0] ? ' checked' : '') + '><b>' + p[1] + '</b><small>' + p[2] + '</small></label>'; }).join('') + '</div>' +
      '<h3>Answers</h3><div class="jx-seg">' + opt('jx-len', 'short', 'Short', cfg.len === 'short') + opt('jx-len', 'normal', 'Normal', cfg.len === 'normal') + opt('jx-len', 'detailed', 'Detailed', cfg.len === 'detailed') + '</div>' +
      '<h3>Language</h3><p class="jx-muted">I explain in</p><div class="jx-seg">' + opt('jx-lang', 'en', 'English', cfg.lang !== 'ar') + opt('jx-lang', 'ar', 'Egyptian Arabic', cfg.lang === 'ar') + '</div>' +
      '<p class="jx-muted">The mic listens for</p><div class="jx-seg">' + opt('jx-mic', 'en', 'English', cfg.mic !== 'ar') + opt('jx-mic', 'ar', 'Arabic', cfg.mic === 'ar') + '</div>' +
      '<p class="jx-muted jx-foot">Exam terms stay in English. You can always write in either one, or mix them.</p>' +
      '<h3>Voice</h3><label class="jvp-set"><input type="checkbox" data-jvset="jv-speaker"' + (C.speakerOn() ? ' checked' : '') + '> Speaker mode: I read everything out loud by myself (answers, Examiner cases, patients). Off: I talk only when you tap the speaker under an answer.</label>' +
      '<label class="jx-range">Speed <input type="range" min="0.75" max="1.45" step="0.05" value="' + cfg.rate + '" data-jxcfg="rate"><output>' + cfg.rate.toFixed(2) + '×</output></label>' +
      '<label class="jvp-set"><input type="checkbox" data-jxcfg="auto"' + (cfg.auto ? ' checked' : '') + '> After a question, listen for my answer (when I spoke)</label>' +
      '<h3>The orb</h3><label class="jvp-set"><input type="checkbox" data-jvset="jv-dot"' + (dot ? ' checked' : '') + '> Live orb on every screen (drag it anywhere)</label>' +
      '<div class="jx-seg">' + opt('jx-size', 's', 'Small', cfg.size === 's') + opt('jx-size', 'm', 'Medium', cfg.size === 'm') + opt('jx-size', 'l', 'Large', cfg.size === 'l') + '</div>' +
      '<label class="jvp-set"><input type="checkbox" data-jxcfg="motion"' + (cfg.motion ? ' checked' : '') + '> Animations</label>' +
      '<label class="jvp-set"><input type="checkbox" data-jxcfg="fx"' + (cfg.fx ? ' checked' : '') + '> Celebrate good answers</label>' +
      '<button type="button" class="linkish" data-jxpos="1">Put the orb back in its corner</button>' +
      '<div class="jx-looks">' + looks.map(function (x) { return '<button type="button" class="jx-look' + (x.id === lk ? ' on' : '') + '" data-jxwear="' + x.id + '" aria-pressed="' + (x.id === lk) + '"><span data-s="idle">' + (window.JXLOOK ? JXLOOK.svg(x.id) : '') + '</span><small>' + esc(x.name) + '</small></button>'; }).join('') +
      '<button type="button" class="jx-look more" data-jxshop="1"><span>＋</span><small>More looks in the shop</small></button></div>' +
      '<h3>Tips</h3><label class="jvp-set"><input type="checkbox" data-jxcfg="tips"' + (cfg.tips ? ' checked' : '') + '> Suggest things by myself (exam soon, mistakes due, a lecture just finished)</label>' +
      '<label class="jvp-set"><input type="checkbox" data-jxcfg="spot"' + (cfg.spot !== false ? ' checked' : '') + '> Exam spotter: tag the slides your questions test most, and tell me when I\'m on one</label>' +
      '<label class="jvp-set"><input type="checkbox" data-jxcfg="spotVoice"' + (cfg.spotVoice ? ' checked' : '') + '> Say the exam spotter out loud</label>' +
      '<p class="jx-row">Quiet hours from ' + hrs('qFrom', cfg.qFrom) + ' to ' + hrs('qTo', cfg.qTo) + '</p>' +
      '<h3>Focus timer</h3><div class="jx-seg">' + [15, 25, 45, 50].map(function (n) { return opt('jx-fmin', n, n + ' min', cfg.focusMin === n); }).join('') + '</div><div class="jx-seg">' + [5, 10, 15].map(function (n) { return opt('jx-bmin', n, n + ' min break', cfg.breakMin === n); }).join('') + '</div>' +
      '<h3>Memory</h3><p class="jx-row">Call me <input type="text" maxlength="24" data-jxname="1" value="' + esc(JX.mem.name || '') + '" placeholder="' + esc(H.name() || 'your name') + '"></p>' +
      (JX.mem.notes.length ? '<ul class="jx-notes">' + JX.mem.notes.map(function (n, i) { return '<li>' + esc(n.t) + ' <button type="button" class="jx-del" data-jxnote="' + i + '" aria-label="Forget this">✕</button></li>'; }).join('') + '</ul>' : '<p class="jx-muted">Say "remember that ..." and I\'ll keep it here.</p>') +
      '<button type="button" class="linkish jx-bad" data-jxforget="1">Forget everything I remember (your study progress stays)</button>' +
      (C.aiPossible() ? '<h3>AI (only you)</h3><button type="button" class="jx-go" data-jxai="1">Claude key and connection</button>' : '') +
      '<p class="jx-muted jx-foot">Every ZENO feature is free and works offline. Looks are cosmetic only.</p>';
    var s = sheet('jx-sets', 'ZENO settings', h);
    s.addEventListener('change', function (e) {
      var t = e.target, k = t.getAttribute('data-jxcfg');
      if (t.name === 'jx-pers') cfg.pers = t.value; else if (t.name === 'jx-len') cfg.len = t.value; else if (t.name === 'jx-size') cfg.size = t.value;
      else if (t.name === 'jx-lang') cfg.lang = t.value; else if (t.name === 'jx-mic') cfg.mic = t.value;
      else if (t.name === 'jx-fmin') cfg.focusMin = +t.value; else if (t.name === 'jx-bmin') cfg.breakMin = +t.value;
      else if (k === 'rate') cfg.rate = +t.value; else if (k === 'qFrom' || k === 'qTo') cfg[k] = +t.value; else if (k) cfg[k] = !!t.checked;
      else if (t.getAttribute('data-jxname')) { JX.mem.name = t.value.trim(); JX.saveMem(); return; }
      else return;
      if (t.type === 'radio') Array.prototype.forEach.call(s.querySelectorAll('input[name="' + t.name + '"]'), function (r) { r.parentNode.classList.toggle('on', r.checked); });
      JX.saveCfg();
    });
    s.addEventListener('input', function (e) { if (e.target.getAttribute('data-jxcfg') === 'rate') { e.target.nextSibling.textContent = (+e.target.value).toFixed(2) + '×'; cfg.rate = +e.target.value; JX.saveCfg(); } });
    s.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-jxwear], [data-jxshop], [data-jxpos], [data-jxnote], [data-jxforget], [data-jxai]');
      if (!b) return;
      if (b.hasAttribute('data-jxwear')) { if (H.wear(b.getAttribute('data-jxwear'))) { C.refreshLook(); Array.prototype.forEach.call(s.querySelectorAll('.jx-look'), function (x) { x.classList.toggle('on', x === b); }); } }
      else if (b.hasAttribute('data-jxshop')) { closeSheet(); H.nav('shop'); }
      else if (b.hasAttribute('data-jxpos')) { localStorage.removeItem('jx-pos'); C.placeBtn(); b.textContent = 'Done: back in the corner'; }
      else if (b.hasAttribute('data-jxnote')) { JX.mem.notes.splice(+b.getAttribute('data-jxnote'), 1); JX.saveMem(); JX.settings(); }
      else if (b.hasAttribute('data-jxforget')) {   // two taps: the first one asks
        if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = 'Tap again to forget your name and notes'; return; }
        JX.mem.notes = []; JX.mem.name = ''; JX.mem.resume = null; JX.saveMem(); JX.settings();
      }
      else if (b.hasAttribute('data-jxai')) { closeSheet(); if (C.pane.hidden) C.open(false); C.aiSettings(); }
    });
  };
  JX.cfgRate = function () { return cfg.rate || 1.02; };
  JX.cfgAuto = function () { return cfg.auto !== false; };
  JX.cfgFx = function () { return cfg.fx !== false; };
  JX.applyCfg = function () {   // the orb's size and motion follow the settings
    document.documentElement.setAttribute('data-jxsize', cfg.size);
    document.documentElement.classList.toggle('jx-still', !cfg.motion);
  };
  JX.applyCfg();

  /* ---------- tips that come by themselves ---------- */
  var tipEl = null, tipT = 0, started = Date.now(), firstLook = M.seen || 0;
  function quietHours() {
    var h = new Date().getHours(), a = cfg.qFrom, b = cfg.qTo;
    return a === b ? false : a < b ? h >= a && h < b : h >= a || h < b;
  }
  function canTip(id, coolH) {
    if (!cfg.tips || quietHours() || (JX.quietNow && JX.quietNow()) || (H.busyScreen && H.busyScreen()) || C.quizOn()) return false;
    if (document.hidden || Date.now() - started < 45e3) return false;
    if (JX.tipOk && !JX.tipOk(id)) return false;   // the intervention policy (jx-mission.js): backs off a kind of tip you keep dismissing
    var d = today(), n = 0;
    Object.keys(M.tipAt).forEach(function (k) { if (Math.floor(M.tipAt[k] / 864e5) === Math.floor(Date.now() / 864e5)) n++; });
    if (n >= 4) return false;
    var lastAny = 0; Object.keys(M.tipAt).forEach(function (k) { lastAny = Math.max(lastAny, M.tipAt[k]); });
    if (Date.now() - lastAny < 20 * 60e3) return false;
    return !M.tipAt[id] || Date.now() - M.tipAt[id] > coolH * 3600e3 || d < 0;
  }
  function tip(id, text, acts, state) {   // a bubble by the floating orb (or a line in the open chat)
    M.tipAt[id] = Date.now(); save();
    if (JX.onTip) JX.onTip(id, text, acts);
    if (!C.pane.hidden) {
      C.addLine('j', '', '<span class="jx-tipline">' + esc(JX.P('tip') + ' ' + text) + '</span> ' + acts.map(function (a) { return '<button type="button" class="jv-link" data-jxsay="' + esc(a[1]) + '">' + esc(a[0]) + '</button>'; }).join(' '));
      return;
    }
    if (C.btn.hidden) return;
    hideTip();
    tipEl = C.el('div', 'jx-tip', '<p>' + esc(text) + '</p><div>' + acts.map(function (a) { return '<button type="button" data-jxtip="' + esc(a[1]) + '">' + esc(a[0]) + '</button>'; }).join('') + '<button type="button" class="jx-tip-x" aria-label="Dismiss">Not now</button></div>');
    var r = C.btn.getBoundingClientRect();
    tipEl.style.right = Math.max(8, window.innerWidth - r.right) + 'px';
    tipEl.style.bottom = Math.max(8, window.innerHeight - r.top + 10) + 'px';
    document.body.appendChild(tipEl);
    if (state) C.flash(state, 3000);
    tipEl.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('button'); if (!b) return;
      var cmd = b.getAttribute('data-jxtip'); hideTip();
      if (JX.onTipAnswer) JX.onTipAnswer(id, cmd || '');
      if (cmd) { C.open(false); C.hear(cmd); }
    });
    clearTimeout(tipT); tipT = setTimeout(hideTip, 16000);
  }
  function hideTip() { if (tipEl && tipEl.parentNode) tipEl.parentNode.removeChild(tipEl); tipEl = null; }
  JX.tip = tip;
  JX.canTip = canTip;
  function checkTips() {
    if (!cfg.tips) return;
    var prog;
    try { prog = H.progress(); } catch (e) { return; }
    var ex = prog.exams && prog.exams[0];
    if (firstLook && Date.now() - firstLook > 2 * 864e5 && canTip('back', 24) && prog.last) { firstLook = 0; tip('back', 'Welcome back! You were on ' + H.lecTitle(prog.last) + '.', [['Continue', 'continue'], ['Plan my day', 'what should I study']]); return; }
    if (ex && ex.d <= 7 && canTip('exam', 12)) { tip('exam', ex.name + ' is ' + (ex.d === 0 ? 'today' : ex.d === 1 ? 'tomorrow' : 'in ' + ex.d + ' days') + '. Want a quick emergency plan?', [['Make a plan', 'exam emergency']], 'warn'); return; }
    var dm = H.dueMistakes ? H.dueMistakes() : 0;
    if (dm >= 3 && canTip('mist', 8)) { tip('mist', dm + ' of your mistakes are due for review today.', [['Review them', 'review my mistakes']]); return; }
    var due = JX.due().length;
    if (due >= 5 && canTip('srs', 8)) { tip('srs', due + ' things you learnt are fading today. Two minutes of recall fixes that.', [['Recall now', 'recall due']]); return; }
    if (new Date().getHours() >= 19 && !prog.ticksToday && !M.days[today()] && canTip('evening', 20)) { tip('evening', 'Nothing studied today yet. Ten minutes?', [['Quick recall', 'recall my weak topics'], ['Plan', 'what should I study']]); return; }
  }
  setInterval(checkTips, 60e3);
  setTimeout(checkTips, 50e3);

  /* ---------- events from the app and from the chat ---------- */
  JX.onEvent = function (type, data) {
    if (type === 'tick' && data) {   // a ticked card: was that the lecture's last one?
      var lid = String(data).split(':')[0], prog = H.progress(), l = lecList().filter(function (x) { return x.id === lid; })[0];
      if (l && l.cards && (prog.done[lid] || 0) >= l.cards && !M.once['done:' + lid]) {
        M.once['done:' + lid] = Date.now(); save();
        if (!cfg.tips || (JX.quietNow && JX.quietNow())) return;
        M.tipAt.done = 0;
        tip('done', 'You finished ' + l.t + '! Test it while it\'s fresh?', [['Recall it', 'recall ' + l.t], ['Later', 'thanks']], 'party');
      }
    }
    if (type === 'quizEnd' && data && data.n >= 4 && data.right / data.n < .5 && JX.ctx && cfg.tips) {
      setTimeout(function () { C.addLine('j', '', esc('That one was hard. Want me to teach it step by step?') + ' <button type="button" class="jv-link" data-jxsay="teach me this">Teach me</button>'); }, 600);
    }
    if (JX.modeEvent) JX.modeEvent(type, data);
  };
  JX.opened = function () { hideTip(); };
  JX.greeting = function () {
    var g = JX.P('hello'), dm = H.dueMistakes ? H.dueMistakes() : 0, due = JX.due().length, prog = H.progress(), ex = prog.exams && prog.exams[0];
    if (ex && ex.d <= 3) g += ' ' + ex.name + ' is ' + (ex.d === 0 ? 'today' : ex.d === 1 ? 'tomorrow' : 'in ' + ex.d + ' days') + '.';
    else if (dm >= 3) g += ' ' + dm + ' mistakes are due for review.';
    else if (due >= 5) g += ' ' + due + ' reviews are due.';
    return g;
  };

  /* ---------- "my exam is in 3 days, make me a plan": day by day, from what's left, the scores and the mistakes ---------- */
  var NUMW = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14 };
  function examAsk(t, prog) {   // {d: study days or null, ex, name} when t asks for an exam plan, else null
    var exs = prog.exams || [], named = exs.filter(function (e) { return e.name && t.indexOf(e.name.toLowerCase()) >= 0; })[0];
    if (!(/\b(exams?|ospe|ebe|finals?|test|midterm)\b/.test(t) || named)) return null;
    var n = '(\\d{1,2}|a|an|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen)';
    var m = t.match(new RegExp('\\bin ' + n + ' (days?|weeks?)\\b')) || t.match(new RegExp('\\b' + n + ' (days?|weeks?) (left|to go|until|till|before|away|from now)\\b')), d = null;
    if (m) { d = /^\d+$/.test(m[1]) ? +m[1] : NUMW[m[1]]; if (/^week/.test(m[2])) d *= 7; }
    else if (/\btomorrow\b/.test(t)) d = 1;
    else if (/\b(today|tonight|this morning|this afternoon)\b/.test(t)) d = 0;
    else if (/\bnext week\b/.test(t)) d = 7;
    var planWord = /\b(plan|planner|schedule|timetable|prepare|preparing|revise|revision|study|studying|ready|cram)\b/.test(t);
    if (d == null ? !(planWord && (named || /\b(exam plan|until|till|before|for) (my |the )?(exam|ospe|ebe|final)/.test(t) || /\bexam plan\b/.test(t))) : !(planWord || /^(my |the |i have (an? |my )?|ive got (an? |my )?)/.test(t))) return null;
    var ex = named || (d != null ? exs.filter(function (e) { return Math.abs(e.d - d) <= 1; })[0] : exs[0]) || null;
    if (d == null && ex) d = ex.d;
    var w = t.match(/\b(ospe|ebe|finals?|midterm)\b/), said = w ? (/^(ospe|ebe)$/.test(w[1]) ? 'the ' + w[1].toUpperCase() : 'your ' + w[1]) : 'your exam';
    return { d: d, ex: ex, name: ex ? ex.name : said };
  }
  function dayName(k) { if (k === 0) return 'Today'; if (k === 1) return 'Tomorrow'; var x = new Date(Date.now() + k * 864e5); return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][x.getDay()] + ' ' + x.getDate(); }
  function hm(min) { return min >= 60 ? Math.floor(min / 60) + ' h' + (min % 60 ? ' ' + min % 60 + ' min' : '') : min + ' min'; }
  function examPlan(a) {
    var prog = H.progress(), ms = mastery(prog), needs = a.ex && a.ex.needs, lecs = ms, dm = H.dueMistakes ? H.dueMistakes() : 0, log = prog.examLog || [];
    if (needs) lecs = ms.filter(function (l) { return (!needs.subjects || needs.subjects.indexOf(l.sid) >= 0) && (!needs.idHas || l.id.indexOf(needs.idHas) >= 0) && (!needs.lectures || needs.lectures.indexOf(l.id) >= 0 || needs.subjects); });
    if (!lecs.length) lecs = ms;
    var D = a.d, capped = D > 14;
    if (capped) D = 14;
    var nDays = Math.max(1, D), days = [], i;
    for (i = 0; i < nDays; i++) days.push({ items: [], min: 0, read: [] });
    function add(k, it) { days[k].items.push(it); days[k].min += it.min; }
    var left = lecs.filter(function (l) { return l.cards && l.done < l.cards; });
    var weak = lecs.filter(function (l) { return l.n >= 3 && l.m < 70; }).sort(function (x, y) { return x.m - y.m; });
    var untested = lecs.filter(function (l) { return l.cov >= 1 && l.n === 0; });
    var cardsLeft = left.reduce(function (s, l) { return s + l.cards - l.done; }, 0);
    // 1. reading: the unfinished lectures, in course order, spread over the days (3+ days: the last day stays for review)
    if (D > 0) {
      var studyDays = D >= 3 ? nDays - 1 : nDays, per = cardsLeft / studyDays, acc = 0, k = 0;
      left.forEach(function (l) {
        var c = l.cards - l.done;
        add(k, { t: (l.done ? 'Finish ' : 'Read ') + l.t, why: c + ' card' + (c === 1 ? '' : 's') + ' left', cmd: 'open ' + l.t, min: Math.max(5, Math.round(c * .45)) });
        days[k].read.push(l);
        acc += c;
        if (acc >= per * (k + 1) - 0.01 && k < studyDays - 1) k++;
      });
      // 2. spacing: each day starts by testing what you read the day before
      for (i = 1; i < nDays; i++) days[i - 1].read.slice(0, 3).forEach(function (l) { days[i].items.unshift({ t: 'Recall ' + l.t, why: 'You read it yesterday: a quick test makes it stick.', cmd: 'recall ' + l.t, min: 8 }); days[i].min += 8; });
    }
    // 3. the weakest tested lectures: a Tutor session each, spread over the days
    weak.slice(0, nDays * 2).forEach(function (l, j) { add(j % nDays, { t: 'Tutor: ' + l.t, why: 'Your weak spot: ' + pct(l.acc) + ' right in ' + l.n + ' answers.', cmd: 'tutor me on ' + l.t, min: 15 }); });
    // 4. finished but never tested
    untested.slice(0, nDays * 2).forEach(function (l, j) { add((j + 1) % nDays, { t: 'Recall ' + l.t, why: 'Finished, but you haven\'t tested yourself on it yet.', cmd: 'recall ' + l.t, min: 8 }); });
    // 5. the last day: mistakes, high yield + rapid fire, and a mock exam
    var last = nDays - 1, lm = log[log.length - 1];
    if (dm) add(last, { t: 'Review ' + dm + ' mistake' + (dm === 1 ? '' : 's'), why: 'Questions you got wrong come back until you get them right twice.', cmd: 'review my mistakes', min: Math.min(20, Math.max(5, Math.round(dm * 1.5))) });
    add(last, { t: 'Emergency mode', why: 'High yield and rapid fire from your weakest lectures: exam traps and memory hooks.', cmd: 'exam emergency', min: 30 });
    if (D >= 2) add(last, { t: 'A mock exam', why: lm ? 'Your last one: ' + lm.got + ' of ' + lm.total + ' (' + Math.round(100 * lm.got / lm.total) + '%).' : 'You haven\'t done one yet: it shows where you stand.', cmd: 'open exams', min: 30 });
    var total = days.reduce(function (s, x) { return s + x.min; }, 0);
    M.xplan = { at: today(), name: a.name, d: D, days: days.map(function (x) { return { min: x.min, items: x.items }; }) };
    save();
    var head = a.name.charAt(0).toUpperCase() + a.name.slice(1) + (D === 0 ? ' is today' : D === 1 ? ' is tomorrow' : ' is in ' + a.d + ' days');
    var facts = [left.length ? left.length + ' lecture' + (left.length === 1 ? '' : 's') + ' to finish (' + cardsLeft + ' cards)' : 'every lecture finished'];
    if (weak.length) facts.push('weakest: ' + weak.slice(0, 3).map(function (l) { return l.t + ' ' + pct(l.acc); }).join(', '));
    if (dm) facts.push(dm + ' mistake' + (dm === 1 ? '' : 's') + ' due');
    if (lm) facts.push('last mock ' + Math.round(100 * lm.got / lm.total) + '%');
    var html = '<b>' + esc(head) + ': your ' + (D <= 1 ? '' : nDays + '-day ') + 'plan</b><small class="jx-xp-sum">' + esc(facts.join(' · ')) + (capped ? ' · showing the next 14 days' : '') + (D === 0 ? ' · exam today: no new reading, quick review only' : '') + '</small>' +
      days.map(function (x, k) {
        return '<p class="jx-xp-day"><b>' + dayName(k) + '</b> · about ' + hm(x.min) + (x.min > 300 ? ' · a long day: do the top items first' : '') + '</p><ol class="jx-plan">' + x.items.map(function (r) {
          return '<li><div><b>' + esc(r.t) + '</b><small>~' + r.min + ' min · ' + esc(r.why) + '</small></div><button type="button" class="jx-go" data-jxsay="' + esc(r.cmd) + '">Go</button></li>';
        }).join('') + '</ol>';
      }).join('');
    var first = days[0].items[0];
    C.replyHtml(html, 'Here\'s your plan for ' + a.name + '. Today: about ' + hm(days[0].min) + (first ? '. First: ' + first.t : '') + '.');
    C.setChips((first ? [first.cmd] : []).concat(['My plan for today', a.d > 0 && a.d <= 30 ? 'Mission: exam in ' + a.d + ' day' + (a.d === 1 ? '' : 's') : 'Show my progress']));   // a mission keeps the plan up to date (jx-mission.js)
    return total;
  }
  JX.examPlan = examPlan;
  JX.examAsk = examAsk;
  function planToday(t) {   // a saved exam plan: today's part of it
    var xp = M.xplan, k = xp ? today() - xp.at : -1;
    if (!xp || k < 0 || k >= xp.days.length || /\b(new|again|redo|remake|another)\b/.test(t)) return false;
    var x = xp.days[k];
    C.replyHtml('<b>' + esc(xp.name.charAt(0).toUpperCase() + xp.name.slice(1)) + ' plan · day ' + (k + 1) + ' of ' + xp.days.length + '</b> · about ' + hm(x.min) + '<ol class="jx-plan">' + x.items.map(function (r) {
      return '<li><div><b>' + esc(r.t) + '</b><small>~' + r.min + ' min · ' + esc(r.why) + '</small></div><button type="button" class="jx-go" data-jxsay="' + esc(r.cmd) + '">Go</button></li>';
    }).join('') + '</ol>', 'Day ' + (k + 1) + ' of your ' + xp.name.replace(/^your /, '') + ' plan: about ' + hm(x.min) + (x.items[0] ? '. First: ' + x.items[0].t : '') + '.');
    C.setChips(x.items.slice(0, 2).map(function (r) { return r.cmd; }).concat(['New exam plan']));
    return true;
  }
  JX.aboutMe = function () {   // the student's own progress, short, for the owner's Claude (never lecture facts)
    var prog = H.progress(), ms = mastery(prog), parts = [], ex = prog.exams || [], log = prog.examLog || [], dm = H.dueMistakes ? H.dueMistakes() : 0;
    if (ex.length) parts.push('Exams coming: ' + ex.slice(0, 3).map(function (e) { return e.name + ' in ' + e.d + ' day' + (e.d === 1 ? '' : 's'); }).join(', ') + '.');
    var left = ms.filter(function (l) { return l.cards && l.done < l.cards; });
    parts.push('Lectures finished: ' + (ms.length - left.length) + ' of ' + ms.length + (left.length ? '. Not finished: ' + left.slice(0, 6).map(function (l) { return l.t + ' (' + (l.cards - l.done) + ' cards left)'; }).join(', ') + (left.length > 6 ? ' and ' + (left.length - 6) + ' more' : '') : '') + '.');
    parts.push('Overall mastery ' + overall(ms) + '%.');
    var weak = ms.filter(function (l) { return l.n >= 3; }).sort(function (x, y) { return x.m - y.m; }).slice(0, 4);
    if (weak.length) parts.push('Weakest tested lectures: ' + weak.map(function (l) { return l.t + ' ' + pct(l.acc) + ' right'; }).join(', ') + '.');
    if (log.length) parts.push('Mock exam scores, oldest first: ' + log.slice(-5).map(function (x) { return x.got + '/' + x.total; }).join(', ') + '.');
    if (dm) parts.push(dm + ' mistakes due for review.');
    var xp = M.xplan, k = xp ? today() - xp.at : -1;
    if (xp && k >= 0 && k < xp.days.length) parts.push('Today\'s part of their study plan for ' + xp.name.replace(/^your /, 'their ') + ': ' + xp.days[k].items.map(function (r) { return r.t; }).join('; ') + '.');
    return parts.join(' ');
  };

  /* ---------- what you can ask about yourself ---------- */
  var lastRecs = null;
  JX.mindThink = function (t) {
    if (/^(show |open )?(me )?(my )?(dashboard|study brain|mastery|stats|statistics)\b|^how am i doing|^my progress$|^show (me )?my progress/.test(t)) {
      var ms = mastery(), all = overall(ms), wk = stats(function () { return true; }, 7);
      C.reply('Overall mastery ' + all + '%. This week: ' + wk.n + ' answers' + (wk.n ? ', ' + pct(wk.acc) + ' right' : '') + '. Here\'s the full picture.');
      JX.dashboard(); return true;
    }
    if (/^(?:when(?: is|s)?|how (?:long|many days|much time)(?: is| are)?(?: left| there)*(?: until| till| to| before| for)?|what (?:day|date) is|days left(?: until| till| to| for)?) (?:my |the |our )*(?:next |final |first )?(?:exams?|ospe|ebe|finals?|midterm)\b/.test(t)) {   // "when is my exam": your exam dates, never a lecture card
      var up = (H.progress().exams || []).slice(0, 3), xp0 = M.xplan, xd = xp0 && xp0.at != null ? xp0.at + (xp0.d != null ? xp0.d : xp0.days.length) - today() : -1; if (!up.length && xd >= 0) up = [{ name: xp0.name, d: xd }];
      C.reply(up.length ? up.map(function (e, i) { return (i ? e.name : /^your /.test(e.name) ? 'Your exam is' : 'Your next exam is ' + e.name + ',') + (e.d === 0 ? ' today' : e.d === 1 ? ' tomorrow' : ' in ' + e.d + ' days'); }).join(', then ') + '.' : 'You haven\'t told me your exam date yet. Say, for example: my exam is in 10 days.');
      C.setChips(up.length ? ['Make me a study plan', 'What should I study?'] : ['My exam is in 3 days', 'My exam is tomorrow']); return true;
    }
    var xa = examAsk(t, H.progress());
    if (xa) {   // "make me a study plan for my exam in 3 days"
      if (xa.d == null) { C.reply('When is the exam? Say, for example: my exam is in 3 days.'); C.setChips(['My exam is in 3 days', 'My exam is tomorrow']); return true; }
      C.needExam(function () { examPlan(xa); });
      return true;
    }
    if (/^(forget|delete|clear|drop) (my |the )?exam plan$/.test(t)) { delete M.xplan; save(); C.reply('Exam plan cleared.'); return true; }
    if (/^((show |whats |what is )?(my |the )?(plan|study plan|exam plan)( for)? today|my plan|whats my plan|what is my plan|(show )?(my |the )?exam plan)$/.test(t) && planToday(t)) return true;
    if (/what should i (study|do|read|revise)|^(plan|make|give me)( me)?( a)? (my )?(day|plan|study plan|daily plan)|daily plan|study plan|what next|whats next|recommend|where (do|should) i start/.test(t)) {
      if (planToday(t)) return true;
      C.needExam(function () {
        var recs = recommend(); lastRecs = recs;
        var pl = plan(recs);
        if (!pl.length) { C.reply('Nothing urgent. Pick any lecture, or say: examine me.'); return; }
        C.replyHtml('<b>Your plan for today</b><ol class="jx-plan">' + pl.map(function (r) { return '<li><div><b>' + esc(r.t) + '</b><small>~' + r.min + ' min · ' + esc(r.why) + '</small></div><button type="button" class="jx-go" data-jxsay="' + esc(r.cmd) + '">Start</button></li>'; }).join('') + '</ol>',
          'Here\'s your plan. First: ' + pl[0].t + ', because ' + pl[0].why.charAt(0).toLowerCase() + pl[0].why.slice(1) + (pl[1] ? ' Then: ' + pl[1].t + '.' : ''));
        C.setChips(pl.slice(0, 2).map(function (r) { return r.cmd; }).concat(['Why?']));
      });
      return true;
    }
    if (/^why\??$|^why (that|this|first)/.test(t) && lastRecs && lastRecs[0]) { C.reply(lastRecs[0].why); return true; }
    if (/\b(weak|weakest|worst)\b.*\b(topics?|lectures?|areas?|points?|subjects?)\b|what am i (bad|weak) at|where am i weak/.test(t) && !/^(recall|quiz|test|drill|tutor|teach)/.test(t)) {
      C.needExam(function () {
        var ms = mastery().filter(function (l) { return l.n || l.cov; }).sort(function (a, b) { return a.m - b.m; }).slice(0, 3), we = weakEnts().slice(0, 3);
        if (!ms.length) { C.reply('I don\'t know yet: answer some questions with me first. Say: quiz me.'); return; }
        C.reply('Weakest lectures: ' + ms.map(function (l) { return l.t + ' ' + l.m + '%'; }).join(', ') + '.' + (we.length ? ' Weakest topics: ' + we.map(function (b) { return b.e.sh + ' ' + pct(b.acc); }).join(', ') + '.' : ''));
        C.setChips(['Tutor me on ' + ms[0].t, 'Recall my weak topics']);
      });
      return true;
    }
    if (/^(review|show|fix|go over|do) (my )?(mistakes|errors)|^mistakes( review)?$/.test(t)) {
      C.needExam(function () { if (H.mistakes && H.mistakes()) C.reply('Your mistakes review. Get each one right twice and it leaves the list.'); else C.reply('No mistakes are due today. Nice.'); });
      return true;
    }
    if (/how fast am i|my speed|answer (time|speed)/.test(t)) { var st = stats(function () { return true; }, 30); C.reply(st.ms ? 'You take ' + secs(st.ms) + ' per answer on average, and get ' + pct(st.acc) + ' right (last 30 days).' : 'I haven\'t timed any answers yet. Say: quiz me.'); return true; }
    if (/(how many|what) (reviews?|cards?|things?) (are )?due|due today|what is due/.test(t)) { var n = JX.due().length; C.reply(n ? n + ' review' + (n === 1 ? ' is' : 's are') + ' due. Say: recall due.' : 'Nothing is due today.'); return true; }
    return false;
  };
})();
