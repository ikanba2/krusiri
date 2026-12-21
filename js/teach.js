/* KruSiri Teach mode: one lesson on one page. Data comes from window.LESSON (site/teach.py). */
(function () {
  'use strict';
  var L = window.LESSON, app = document.getElementById('app'), KEY = 'ks-teach-' + L.grade + '-' + L.unit + '-' + L.no;
  function h(tag, cls, text, attrs) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); }); return e; }
  function add(p) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) p.appendChild(arguments[i]); return p; }
  function store(k, v) { try { if (v === undefined) return sessionStorage.getItem(KEY + k); sessionStorage.setItem(KEY + k, v); } catch (e) { return null; } }
  function pref(k, v) { try { if (v === undefined) return localStorage.getItem('ks-teach-' + k); localStorage.setItem('ks-teach-' + k, v); } catch (e) { return null; } }
  /* v18: remember this lesson so the Home page can offer 'Continue teaching' */
  try { localStorage.setItem('ks-last', JSON.stringify({ h: location.pathname, g: L.grade, u: L.unit, n: L.no })); } catch (e) {}

  /* ---------- voice ---------- */
  var voice = null, synth = window.speechSynthesis;
  function pickVoice() { if (!synth) return; var vs = synth.getVoices(); voice = vs.filter(function (v) { return /en[-_]GB/i.test(v.lang); })[0] || vs.filter(function (v) { return /^en/i.test(v.lang); })[0] || null; }
  if (synth) { pickVoice(); synth.onvoiceschanged = pickVoice; }
  /* reading speed: slow by default (the teacher asked 12 Dec 2026), the Voice button changes it */
  var RATES = [['Voice: slow', 0.66], ['Voice: very slow', 0.5], ['Voice: normal', 0.9]], speed = Math.max(0, Math.min(2, parseInt(pref('speed') || '0', 10) || 0));
  function sayable(t) { return String(t).replace(/[_＿]{2,}|\(\s*\)|\.{4,}/g, ' , ').replace(/[_*#|~^<>{}\[\]\\]/g, ' ').replace(/\s*\/\s*/g, ' or ').replace(/\s+/g, ' ').replace(/ ([,.?!])/g, '$1').replace(/,(\s*,)+/g, ',').replace(/^[\s,]+/, '').replace(/,\s*([.?!])/g, '$1').trim(); }
  function speak(t, done) {
    if (!synth) { if (done) setTimeout(done, 900); return; }
    synth.cancel(); var u = new SpeechSynthesisUtterance(sayable(t)); u.lang = voice ? voice.lang : 'en-GB'; if (voice) u.voice = voice; u.rate = RATES[speed][1] * (/\s/.test(String(t).trim()) ? 1 : 0.9);
    if (done) { u.onend = done; u.onerror = done; } synth.speak(u);
  }
  function beep() { try { var C = window.AudioContext || window.webkitAudioContext, c = new C(), o = c.createOscillator(), g = c.createGain(); o.frequency.value = 880; o.connect(g); g.connect(c.destination); g.gain.setValueAtTime(0.25, c.currentTime); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.9); o.start(); o.stop(c.currentTime + 0.9); } catch (e) { } }

  /* ---------- the steps of the plan ---------- */
  /* v16 (13 Dec 2026, the teacher asked): ONE sequence. Next walks through every page of the lesson in teaching order:
     start > step 1 > the tools that step uses (word cards, sentences, reading, practice, game, worksheet) > step 2 > ... > end.
     Each tool has one page, right after the first step that uses it. A tool no step names still gets a page (words and
     sentences after the first Presentation step, the rest after the last Practice step), so nothing is hidden behind a tab. */
  var TONES = ['warm', 'learn', 'wrap'], ART = L.art || {}, plan = [];
  L.stages.forEach(function (st, si) { st.steps.forEach(function (s) { plan.push({ stage: st.name, si: si, tone: TONES[Math.min(si, 2)], s: s }); }); });
  var total = plan.length, HAVE = { words: L.words.length, sents: L.sents.length, read: L.read.length, quiz: L.quiz.length, sheet: !!L.sheet };
  var after = plan.map(function () { return []; }), seen = {};
  function okTool(t) { var g = /^game:(\d+)$/.exec(t); return g ? !!L.games[+g[1]] : !!HAVE[t]; }
  plan.forEach(function (p, n) { p.s.tools.forEach(function (t) { if (!seen[t] && okTool(t)) { seen[t] = 1; after[n].push(t); } }); });
  if (total) {
    var s2 = -1, e2 = -1; plan.forEach(function (p, n) { if (p.si === 1) { if (s2 < 0) s2 = n; e2 = n; } }); if (s2 < 0) { s2 = 0; e2 = total - 1; }
    if (HAVE.words && !seen.words) { seen.words = 1; after[s2].unshift('words'); }
    if (HAVE.sents && !seen.sents) { seen.sents = 1; var wn = -1; after.forEach(function (a, n) { if (a.indexOf('words') >= 0) wn = n; }); if (wn < 0) after[s2].unshift('sents'); else after[wn].splice(after[wn].indexOf('words') + 1, 0, 'sents'); }
    ['read', 'quiz'].forEach(function (t) { if (HAVE[t] && !seen[t]) { seen[t] = 1; after[e2].push(t); } });
    L.games.forEach(function (_, i) { if (!seen['game:' + i]) { seen['game:' + i] = 1; after[e2].push('game:' + i); } });
    if (HAVE.sheet && !seen.sheet) { seen.sheet = 1; after[total - 1].push('sheet'); }
    /* word cards come no later than the first Presentation step (a plan may first name them in the wrap-up), key sentences sit right after them */
    ['words', 'sents'].forEach(function (t) { after.forEach(function (a, n) { var i = a.indexOf(t); if (i >= 0 && n > s2) { a.splice(i, 1); after[s2].push(t); } }); });
    /* inside one step: learn first, then play, then check */
    var ORD = ['words', 'sents', 'read', 'game', 'quiz', 'sheet'];
    after.forEach(function (a) { a.sort(function (x, y) { return ORD.indexOf(x.replace(/:.*/, '')) - ORD.indexOf(y.replace(/:.*/, '')) || (x < y ? -1 : 1); }); });
  }
  var steps = [{ kind: 'start' }], stepAt = [];
  plan.forEach(function (p, n) {
    stepAt[n] = steps.length; steps.push({ kind: 'step', n: n, stage: p.stage, tone: p.tone, s: p.s });
    after[n].forEach(function (t) { steps.push({ kind: 'tool', tool: t, n: n, stage: p.stage, tone: p.tone }); });
  });
  steps.push({ kind: 'end' });
  var cur = Math.min(parseInt(store('page') || '0', 10) || 0, steps.length - 1), view = 'steps', ret = -1, notes = pref('notes') === '1';
  function viewOf(p) { return p.kind === 'tool' ? (/^game/.test(p.tool) ? 'game' : p.tool) : 'steps'; }
  function pageOf(t) { for (var i = 0; i < steps.length; i++) if (steps[i].kind === 'tool' && (steps[i].tool === t || (t === 'game' && /^game/.test(steps[i].tool)))) return i; return -1; }
  function label(t) { var g = /^game:(\d+)$/.exec(t); return g ? 'Game: ' + L.games[+g[1]].name : NAME[t]; }
  var TOOLS = [['words', 'Words', L.words.length], ['sents', 'Sentences', L.sents.length], ['read', 'Read', L.read.length], ['quiz', 'Practice', L.quiz.length], ['game', L.games.length > 1 ? 'Games' : 'Game', L.games.length], ['sheet', 'Worksheet', !!L.sheet]].filter(function (t) { return t[2]; });
  var NAME = { words: 'Word cards', sents: 'Key sentences', read: 'Reading', quiz: 'Practice', sheet: 'Worksheet', game: 'Game' };

  /* ---------- frame ---------- */
  app.textContent = '';
  var top = h('header', 't-top'), tabs = h('nav', 't-tabs', null, { 'aria-label': 'Lesson tools' }), main = h('main', 't-main'), foot = h('footer', 't-foot');
  var back = h('a', 't-btn t-ghost t-back', '‹ Unit', { href: L.back });
  var ttl = add(h('div', 't-title'), h('small', null, L.who), h('b', null, L.title));
  var timerB = h('button', 't-btn t-timer', '00:00', { type: 'button', 'aria-label': 'Timer. Tap to start or pause. Double tap to reset.' });
  var notesB = h('button', 't-btn t-ghost', 'Teacher notes', { type: 'button', 'aria-pressed': String(notes) });
  var fsB = h('button', 't-btn t-ghost t-fs', 'Fullscreen', { type: 'button' });
  var spB = h('button', 't-btn t-ghost t-speed', RATES[speed][0], { type: 'button', 'aria-label': 'Reading speed' });
  spB.onclick = function () { speed = (speed + 1) % 3; pref('speed', String(speed)); spB.textContent = RATES[speed][0]; speak('This is how fast I read.'); };
  add(top, back, ttl, timerB, spB, notesB, document.fullscreenEnabled ? fsB : null);
  var prevB = h('button', 't-btn t-ghost t-nav', '‹ Back', { type: 'button' }), nextB = h('button', 't-btn t-go t-nav', 'Next ›', { type: 'button' }), dots = h('div', 't-dots', null, { 'aria-hidden': 'true' });
  add(foot, prevB, dots, nextB);
  add(app, top, tabs, main, foot);
  var tabB = {};
  TOOLS.forEach(function (t) { var b = tabB[t[0]] = h('button', 't-tab k-' + t[0], t[1], { type: 'button' }); b.onclick = function () { show(t[0]); }; tabs.appendChild(b); });
  /* one dot for each step of the plan (plus start and end); the pages of a step share its dot */
  function dotOf(p) { return p.kind === 'start' ? 0 : p.kind === 'end' ? total + 1 : p.n + 1; }
  [{ kind: 'start' }].concat(plan, [{ kind: 'end' }]).forEach(function (s, i) { var d = h('i'); d.dataset.tone = s.tone || 'edge'; d.onclick = function () { go(i === 0 ? 0 : i > total ? steps.length - 1 : stepAt[i - 1]); }; dots.appendChild(d); });

  /* ---------- timer ---------- */
  var left = 0, base = 0, tick = null;
  function fmt(s) { var m = Math.floor(s / 60); s = s % 60; return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s; }
  function drawTimer() { timerB.textContent = fmt(left); timerB.classList.toggle('run', !!tick); timerB.classList.toggle('done', left === 0 && base > 0); }
  function stopTimer() { if (tick) clearInterval(tick); tick = null; drawTimer(); }
  function setTimer(mins) { stopTimer(); base = left = Math.round(mins * 60); drawTimer(); }
  function startTimer() { if (tick || left <= 0) return; tick = setInterval(function () { left--; if (left <= 0) { left = 0; stopTimer(); beep(); } drawTimer(); }, 1000); drawTimer(); }
  timerB.onclick = function () { if (tick) stopTimer(); else { if (left === 0) left = base; startTimer(); } };
  timerB.ondblclick = function () { stopTimer(); left = base; drawTimer(); };

  /* ---------- views ---------- */
  /* show(tool) jumps to that tool's page. Jumping BACK to a page already passed remembers where you were: Next then returns there. */
  function show(v) { var i = v === 'steps' ? (steps[cur].kind === 'tool' ? stepAt[steps[cur].n] : cur) : pageOf(v); if (i < 0) return; if (i === cur) { if (synth) synth.cancel(); render(); return; } go(i, i < cur ? (ret >= 0 ? ret : cur) : -1); }
  function go(i, from) {
    cur = Math.max(0, Math.min(steps.length - 1, i)); store('page', String(cur)); ret = from == null || from === cur ? -1 : from; if (synth) synth.cancel();
    var st = steps[cur]; view = viewOf(st); if (st.kind === 'step') setTimer(st.s.min); else if (st.kind !== 'tool') setTimer(0); render();
  }
  function toolBtn(t) { var b = h('button', 't-btn t-tool k-' + (/^game/.test(t) ? 'game' : t), label(t), { type: 'button' }); b.onclick = function () { show(t); }; return b; }
  function toolHead(p) { return add(h('div', 't-meta'), add(h('span', 't-num'), h('b', null, String(p.n + 1)), document.createTextNode(' of ' + total)), h('span', 't-stage', p.stage), h('span', 't-crumb', label(p.tool))); }
  function sayBtn(t, cls) { var b = h('button', cls || 't-say', t, { type: 'button' }); b.onclick = function () { [].forEach.call(main.querySelectorAll('.speaking'), function (x) { x.classList.remove('speaking'); }); b.classList.add('speaking'); speak(b.dataset.say || t, function () { b.classList.remove('speaking'); }); }; return b; }

  function vSteps() {
    var st = steps[cur], box = h('section', 't-view t-step');
    if (st.kind === 'start') {
      box.classList.add('t-start');
      var txt = add(h('div', 't-start-txt'), h('p', 't-eyebrow', L.who), h('h1', 't-h1', L.title), h('p', 't-sub', L.unit));
      var facts = h('ul', 't-facts'); [[total, total === 1 ? 'step' : 'steps'], [L.mins, 'minutes'], [L.words.length, 'words'], [L.quiz.length, 'questions']].forEach(function (f) { if (f[0]) add(facts, add(h('li'), h('b', null, String(f[0])), document.createTextNode(' ' + f[1]))); });
      add(txt, facts);
      if (L.goals.length) { var gl = h('ul', 't-goals'); L.goals.forEach(function (g) { gl.appendChild(h('li', null, g)); }); add(txt, h('h2', 't-h2', 'Today I can'), gl); }
      var sb = h('button', 't-btn t-go t-big', 'Start the lesson ›', { type: 'button' }); sb.onclick = function () { go(1); }; add(txt, sb);
      var sp = h('div', 't-start-art'); if (L.cover) add(sp, add(h('div', 't-start-pic'), h('img', null, null, { src: L.cover, alt: '' }))); else if (ART.friends) add(sp, h('img', 't-end-st', null, { src: ART.friends, alt: '' }));
      add(box, txt, sp);
    } else if (st.kind === 'end') {
      box.classList.add('t-end');
      if (ART.friends) add(box, h('img', 't-end-st', null, { src: ART.friends, alt: '' }));
      add(box, h('p', 't-eyebrow', L.who), h('h1', 't-h1', 'Well done, class!'), h('p', 't-sub', 'That is the end of ' + L.title + '.'));
      var row = h('div', 't-row'); var gb = sayBtn('Goodbye, class. See you next time!'); add(row, gb);
      add(box, row);
      var links = h('div', 't-row');
      if (L.next) add(links, h('a', 't-btn t-go t-big', 'Next period ›', { href: L.next }));
      add(links, h('a', 't-btn t-ghost t-big', 'Back to the unit', { href: L.back })); add(box, links);
    } else {
      var s = st.s, meta = h('div', 't-meta'), body = h('div', 't-body'), col = h('div', 't-col');
      add(meta, add(h('span', 't-num'), h('b', null, String(st.n + 1)), document.createTextNode(' of ' + total)), h('span', 't-stage', st.stage));
      var mb = h('button', 't-btn t-min', s.min + ' min · start timer', { type: 'button' }); mb.onclick = function () { left = base; startTimer(); }; add(meta, mb); add(box, meta);
      if (s.say.length) {
        /* a conversation: the teacher speaks from the left, the class (or a named student) answers from the right */
        add(col, h('h2', 't-h2', 'Class talk')); var chat = h('div', 't-chat'), AV = L.av || {}, NAMES = { t: 'Teacher', c: 'Class' };
        /* when two or more named students talk to each other, every second one sits on the left so the sides alternate */
        var kids = []; (s.who || []).forEach(function (w) { if (w !== 't' && w !== 'c' && kids.indexOf(w) < 0) kids.push(w); });
        s.say.forEach(function (q, i) {
          var w = (s.who || [])[i] || (i % 2 ? 'c' : 't'), nm = NAMES[w] || (w.charAt(0).toUpperCase() + w.slice(1)), turn = h('div', 't-turn ' + (w === 't' ? 'who-t' : w === 'c' ? 'who-c' : kids.indexOf(w) % 2 ? 'who-s2' : 'who-s')), who = h('div', 't-who');
          /* another possible answer from the same speaker: a small 'or' between the two bubbles */
          if ((s.alt || [])[i]) add(chat, h('div', 't-or ' + (w === 't' ? 'who-t' : 'who-c'), 'or'));
          if (AV[w] || AV.c) add(who, h('img', null, null, { src: AV[w] || AV.c, alt: '' }));
          add(who, h('span', null, nm)); add(chat, add(turn, who, sayBtn(q, 't-bub')));
        });
        add(col, chat, h('p', 't-hint', 'Tap a speech bubble to hear it.'));
      }
      else add(col, h('h2', 't-h2', 'Activity time'), h('p', 't-quiet', 'Run the activity with the class. Use the tools below, or open Teacher notes for the steps.'));
      /* picture for the step: a word card of the lesson (a new one each step), or one of the site drawings */
      var wp = L.words.filter(function (w) { return w.img; }), side = h('div', 't-side');
      if (wp.length) { var w = wp[st.n % wp.length], wb = h('button', 't-pic', null, { type: 'button', 'aria-label': 'Hear the word ' + w.w }); add(wb, h('img', null, null, { src: w.img, alt: '' }), h('span', null, w.w)); wb.onclick = function () { speak(w.say || w.w); }; add(side, wb); }
      else { var key = s.tools.indexOf('read') >= 0 ? 'book' : s.tools.indexOf('sheet') >= 0 || s.tools.indexOf('quiz') >= 0 ? 'pencil' : s.tools.indexOf('words') >= 0 ? 'abc' : 'talk'; if (ART[key]) add(side, add(h('div', 't-pic t-deco'), h('img', null, null, { src: ART[key], alt: '' }))); }
      add(body, col, side.firstChild ? side : null); add(box, body);
      /* what comes after this step when you press Next, and the earlier pages this step uses again */
      var nx = after[st.n], again = s.tools.filter(function (t) { return okTool(t) && nx.indexOf(t) < 0; });
      if (nx.length || again.length) {
        var tl = h('div', 't-tools');
        if (nx.length) { add(tl, h('span', 't-tools-h', 'Next in this step')); nx.forEach(function (t) { tl.appendChild(toolBtn(t)); }); }
        if (again.length) { add(tl, h('span', 't-tools-h', 'Use again')); again.forEach(function (t) { tl.appendChild(toolBtn(t)); }); }
        add(box, tl);
      }
      if (notes) add(box, add(h('aside', 't-note', null, { lang: 'th' }), h('b', null, s.note[0]), h('p', null, s.note[1])));
    }
    return box;
  }

  /* word cards that flip: front = picture, back = picture + how to read it + the word */
  var zoom = -1, flipped = {};
  function flipCard(w, i, big) {
    var c = h('button', 't-flip' + (big ? ' big' : '') + (w.img ? '' : ' txt') + (flipped[i] ? ' on' : ''), null, { type: 'button', 'aria-label': 'Word card ' + (i + 1) + '. Tap to flip.' });
    c.style.setProperty('--n', i % 5);
    var inn = h('span', 't-flip-in'), f = h('span', 't-face t-front'), b = h('span', 't-face t-bk');
    /* longest word (and longest part of the Thai reading) sets the text size, so a word is never cut in the middle */
    c.style.setProperty('--len', Math.max(4, Math.max.apply(null, String(w.w).split(/\s+/).map(function (x) { return x.length; }))));
    if (w.r) c.style.setProperty('--rlen', Math.min(13, Math.max(6, Math.max.apply(null, String(w.r).split(/\s+/).map(function (x) { return x.replace(/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/g, '').length; })))));
    if (w.img) add(f, h('img', null, null, { src: w.img, alt: '', loading: big ? 'eager' : 'lazy' })); else add(f, h('span', 't-fw', w.w));
    add(f, h('span', 't-ftap', 'Flip'));
    if (w.img) add(b, h('img', null, null, { src: w.img, alt: '', loading: 'lazy' }));
    if (w.r) add(b, h('span', 't-fr', w.r, { lang: 'th' }));
    add(b, h('span', 't-fw', w.w));
    c.onclick = function () { flipped[i] = !flipped[i]; c.classList.toggle('on', flipped[i]); if (flipped[i]) speak(w.say || w.w); };
    return add(c, add(inn, f, b));
  }
  function vWords() {
    var box = h('section', 't-view'), head = add(h('div', 't-vhead'), h('h2', 't-h2', 'Word cards'));
    var all = L.words.every(function (_, i) { return flipped[i]; });
    var fb = h('button', 't-btn t-ghost', all ? 'Show the pictures' : 'Flip all', { type: 'button' }); fb.onclick = function () { L.words.forEach(function (_, i) { flipped[i] = !all; }); render(); };
    var bb = h('button', 't-btn t-go t-bigcards', 'Big cards', { type: 'button' }); bb.onclick = function () { zoom = 0; drawZoom(); };
    add(head, fb, bb);
    /* v17: picture cards first in their own grid, then the words that have no picture as smaller cards under 'More words' */
    var grid = h('div', 't-words'), more = h('div', 't-words t-wtxt'), np = 0, nt = 0;
    L.words.forEach(function (w, i) { if (w.img) { grid.appendChild(flipCard(w, i)); np++; } else { more.appendChild(flipCard(w, i)); nt++; } });
    return add(box, head, np ? grid : null, nt && np ? h('h3', 't-h3', 'More words') : null, nt ? more : null, h('p', 't-hint', 'Tap a card to flip it and hear the word. Big cards shows one card at a time.'));
  }
  var zoomEl = null;
  function closeZoom() { zoom = -1; drawZoom(); if (view === 'words') render(); }
  function drawZoom() {
    if (zoomEl) { zoomEl.remove(); zoomEl = null; }
    if (zoom < 0) return;
    var w = L.words[zoom]; zoomEl = h('div', 't-zoom', null, { role: 'dialog', 'aria-label': 'Word card' });
    var card = h('div', 't-zoom-card'), fc = flipCard(w, zoom, true);
    var row = h('div', 't-row'), p = h('button', 't-btn t-ghost', '‹', { type: 'button', 'aria-label': 'Previous word' }), n = h('button', 't-btn t-ghost', '›', { type: 'button', 'aria-label': 'Next word' }), sy = h('button', 't-btn t-go', 'Say it', { type: 'button' }), cl = h('button', 't-btn t-ghost', 'Close', { type: 'button' });
    p.onclick = function () { zoom = (zoom + L.words.length - 1) % L.words.length; drawZoom(); }; n.onclick = function () { zoom = (zoom + 1) % L.words.length; drawZoom(); };
    sy.onclick = function () { speak(w.say || w.w); }; cl.onclick = closeZoom;
    add(row, p, sy, n, cl); add(card, h('p', 't-count', (zoom + 1) + ' of ' + L.words.length), fc, row); add(zoomEl, card); zoomEl.onclick = function (e) { if (e.target === zoomEl) closeZoom(); };
    app.appendChild(zoomEl);
  }

  function vSents() { var box = h('section', 't-view'), list = h('div', 't-says t-sents'); L.sents.forEach(function (s) { list.appendChild(sayBtn(s)); }); return add(box, add(h('div', 't-vhead'), h('h2', 't-h2', 'Key sentences')), list, h('p', 't-hint', 'Tap a sentence to hear it. The class says it after you.')); }

  var readI = 0, reading = false;
  function vRead() {
    var box = h('section', 't-view'), head = add(h('div', 't-vhead'), h('h2', 't-h2', 'Reading')), r = L.read[readI] || L.read[0];
    if (L.read.length > 1) { var pick = h('div', 't-row'); L.read.forEach(function (x, i) { var b = h('button', 't-btn ' + (i === readI ? 't-go' : 't-ghost'), x.title + (L.read.filter(function (y) { return y.title === x.title; }).length > 1 ? ' ' + (i + 1) : ''), { type: 'button' }); b.onclick = function () { readI = i; show('read'); }; pick.appendChild(b); }); add(head, pick); }
    var page = h('div', 't-page'), lines = r.lines.map(function (t) { var b = sayBtn(t, 't-line'); page.appendChild(b); return b; });
    var all = h('button', 't-btn t-go', 'Read to the class', { type: 'button' });
    all.onclick = function () {
      if (reading) { reading = false; if (synth) synth.cancel(); all.textContent = 'Read to the class'; lines.forEach(function (b) { b.classList.remove('speaking'); }); return; }
      reading = true; all.textContent = 'Stop'; var i = 0;
      (function nx() { lines.forEach(function (b) { b.classList.remove('speaking'); }); if (!reading || i >= lines.length || !page.isConnected) { reading = false; all.textContent = 'Read to the class'; return; } var b = lines[i++]; b.classList.add('speaking'); b.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); speak(b.textContent, nx); })();
    };
    reading = false; return add(box, head, page, add(h('div', 't-row'), all));
  }

  var qi = 0, score = 0, qdone = false;
  function vQuiz() {
    var box = h('section', 't-view t-quiz'), n = L.quiz.length;
    if (qi >= n) { var ag = h('button', 't-btn t-go t-big', 'Play again', { type: 'button' }); ag.onclick = function () { qi = 0; score = 0; render(); }; return add(box, h('h2', 't-h1', 'Great work!'), h('p', 't-sub', 'First-try score: ' + score + ' out of ' + n), add(h('div', 't-row'), ag)); }
    var q = L.quiz[qi], opts = q.opts.slice(), first = true; if (!(opts.length === 2 && opts[0] === 'True')) opts.sort(function () { return Math.random() - 0.5; });
    var qt = h('p', 't-q', q.q), row = h('div', 't-opts n' + opts.length), nx = h('button', 't-btn t-go t-big', qi + 1 < n ? 'Next question ›' : 'See the score ›', { type: 'button' }); nx.hidden = true; nx.onclick = function () { qi++; render(); };
    opts.forEach(function (o, i) {
      var b = h('button', 't-opt c' + (i % 4), o, { type: 'button' });
      b.onclick = function () {
        if (qdone) return;
        if (o === q.a) { qdone = true; b.classList.add('ok'); if (first) score++; var full = (q.q.match(/___/g) || []).length === 1 ? q.q.replace('___', q.a) : q.a; if (full !== q.a) { qt.textContent = ''; var parts = q.q.split('___'); add(qt, document.createTextNode(parts[0]), h('mark', null, q.a), document.createTextNode(parts[1])); } speak(opts[0] === 'True' && opts.length === 2 ? q.a : full); nx.hidden = false; nx.focus(); }
        else { first = false; b.classList.add('no'); b.disabled = true; }
      };
      row.appendChild(b);
    });
    qdone = false;
    var hear = h('button', 't-btn t-ghost', 'Hear it', { type: 'button' }); hear.onclick = function () { speak(q.q); };
    return add(box, add(h('div', 't-vhead'), h('h2', 't-h2', 'Practice'), h('span', 't-count', 'Question ' + (qi + 1) + ' of ' + n), hear), qt, row, add(h('div', 't-row'), nx));
  }

  function vGame() {
    var box = h('section', 't-view'), grid = h('div', 't-games'), one = /^game:(\d+)$/.exec(steps[cur].tool || ''), list = one ? [L.games[+one[1]]] : L.games;
    if (list.length === 1) grid.classList.add('one');
    list.forEach(function (g) { var c = h('button', 't-game-card', null, { type: 'button' }); var im = h('img', null, null, { src: g.cover, alt: '', loading: 'lazy' }); im.onerror = function () { im.remove(); }; add(c, im, h('b', null, g.name), h('span', 't-btn t-go', 'Play')); c.onclick = function () { openGame(g); }; grid.appendChild(c); });
    return add(box, add(h('div', 't-vhead'), h('h2', 't-h2', list.length > 1 ? 'Class games' : 'Class game')), grid, h('p', 't-hint', 'The game opens on top of the lesson. Close it to come back to your step.'));
  }
  var gameEl = null;
  function openGame(g) {
    if (synth) synth.cancel(); closeGame();
    gameEl = h('div', 't-gamebox', null, { role: 'dialog', 'aria-label': g.name });
    var bar = h('div', 't-gamebar'), cl = h('button', 't-btn t-go', '‹ Back to the lesson', { type: 'button' }); cl.onclick = closeGame;
    add(bar, cl, h('b', null, g.name), h('a', 't-btn t-ghost', 'Open in a new tab', { href: g.url, target: '_blank', rel: 'noopener' }));
    add(gameEl, bar, h('iframe', null, null, { src: g.url, title: g.name, allow: 'fullscreen; autoplay', allowfullscreen: '' })); app.appendChild(gameEl); cl.focus();
  }
  function closeGame() { if (gameEl) { gameEl.remove(); gameEl = null; } }

  function vSheet() {
    var s = L.sheet, box = h('section', 't-view t-sheet'), txt = add(h('div', 't-sheet-txt'), h('h2', 't-h2', 'Worksheet ' + s.id), h('p', 't-sub', s.title), h('p', 't-quiet', 'Open the A4 worksheet to show it on the screen or to print it.'), h('a', 't-btn t-go t-big', 'Open the worksheet PDF', { href: s.url, target: '_blank', rel: 'noopener' }));
    return add(box, s.thumb ? add(h('a', 't-sheet-pic', null, { href: s.url, target: '_blank', rel: 'noopener', 'aria-label': 'Open worksheet ' + s.id }), h('img', null, null, { src: s.thumb, alt: '' })) : null, txt);
  }

  var VIEWS = { steps: vSteps, words: vWords, sents: vSents, read: vRead, quiz: vQuiz, game: vGame, sheet: vSheet };
  function render() {
    var pg = steps[cur], el = VIEWS[view](); if (pg.kind === 'tool') { el.classList.add('t-toolpage'); el.insertBefore(toolHead(pg), el.firstChild); }
    main.textContent = ''; main.appendChild(el); main.scrollTop = 0;
    Object.keys(tabB).forEach(function (k) { tabB[k].classList.toggle('on', k === view); if (k === view) tabB[k].setAttribute('aria-current', 'true'); else tabB[k].removeAttribute('aria-current'); });
    prevB.disabled = cur === 0; nextB.hidden = cur === steps.length - 1;
    var nxp = steps[cur + 1]; nextB.textContent = '';
    if (cur === 0) nextB.textContent = 'Start ›';
    else if (ret >= 0) add(nextB, h('span', 't-nx', 'Back to step ' + (steps[ret].n + 1) + ' ›'), h('span', 't-ns', 'Back ›'));
    else if (nxp && nxp.kind === 'tool') add(nextB, h('span', 't-nx', 'Next: ' + label(nxp.tool).replace(/^Game: /, 'Game, ') + ' ›'), h('span', 't-ns', 'Next ›'));
    else nextB.textContent = 'Next ›';
    var dn = dotOf(pg); [].forEach.call(dots.children, function (d, i) { d.className = i === dn ? 'on' : i < dn ? 'past' : ''; });
    app.dataset.tone = view !== 'steps' ? view : steps[cur].tone || (cur ? 'end' : 'start');
    notesB.setAttribute('aria-pressed', String(notes)); notesB.classList.toggle('on', notes);
    timerB.hidden = !(pg.kind === 'step' || pg.kind === 'tool') && !tick;
  }
  function fwd() { if (ret >= 0) go(ret); else go(cur + 1); }
  prevB.onclick = function () { go(cur - 1); }; nextB.onclick = fwd;
  notesB.onclick = function () { notes = !notes; pref('notes', notes ? '1' : '0'); render(); };
  fsB.onclick = function () { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(function () { }); };
  document.addEventListener('fullscreenchange', function () { fsB.textContent = document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen'; });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (gameEl) closeGame(); else if (zoom >= 0) closeZoom(); return; }
    if (gameEl || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (zoom >= 0) { if (e.key === 'ArrowRight') { zoom = (zoom + 1) % L.words.length; drawZoom(); } if (e.key === 'ArrowLeft') { zoom = (zoom + L.words.length - 1) % L.words.length; drawZoom(); } return; }
    if (e.key === 'ArrowRight' || e.key === 'PageDown') fwd(); if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(cur - 1);
  });
  window.KSTEACH = { state: function () { return { view: view, step: cur, steps: steps.length, kind: steps[cur].kind, n: steps[cur].n, plan: total, stepAt: stepAt, seq: steps.map(function (p) { return p.kind === 'tool' ? p.tool : p.kind; }), tools: TOOLS.map(function (t) { return t[0]; }) }; }, go: go, show: show };
  go(cur);
})();
