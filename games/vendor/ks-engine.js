/* KruSiri unit game engine (Phaser 3, needs ks-phaser.js)
   One engine, many games: build_units.py writes a page per media app named in the lesson plans and passes the words
   and sentences of the periods that use it (window.KS_DATA). Modes appear only when the data supports them.
     Flashcards       teacher mode: picture or word, Show the word, Say it, students repeat
     Word Pop         a picture (or a word with missing letters) and four floating words: tap the right one. 3 lives.
     Spell It         tap the letters in order to spell the word
     Sentence Builder tap the words in order to build the sentence from the lesson
   Every on-screen word is English. */
(function () {
  'use strict';
  var D = window.KS_DATA, WORDS = D.words || [], SENTS = D.sentences || [], C = KS.C, S = KS.STY;
  /* palette of the KruSiri site (cream, navy, blue, sun, coral, teal) */
  C.ink = '#1b2659'; C.muted = '#48548a'; C.violet = '#2f6fe4'; C.pink = '#e2415f'; C.good = '#0b8f81';
  S.main = { fill: 0x2f6fe4, text: '#ffffff', glow: 0x8fb6ff };
  S.pink = { fill: 0xff6a5c, text: '#ffffff', glow: 0xffb3a8 };
  S.sun = { fill: 0xffc83d, text: '#1b2659', glow: 0xffe59a };
  S.teal = { fill: 0x12a594, text: '#ffffff', glow: 0x8fe3d6 };
  S.vio = { fill: 0x7758ee, text: '#ffffff', glow: 0xc0b0ff };
  S.soft = { fill: 0xffffff, text: C.ink, line: 0xd6e0ff };
  S.pillV = { fill: 0xdfeaff, text: '#1e4fc0', flat: true };
  S.slot = { fill: 0xf1f5ff, text: C.ink, line: 0xb9c8f5, flat: true };
  S.done = { fill: 0x12a594, text: '#ffffff', flat: true };
  var POP = ['main', 'pink', 'teal', 'vio'];

  var R = Phaser.Math.Between;
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = R(0, i), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function fit(img, w, h) { img.setScale(Math.min(w / img.width, h / img.height)); return img.scale; }
  function best(mode, v) {
    var k = 'ks_best_' + D.id + '_' + mode, b = 0;
    try { b = +localStorage.getItem(k) || 0; if (v != null && v > b) { localStorage.setItem(k, v); b = v; } } catch (e) { }
    return b;
  }
  function gap(w) {   // "music" › "m _ s _ c": hide about half of the letters, never the first
    var n = 0;
    return w.split('').map(function (ch, i) { if (!/[A-Za-z]/.test(ch)) return ch; n++; return (i > 0 && n % 2 === 0) ? '_' : ch; }).join(' ');
  }
  var MODES = [];
  if (WORDS.length >= 3) MODES.push({ id: 'fc', scene: 'Cards', label: 'Flashcards', sub: 'Learn the words', style: 'main' });
  if (WORDS.length >= 4) MODES.push({ id: 'pop', scene: 'Pop', label: 'Word Pop', sub: 'Tap the right word', style: 'pink' });
  var SPELL = WORDS.filter(function (w) { return /^[A-Za-z]{3,10}$/.test(w.w); });
  if (SPELL.length >= 3) MODES.push({ id: 'spell', scene: 'Spell', label: 'Spell It', sub: 'Put the letters in order', style: 'teal' });
  if (SENTS.length >= 2) MODES.push({ id: 'build', scene: 'Build', label: 'Sentence Builder', sub: 'Put the words in order', style: 'vio' });

  function bar(s, title) { KS.topBar(s, { left: { w: 150, label: '‹ Menu', id: 'menu', onTap: function () { if (window.speechSynthesis) speechSynthesis.cancel(); s.scene.start('Title'); } }, title: title }); }
  function hud(s, id, x, label) { return KS.button(s, x, 50, 150, 50, label, { static: true, style: 'pillV', size: 22, font: 'body', id: id }); }

  /* results box (a modal: QA lists only what is on top of it) */
  function results(s, mode, title, score, line) {
    var b = best(mode, score), c = s.add.container(0, 0).setDepth(300);
    KS.reg(s, 'modal', 'results', c);
    var sh = s.add.rectangle(KS.W / 2, KS.H / 2, KS.W, KS.H, 0x17204f, 0.55).setInteractive(); c.add(sh);
    var p = KS.panel(s, 340, 150, 600, 420, { radius: 40, alpha: 1, id: 'res-card' }); c.add(p);
    c.add(KS.text(s, 640, 220, title, { size: 52, color: C.violet, id: 'res-title' }));
    c.add(KS.text(s, 640, 300, 'Score ' + score, { size: 64, color: C.ink, id: 'res-score' }));
    c.add(KS.text(s, 640, 368, line + '   Best ' + b, { size: 26, font: 'body', color: C.muted, id: 'res-line' }));
    c.add(KS.button(s, 500, 480, 250, 86, 'Play again', { style: 'main', size: 32, id: 'again', onTap: function () { s.scene.restart(); } }));
    c.add(KS.button(s, 780, 480, 250, 86, 'Menu', { style: 'soft', size: 32, id: 'res-menu', onTap: function () { s.scene.start('Title'); } }));
    c.setAlpha(0); s.tweens.add({ targets: c, alpha: 1, duration: 260 });
    KS.sfx('win'); KS.burst(s, 640, 200); s.time.delayedCall(260, function () { KS.burst(s, 400, 260); KS.burst(s, 880, 260); });
  }

  /* ---------------- Boot ---------------- */
  class Boot extends Phaser.Scene {
    constructor() { super('Boot'); }
    preload() {
      var t = this.add.text(KS.W / 2, KS.H / 2, 'Loading...', { fontFamily: KS.HF, fontSize: '40px', fontStyle: '600', color: C.violet, resolution: 2 }).setOrigin(0.5);
      this.load.on('progress', function (p) { t.setText('Loading... ' + Math.round(p * 100) + '%'); });
      this.load.image('bg', D.ui + 'bg.webp'); this.load.image('logo', D.ui + 'logo.webp');
      WORDS.forEach(function (w) { if (w.img) this.load.image(w.key, w.img); }, this);
    }
    create() { KS.textures(this); this.scene.start('Title'); }
  }

  /* ---------------- Title ---------------- */
  class Title extends Phaser.Scene {
    constructor() { super('Title'); }
    create() {
      var s = this, n = MODES.length, pics = WORDS.filter(function (w) { return w.img; });
      KS.bg(s);
      KS.topBar(s, { left: KS.canGoBack() ? { w: 160, label: '‹ ' + D.unitLabel, id: 'back-unit', onTap: function () { location.href = D.back; } } : null });
      [[120, 250], [1160, 250], [120, 500], [1160, 500]].forEach(function (p, i) {   // floating pictures from the lesson
        if (!pics[i]) return;
        var im = s.add.image(p[0], p[1], pics[i].key); fit(im, 150, 150); KS.pop(s, im, im.scale, 500 + i * 120);
        s.tweens.add({ targets: im, y: p[1] - 14, angle: i % 2 ? 4 : -4, duration: 1600 + i * 200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: 600 });
      });
      KS.panel(s, 220, 100, 840, 590, { radius: 40, alpha: 0.92, id: 'title-card' });
      var logo = s.add.image(640, 180, 'logo'); fit(logo, 120, 120); KS.pop(s, logo, logo.scale, 500);
      s.tweens.add({ targets: logo, angle: { from: -5, to: 5 }, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      var tt = KS.text(s, 640, 286, D.title, { size: 68, color: C.violet, stroke: '#ffffff', strokeW: 10, id: 'game-title' });
      if (tt.width > 760) tt.setScale(760 / tt.width);
      var st = KS.text(s, 640, 348, D.subtitle, { size: 24, font: 'body', color: C.muted, id: 'game-sub' });
      if (st.width > 760) st.setScale(760 / st.width);
      var cols = n > 2 ? 2 : n, bw = 370, bh = n > 2 ? 108 : 124, gx = 24, gy = 20, y0 = n > 2 ? 458 : 510;
      MODES.forEach(function (m, i) {
        var col = i % cols, row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols);
        var x = 640 + (col - (inRow - 1) / 2) * (bw + gx);
        KS.button(s, x, y0 + row * (bh + gy), bw, bh, m.label, { style: m.style, size: 34, sub: m.sub, subSize: 21, id: 'mode-' + m.id, onTap: function () { s.scene.start(m.scene); } });
      });
      KS.state = function () { return { scene: 'Title', modes: MODES.map(function (m) { return m.id; }) }; };
      s.ksReady = true;
    }
  }

  /* ---------------- Flashcards ---------------- */
  class Cards extends Phaser.Scene {
    constructor() { super('Cards'); }
    create() {
      var s = this; s.i = 0; s.open = false;
      KS.bg(s); bar(s, 'Flashcards');
      KS.panel(s, 190, 94, 900, 456, { radius: 40, alpha: 0.94, id: 'card' });
      s.count = KS.button(s, 280, 140, 130, 50, '', { static: true, style: 'pillV', size: 24, font: 'body', id: 'count' });
      s.pic = s.add.image(640, 270, 'logo');
      s.word = KS.text(s, 640, 470, '', { size: 64, color: C.ink, id: 'word' });
      s.prev = KS.button(s, 250, 624, 200, 92, 'Back', { style: 'soft', size: 32, id: 'prev', onTap: function () { s.go(-1); } });
      s.show = KS.button(s, 510, 624, 280, 92, 'Show the word', { style: 'sun', size: 30, id: 'show', onTap: function () { s.reveal(); } });
      s.say = KS.button(s, 790, 624, 240, 92, 'Say it', { style: 'main', size: 32, id: 'say', onTap: function () { s.reveal(); KS.speak(WORDS[s.i].say); s.tweens.add({ targets: s.pic.visible ? s.pic : s.word, angle: { from: -3, to: 0 }, duration: 260 }); } });
      s.next = KS.button(s, 1040, 624, 200, 92, 'Next', { style: 'pink', size: 32, id: 'next', onTap: function () { s.go(1); } });
      s.draw();
      KS.state = function () { return { scene: 'Cards', i: s.i, n: WORDS.length, word: WORDS[s.i].w, open: s.open }; };
      s.ksReady = true;
    }
    go(d) { this.i = (this.i + d + WORDS.length) % WORDS.length; this.open = false; KS.sfx('swish'); this.draw(); }
    reveal() { if (this.open) return; this.open = true; this.draw(true); }
    draw(keep) {
      var s = this, w = WORDS[s.i];
      s.count.setLabel((s.i + 1) + ' / ' + WORDS.length);
      if (w.img) {
        s.pic.setTexture(w.key).setVisible(true); var sc = fit(s.pic, 520, 300); if (!keep) KS.pop(s, s.pic, sc, 320);
        s.word.setY(470).setFontSize(64).setText(s.open ? w.w : '?');
      } else {   // no picture for this word: the card shows the word with missing letters first
        s.pic.setVisible(false); s.word.setY(320).setFontSize(s.open ? 110 : 96).setText(s.open ? w.w : gap(w.w));
      }
      s.tweens.killTweensOf(s.word); s.word.setAlpha(1).setScale(1); if (s.word.width > 800) s.word.setScale(800 / s.word.width);
      if (s.open) KS.pop(s, s.word, s.word.scale, 260);
      s.show.setEnabled(!s.open);
    }
  }

  /* ---------------- Word Pop ---------------- */
  class Pop extends Phaser.Scene {
    constructor() { super('Pop'); }
    create() {
      var s = this;
      s.order = shuffle(WORDS).slice(0, Math.min(10, WORDS.length)); s.r = 0; s.score = 0; s.lives = 3; s.streak = 0; s.lock = false; s.opts = [];
      KS.bg(s); bar(s, 'Word Pop');
      s.hScore = hud(s, 'score', 330, 'Score 0'); s.hLives = hud(s, 'lives', 950, 'Lives 3');
      KS.panel(s, 40, 100, 420, 590, { radius: 36, alpha: 0.94, id: 'prompt' });
      s.round = KS.text(s, 250, 142, '', { size: 24, font: 'body', color: C.muted, id: 'round' });
      s.pic = s.add.image(250, 330, 'logo');
      s.clue = KS.text(s, 250, 330, '', { size: 54, color: C.ink, id: 'clue', wrap: 380 });
      s.ask = KS.text(s, 250, 520, 'Which word is it?', { size: 26, font: 'body', color: C.muted, id: 'ask' });
      s.hear = KS.button(s, 250, 612, 240, 84, 'Hear it', { style: 'sun', size: 30, id: 'hear', onTap: function () { KS.speak(s.t.say); } });
      s.deal();
      KS.state = function () { return { scene: 'Pop', round: s.r + 1, of: s.order.length, answer: s.t.w, score: s.score, lives: s.lives, over: !!s.over }; };
      s.ksReady = true;
    }
    deal() {
      var s = this, t = s.t = s.order[s.r];
      s.opts.forEach(function (b) { b.destroy(); }); s.opts = []; s.lock = false;
      s.round.setText('Round ' + (s.r + 1) + ' of ' + s.order.length);
      if (t.img) { s.pic.setTexture(t.key).setVisible(true); KS.pop(s, s.pic, fit(s.pic, 340, 300), 320); s.clue.setVisible(false); }
      else { s.pic.setVisible(false); s.clue.setVisible(true).setText(gap(t.w)).setScale(1); if (s.clue.width > 380) s.clue.setScale(380 / s.clue.width); }
      var others = shuffle(WORDS.filter(function (w) { return w.w.toLowerCase() !== t.w.toLowerCase(); })).slice(0, 3);
      var spots = shuffle([[680, 220], [1050, 250], [680, 450], [1050, 480]]);
      shuffle([t].concat(others)).forEach(function (w, i) {
        var p = spots[i], x = p[0] + R(-14, 14), y = p[1] + R(-16, 16);
        var b = KS.button(s, x, y + 500, 300, 110, w.w, { style: POP[i % 4], size: 34, radius: 55, id: 'opt-' + i, fast: true, onTap: function () { s.pick(b, w); } });
        if (b.ksLabel.width > 264) b.ksLabel.setScale(264 / b.ksLabel.width);
        b.ksWord = w.w; s.opts.push(b);
        s.tweens.add({ targets: b, y: y, duration: 520 + i * 90, ease: 'Back.easeOut', onComplete: function () {
          if (b.scene) b.ksFloat = s.tweens.add({ targets: b, y: y - 16, duration: 1300 + i * 170, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        } });
      });
      KS.sfx('swish'); s.time.delayedCall(350, function () { KS.speak(t.say); });
    }
    pick(b, w) {
      var s = this; if (s.lock || s.over) return;
      if (w === s.t) {
        s.lock = true; s.streak++; s.score += 10 + Math.min(10, (s.streak - 1) * 2); s.hScore.setLabel('Score ' + s.score); KS.bump(s, s.hScore);
        KS.sfx('ok'); KS.burst(s, b.x, b.y); b.setStyle('good');
        s.opts.forEach(function (o) { if (o !== b) s.tweens.add({ targets: o, alpha: 0, scale: 0.6, duration: 220 }); });
        s.time.delayedCall(900, function () { s.r++; if (s.r >= s.order.length) s.end('Well done!'); else s.deal(); });
      } else {
        s.streak = 0; s.lives--; s.hLives.setLabel('Lives ' + s.lives); KS.sfx('no'); b.setStyle('off'); b.setEnabled(false);
        if (b.ksFloat) b.ksFloat.stop(); b.ksX = b.x; KS.shake(s, b);
        if (s.lives <= 0) { s.lock = true; s.time.delayedCall(700, function () { s.end('Game over'); }); }
      }
    }
    end(title) { this.over = true; results(this, 'pop', title, this.score, 'Rounds ' + Math.min(this.r, this.order.length) + ' of ' + this.order.length); }
  }

  /* ---------------- tap the tiles in order: Spell It (letters) and Sentence Builder (words) ---------------- */
  function orderScene(key, cfg) {
    return class extends Phaser.Scene {
      constructor() { super(key); }
      create() {
        var s = this;
        s.items = shuffle(cfg.items()).slice(0, cfg.rounds); s.r = 0; s.score = 0; s.slots = []; s.tiles = [];
        KS.bg(s); bar(s, cfg.title);
        s.hScore = hud(s, 'score', 330, 'Score 0'); s.hRound = hud(s, 'round', 950, '');
        KS.panel(s, 60, 100, 1160, 590, { radius: 40, alpha: 0.94, id: 'board' });
        s.pic = s.add.image(640, 205, 'logo');
        s.tip = KS.text(s, 640, 190, cfg.tip, { size: 32, font: 'body', color: C.muted, id: 'tip' });
        s.hear = KS.button(s, 1080, 160, 190, 70, 'Hear it', { style: 'sun', size: 26, id: 'hear', onTap: function () { KS.speak(s.say); } });
        s.deal();
        KS.state = function () { return { scene: key, round: s.r + 1, of: s.items.length, next: s.parts[s.k], score: s.score, over: !!s.over }; };
        s.ksReady = true;
      }
      row(parts, y, h, style, stat, idp) {   // one centred row (wraps to more rows when the tiles do not fit)
        var s = this, size = cfg.letters ? 44 : 30, gapX = 12, out = [], rows = [[]], x = 0, maxW = 1080;
        var ws = parts.map(function (p) { return cfg.letters ? 84 : Math.max(90, Math.round(p.length * 19 + 44)); });
        parts.forEach(function (p, i) { if (x + ws[i] > maxW && rows[rows.length - 1].length) { rows.push([]); x = 0; } rows[rows.length - 1].push(i); x += ws[i] + gapX; });
        rows.forEach(function (rw, ri) {
          var tot = rw.reduce(function (a, i) { return a + ws[i] + gapX; }, -gapX), cx = 640 - tot / 2;
          rw.forEach(function (i) {
            var b = KS.button(s, cx + ws[i] / 2, y + ri * (h + 12), ws[i], h, stat ? '' : parts[i], { style: style, size: size, radius: 18, static: stat, id: idp + i, fast: true, onTap: function () { s.tap(b); } });
            b.ksPart = parts[i]; cx += ws[i] + gapX; out.push(b);
          });
        });
        out.rows = rows.length; return out;
      }
      deal() {
        var s = this, it = s.items[s.r];
        s.slots.concat(s.tiles).forEach(function (b) { b.destroy(); });
        s.parts = cfg.split(it); s.k = 0; s.miss = 0; s.say = cfg.say(it);
        s.hRound.setLabel((s.r + 1) + ' / ' + s.items.length);
        var img = cfg.img(it), h = cfg.letters ? 84 : 70;
        if (img) { s.pic.setTexture(img).setVisible(true); KS.pop(s, s.pic, fit(s.pic, 300, 170), 300); s.tip.setVisible(false); } else { s.pic.setVisible(false); s.tip.setVisible(true); }
        s.slots = s.row(s.parts, img ? 350 : 300, h, 'slot', true, 'slot-');
        var y2 = (img ? 350 : 300) + s.slots.rows * (h + 12) + 40;
        var sh = shuffle(s.parts); if (sh.join('|') === s.parts.join('|') && sh.length > 1) sh.push(sh.shift());
        s.tiles = s.row(sh, y2, h, 'soft', false, 'tile-');
        s.tiles.forEach(function (b, i) { KS.pop(s, b, 1, 260 + i * 40); });
        KS.sfx('swish'); if (cfg.letters || !img) s.time.delayedCall(350, function () { KS.speak(s.say); });
      }
      tap(b) {
        var s = this; if (s.over || s.busy || !b.ksEnabled) return;
        if (b.ksPart !== s.parts[s.k]) { s.miss++; KS.sfx('no'); b.ksX = b.x; KS.shake(s, b); return; }
        var slot = s.slots[s.k]; slot.setLabel(b.ksPart); slot.setStyle('done'); KS.bump(s, slot);
        b.setEnabled(false); b.setVisible(false); KS.sfx('pop'); s.k++;
        if (s.k < s.parts.length) return;
        s.busy = true; s.score += Math.max(2, 10 - s.miss * 2); s.hScore.setLabel('Score ' + s.score); KS.bump(s, s.hScore);
        KS.sfx('ok'); KS.burst(s, 640, 320); KS.speak(s.say);
        s.time.delayedCall(cfg.letters ? 1300 : 2200, function () { s.busy = false; s.r++; if (s.r >= s.items.length) { s.over = true; results(s, key.toLowerCase(), 'Well done!', s.score, s.items.length + ' ' + cfg.unit); } else s.deal(); });
      }
    };
  }
  var Spell = orderScene('Spell', {
    title: 'Spell It', tip: 'Listen and spell the word', rounds: 8, letters: true, unit: 'words',
    items: function () { return SPELL; }, split: function (w) { return w.w.split(''); }, say: function (w) { return w.say; }, img: function (w) { return w.img ? w.key : null; }
  });
  var Build = orderScene('Build', {
    title: 'Sentence Builder', tip: 'Tap the words in the right order', rounds: 6, letters: false, unit: 'sentences',
    items: function () { return SENTS; }, split: function (t) { return t.split(' '); }, say: function (t) { return t; }, img: function () { return null; }
  });

  KS.start([Boot, Title, Cards, Pop, Spell, Build]);
})();
