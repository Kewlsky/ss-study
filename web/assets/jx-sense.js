/* Jarvis · Project Sentience, phase I (Awakening): the context engine, in front of the brain (jx-brain.js).
   - ContextManager: the active topic (organisms / conditions, lecture, card, subject), the last turns with their intent,
     where you have been (navigation history), suspended tasks, and the last thing you asked (for corrections). Kept in
     localStorage 'jx-sense', so "continue where we left off" works after the app restarts.
   - IntentRouter: the new kinds of request it handles itself, each a typed intent with a confidence: repeat ("again"),
     why ("why?"), the other one, the second one (from a list), both ("test me on both"), corrections ("actually I meant
     X", "not that", "no, I said X"), resume, "explain this" (the card on screen), and a question in the middle of a quiz
     (answered, then back to the same question). Everything else goes to the brain unchanged.
   - EntityResolver: a name that fits several things equally ("jaundice": haemolytic, obstructive, neonatal) gets a
     question back instead of a silent guess.
   - ActionRegistry (JX.act): typed actions with a check of their arguments and target, run, then a check that the
     app really did it (an open is checked against the screen). A failed action is reported as failed, never as done.
   Free and offline; no model. Tests: prototypes/sentience/tests.js. */
(function () {
  'use strict';
  var C = window.JXCORE, JX = window.JX;
  if (!C || !JX || !JX.think) return;
  var H = C.H, esc = C.esc;
  var KEY = 'jx-sense', TOPIC_MS = 20 * 60e3, MAXT = 12, MAXN = 20;

  /* ---------- ContextManager ---------- */
  var S = (function () { try { var v = JSON.parse(localStorage.getItem(KEY) || 'null'); return v && v.v === 1 ? v : null; } catch (e) { return null; } })() ||
    { v: 1, topic: { ents: [], lid: '', card: '', sid: '', t: 0 }, turns: [], nav: [], tasks: [], last: null, acts: [] };
  ['turns', 'nav', 'tasks', 'acts'].forEach(function (k) { if (!Array.isArray(S[k])) S[k] = []; });
  var saveT = 0;
  function save() { clearTimeout(saveT); saveT = setTimeout(function () { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }, 150); }
  function now() { return Date.now(); }
  function topicEnts() {   // the active topic's entities (recent only), else the brain's own short memory
    var t = S.topic, ids = t && now() - t.t < TOPIC_MS ? t.ents : [];
    var es = ids.map(function (id) { return JX.ent(id); }).filter(Boolean);
    if (!es.length && JX.ctx && JX.ctx.ents && now() - JX.ctx.t < TOPIC_MS) es = JX.ctx.ents.slice();
    return es;
  }
  function setTopic(ents, why) {
    var ids = []; (ents || []).forEach(function (e) { if (e && ids.indexOf(e.id) < 0) ids.push(e.id); });
    if (!ids.length) return;
    S.topic.ents = ids.slice(0, 4); S.topic.t = now(); S.topic.why = why || '';
    var e0 = JX.ent(ids[0]); if (e0 && e0.lid && e0.lid[0]) { S.topic.lid = e0.lid[0]; var l = JX.lec(e0.lid[0]); S.topic.sid = l ? l.s : ''; }
    save();
  }
  function turn(text, intent, ents, ok) {
    S.turns.push({ u: String(text).slice(0, 160), i: intent || '', e: (ents || []).map(function (e) { return e.id; }).slice(0, 4), ok: ok !== false, t: now() });
    if (S.turns.length > MAXT) S.turns.splice(0, S.turns.length - MAXT);
    save();
  }
  function summary() {   // a compact summary of older turns: what came up most, and the last few intents
    var c = {}; S.turns.forEach(function (x) { x.e.forEach(function (id) { c[id] = (c[id] || 0) + 1; }); });
    return { topics: Object.keys(c).sort(function (a, b) { return c[b] - c[a]; }).slice(0, 5), recent: S.turns.slice(-4).map(function (x) { return x.i; }) };
  }
  JX.sense = { state: S, topic: topicEnts, setTopic: setTopic, summary: summary, save: save, route: function (t) { var r = route(t, t); return r ? { intent: r.intent, conf: r.conf } : null; } };

  /* ---------- EntityResolver ---------- */
  function names(e) { return [e.sh, e.n].concat(e.al || []).map(JX.nrm).filter(Boolean); }
  function resolve(phrase) {   // → [{e, s (0..1), how}] best first
    var p = JX.nrm(phrase).replace(/^(the|a|an)\s+/, ''), pt = p.split(' ').filter(function (w) { return w.length > 2; }), out = [];
    if (!p || !JX.allEnts) return out;
    JX.allEnts().forEach(function (e) {
      var best = 0, how = '';
      names(e).forEach(function (n) {
        if (n === p) { if (best < 1) { best = 1; how = 'exact'; } return; }
        var nt = n.split(' ');
        if (pt.length && pt.every(function (w) { return nt.indexOf(w) >= 0; })) { var s = .55 + .4 * pt.length / nt.length; if (s > best) { best = s; how = 'part'; } }
        else if (p.length >= 5 && n.length >= 5) { var d = JX.dist(p, n, 2); if (d <= 2) { var s2 = .8 - d * .12; if (s2 > best) { best = s2; how = 'fuzzy'; } } }
      });
      if (best) out.push({ e: e, s: best, how: how });
    });
    return out.sort(function (a, b) { return b.s - a.s; });
  }
  var AMBIG_MARGIN = .08, AMBIG_MIN = .6;   // measured on the test phrases (tests.js "ambiguity"): only true ties ask back
  function ambiguous(phrase) {   // two or more different things fit equally well, and none by its exact name
    var c = resolve(phrase);
    if (c.length < 2 || c[0].how === 'exact' || c[0].s < AMBIG_MIN) return null;
    var tied = c.filter(function (x) { return c[0].s - x.s <= AMBIG_MARGIN && x.e.kind !== 'topic'; });
    return tied.length >= 2 ? tied.slice(0, 5) : null;
  }
  JX.resolveEnt = resolve; JX.ambiguousEnt = ambiguous;

  /* ---------- ActionRegistry ---------- */
  var ACTS = {};
  function reg(name, spec) { ACTS[name] = spec; }
  function screen() { var c = H.cur && H.cur(); return c || {}; }
  reg('open_lecture', { args: ['lid'], check: function (a) { return JX.lec(a.lid) || findLec(a.lid) ? '' : 'There is no lecture ' + a.lid + '.'; },
    run: function (a) { H.openLec(a.lid); }, done: function (a) { var c = screen(); return c.t === 'lecture' && c.lid === a.lid; }, label: function (a) { return 'Open ' + H.lecTitle(a.lid); } });
  reg('open_card', { args: ['lid', 'key'], check: function (a) { return JX.card(a.key) ? '' : 'That card does not exist.'; },
    run: function (a) { H.openHit(a.lid, a.key); }, done: function (a) { var c = screen(); return c.t === 'lecture' && c.lid === a.lid; }, label: function (a) { var c = JX.card(a.key); return 'Open the card ' + (c ? c.c.t : a.key); } });
  reg('open_tab', { args: ['tab'], check: function (a) { return /^(study|exam|qbank|ospe|written|jarvis)$/.test(a.tab) ? '' : 'No tab ' + a.tab + '.'; },
    run: function (a) { H.tab(a.tab); }, done: function () { return true; }, label: function (a) { return 'Open ' + a.tab; } });
  reg('quiz_ents', { args: ['ids'], check: function (a) { return (a.ids || []).every(function (id) { return JX.ent(id); }) && a.ids.length ? '' : 'I don\'t know what to quiz you on.'; },
    run: function (a, cb) { quizEnts(a.ids.map(JX.ent), a.n || 5, cb); }, label: function (a) { return 'Quiz on ' + a.ids.map(function (id) { return JX.ent(id).sh; }).join(' and '); } });
  reg('quiz_lecture', { args: ['lid'], check: function (a) { return JX.lec(a.lid) ? '' : 'There is no lecture ' + a.lid + '.'; },
    run: function (a) { C.startQuiz(JX.lec(a.lid).t); }, done: function () { return C.quizOn(); }, label: function (a) { return 'Quiz on ' + H.lecTitle(a.lid); } });
  reg('start_mode', { args: ['mode'], check: function (a) { return /^(tutor|recall|lecture|focus|emergency|clinical|examiner)$/.test(a.mode) ? '' : 'No mode ' + a.mode + '.'; },
    run: function (a) { JX.think((a.mode === 'examiner' ? 'examine me' : a.mode === 'emergency' ? 'exam emergency' : a.mode === 'focus' ? 'focus for ' + (a.min || 25) + ' minutes' : a.mode + (a.target ? ' ' + a.target : '')), ''); },
    done: function (a) { return !!(JX.mode && JX.mode()) || a.mode === 'clinical' || a.mode === 'examiner'; }, label: function (a) { return 'Start ' + a.mode + (a.target ? ': ' + a.target : ''); } });
  reg('say', { args: ['text'], check: function (a) { return a.text ? '' : 'Nothing to say.'; }, run: function (a) { C.reply(a.text); }, label: function () { return 'Tell you something'; } });
  function findLec(lid) { var f = null; (H.cat() || []).forEach(function (s) { s.lectures.forEach(function (l) { if (l.id === lid) f = l; }); }); return f; }
  JX.act = function (name, args, cb) {   // → {ok, why, name, label} (also to cb when the action finishes later)
    var spec = ACTS[name], res = { name: name, ok: false, why: '', label: name, t: now() };
    function fin(r) { S.acts.push({ n: r.name, ok: r.ok, w: r.why, t: r.t }); if (S.acts.length > 30) S.acts.splice(0, S.acts.length - 30); save(); if (cb) cb(r); return r; }
    if (!spec) { res.why = 'I can\'t do that.'; return fin(res); }
    args = args || {};
    var miss = spec.args.filter(function (k) { return args[k] == null || args[k] === ''; });
    if (miss.length) { res.why = 'Missing: ' + miss.join(', ') + '.'; return fin(res); }
    var bad = spec.check(args); if (bad) { res.why = bad; return fin(res); }
    res.label = spec.label(args);
    try {
      if (spec.run.length >= 2) { spec.run(args, function (ok, why) { res.ok = ok !== false; res.why = why || ''; fin(res); }); res.ok = true; res.async = true; return res; }
      spec.run(args);
    } catch (e) { res.why = 'It failed: ' + (e && e.message || e); return fin(res); }
    res.ok = spec.done ? !!spec.done(args) : true;
    if (!res.ok) res.why = 'The app didn\'t show it.';
    return fin(res);
  };
  JX.actions = function () { return Object.keys(ACTS); };
  // the first brain's own opens are checked too: a navigation that didn't happen isn't announced as done
  var lastOpen = null;
  ['openLec', 'openHit'].forEach(function (f) {
    var f0 = H[f]; if (typeof f0 !== 'function') return;
    H[f] = function (lid, key) {
      var r = f0.apply(H, arguments), c = screen();
      lastOpen = { lid: lid, key: key || '', ok: c.t === 'lecture' && c.lid === lid, t: now() };
      S.lastOpen = { lid: lid, ok: lastOpen.ok, t: lastOpen.t };   // kept for others (a mission step checks its open happened)
      if (lastOpen.ok) { S.nav.push({ lid: lid, key: key || '', t: now() }); if (S.nav.length > MAXN) S.nav.splice(0, S.nav.length - MAXN); save(); }
      return r;
    };
  });
  JX.vet = function (text) {   // jarvis.js reply(): "Opening X." only if X opened
    if (lastOpen && !lastOpen.ok && now() - lastOpen.t < 1500 && /^(Opening|Here it is|Here you go)/.test(text)) { var lo = lastOpen; lastOpen = null; return 'I tried to open ' + H.lecTitle(lo.lid) + ', but the app didn\'t show it.'; }
    return text;
  };

  /* ---------- quizzes on what we've been talking about ---------- */
  function quizEnts(es, n, cb) {   // the Q bank questions linked to these entities' cards, shared out evenly
    C.needExam(function (ok) {
      if (!ok) { C.reply('I couldn\'t open the question bank.'); if (cb) cb(false, 'no Q bank'); return; }
      var per = es.map(function (e) {
        var pool = [];
        (window.QALL || window.EXAM || []).forEach(function (s) { (s.qs || []).forEach(function (q, i) { if (q.lk && e.keys.indexOf(q.lk[1]) >= 0) pool.push({ q: q, sid: s.id, qi: i }); }); });
        return C.shuffle(pool);
      });
      var out = [], i = 0, left = true;
      while (out.length < n && left) { left = false; per.forEach(function (p) { if (out.length < n && p[i]) { out.push(p[i]); left = true; } }); i++; }
      var names = es.map(function (e) { return e.sh; }).join(' and ');
      if (!out.length) { C.reply('There are no Q bank questions on ' + names + ' yet. Try: recall ' + es[0].sh + '.'); if (cb) cb(false, 'no questions'); return; }
      C.startQuizPool(out, names, out.length);
      if (cb) cb(C.quizOn(), C.quizOn() ? '' : 'The quiz didn\'t start.');
    });
  }
  JX.quizEnts = quizEnts;

  /* ---------- the router ---------- */
  var ORD = { first: 0, '1st': 0, one: 0, second: 1, '2nd': 1, two: 1, third: 2, '3rd': 2, three: 2, fourth: 3, '4th': 3, four: 3, fifth: 4, '5th': 4, five: 4, last: -1 };
  var R = {
    repeat: /^(again|say (that|it) again|repeat( that| it)?|come again|what did you (say|just say)|pardon)$/,
    why: /^(why|how come|why is that|why not|but why|whats the reason|explain why|and why)$/,
    other: /^(?:and |so |what about |how about |now )?(?:the )?other (?:one|disease|organism|bug|condition)$/,
    ordinal: /^(?:(open|explain|tell me about|what about|show me|define|quiz me on|test me on) )?(?:the |number |no )?(first|second|third|fourth|fifth|last|1st|2nd|3rd|4th|5th)(?: one)?$/,
    both: /^(?:(?:then |and |now |ok |okay )?(quiz|test|drill|compare|explain|teach)(?: me)?(?: on| about)? (both|them both|both of them|those two|the two of them|them))$/,
    correct: /^(?:no[, ]+|nope[, ]+|sorry[, ]+)?(?:actually[, ]+)?(?:i meant|i mean|i said|not that(?: one)?|i was asking about|no i meant)\b[, ]*(.*)$/,
    resume: /^(continue|carry on|pick up|resume)(?: from)? where (?:we|i) (?:left off|stopped|were)$|^where were we$|^(?:lets )?(?:continue|resume|go back to) (?:what we were doing|our session|the last session)$/,
    explainThis: /^(?:explain|teach me|tell me about|what is|whats|summari[sz]e|break down)(?: me)? (?:this|this card|this one|that card|whats on the screen|this slide)$/,
    testMe: /^(?:then |and |now |ok |okay )?(?:quiz|test|drill) me(?: on it| on that| on this| on them)?$/,
    question: /^(what|whats|why|how|which|who|where|when|explain|define|tell me|describe|compare|is |are |does |do |can |could |difference|meaning of)/
  };
  function lastAssistant() { var ls = C.log && C.log.querySelectorAll('.jv-j'); for (var i = ls ? ls.length - 1 : -1; i >= 0; i--) { var x = (ls[i].textContent || '').trim(); if (x) return x; } return ''; }
  function counterpart(e) {   // the other one: the thing most tied to e (compared just now; a comparison card; the most similar facts)
    var c = JX.ctx || {};
    if (c.intent === 'compare' && c.ents && c.ents.length === 2 && now() - c.t < TOPIC_MS) { var o = c.ents[0] === e ? c.ents[1] : c.ents[0]; if (o && o !== e) return [{ e: o, why: 'we just compared them', s: 1 }]; }
    var out = [];
    if (JX.G && JX.G.ready()) JX.G.partners('ent:' + e.id).forEach(function (p) { var o = JX.ent(p.id.slice(4)); if (o) out.push({ e: o, why: p.why, s: p.s }); });
    return out;
  }
  function inner(t, raw) { return brain(t, raw); }   // the brain's own answer (knowledge, plans), never the quiz's
  var lastAns = null, rec0 = JX.record;   // the last answer you gave, for "why?"
  if (rec0) JX.record = function (o) { if (o && o.key) lastAns = { key: o.key, card: o.card || '', ok: o.ok, t: now() }; return rec0.apply(JX, arguments); };
  JX.lastAnswer = function () { return lastAns; };
  function withThen(run, then) {   // run(); then() once after the last reply it makes has been said
    var r0 = C.reply, h0 = C.replyHtml, done = false, n = 0;
    function once() { if (!done) { done = true; then(); } }
    C.reply = function (text, t2, extra, kind) { n++; return r0(text, function () { if (t2) t2(); once(); }, extra, kind); };
    C.replyHtml = function (html, sp, t2, kind) { n++; return h0(html, sp, function () { if (t2) t2(); once(); }, kind); };
    var out; try { out = run(); } finally { C.reply = r0; C.replyHtml = h0; }
    return { out: out, n: n };
  }

  // a question in the middle of a jarvis.js quiz: answer it, then the same question again
  JX.interrupt = function (t, raw) {
    var qn = C.quizNow && C.quizNow();
    if (!qn) return false;
    var conf = JX.noteConf ? JX.noteConf(t) : 0, t2 = conf ? t.replace(/\b(i('| a)?m (sure|certain|not sure|guessing)|just a guess|guess(ing)?|maybe|probably|definitely|certain|sure|i think|not sure|unsure)\b/g, ' ').replace(/\s+/g, ' ').trim() : t;
    var isQ = /^(what|why|how|who|where|when|explain|tell me|define|describe|can you|could you)\b/.test(t2) && t2.split(' ').length >= 3;   // "what is cryptosporidium" is a question even when an option names it
    if (!isQ && C.parseAnswer(t2, qn.q) >= 0) { if (t2 !== t && t2) { C.think0(t2, t2); return true; } return false; }   // "sure, A": the answer, with how sure you were
    if (/^(stop|cancel|quiet|repeat|again|skip|next|pass|i dont know|dont know|no idea|say it again|what was the question|pardon|end|finish|im done|stop the quiz|end the quiz)\b/.test(t)) return false;
    if (!R.question.test(t) || t.split(' ').length < 2) return false;
    S.tasks.push({ kind: 'quiz', k: qn.k, n: qn.n, t: now(), state: 'suspended', why: t.slice(0, 80) }); save();
    function back() { var tk = S.tasks.pop(); if (tk) { tk.state = 'resumed'; } save(); C.reply('Back to question ' + (qn.k + 1) + ' of ' + qn.n + '.', C.askQ); }
    JX.know(function () {
      var r = withThen(function () { return inner(t, raw); }, back);
      if (!r.out || !r.n) C.reply('I can\'t find that in your lectures right now.', back);
    });
    turn(t, 'interrupt', [], true);
    return true;
  };

  function route(t, raw) {   // → {intent, conf, run()} or null (the brain decides)
    var m, ents = topicEnts();
    if (R.repeat.test(t)) { var la = lastAssistant(); return la ? { intent: 'repeat', conf: .95, run: function () { C.reply(la); } } : null; }
    if (R.why.test(t)) return { intent: 'why', conf: .9, run: why };
    if (R.other.test(t) && ents.length) {
      var cs = counterpart(ents[0]);
      if (!cs.length) return { intent: 'other', conf: .5, run: function () { C.reply('The other what? Your lectures don\'t pair ' + ents[0].sh + ' with one thing in particular. Name it, like: compare ' + ents[0].sh + ' and …'); } };
      if (cs[0].s >= 1) return { intent: 'other', conf: .95, run: function () { define2(cs[0].e, ents[0], 'compare'); } };
      return { intent: 'other', conf: .7, run: function () {
        var opts = cs.slice(0, 3);
        if (opts.length === 1 || opts[0].s - opts[1].s > .15) JX.askBack('Do you mean ' + opts[0].e.sh + ' (' + opts[0].why + ')?', ['Yes', 'No'], function (i) { if (i === 0) define2(opts[0].e, ents[0]); else C.reply('Which one, then? Say its name.'); });
        else JX.askBack('Which one do you mean?', opts.map(function (o) { return o.e.sh; }), function (i) { if (i >= 0) define2(opts[i].e, ents[0]); else C.reply('Say its name.'); });
      } };
    }
    if ((m = t.match(R.ordinal))) {
      var list = JX.ctx && JX.ctx.intent === 'list' && now() - JX.ctx.t < TOPIC_MS ? JX.ctx.ents : null, i = ORD[m[2]];
      if (list && list.length) { var pick = list[i < 0 ? list.length - 1 : i]; if (!pick) return { intent: 'ordinal', conf: .8, run: function () { C.reply(list.length === 1 ? 'There was only one: ' + list[0].sh + '.' : 'There were only ' + list.length + ': ' + list.map(function (e) { return e.sh; }).join(', ') + '.'); } };
        return { intent: 'ordinal', conf: .9, run: function () { var v = m[1] || 'explain'; if (/quiz|test/.test(v)) JX.entQuiz(pick); else if (/open|show/.test(v) && pick.keys[0]) JX.act('open_card', { lid: pick.lid[0], key: pick.keys[0] }); else JX.define(pick); setTopic([pick], 'ordinal'); } }; }
    }
    if ((m = t.match(R.both)) && ents.length >= 2) {
      var two = ents.slice(0, 2), verb = m[1];
      return { intent: 'both', conf: .9, run: function () {
        if (/quiz|test|drill/.test(verb)) { var r = JX.act('quiz_ents', { ids: two.map(function (e) { return e.id; }), n: 5 }); if (!r.ok && !r.async) C.reply(r.why); }
        else if (/compare/.test(verb)) JX.compare(two[0], two[1]);
        else { JX.define(two[0]); JX.ctx.more = function () { JX.define(two[1]); return true; }; }
      } };
    }
    if (R.testMe.test(t) && !C.lectureHere() && ents.length && !(JX.mode && JX.mode())) {
      var tgt = ents.length >= 2 && S.topic.why === 'pair' ? ents.slice(0, 2) : ents.slice(0, 1);
      return { intent: 'quiz-topic', conf: .85, run: function () { var r = JX.act('quiz_ents', { ids: tgt.map(function (e) { return e.id; }), n: 5 }); if (!r.ok && !r.async) C.reply(r.why); } };
    }
    if ((m = t.match(R.correct)) && S.last) return { intent: 'correct', conf: .85, run: function () { correct(m[1] || ''); } };
    if (R.resume.test(t)) return { intent: 'resume', conf: .9, run: resumeAll };
    if (R.explainThis.test(t) && C.lectureHere()) return { intent: 'explain-this', conf: .9, run: explainThis };
    // a name that fits several things: ask, don't guess
    var nameP = t.replace(/^(what is|whats|what are|tell me about|explain|define|describe|teach me|quiz me on|test me on|open|show me)\s+/, '').replace(/\?$/, '');
    if (nameP !== t && nameP.split(' ').length <= 3 && JX.findEnts(t).length === 0) {
      var amb = ambiguous(nameP);
      if (amb) return { intent: 'clarify', conf: .6, run: function () {
        var verbQ = /^(quiz|test)/.test(t) ? 'quiz' : /^(open|show)/.test(t) ? 'open' : 'define';
        JX.askBack('"' + nameP + '" fits ' + amb.length + ' things in your lectures. Which one?', amb.map(function (x) { return x.e.sh; }), function (i) {
          if (i < 0) { C.reply('Okay. Say the full name when you need it.'); return; }
          var e = amb[i].e; setTopic([e], 'clarified');
          if (verbQ === 'quiz') JX.entQuiz(e); else if (verbQ === 'open' && e.keys[0]) JX.act('open_card', { lid: e.lid[0], key: e.keys[0] }); else JX.define(e);
        });
      } };
    }
    return null;
  }
  function define2(e, prev, how) {   // "the other one": answer it, and keep both as the topic ("test me on both")
    if (how === 'compare' && prev) JX.compare(prev, e); else JX.define(e);
    setTopic([prev, e].filter(Boolean), 'pair');
  }
  function why() {
    var lastAns = JX.lastAnswer && JX.lastAnswer();
    if (lastAns && now() - lastAns.t < 10 * 60e3) {
      var it = JX.itemByKey && JX.itemByKey(lastAns.key), w = it && (it.why || (it.q && it.q.w));
      var cd = lastAns.card && JX.card(lastAns.card);
      if (w || cd) { C.reply((w ? w : 'The reason is on its card.'), null, cd ? JX.link(cd.l.id, lastAns.card, 'Open the card') : ''); return; }
    }
    var ents = topicEnts();
    if (JX.G && JX.G.ready() && ents.length && JX.G.whyLast && JX.G.whyLast()) return;
    if (ents.length && ents[0].keys[0]) { var c0 = JX.card(ents[0].keys[0]); C.reply('Here is where that comes from: ' + (c0 ? c0.c.t : ents[0].sh) + '.', null, c0 ? JX.link(c0.l.id, ents[0].keys[0], 'Open the card') : ''); return; }
    C.reply('Why what? Ask me about something first, then why.');
  }
  function correct(phrase) {
    var last = S.last, p = JX.nrm(phrase).replace(/^(the|about)\s+/, '');
    if (!p) {   // "not that": the other candidates for the last name
      var alts = (last.alts || []).map(function (id) { return JX.ent(id); }).filter(Boolean);
      if (alts.length) { JX.askBack('Sorry. Which one did you mean?', alts.map(function (e) { return e.sh; }), function (i) { if (i >= 0) { setTopic([alts[i]], 'corrected'); rerun(last, alts[i]); } }); }
      else C.reply('Sorry. What did you mean? Say it again with the name.');
      return;
    }
    var ne = JX.findEnts(p), e = ne[0] || (resolve(p)[0] || {}).e;
    if (!e) { if (!JX.think(p, phrase)) C.think0(p, phrase); return; }   // not a name: treat it as a new request
    setTopic([e], 'corrected');
    rerun(last, e);
  }
  function rerun(last, e) {   // the last request again, with the name swapped (the rest of what you asked stays)
    var txt = last.text, swapped = false;
    (last.ents || []).some(function (id) {
      var old = JX.ent(id); if (!old) return false;
      return names(old).sort(function (a, b) { return b.length - a.length; }).some(function (n) {
        var rx = new RegExp('(^| )' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '( |$)');
        if (rx.test(txt)) { txt = txt.replace(rx, '$1' + JX.nrm(e.sh) + '$2'); swapped = true; return true; }
        return false;
      });
    });
    if (!swapped) txt = (last.intent === 'quiz' ? 'quiz me on ' : 'what is ') + JX.nrm(e.sh);
    C.addLine('j', '', '<small class="jx-qnote">Corrected: ' + esc(txt) + '</small>');
    if (!JX.think(txt, txt)) C.think0(txt, txt);
  }
  function resumeAll() {
    var r = JX.mem && JX.mem.resume;
    if (window.JXMISSION && JXMISSION.active && JXMISSION.active()) { JX.think('resume my mission', ''); return; }
    if (r && now() - (r.t || 0) < 7 * 864e5) { JX.think('resume', 'resume'); return; }
    var n = S.nav[S.nav.length - 1], s = summary();
    if (!n) { C.reply('There\'s nothing to pick up yet. Say: what should I study?'); return; }
    var talk = s.topics.map(function (id) { var e = JX.ent(id); return e ? e.sh : ''; }).filter(Boolean).slice(0, 2);
    var res = JX.act(n.key ? 'open_card' : 'open_lecture', n.key ? { lid: n.lid, key: n.key } : { lid: n.lid });
    C.reply(res.ok ? 'You were on ' + H.lecTitle(n.lid) + (talk.length ? ', and we talked about ' + talk.join(' and ') : '') + '. Here it is.' : res.why);
  }
  function explainThis() {
    var el = C.cardHere(), key = el && el.id, cd = key && JX.card(key);
    if (!cd) { C.reply('I can\'t find a card on the screen.'); return; }
    var es = JX.cardEnts(key).filter(function (e) { return e.kind !== 'topic'; });
    if (es.length) { JX.cardAnswer(es[0], key); setTopic(es, 'screen'); return; }
    var pts = C.points(cd.c.x).slice(0, C.ptsMax());
    C.replyHtml(C.ansCard(cd.c.t, H.lecTitle(cd.l.id) + (cd.c.ref ? ' · ' + cd.c.ref : ''), pts), C.ansSay(cd.c.t, pts));
    S.topic.card = key; S.topic.lid = cd.l.id; S.topic.t = now(); save();
  }

  /* ---------- in front of the brain ---------- */
  var brain = JX.think;
  JX.think = function (t, raw) {
    if (JX.pending && JX.pending()) return brain(t, raw);   // an answer to Jarvis's own question
    if (JX.mode && JX.mode() && !R.resume.test(t)) { var b0 = JX.ctx ? JX.ctx.ents : null, mr = brain(t, raw); noteTurn(t, 'mode', b0); return mr; }   // a mode hears its answers first
    var r = null; try { r = route(t, raw); } catch (e) { if (window.console) console.error(e); }
    if (r) { r.run(); turn(t, r.intent, topicEnts(), true); return true; }
    var before = JX.ctx ? JX.ctx.ents : null, out = brain(t, raw);   // the brain's remember() puts a new array there when it answers about something
    noteTurn(t, out ? 'brain' : 'first', before);
    return out;
  };
  function noteTurn(t, how, before) {
    var c = JX.ctx || {}, fresh = c.ents && c.ents !== before && c.ents.length;
    if (fresh) setTopic(c.ents, c.intent === 'compare' ? 'pair' : c.intent || '');
    var found = JX.findEnts ? JX.findEnts(t) : [], alts = [];
    if (found[0]) resolve(JX.nrm(found[0].sh)).slice(1, 4).forEach(function (x) { if (x.s >= .6) alts.push(x.e.id); });
    S.last = { text: t, intent: c.intent || how, ents: (fresh ? c.ents : found).map(function (e) { return e.id; }).slice(0, 3), alts: alts, t: now() };
    turn(t, c.intent || how, fresh ? c.ents : found, true);
  }
})();
