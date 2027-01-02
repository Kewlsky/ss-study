/* Jarvis · Project Sentience, phase IV (Autonomy): missions, adaptive exam plans and the intervention policy.
   - A mission is a goal you give in your own words ("mission: finish the microbiology lectures by Thursday",
     "mission: get my weakest 3 lectures above 70%", "mission: fix my Shigella and Salmonella mix-up",
     "mission: exam in 5 days, 60 minutes a day", "mission: 30 minutes"). Jarvis reads the objective, the deadline,
     the minutes a day and what counts as done; builds the steps (each with its time and its reason); runs a step
     when you say "next step"; ticks it off only when the evidence shows it happened (cards ticked, answers given,
     the right page opened); and plans again when things change (a missed day, a lecture that got strong or weak).
     Pause, resume, skip, change the deadline or the minutes, cancel, and undo the last change, any time.
     A mission never claims success it can't see: "done" is checked against your progress and answers.
   - The intervention policy: Jarvis's own tips (jx-mind.js) keep their cooldowns and quiet hours; on top, a kind of
     tip you dismiss 3 times in a week is held back for 3 days, each tip keeps the reason it was shown ("why that
     tip?"), and three evidence-based tips are added: a likely mix-up (2+ wrong answers), questions at risk before
     an exam, and the mission step for today. None of them come during a test, a focus session or quiet hours, and
     "tips off" turns them all off.
   Missions are kept on this device (localStorage jx-mission, mirrored into the memory bank). */
(function () {
  'use strict';
  var C = window.JXCORE, JX = window.JX;
  if (!C || !JX || !JX.think) return;
  var H = C.H, esc = C.esc, cfg = JX.cfg, KEY = 'jx-mission', DAY = 864e5;
  var S = { v: 1, list: [], undo: [], tips: {}, lastTip: null };
  try { var raw = JSON.parse(localStorage.getItem(KEY) || 'null'); if (raw && raw.v === 1) S = raw; } catch (e) {}
  S.tips = S.tips || {}; S.undo = S.undo || [];
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function now() { return Date.now(); }
  function dayIdx(t) { var d = new Date(t == null ? now() : t); d.setHours(0, 0, 0, 0); return Math.round(d.getTime() / DAY); }
  function active() { return S.list.filter(function (m) { return m.status === 'active' || m.status === 'paused'; }); }
  function cur() { return active()[0] || null; }
  function snap(m, why) { S.undo.push({ id: m.id, json: JSON.stringify(m), why: why, t: now() }); if (S.undo.length > 8) S.undo.shift(); }
  function log(m, what) { m.log.push({ t: now(), w: what }); if (m.log.length > 60) m.log.shift(); }
  function hm(min) { return min >= 60 ? Math.floor(min / 60) + ' h' + (min % 60 ? ' ' + min % 60 + ' min' : '') : min + ' min'; }
  function mlist() { return JX.mastery ? JX.mastery() : []; }
  function lecM(lid) { return mlist().filter(function (l) { return l.id === lid; })[0]; }

  /* ---------- reading what you asked for ---------- */
  var DOW = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  var NUMW = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
  function num(x) { return /^\d+$/.test(x) ? +x : NUMW[x]; }
  function deadlineOf(t) {   // → {at: ms of the end of the last day you can use, said} or null
    var m, d = new Date(); d.setHours(23, 59, 0, 0);
    if ((m = t.match(/\b(before|by|until|till) (?:this |next )?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/))) {
      var want = DOW.indexOf(m[2]), add = (want - d.getDay() + 7) % 7 || 7;
      d.setDate(d.getDate() + add - (m[1] === 'before' ? 1 : 0));
      return { at: d.getTime(), said: m[1] + ' ' + m[2].charAt(0).toUpperCase() + m[2].slice(1) };
    }
    if ((m = t.match(/\bin (\d{1,2}|a|an|one|two|three|four|five|six|seven|eight|nine|ten) (days?|weeks?)\b/))) { var n = num(m[1]) * (/^week/.test(m[2]) ? 7 : 1); d.setDate(d.getDate() + n - 1); return { at: d.getTime(), said: 'in ' + n + ' day' + (n === 1 ? '' : 's') }; }
    if (/\b(by|before) tomorrow\b/.test(t)) { if (/before/.test(t)) return { at: d.getTime(), said: 'today' }; d.setDate(d.getDate() + 1); return { at: d.getTime(), said: 'by tomorrow' }; }
    if (/\btoday\b|\btonight\b/.test(t)) return { at: d.getTime(), said: 'today' };
    if (/\b(this week|by the end of the week)\b/.test(t)) { d.setDate(d.getDate() + (7 - d.getDay()) % 7); return { at: d.getTime(), said: 'this week' }; }
    return null;
  }
  function perDayOf(t) { var m = t.match(/\b(\d{1,3}|an?|one|two|three) (min(?:ute)?s?|hours?|hrs?) (?:a|per|each) day\b/); return m ? num(m[1]) * (/^h/.test(m[2]) ? 60 : 1) : null; }
  function scopeOf(rest) {   // the lectures a mission covers
    rest = (rest || '').replace(/\b(the|my|all|lectures?|topics?|of|cards?)\b/g, ' ').replace(/\s+/g, ' ').trim();
    var ms = mlist();
    if (!rest || /^(everything|course|it)$/.test(rest)) return { lids: ms.map(function (l) { return l.id; }), name: 'every lecture' };
    var s = C.findSubject && C.findSubject(rest);
    if (s) return { lids: ms.filter(function (l) { return l.sid === s.id; }).map(function (l) { return l.id; }), name: s.name };
    var words = rest.split(' '), hit = ms.filter(function (l) { var n = JX.nrm(l.t + ' ' + (l.sn || '')); return words.every(function (w) { return n.indexOf(w) >= 0; }); });
    if (hit.length) return { lids: hit.map(function (l) { return l.id; }), name: hit.length === 1 ? hit[0].t : rest };
    var l = C.findLecture && C.findLecture(rest);
    if (l) return { lids: [l.id], name: l.t || H.lecTitle(l.id) };
    return null;
  }
  function parse(t) {   // → a mission draft, or {ask: '...'} when something is missing
    var dl = deadlineOf(t), pd = perDayOf(t), m, g = t.replace(/^(?:new |start (?:a )?|set (?:a |my )?)?mission(?: is)?:? ?|^my (?:mission|goal) is:? ?|^help me (?:to )?|^i want to /, '').trim();
    var without = (t.match(/\bwithout (examiner|boss|feynman|tutor|recall)\b/) || [])[1];
    var base = { text: t, deadline: dl && dl.at, said: dl && dl.said, perDay: pd, without: without || '' };
    if ((m = g.match(/^(?:finish|complete|read|get through|cover) (.+?)(?: (?:before|by|until|till|in|this|today|tonight)\b.*)?$/))) {
      var sc = scopeOf(m[1].replace(/\b(\d+ (min|minutes|hours?) a day)\b/, ''));
      if (!sc || !sc.lids.length) return { ask: 'Which lectures? Say it like: mission: finish microbiology by Thursday.' };
      return ext(base, { kind: 'finish', scope: sc, goal: 'Finish ' + sc.name + (dl ? ' ' + dl.said : '') });
    }
    if ((m = g.match(/^(?:get|bring|push|raise) (?:my )?weakest (\d+|two|three|four|five|six)? ?(?:topics|lectures|subjects)? (?:above|over|to|past) (\d{2})(?: ?%| percent)?/))) {
      var n = num(m[1] || '3') || 3, p = +m[2];
      var tested = mlist().filter(function (l) { return l.cov > 0 || l.n > 0; }).sort(function (a, b) { return a.m - b.m; }).slice(0, n);
      if (!tested.length) return { ask: 'I have no tested or started lectures to rank yet. Study or answer some questions first.' };
      return ext(base, { kind: 'improve', target: p, scope: { lids: tested.map(function (l) { return l.id; }), name: 'your weakest ' + tested.length }, goal: 'Get ' + tested.map(function (l) { return l.t; }).join(', ') + ' to ' + p + '%' + (dl ? ' ' + dl.said : '') });
    }
    if ((m = g.match(/^(?:fix|sort out|stop) (?:my )?(.+?) (?:vs\.?|versus|and|or|\/) (.+?)(?: (?:confusion|mix ?up|mixup|mixing up))?$/))) {
      var a = JX.findEnts(m[1]).filter(function (e) { return e.kind !== 'topic'; })[0], b = JX.findEnts(m[2].replace(/ (confusion|mix ?up)$/, '')).filter(function (e) { return e.kind !== 'topic'; })[0];
      if (!a || !b) return { ask: 'Which two do you mix up? Say: mission: fix my Shigella and Salmonella confusion.' };
      return ext(base, { kind: 'fix', ents: [a.id, b.id], goal: 'Stop mixing up ' + a.sh + ' and ' + b.sh });
    }
    var ea = JX.examAsk && JX.examAsk(/\b(plan|prepare|ready|revise|study)\b/.test(t) ? t : t + ' plan', H.progress());
    if (ea && ea.d != null) return ext(base, { kind: 'exam', exam: ea.name, examDays: ea.d, needs: ea.ex && ea.ex.needs, deadline: dayEnd(ea.d - 1), said: ea.d === 0 ? 'today' : 'before ' + ea.name, goal: 'Be ready for ' + ea.name + ' (in ' + ea.d + ' day' + (ea.d === 1 ? '' : 's') + ')' });
    if ((m = g.match(/^(?:study |revise |a |an )?(\d{1,3}) ?(?:min(?:ute)?s?|-minute)(?: session| mission)?$|^(?:study |revise )?(?:for )?(\d{1,3}) (?:min(?:ute)?s?)$/))) { var mins = +(m[1] || m[2]); return ext(base, { kind: 'session', mins: mins, deadline: dayEnd(0), said: 'today', goal: 'A ' + mins + '-minute session' }); }
    return { ask: 'I can run these missions: finish lectures by a day, get your weakest lectures above a mark, fix a mix-up between two organisms, prepare for an exam, or a timed session. Which?' };
  }
  function ext(a, b) { for (var k in b) a[k] = b[k]; return a; }
  function dayEnd(k) { var d = new Date(); d.setHours(23, 59, 0, 0); d.setDate(d.getDate() + Math.max(0, k)); return d.getTime(); }

  /* ---------- planning: steps with their time, their day and their reason ---------- */
  function daysLeft(m) { return m.deadline ? Math.max(1, dayIdx(m.deadline) - dayIdx() + 1) : 7; }
  function step(o) { o.id = o.id || 's' + Math.random().toString(36).slice(2, 8); o.status = o.status || 'todo'; return o; }
  function plan(m) {   // the remaining steps from the evidence now: done steps are kept as they were
    var keep = m.steps ? m.steps.filter(function (s) { return s.status !== 'todo'; }) : [], todo = [], nD = daysLeft(m), cap = m.perDay || (m.kind === 'session' ? m.mins : 90), dropped = [];
    var prog = H.progress(), ms = mlist(), byId = {}; ms.forEach(function (l) { byId[l.id] = l; });
    function doneKey(k) { return keep.some(function (s) { return s.key === k && s.status === 'done'; }); }
    if (m.kind === 'finish') {
      m.scope.lids.forEach(function (lid) {
        var l = byId[lid]; if (!l) return; var left = l.cards - (prog.done[lid] || 0);
        if (left > 0) todo.push(step({ key: 'read:' + lid, t: (prog.done[lid] ? 'Finish ' : 'Read ') + l.t, cmd: 'open ' + l.t, min: Math.max(5, Math.round(left * .45)), why: left + ' card' + (left === 1 ? '' : 's') + ' left', check: { read: lid } }));
        if (!doneKey('recall:' + lid) && l.n < 4) todo.push(step({ key: 'recall:' + lid, t: 'Recall ' + l.t, cmd: 'recall ' + l.t, min: 8, why: 'testing it the day after reading makes it stick', check: { answers: lid, n: 4 }, after: 'read:' + lid }));
      });
    } else if (m.kind === 'improve') {
      m.scope.lids.forEach(function (lid) {
        var l = byId[lid]; if (!l) return;
        if (l.m >= m.target && l.n >= 4) return;
        var weakest = m.without === 'tutor' ? 'socratic ' : 'tutor me on ';
        todo.push(step({ key: 'teach:' + lid + ':' + (m.round || 0), t: (m.without === 'tutor' ? 'Socratic: ' : 'Tutor: ') + l.t, cmd: weakest + l.t, min: 15, why: 'at ' + l.m + '% now' + (l.n < 4 ? ' (little evidence: ' + l.n + ' answers)' : '') + ', target ' + m.target + '%', check: { answers: lid, n: 5 } }));
        todo.push(step({ key: 'recall:' + lid + ':' + (m.round || 0), t: 'Recall ' + l.t, cmd: 'recall ' + l.t, min: 8, why: 'a day later, to check it stuck', check: { answers: lid, n: 4, laterDay: true }, after: 'teach:' + lid + ':' + (m.round || 0) }));
      });
    } else if (m.kind === 'fix') {
      var a = JX.ent(m.ents[0]), b = JX.ent(m.ents[1]);
      if (!doneKey('cmp')) todo.push(step({ key: 'cmp', t: 'Compare ' + a.sh + ' and ' + b.sh, cmd: 'compare ' + a.sh + ' and ' + b.sh, min: 4, why: 'see the differences side by side first', check: { ran: 1 } }));
      if (!doneKey('boss') && m.without !== 'boss') todo.push(step({ key: 'boss', t: 'Boss: ' + a.sh, cmd: 'boss ' + a.sh, min: 8, why: 'a scenario where you have to tell it apart from ' + b.sh, check: { kind: 'boss', ent: a.id, n: 2 } }));
      todo.push(step({ key: 'both:' + (m.round || 0), t: 'Quiz on both, a day later', cmd: 'quiz me on ' + a.sh + ' and ' + b.sh, min: 6, why: 'right on both on a later day means the mix-up is fixed', check: { ents: m.ents, n: 4, laterDay: true }, after: 'cmp' }));
    } else if (m.kind === 'exam') {
      var lids = ms.filter(function (l) { var nd = m.needs; return !nd || (!nd.subjects || nd.subjects.indexOf(l.sid) >= 0) && (!nd.idHas || l.id.indexOf(nd.idHas) >= 0); }).map(function (l) { return l.id; });
      var pr = m._prio || [];
      if (!pr.length) pr = ms.map(function (l) { return { id: l.id, t: l.t, score: 100 - l.m, why: ['mastery ' + l.m + '%'] }; });
      pr.filter(function (p) { return lids.indexOf(p.id) >= 0; }).forEach(function (p) {
        var l = byId[p.id]; if (!l) return; var left = l.cards - (prog.done[p.id] || 0), why = p.why.join(', ') || 'in the exam';
        if (left > 0) todo.push(step({ key: 'read:' + p.id, t: (prog.done[p.id] ? 'Finish ' : 'Read ') + l.t, cmd: 'open ' + l.t, min: Math.max(5, Math.round(left * .45)), why: why, check: { read: p.id }, prio: p.score }));
        if (l.n >= 3 && l.m < 70) todo.push(step({ key: 'teach:' + p.id + ':' + dayIdx(), t: 'Tutor: ' + l.t, cmd: 'tutor me on ' + l.t, min: 15, why: why, check: { answers: p.id, n: 5 }, prio: p.score }));
        else if (!doneKey('recall:' + p.id) && (left === 0 || l.cov > .5) && l.n < 4) todo.push(step({ key: 'recall:' + p.id, t: 'Recall ' + l.t, cmd: 'recall ' + l.t, min: 8, why: 'not tested yet' + (why ? '; ' + why : ''), check: { answers: p.id, n: 4 }, prio: p.score - 5, after: left > 0 ? 'read:' + p.id : null }));
      });
      var due = JX.due ? JX.due().length : 0;
      if (due >= 3) todo.unshift(step({ key: 'due:' + dayIdx(), t: 'Recall: ' + due + ' reviews due', cmd: 'recall due', min: Math.min(15, due), why: 'spaced reviews due today', check: { mode: 'recall', n: Math.min(5, due) }, prio: 999 }));
      todo.push(step({ key: 'mock', t: 'A mock exam', cmd: 'open exams', min: 30, why: 'shows where you stand before the day', check: { ran: 1 }, last: true }));
    } else if (m.kind === 'session') {
      var recs = JX.recommend ? JX.recommend() : [], mins = 0;
      recs.forEach(function (r) { if (mins + r.min <= m.mins + 5 || !todo.length) { if (mins < m.mins) { todo.push(step({ key: 'rec:' + r.cmd, t: r.t, cmd: r.cmd, min: r.min, why: r.why, check: { ran: 1 } })); mins += r.min; } } });
    }
    todo = todo.filter(function (s) { return !(m.without && new RegExp('^' + m.without).test(s.cmd)); }).filter(function (s) { return !keep.some(function (k) { return k.key === s.key && k.status === 'skipped'; }); });
    // spread over the days you have, at most cap minutes a day; what doesn't fit is named, lowest priority first
    var days = [], d0 = dayIdx(), total = 0;
    for (var i = 0; i < nD; i++) days.push(0);
    todo.forEach(function (s, i) { s._i = i; });
    todo.sort(function (x, y) { return (y.last ? 1 : 0) - (x.last ? 1 : 0) || (y.prio || 0) - (x.prio || 0) || x._i - y._i; });   // the mock exam's place on the last day is kept first: many lectures must not push it out
    var placed = [];
    todo.forEach(function (s) {
      var from = 0;
      if (s.after) { var dep = placed.concat(keep).filter(function (p) { return p.key === s.after; })[0]; if (dep) from = dep.status === 'done' ? (dayIdx(dep.at) >= d0 ? 1 : 0) : (dep.day - d0) + 1; }
      if (s.check && s.check.laterDay && m.kind !== 'exam') from = Math.max(from, 1);
      if (s.last) from = nD - 1;
      from = Math.min(from, nD - 1);
      for (var k = from; k < nD; k++) if (days[k] + s.min <= cap || days[k] === 0 && s.min > cap) { days[k] += s.min; s.day = d0 + k; total += s.min; placed.push(s); return; }
      dropped.push(s);
    });
    m.steps = keep.concat(placed.sort(function (x, y) { return x.day - y.day || (y.prio || 0) - (x.prio || 0); }));
    m.dropped = dropped.map(function (s) { return s.t; });
    m.planned = now();
    return { added: placed, dropped: dropped, total: total, days: nD, cap: cap };
  }
  function replanExam(m, cb) {   // the exam priorities come from the learning engine (due, risk, weak, Q bank, exam proximity)
    if (m.kind !== 'exam' || !JX.learn) { cb(); return; }
    var d = Math.max(0, dayIdx(m.deadline) - dayIdx() + 1);
    JX.learn.priorities(d, function (pr) { m._prio = pr; cb(); });
  }

  /* ---------- checking what really happened ---------- */
  function evsSince(t, cb) { if (!JX.learn) { cb([]); return; } JX.learn.load(function (evs) { cb(evs.filter(function (e) { return e.ts >= t; })); }); }
  function checkStep(m, s, evs) {
    var c = s.check || {}, from = s.at0 || m.created, prog = H.progress();
    if (c.read) { var l = lecM(c.read); return l && (prog.done[c.read] || 0) >= l.cards; }
    var later = function (e) { return !c.laterDay || dayIdx(e.ts) > dayIdx(m.created); };
    var mine = evs.filter(function (e) { return e.ts >= from && e.ok != null && later(e); });
    if (c.answers) return mine.filter(function (e) { return e.lid === c.answers; }).length >= c.n;
    if (c.kind) return mine.filter(function (e) { return e.kind === c.kind && (!c.ent || (e.concepts || []).indexOf(c.ent) >= 0 || (e.qid || '').indexOf(':' + c.ent + ':') >= 0); }).length >= c.n;
    if (c.ents) { var ok = c.ents.every(function (id) { return mine.filter(function (e) { return (e.concepts || []).indexOf(id) >= 0 && e.ok >= 1; }).length >= 2; }); return ok && mine.filter(function (e) { return c.ents.some(function (id) { return (e.concepts || []).indexOf(id) >= 0; }); }).length >= c.n; }
    if (c.mode) return mine.filter(function (e) { return e.mode === c.mode || e.mode === 'recall'; }).length >= c.n;
    if (c.ran) return !!s.ran;
    return false;
  }
  function success(m, evs) {   // the mission's own success test → {done, how}
    var ms = mlist(), prog = H.progress();
    if (m.kind === 'finish') { var left = m.scope.lids.filter(function (lid) { var l = lecM(lid); return l && (prog.done[lid] || 0) < l.cards; }); return { done: !left.length, how: left.length ? left.length + ' lecture' + (left.length === 1 ? '' : 's') + ' still to finish' : 'every card ticked' }; }
    if (m.kind === 'improve') { var below = m.scope.lids.map(lecM).filter(function (l) { return l && (l.m < m.target || l.n < 4); }); return { done: !below.length, how: below.length ? below.map(function (l) { return l.t + ' ' + l.m + '%' + (l.n < 4 ? ' (' + l.n + ' answers)' : ''); }).join(', ') : 'all at ' + m.target + '% or more' }; }
    if (m.kind === 'fix') {
      var right = m.ents.map(function (id) { var days = {}; evs.filter(function (e) { return e.ts > m.created && e.ok >= 1 && (e.concepts || []).indexOf(id) >= 0; }).forEach(function (e) { days[dayIdx(e.ts)] = 1; }); return Object.keys(days).length; });
      var fixed = right.every(function (n) { return n >= 2; });
      return { done: fixed, how: fixed ? 'right on both on two different days' : m.ents.map(function (id, i) { return JX.ent(id).sh + ': right on ' + right[i] + ' of 2 days'; }).join(', ') };
    }
    if (m.kind === 'exam') { var td = m.steps.filter(function (s) { return s.status === 'todo'; }).length; return { done: dayIdx() > dayIdx(m.deadline) || !td, how: td ? td + ' step' + (td === 1 ? '' : 's') + ' left' : 'every step done' }; }
    var t2 = m.steps.filter(function (s) { return s.status === 'todo'; }).length;
    return { done: !t2, how: t2 ? t2 + ' step' + (t2 === 1 ? '' : 's') + ' left' : 'every step done' };
  }
  var busy = false;
  function monitor(quietly) {   // after answers, ticks and opens: tick off steps, check success, plan again when needed
    var m = cur(); if (!m || m.status !== 'active' || busy) return;
    busy = true;
    evsSince(m.created, function (evs) {
      busy = false;
      var news = [];
      m.steps.forEach(function (s) { if (s.status === 'todo' && (s.started || s.check && s.check.read) && checkStep(m, s, evs)) { s.status = 'done'; s.at = now(); news.push(s); log(m, 'Done: ' + s.t); } });
      var sc = success(m, evs);
      if (sc.done && m.kind !== 'exam') { m.status = 'done'; m.ended = now(); log(m, 'Mission complete: ' + sc.how); save(); mirror(m); if (!quietly) C.addLine('j', '', '<b>Mission complete.</b> ' + esc(m.goal) + ': ' + esc(sc.how) + '.'); return; }
      if (m.deadline && dayIdx() > dayIdx(m.deadline)) { m.status = 'ended'; m.ended = now(); log(m, 'Deadline passed: ' + sc.how); save(); mirror(m); return; }
      var dIdx = dayIdx(), late = m.steps.filter(function (s) { return s.status === 'todo' && s.day < dIdx; });
      if (late.length || m.lastPlanDay !== dIdx || news.length && m.kind !== 'session') {
        snap(m, 'replan');
        var before = m.steps.filter(function (s) { return s.status === 'todo'; }).map(function (s) { return s.t; });
        replanExam(m, function () {
          var r = plan(m); m.lastPlanDay = dIdx;
          var after = m.steps.filter(function (s) { return s.status === 'todo'; }).map(function (s) { return s.t; });
          var add = after.filter(function (x) { return before.indexOf(x) < 0; }), drop = before.filter(function (x) { return after.indexOf(x) < 0 && !news.some(function (s) { return s.t === x; }); });
          if (late.length) log(m, 'Moved ' + late.length + ' missed step' + (late.length === 1 ? '' : 's') + ' to the days left');
          if (add.length) log(m, 'Added: ' + add.join(', ') + ' (from your latest results)');
          if (drop.length) log(m, 'No longer needed: ' + drop.join(', '));
          if (r.dropped.length) log(m, 'Doesn\'t fit in the time left: ' + r.dropped.map(function (s) { return s.t; }).join(', '));
          save(); mirror(m);
          if (news.length && !quietly) announce(m, news);
        });
        return;
      }
      save(); mirror(m);
      if (news.length && !quietly) announce(m, news);
    });
  }
  function announce(m, news) {
    var nx = nextStep(m);
    C.addLine('j', '', '<span class="jx-tipline">Mission: ' + esc(news.map(function (s) { return s.t; }).join(', ')) + ' done.</span>' + (nx ? ' Next: ' + esc(nx.t) + ' <button type="button" class="jv-link" data-jxsay="next step">Go</button>' : ''));
  }
  function nextStep(m) { var d = dayIdx(); return m.steps.filter(function (s) { return s.status === 'todo' && s.day <= d; })[0] || null; }
  function mirror(m) { if (window.JXS && !(cfg.memOff && cfg.memOff.prospective)) JXS.mem.put({ type: 'prospective', key: 'mission:' + m.id, value: { goal: m.goal, status: m.status, deadline: m.deadline ? new Date(m.deadline).toISOString().slice(0, 10) : '', steps: m.steps.filter(function (s) { return s.status === 'done'; }).length + ' of ' + m.steps.length + ' done' }, source: 'told' }); }

  /* ---------- talking about it ---------- */
  function create(d) {
    if (d.ask) { C.reply(d.ask); return; }
    var old = cur();
    if (old) { snap(old, 'replaced'); old.status = 'cancelled'; old.ended = now(); log(old, 'Replaced by a new mission'); }
    var m = ext(d, { id: 'm' + now().toString(36), created: now(), status: 'active', steps: [], log: [], round: 0 });
    replanExam(m, function () {
      var r = plan(m); m.lastPlanDay = dayIdx();
      log(m, 'Mission set: ' + m.goal);
      if (!m.steps.length) { C.reply('Looking at your progress, there is nothing left to do for that: ' + success(m, []).how + '.'); return; }
      S.list.unshift(m); S.list = S.list.slice(0, 20); save(); mirror(m);
      var today = m.steps.filter(function (s) { return s.day === dayIdx(); }), mins = today.reduce(function (s, x) { return s + x.min; }, 0);
      var html = '<div class="jv-ans jm-new"><b class="jv-at">Mission: ' + esc(m.goal) + '</b><small>' + m.steps.length + ' steps over ' + r.days + ' day' + (r.days === 1 ? '' : 's') + ' · up to ' + hm(r.cap) + ' a day' + (m.perDay ? '' : ' (say "N minutes a day" to change it)') + '</small>' +
        '<ol class="jx-plan">' + m.steps.slice(0, 8).map(function (s) { return '<li><div><b>' + esc(s.t) + '</b><small>' + dayLabel(s.day) + ' · ~' + s.min + ' min · ' + esc(s.why) + '</small></div></li>'; }).join('') + '</ol>' +
        (m.steps.length > 8 ? '<small>…and ' + (m.steps.length - 8) + ' more.</small>' : '') +
        (r.dropped.length ? '<p class="jt-bad">Doesn\'t fit in the time: ' + esc(r.dropped.map(function (s) { return s.t; }).join(', ')) + '. These were the lowest priority.</p>' : '') +
        '<small class="jg-ver">I tick a step only when your progress shows it, and plan again when things change.</small></div>';
      C.replyHtml(html, 'Mission set: ' + m.goal + '. ' + m.steps.length + ' steps; today about ' + hm(mins) + '. Say next step to start.' + (r.dropped.length ? ' ' + r.dropped.length + ' step' + (r.dropped.length === 1 ? ' doesn\'t' : 's don\'t') + ' fit in the time.' : ''));
      C.setChips(['Next step', 'My mission', 'Pause the mission']);
    });
  }
  function dayLabel(d) { var k = d - dayIdx(); if (k === 0) return 'Today'; if (k === 1) return 'Tomorrow'; var x = new Date(d * DAY + 12 * 3600e3); return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][x.getDay()] + ' ' + x.getDate(); }
  function runNext() {
    var m = cur();
    if (!m) { C.reply('No mission running. Say something like: mission: finish microbiology by Thursday.'); return; }
    if (m.status === 'paused') { C.reply('The mission is paused. Say resume the mission first.'); return; }
    var s = nextStep(m);
    if (!s) { var lat = m.steps.filter(function (x) { return x.status === 'todo'; })[0]; C.reply(lat ? 'Today\'s steps are done. Next: ' + lat.t + ', ' + dayLabel(lat.day).toLowerCase() + '.' : 'Every step is done; I\'m checking the result.'); if (!lat) monitor(); return; }
    s.started = now(); s.at0 = s.at0 || now(); m.lastStep = s.id; save();
    var k = m.steps.indexOf(s) + 1;
    C.addLine('j', '', '<span class="jx-tipline">' + esc('Mission step ' + k + ' of ' + m.steps.length + ': ' + s.t) + '</span> <small>' + esc(s.why) + '</small>');   // shown, not spoken: the step's own reply is what you hear
    var t0 = now();
    C.hear(s.cmd);
    if (s.check && s.check.ran) setTimeout(function () {   // "ran" means it really happened: an open must have opened
      var lo = JX.sense && JX.sense.state.lastOpen;
      if (/^open /.test(s.cmd) && !/^open exams$/.test(s.cmd) && (!lo || lo.t < t0 || !lo.ok)) { log(m, 'Tried: ' + s.t + ' (it didn\'t open)'); save(); return; }
      s.ran = 1; save(); monitor();
    }, 1600);
  }
  function sheet() {
    var all = S.list.slice(0, 6);
    if (!all.length) { C.reply('No missions yet. Say something like: mission: get my weakest 3 lectures above 70%.'); return; }
    evsSince(0, function (evs) {
      var h = all.map(function (m) {
        var sc = success(m, evs), done = m.steps.filter(function (s) { return s.status === 'done'; }).length;
        return '<div class="jm-card jm-' + m.status + '"><b>' + esc(m.goal) + '</b> <small class="jm-st">' + esc(m.status) + '</small>' +
          '<p><small>' + done + ' of ' + m.steps.length + ' steps · ' + esc(sc.how) + (m.deadline ? ' · until ' + esc(dayLabel(dayIdx(m.deadline))) : '') + (m.perDay ? ' · ' + hm(m.perDay) + ' a day' : '') + '</small></p>' +
          (m.status === 'active' || m.status === 'paused' ? '<ol class="jx-plan">' + m.steps.filter(function (s) { return s.status === 'todo'; }).slice(0, 5).map(function (s) { return '<li><div><b>' + esc(s.t) + '</b><small>' + dayLabel(s.day) + ' · ~' + s.min + ' min · ' + esc(s.why) + '</small></div></li>'; }).join('') + '</ol>' +
            '<p class="jl-acts"><button type="button" class="jx-go" data-jxdo="next step">Next step</button> <button type="button" class="jx-go" data-jxdo="' + (m.status === 'paused' ? 'resume the mission' : 'pause the mission') + '">' + (m.status === 'paused' ? 'Resume' : 'Pause') + '</button> <button type="button" class="jx-go" data-jxdo="skip this step">Skip a step</button> <button type="button" class="jx-go jl-danger" data-jxdo="cancel the mission">Cancel</button></p>' : '') +
          '<details><summary>What happened and why</summary><ul class="jm-log">' + m.log.slice(-10).reverse().map(function (x) { return '<li><small>' + new Date(x.t).toLocaleString() + '</small> ' + esc(x.w) + '</li>'; }).join('') + '</ul></details></div>';
      }).join('');
      var s = JX.sheet('jl-sheet', 'Missions', h);
      s.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-jxdo]'); if (!b) return; JX.closeSheet(); if (C.pane.hidden) C.open(false); C.hear(b.getAttribute('data-jxdo')); });
    });
  }
  function change(fn, what) { var m = cur(); if (!m) { C.reply('No mission running.'); return true; } snap(m, what); fn(m); log(m, what); save(); mirror(m); return true; }

  var RX = {
    make: /^(?:(?:new |start (?:a )?|set (?:a |my )?)?mission(?: is)?:? .+|my (?:mission|goal) is:? .+|help me (?:to )?(?:finish|get my weakest|fix my) .+)$/,
    status: /^(?:show |open )?(?:me )?(?:my )?(?:missions?|mission status|mission progress)$|^how(?:'s| is) (?:my |the )?mission(?: going)?$/,
    next: /^(?:next step|next mission step|(?:resume|continue) (?:my |the )?mission|go on with (?:my |the )?mission|what(?:'s| is) next (?:in|on) (?:my |the )?mission)$/,
    pause: /^pause (?:my |the )?mission$/, resume: /^(?:resume|unpause|restart) (?:my |the )?mission$/,
    cancel: /^(?:cancel|stop|end|abandon|delete) (?:my |the )?mission$/,
    skip: /^skip (?:this |the |that |a )?(?:mission )?step$/,
    undo: /^undo(?: (?:that|the last change|it))?$/,
    deadline: /^(?:change|move|set) (?:my |the )?(?:mission )?deadline to (.+)$|^(?:make|give) (?:it|the mission|me) (?:until|till) (.+)$/,
    perday: /^(?:make it|change it to|only|i (?:only )?have) (\d{1,3}|an?|one|two|three) (min(?:ute)?s?|hours?) (?:a|per|each) day$/,
    whyTip: /^why (?:did you (?:say|suggest|show) (?:that|this)|that tip|this tip|that suggestion|are you (?:telling|showing) me (?:this|that))\??$/,
    whyStep: /^why (?:this|that) (?:mission )?step\??$/
  };
  var th = JX.think;
  JX.think = function (t, raw) {
    if (!(JX.pending && JX.pending())) {
      var m;
      if (RX.whyTip.test(t)) { var lt = S.lastTip; C.reply(lt && now() - lt.t < 6 * 3600e3 ? 'I said "' + lt.text + '" because ' + lt.why + '. Say tips off to stop these.' : 'I haven\'t suggested anything by myself recently.'); return true; }
      if (!(JX.mode && JX.mode())) {
        if (RX.status.test(t)) { C.reply('Here are your missions.'); sheet(); return true; }
        if (RX.resume.test(t) && cur() && cur().status === 'paused') return change(function (x) { x.status = 'active'; }, 'Resumed') && (monitor(true), C.reply('Mission resumed. Say next step.'), true);
        if (RX.next.test(t)) { if (cur()) { monitor(true); setTimeout(runNext, 30); return true; } if (/mission/.test(t)) { C.reply('No mission running.'); return true; } }
        if (RX.whyStep.test(t) && cur()) { var st = cur().steps.filter(function (s) { return s.id === cur().lastStep; })[0] || nextStep(cur()); C.reply(st ? st.t + ': ' + st.why + '.' : 'There\'s no current step.'); return true; }
        if (RX.pause.test(t)) return change(function (x) { x.status = 'paused'; }, 'Paused') && (C.reply('Mission paused. Say resume the mission when you\'re ready.'), true);
        if (RX.resume.test(t)) return change(function (x) { x.status = 'active'; }, 'Resumed') && (monitor(true), C.reply('Mission resumed. Say next step.'), true);
        if (RX.cancel.test(t) && cur()) { JX.askBack('Cancel the mission "' + cur().goal + '"? You can undo it straight after.', ['Yes, cancel it', 'No, keep it'], function (i) { if (i === 0) { change(function (x) { x.status = 'cancelled'; x.ended = now(); }, 'Cancelled'); C.reply('Mission cancelled. Say undo to bring it back.'); } else C.reply('Kept.'); }); return true; }
        if (RX.skip.test(t) && cur()) { var ns = nextStep(cur()) || cur().steps.filter(function (s) { return s.status === 'todo'; })[0]; if (!ns) { C.reply('No step to skip.'); return true; } change(function () { ns.status = 'skipped'; ns.at = now(); }, 'Skipped: ' + ns.t); C.reply('Skipped ' + ns.t + '. It won\'t come back in this mission. Say undo if that was a mistake.'); return true; }
        if (RX.undo.test(t) && S.undo.length) {
          var u = S.undo.pop(), back = JSON.parse(u.json), i = -1;
          S.list.forEach(function (x, k) { if (x.id === u.id) i = k; });
          if (i >= 0) S.list[i] = back; else S.list.unshift(back);
          if (back.status === 'active' || back.status === 'paused') S.list.forEach(function (x) { if (x.id !== back.id && x.status === 'active') x.status = 'paused'; });
          log(back, 'Undid: ' + u.why); save(); mirror(back);
          C.reply('Undone (' + u.why.toLowerCase() + '). The mission is ' + back.status + ' again.'); return true;
        }
        if ((m = t.match(RX.deadline)) && cur()) { var dl = deadlineOf('by ' + (m[1] || m[2]).replace(/^(by|before|until|till) /, '')) || deadlineOf(m[1] || m[2]); if (!dl) { C.reply('I didn\'t get the day. Say it like: change the deadline to Friday.'); return true; } change(function (x) { x.deadline = dl.at; x.said = dl.said; }, 'Deadline changed to ' + dl.said); replanExam(cur(), function () { var r = plan(cur()); save(); C.reply('Deadline now ' + dl.said + '. ' + (r.dropped.length ? r.dropped.length + ' step' + (r.dropped.length === 1 ? '' : 's') + ' no longer fit.' : 'Everything still fits.')); }); return true; }
        if ((m = t.match(RX.perday)) && cur()) { var pd = num(m[1]) * (/^h/.test(m[2]) ? 60 : 1); change(function (x) { x.perDay = pd; }, 'Changed to ' + hm(pd) + ' a day'); var r2 = plan(cur()); save(); C.reply('Okay, ' + hm(pd) + ' a day. ' + (r2.dropped.length ? 'That leaves out: ' + r2.dropped.map(function (s) { return s.t; }).join(', ') + '.' : 'Everything still fits.')); return true; }
        if (RX.make.test(t)) { var tx = t; JX.know(function () { C.needExam(function () { create(parse(tx)); }); }); return true; }
      }
    }
    return th(t, raw);
  };

  /* ---------- the intervention policy ---------- */
  var WHY = { back: 'you hadn\'t opened the app for two days or more', exam: 'an exam in your exam dates is within a week', mist: 'questions you got wrong are due for review today',
    srs: 'spaced reviews are due today', evening: 'it was after 7 pm and nothing had been studied today', done: 'you ticked the last card of that lecture' };
  JX.tipOk = function (id) {   // a kind of tip dismissed 3 times in a week rests for 3 days
    var r = S.tips[id]; if (!r) return true;
    r.no = (r.no || []).filter(function (t) { return now() - t < 7 * DAY; });
    return !(r.no.length >= 3 && now() - r.no[r.no.length - 1] < 3 * DAY);
  };
  JX.onTip = function (id, text) { var r = S.tips[id] || (S.tips[id] = { n: 0, no: [] }); r.n++; S.lastTip = { id: id, text: text, why: whyNow[id] || WHY[id] || 'it matched your progress', t: now() }; whyNow[id] = null; save(); };
  JX.onTipAnswer = function (id, cmd) { var r = S.tips[id] || (S.tips[id] = { n: 0, no: [] }); if (!cmd) { r.no = (r.no || []).concat(now()).slice(-6); } else r.yes = (r.yes || 0) + 1; save(); };
  var whyNow = {};
  function proactive() {   // tips from evidence: a likely mix-up, questions at risk before an exam, today's mission step
    if (!cfg.tips || !JX.canTip || !JX.learn) return;
    var m = cur(), d = dayIdx(), h = new Date().getHours();
    if (m && m.status === 'active' && h >= 17) { var s = nextStep(m); if (s && !s.started && JX.canTip('mission', 20)) { whyNow.mission = 'your mission "' + m.goal + '" has a step planned for today that hasn\'t started'; JX.tip('mission', 'Mission step for today: ' + s.t + ' (~' + s.min + ' min).', [['Start it', 'next step'], ['Why?', 'why this step']]); return; } }
    JX.learn.misconceptions(function (ms) {
      var x = ms.filter(function (k) { return k.status === 'likely' && k.cat === 'confused' && now() - k.last < 3 * DAY; })[0];
      if (x && JX.canTip('mixup', 48)) { whyNow.mixup = 'you picked ' + x.otherName + ' for a ' + x.name + ' question ' + x.n + ' times'; JX.tip('mixup', 'You\'ve mixed up ' + x.name + ' and ' + x.otherName + ' ' + x.n + ' times. Fix it in 5 minutes?', [['Fix it', x.cmd], ['Why?', 'why that tip']]); return; }
      var ex = H.progress().exams && H.progress().exams[0];
      if (ex && ex.d <= 5) JX.learn.atRisk(ex.d, function (rk) {
        if (rk.length >= 10 && JX.canTip('risk', 24)) { whyNow.risk = rk.length + ' questions you have answered are estimated below 70% recall by ' + ex.name + ' (FSRS estimate)'; JX.tip('risk', rk.length + ' things you learnt may be forgotten by ' + ex.name + '. Review the riskiest now?', [['Review', 'recall due'], ['Why?', 'why that tip']]); }
      });
    });
  }
  setInterval(proactive, 120e3);
  setTimeout(proactive, 70e3);

  /* ---------- keeping missions up to date ---------- */
  var mt = 0;
  function soon() { clearTimeout(mt); mt = setTimeout(function () { monitor(); }, 1200); }
  var rec0 = JX.record;
  JX.record = function () { var r = rec0.apply(JX, arguments); if (cur()) soon(); return r; };
  var ev0 = JX.onEvent;
  JX.onEvent = function (type, data) { var r = ev0 && ev0.apply(JX, arguments); if (cur() && (type === 'tick' || type === 'quizEnd')) soon(); return r; };
  setInterval(function () { if (cur()) monitor(true); }, 10 * 60e3);
  setTimeout(function () { if (cur()) monitor(true); }, 4000);

  window.JXMISSION = { active: function () { var m = cur(); return !!(m && m.status === 'active'); }, cur: cur, list: function () { return S.list; }, parse: parse, plan: plan, monitor: monitor, success: success, checkStep: checkStep, deadlineOf: deadlineOf, state: S, sheet: sheet,
    _reset: function () { S.list.length = 0; S.undo.length = 0; S.tips = {}; S.lastTip = null; save(); } };
})();
