/* KruSiri activity engine (Phaser 3, needs ks-phaser.js) · custom games that follow the ideas in the lesson plans
   A game page = a list of activities (window.KS_DATA.acts), written by hand per media app in games/p4_games.py.
   Activity types
     cards   flashcards with sound                       choose  a prompt and 2 to 4 answers (kinds: pic, text, listen, tiles,
     wheel   spin the wheel, read the prompt                     clues, missing, table) solo, Red vs Blue teams, race or fuel skin
     doors   tap a window in the scene, meet a word      shelf   put the item next to, between, opposite
     reader  story with voice and highlight + True/False  order   put the words in order
     simon   Simon says / Coach says command cards        money   pay the price with coins
     vote    class vote with a bar chart                  picker  build a team step by step
   Every on-screen word is English. */
(function () {
  'use strict';
  var D = window.KS_DATA, ACTS = D.acts, C = KS.C, S = KS.STY, R = Phaser.Math.Between;
  C.ink = '#1b2659'; C.muted = '#48548a'; C.violet = '#2f6fe4'; C.pink = '#e2415f'; C.good = '#0b8f81';
  S.main = { fill: 0x2f6fe4, text: '#ffffff', glow: 0x8fb6ff }; S.pink = { fill: 0xff6a5c, text: '#ffffff', glow: 0xffb3a8 };
  S.sun = { fill: 0xffc83d, text: '#1b2659', glow: 0xffe59a }; S.teal = { fill: 0x12a594, text: '#ffffff', glow: 0x8fe3d6 };
  S.vio = { fill: 0x7758ee, text: '#ffffff', glow: 0xc0b0ff }; S.soft = { fill: 0xffffff, text: C.ink, line: 0xd6e0ff };
  S.pillV = { fill: 0xdfeaff, text: '#1e4fc0', flat: true }; S.slot = { fill: 0xf1f5ff, text: C.ink, line: 0xb9c8f5, flat: true };
  S.done = { fill: 0x12a594, text: '#ffffff', flat: true }; S.pillR = { fill: 0xffe1e3, text: '#b4232a', flat: true }; S.pillB = { fill: 0xdfeaff, text: '#1b4fb8', flat: true };
  S.pic = { fill: 0xffffff, text: C.ink, line: 0xd6e0ff, lineW: 4 };
  var STYLES = ['main', 'pink', 'teal', 'vio', 'sun', 'main'];
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = R(0, i), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function fit(img, w, h) { img.setScale(Math.min(w / img.width, h / img.height)); return img.scale; }
  function shrink(t, w) { t.setScale(1); if (t.width > w) t.setScale(w / t.width); return t; }
  function A(k) { return 'a-' + k; }
  function has(s, k) { return k && s.textures.exists(A(k)); }
  function best(key, v) { var k = 'ks_best_' + D.id + '_' + key, b = 0; try { b = +localStorage.getItem(k) || 0; if (v != null && v > b) { localStorage.setItem(k, v); b = v; } } catch (e) { } return b; }
  function stopTalk() { if (window.speechSynthesis) speechSynthesis.cancel(); }
  function back(s) {
    var a = s.act;
    if (a && a.bg && s.textures.exists('b-' + a.bg)) {
      var im = s.add.image(640, 360, 'b-' + a.bg); im.setScale(Math.max(1280 / im.width, 720 / im.height));
      s.add.rectangle(640, 360, 1280, 720, 0xffffff, a.dim != null ? a.dim : 0.3);
    } else KS.bg(s);
  }
  function bar(s) { KS.topBar(s, { left: { w: 150, label: '‹ Menu', id: 'menu', onTap: function () { stopTalk(); s.scene.start('Title'); } }, title: s.act.label }); shrink(s.ksReg[s.ksReg.length - (KS.fsInfo().stand ? 2 : 3)].obj, 430); }
  function hud(s, id, x, label, style) { return KS.button(s, x, 50, 150, 50, label, { static: true, style: style || 'pillV', size: 26, font: 'body', id: id }); }
  function results(s, title, big, line) {
    var c = s.add.container(0, 0).setDepth(300); KS.reg(s, 'modal', 'results', c);
    c.add(s.add.rectangle(640, 360, 1280, 720, 0x17204f, 0.55).setInteractive());
    c.add(KS.panel(s, 320, 150, 640, 420, { radius: 40, alpha: 1, id: 'res-card' }));
    c.add(shrink(KS.text(s, 640, 222, title, { size: 52, color: C.violet, id: 'res-title' }), 580));
    c.add(shrink(KS.text(s, 640, 304, big, { size: 60, color: C.ink, id: 'res-score' }), 580));
    c.add(KS.text(s, 640, 372, line, { size: 31, font: 'body', color: C.muted, id: 'res-line' }));
    c.add(KS.button(s, 500, 480, 250, 86, 'Play again', { style: 'main', size: 38, id: 'again', onTap: function () { s.scene.restart(); } }));
    c.add(KS.button(s, 780, 480, 250, 86, 'Menu', { style: 'soft', size: 38, id: 'res-menu', onTap: function () { s.scene.start('Title'); } }));
    c.setAlpha(0); s.tweens.add({ targets: c, alpha: 1, duration: 260 });
    KS.sfx('win'); KS.burst(s, 640, 200); s.time.delayedCall(260, function () { KS.burst(s, 400, 260); KS.burst(s, 880, 260); });
  }
  function soloEnd(s, score, n) { s.over = true; results(s, 'Well done!', 'Score ' + score, n + '   Best ' + best(s.act.id, score)); }
  class Act extends Phaser.Scene { init(d) { this.ai = d.i; this.act = ACTS[d.i]; this.over = false; } }

  /* ---------------- Boot + Title ---------------- */
  class Boot extends Phaser.Scene {
    constructor() { super('Boot'); }
    preload() {
      var t = this.add.text(640, 360, 'Loading...', { fontFamily: KS.HF, fontSize: '40px', fontStyle: '600', color: C.violet, resolution: 2 }).setOrigin(0.5);
      this.load.on('progress', function (p) { t.setText('Loading... ' + Math.round(p * 100) + '%'); });
      this.load.image('bg', D.ui + 'bg.webp'); this.load.image('logo', D.ui + 'logo.webp');
      for (var k in D.art) this.load.image(A(k), D.art[k]);
      for (var b in D.bgs) this.load.image('b-' + b, D.bgs[b]);
      for (var h in (D.heroes || {})) this.load.spritesheet('s-' + h, D.heroes[h].url, { frameWidth: D.heroes[h].fw, frameHeight: D.heroes[h].fh });
    }
    create() { KS.textures(this); this.scene.start('Title'); }
  }
  var SCENE = { cards: 'Cards', choose: 'Choose', wheel: 'Wheel', doors: 'Doors', shelf: 'Shelf', reader: 'Reader', order: 'Order', simon: 'Simon', money: 'Money', vote: 'Vote', picker: 'Picker' };
  class Title extends Phaser.Scene {
    constructor() { super('Title'); }
    create() {
      var s = this, n = ACTS.length; s.act = { bg: D.titleBg, dim: 0.35 }; back(s);
      KS.topBar(s, { left: KS.canGoBack() ? { w: 160, label: '‹ ' + D.unitLabel, id: 'back-unit', onTap: function () { location.href = D.back; } } : null });
      if (D.cast && KS.A.mkHero) D.cast.slice(0, 2).forEach(function (k, i) { var h = KS.A.mkHero(s, k, i ? 1172 : 108, 690, 400); h.setFlipX(!!i); h.act(i ? 'talk' : 'idle'); });
      else (D.float || []).slice(0, 4).forEach(function (k, i) {
        if (!has(s, k)) return; var p = [[112, 250], [1168, 250], [112, 500], [1168, 500]][i];
        var im = s.add.image(p[0], p[1], A(k)); fit(im, 170, 170); KS.pop(s, im, im.scale, 500 + i * 120);
        s.tweens.add({ targets: im, y: p[1] - 14, angle: i % 2 ? 4 : -4, duration: 1600 + i * 200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: 600 });
      });
      KS.panel(s, 210, 100, 860, 596, { radius: 40, alpha: 0.93, id: 'title-card' });
      var logo = s.add.image(640, 170, 'logo'); fit(logo, 104, 104);
      s.tweens.add({ targets: logo, angle: { from: -5, to: 5 }, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      shrink(KS.text(s, 640, 264, D.title, { size: 64, color: C.violet, stroke: '#ffffff', strokeW: 10, id: 'game-title' }), 780);
      shrink(KS.text(s, 640, 322, D.subtitle, { size: 27, font: 'body', color: C.muted, id: 'game-sub' }), 780);
      var cols = n <= 2 ? n : n <= 4 ? 2 : 3, rows = Math.ceil(n / cols), bw = cols === 3 ? 262 : 380, bh = rows > 1 ? 112 : 130, gx = 16, gy = 16;
      var y0 = 360 + (336 - rows * bh - (rows - 1) * gy) / 2 + bh / 2;
      ACTS.forEach(function (a, i) {
        var col = i % cols, row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols), x = 640 + (col - (inRow - 1) / 2) * (bw + gx);
        var b = KS.button(s, x, y0 + row * (bh + gy), bw, bh, a.label, { style: a.style || STYLES[i % 6], size: cols === 3 ? 27 : 33, sub: a.sub, subSize: cols === 3 ? 17 : 20, id: 'act-' + i, onTap: function () { s.scene.start(SCENE[a.type], { i: i }); } });
        shrink(b.ksLabel, bw - 28); if (b.ksSub) shrink(b.ksSub, bw - 28);
      });
      KS.state = function () { return { scene: 'Title', acts: ACTS.map(function (a) { return a.type + (a.kind ? ':' + a.kind : '') + (a.mode ? ':' + a.mode : ''); }) }; };
      s.ksReady = true;
    }
  }

  /* ---------------- cards ---------------- */
  class Cards extends Act {
    constructor() { super('Cards'); }
    create() {
      var s = this, W = s.W = s.act.words; s.i = 0; s.open = false; back(s); bar(s);
      KS.panel(s, 190, 94, 900, 456, { radius: 40, alpha: 0.95, id: 'card' });
      s.count = KS.button(s, 280, 140, 130, 50, '', { static: true, style: 'pillV', size: 28, font: 'body', id: 'count' });
      s.pic = s.add.image(640, 270, 'logo'); s.word = KS.text(s, 640, 470, '', { size: 64, color: C.ink, id: 'word' });
      KS.button(s, 250, 624, 200, 92, 'Back', { style: 'soft', size: 38, id: 'prev', onTap: function () { s.go(-1); } });
      s.show = KS.button(s, 510, 624, 280, 92, 'Show the word', { style: 'sun', size: 35, id: 'show', onTap: function () { s.reveal(); } });
      KS.button(s, 790, 624, 240, 92, 'Say it', { style: 'main', size: 38, id: 'say', onTap: function () { s.reveal(); KS.speak(W[s.i].say || W[s.i].w); } });
      KS.button(s, 1040, 624, 200, 92, 'Next', { style: 'pink', size: 38, id: 'next', onTap: function () { s.go(1); } });
      s.draw();
      KS.state = function () { return { scene: 'Cards', i: s.i, n: W.length, open: s.open }; }; s.ksReady = true;
    }
    go(d) { this.i = (this.i + d + this.W.length) % this.W.length; this.open = false; KS.sfx('swish'); this.draw(); }
    reveal() { if (!this.open) { this.open = true; this.draw(true); } }
    draw(keep) {
      var s = this, w = s.W[s.i]; s.count.setLabel((s.i + 1) + ' / ' + s.W.length); s.tweens.killTweensOf(s.word); s.word.setAlpha(1);
      if (has(s, w.k)) { s.pic.setTexture(A(w.k)).setVisible(true); var sc = fit(s.pic, 520, 300); if (!keep) KS.pop(s, s.pic, sc, 320); s.word.setY(470).setFontSize(64).setText(s.open ? w.w : '?'); }
      else { s.pic.setVisible(false); s.word.setY(320).setFontSize(92).setText(s.open ? w.w : '?'); }
      shrink(s.word, 800); s.show.setEnabled(!s.open);
    }
  }

  /* ---------------- choose: the quiz core ---------------- */
  class Choose extends Act {
    constructor() { super('Choose'); }
    create() {
      var s = this, a = s.act; back(s); bar(s); s.tb = false; s.right = 0;
      s.teams = a.mode === 'teams'; s.kind = a.kind || 'pic'; s.wide = s.kind === 'table';
      s.items = (a.keep ? a.items.slice() : shuffle(a.items)).slice(0, a.rounds || 10); s.r = 0; s.score = 0; s.lives = 3; s.streak = 0; s.pts = [0, 0]; s.turn = 0; s.opts = []; s.extra = [];
      if (s.teams) { s.hA = hud(s, 'red', 310, 'Red 0', 'pillR'); s.hB = hud(s, 'blue', 970, 'Blue 0', 'pillB'); }
      else { s.hScore = hud(s, 'score', 310, 'Score 0'); s.hLives = hud(s, 'lives', 970, a.skin === 'fuel' ? 'Fuel 0%' : 'Lives 3'); }
      s.skinH = a.skin ? 96 : 0;
      if (s.wide) KS.panel(s, 40, 100, 1200, 356, { radius: 32, alpha: 0.95, id: 'prompt' });
      else KS.panel(s, 40, 100, 430, 590 - s.skinH, { radius: 36, alpha: 0.95, id: 'prompt' });
      s.px = s.wide ? 640 : 255; s.pcy = s.wide ? 278 : 100 + (590 - s.skinH) / 2;
      s.round = KS.text(s, s.wide ? 150 : 255, 136, '', { size: 26, font: 'body', color: C.muted, id: 'round' });
      s.pic = s.add.image(s.px, s.pcy - 40, 'logo').setVisible(false);
      s.clue = KS.text(s, s.px, s.pcy - 30, '', { size: 44, color: C.ink, id: 'clue', wrap: 390, lineSpacing: 4 }).setVisible(false);
      s.ask = KS.text(s, s.px, s.wide ? 420 : 100 + (590 - s.skinH) - 150, '', { size: 30, font: 'body', color: C.muted, id: 'ask', wrap: s.wide ? 1100 : 390 });
      if (!s.wide) s.hear = KS.button(s, 255, 100 + (590 - s.skinH) - 62, 220, 76, 'Hear it', { style: 'sun', size: 33, id: 'hear', onTap: function () { if (s.sayText) KS.speak(s.sayText); } });
      if (a.skin) s.track();
      s.deal();
      KS.state = function () { return { scene: 'Choose', kind: s.kind, round: s.r + 1, of: s.items.length, answer: s.ans, score: s.score, lives: s.lives, pts: s.pts, turn: s.turn, over: s.over, wait: !!s.wait }; };
      s.ksReady = true;
    }
    track() {   // race: Red and Blue runners · fuel: one bar that fills
      var s = this, a = s.act, y = 646;
      KS.panel(s, 40, 606, 1200, 86, { radius: 26, alpha: 0.95, id: 'track' });
      s.goal = s.items.length;
      if (a.skin === 'fuel') {
        s.fuelG = s.add.graphics(); s.tok = [s.add.image(110, y + 3, has(s, a.token) ? A(a.token) : 'logo')]; fit(s.tok[0], 74, 74);
        KS.text(s, 1160, y + 3, 'GO!', { size: 35, color: C.pink, id: 'goal' });
      } else {
        var g = s.add.graphics(); g.lineStyle(3, 0xd6e0ff, 1); g.lineBetween(70, y + 3, 1150, y + 3);
        KS.text(s, 1186, y + 3, 'Finish', { size: 26, font: 'body', color: C.muted, id: 'goal' });
        s.goal = Math.ceil(s.items.length / 2);
        s.tok = [KS.button(s, 100, y - 16, 92, 34, 'Red', { static: true, style: 'red', size: 21, font: 'body', id: 'run-red' }), KS.button(s, 100, y + 22, 92, 34, 'Blue', { static: true, style: 'blue', size: 21, font: 'body', id: 'run-blue' })];
      }
    }
    move() {
      var s = this, a = s.act; if (!a.skin) return;
      if (a.skin === 'fuel') {
        var p = Math.min(1, s.right / s.goal); s.fuelG.clear(); s.fuelG.fillStyle(0xdfeaff, 1); s.fuelG.fillRoundedRect(170, 632, 930, 34, 17); s.fuelG.fillStyle(0xff6a5c, 1); if (p > 0) s.fuelG.fillRoundedRect(170, 632, Math.max(34, 930 * p), 34, 17);
        s.tweens.add({ targets: s.tok[0], x: 110 + 990 * p, duration: 420, ease: 'Back.easeOut' }); s.hLives.setLabel('Fuel ' + Math.round(p * 100) + '%');
      } else s.tok.forEach(function (t, i) { s.tweens.add({ targets: t, x: 100 + 1000 * Math.min(1, s.pts[i] / s.goal), duration: 420, ease: 'Back.easeOut' }); });
    }
    grid(n, withPic) {   // answer buttons: positions for 2, 3 or 4 answers
      var s = this, top = 100, H = 590 - s.skinH, out = [], i;
      if (s.wide) { var w = Math.min(280, (1200 - (n - 1) * 16) / n); for (i = 0; i < n; i++) out.push([640 + (i - (n - 1) / 2) * (w + 16), 580, w, 150]); return out; }
      var x0 = 490, W = 750, cx = x0 + W / 2;
      if (n === 2) { for (i = 0; i < 2; i++) out.push([x0 + W * (i + 0.5) / 2, top + H / 2, W / 2 - 16, Math.min(H, withPic ? 380 : 240)]); return out; }
      if (n === 3 && withPic) { for (i = 0; i < 3; i++) out.push([x0 + W * (i + 0.5) / 3, top + H / 2, W / 3 - 14, Math.min(H, 340)]); return out; }
      var rows = Math.ceil(n / 2), bh = Math.min(withPic ? 280 : 150, (H - (rows - 1) * 18) / rows);
      for (i = 0; i < n; i++) { var row = Math.floor(i / 2), last = (i === n - 1 && n % 2); out.push([last ? cx : x0 + W * ((i % 2) + 0.5) / 2, top + H / 2 + (row - (rows - 1) / 2) * (bh + 18), W / 2 - 16, bh]); }
      return out;
    }
    deal() {
      var s = this, a = s.act, it = s.it = s.items[s.r], k = s.kind;
      s.opts.concat(s.extra).forEach(function (o) { o.destroy(); }); s.opts = []; s.extra = []; s.lock = false; s.wait = false; s.used = 0;
      s.ans = it.a; s.sayText = it.say || (k === 'listen' ? it.a : it.q) || it.a;
      s.round.setText((s.teams ? (s.turn ? 'Blue Team' : 'Red Team') + ' · ' : '') + (s.r + 1) + ' / ' + s.items.length).setColor(s.teams ? (s.turn ? C.blueDeep : C.redDeep) : C.muted);
      s.ask.setText(it.ask || a.ask || 'Which is right?');
      s.pic.setVisible(false); s.clue.setVisible(false);
      var showPic = has(s, it.k) && (k === 'pic' || k === 'tiles' || k === 'text' || k === 'clues');
      if (k === 'table') s.table(it);
      else if (k === 'missing') s.missing(it);
      else if (k === 'clues') { s.clueN = 1; s.drawClues(); s.extra.push(KS.button(s, 255, s.pcy + 96, 230, 60, 'Next clue', { style: 'soft', size: 28, id: 'more', onTap: function () { if (s.clueN < it.clues.length) { s.clueN++; s.used++; s.drawClues(); } } })); }
      else {
        if (showPic) { s.pic.setTexture(A(it.k)).setVisible(true).setPosition(s.px, s.pcy - (it.q ? 90 : 50)); KS.pop(s, s.pic, fit(s.pic, 350, it.q ? 210 : 290), 300); }
        var txt = k === 'listen' ? 'Listen!' : (it.q || (showPic ? '' : it.a));
        if (txt) { s.clue.setVisible(true).setText(txt).setFontSize(txt.length > 60 ? 34 : txt.length > 28 ? 40 : 50).setPosition(s.px, showPic ? s.pcy + 70 : s.pcy - 50); s.clue.setScale(1); if (s.clue.height > (showPic ? 130 : 300)) s.clue.setScale((showPic ? 130 : 300) / s.clue.height); }
        if (k === 'tiles') s.tiles();
      }
      var opts = it.opts || a.opts, picOpt = !!a.optArt, list = (a.fixed || opts.length === 2 && (opts[0] === 'True' || opts[0] === 'Yes')) ? opts.slice() : shuffle(opts);
      if (list.length > 4) { list = shuffle([it.a].concat(shuffle(list.filter(function (o) { return o !== it.a; })).slice(0, 3))); }
      var pos = s.grid(list.length, picOpt);
      list.forEach(function (o, i) {
        var p = pos[i], b = KS.button(s, p[0], p[1], p[2], p[3], picOpt ? '' : o, { style: picOpt ? 'pic' : STYLES[i % 4], size: 40, radius: 30, id: 'opt-' + i, fast: true, onTap: function () { s.pick(b, o); } });
        if (picOpt) {
          var key = a.optArt[o], im = s.add.image(0, -18, s.textures.exists('b-' + key) ? 'b-' + key : A(key)); fit(im, p[2] - 24, p[3] - 74); b.add(im);
          var t = s.add.text(0, p[3] / 2 - 30, o, { fontFamily: KS.HF, fontSize: '28px', fontStyle: '600', color: C.ink, resolution: 2 }).setOrigin(0.5); shrink(t, p[2] - 20); b.add(t); b.ksLabel = t;
        } else { b.ksLabel.setWordWrapWidth(o.indexOf(' ') < 0 ? null : p[2] - 36, true).setAlign('center'); if (b.ksLabel.height > p[3] - 20) b.ksLabel.setScale((p[3] - 20) / b.ksLabel.height); shrink2(b.ksLabel, p[2] - 30); }
        b.ksOpt = o; s.opts.push(b); KS.pop(s, b, 1, 260 + i * 60);
      });
      KS.sfx('swish'); if (k === 'listen' || a.speak) s.time.delayedCall(350, function () { KS.speak(s.sayText); });
    }
    drawClues() { var s = this; s.clue.setVisible(true).setFontSize(38).setText(s.it.clues.slice(0, s.clueN).join('\n')).setPosition(s.px, s.pcy - 90).setScale(1); if (s.clue.height > 250) s.clue.setScale(250 / s.clue.height); }
    tiles() {   // the picture hides behind 9 tiles: tap a tile to peek
      var s = this, n = 3, w = 116, x0 = s.px - w * 1.5, y0 = s.pic.y - w * 1.5;
      for (var i = 0; i < 9; i++) (function (i) {
        var b = KS.button(s, x0 + (i % n + 0.5) * w, y0 + (Math.floor(i / n) + 0.5) * w, w - 4, w - 4, String(i + 1), { style: STYLES[i % 4], size: 35, radius: 14, id: 'tile-' + i, onTap: function () { s.used++; KS.sfx('pop'); b.setVisible(false); b.setEnabled(false); } });
        s.extra.push(b);
      })(i);
      fit(s.pic, 340, 340); s.pic.setY(y0 + w * 1.5); s.clue.setVisible(false); s.ask.setY(y0 + w * 3 + 30);
    }
    missing(it) {   // five pictures, then one goes away
      var s = this, ks = it.set, cells = [];
      s.wait = true; s.ask.setText('Look carefully!');
      ks.forEach(function (k, i) { var im = s.add.image(120 + (i % 3) * 135 + (i > 2 ? 68 : 0), s.pcy - 120 + Math.floor(i / 3) * 140, A(k)); fit(im, 120, 120); s.extra.push(im); cells.push(im); KS.pop(s, im, im.scale, 300 + i * 80); });
      s.time.delayedCall(2600, function () { if (s.it !== it) return; cells.forEach(function (c) { s.tweens.add({ targets: c, alpha: 0, duration: 200 }); }); });
      s.time.delayedCall(3100, function () { if (s.it !== it) return; shuffle(cells.filter(function (c, i) { return i !== it.gone; })).forEach(function (c, i) { c.setPosition(120 + (i % 2) * 270, s.pcy - 120 + Math.floor(i / 2) * 140); s.tweens.add({ targets: c, alpha: 1, duration: 200 }); }); s.ask.setText("What's missing?"); s.wait = false; });
    }
    table(it) {
      var s = this, t = s.act.table, cw = Math.min(200, 1000 / t.cols.length), rh = Math.min(92, 208 / t.rows.length), x0 = 640 - (t.cols.length * cw + 130) / 2 + 130, y0 = 168;
      if (s.tb) return; s.tb = true;   // drawn once
      var g = s.add.graphics(); g.lineStyle(2, 0xd6e0ff, 1);
      t.cols.forEach(function (c, i) { KS.text(s, x0 + (i + 0.5) * cw, y0 - 20, c, { size: 28, color: C.violet, id: 'col-' + i }); });
      t.rows.forEach(function (r, j) {
        KS.text(s, x0 - 66, y0 + (j + 0.5) * rh + 8, r, { size: 26, font: 'body', color: C.ink, id: 'row-' + j });
        t.cols.forEach(function (c, i) {
          g.strokeRoundedRect(x0 + i * cw + 4, y0 + j * rh + 12, cw - 8, rh - 8, 12); var v = t.cells[j][i];
          if (has(s, t.art && t.art[v])) { var im = s.add.image(x0 + (i + 0.3) * cw, y0 + (j + 0.5) * rh + 8, A(t.art[v])); fit(im, rh - 20, rh - 20); KS.text(s, x0 + (i + 0.68) * cw, y0 + (j + 0.5) * rh + 8, v, { size: 22, font: 'body', color: C.ink }); }
          else KS.text(s, x0 + (i + 0.5) * cw, y0 + (j + 0.5) * rh + 8, v, { size: 26, font: 'body', color: C.ink });
        });
      });
      s.clue.setVisible(false);
    }
    pick(b, o) {
      var s = this, a = s.act; if (s.lock || s.over || s.wait) return;
      var ok = o === s.it.a;
      if (s.teams) {
        s.lock = true;
        if (ok) { s.pts[s.turn]++; (s.turn ? s.hB : s.hA).setLabel((s.turn ? 'Blue ' : 'Red ') + s.pts[s.turn]); KS.bump(s, s.turn ? s.hB : s.hA); KS.sfx('ok'); KS.burst(s, b.x, b.y, s.turn ? [0x2f6fe4, 0x9cc0ff, 0xffffff] : [0xe5484d, 0xff9ea1, 0xffffff]); b.setStyle('good'); s.move(); }
        else { KS.sfx('no'); b.setStyle('off'); KS.shake(s, b); s.opts.forEach(function (x) { if (x.ksOpt === s.it.a) x.setStyle('good'); }); }
        s.after(ok ? 1100 : 1700);
      } else if (ok) {
        s.lock = true; s.streak++; s.right = (s.right || 0) + 1; s.score += Math.max(4, 10 - s.used * (s.kind === 'clues' ? 2 : 1)) + Math.min(6, (s.streak - 1) * 2); s.hScore.setLabel('Score ' + s.score); KS.bump(s, s.hScore);
        KS.sfx('ok'); KS.burst(s, b.x, b.y); b.setStyle('good'); s.move(); s.extra.forEach(function (e) { if (e.ksId && /^tile-/.test(e.ksId)) e.setVisible(false); });
        if (a.sayAnswer !== false && (s.it.say || s.kind === 'pic' || s.kind === 'tiles')) KS.speak(s.it.say || s.it.a);
        s.after(1100);
      } else {
        s.streak = 0; KS.sfx('no'); b.setStyle('off'); b.setEnabled(false); KS.shake(s, b);
        if (a.skin !== 'fuel') { s.lives--; s.hLives.setLabel('Lives ' + s.lives); if (s.lives <= 0) { s.lock = true; s.time.delayedCall(700, function () { s.over = true; results(s, 'Game over', 'Score ' + s.score, 'Best ' + best(a.id, s.score)); }); } }
        else if (s.opts.filter(function (x) { return x.ksEnabled; }).length === 1) { s.lock = true; s.after(900); }
      }
    }
    after(ms) {
      var s = this;
      s.time.delayedCall(ms, function () {
        s.r++; s.turn = 1 - s.turn;
        if (s.r < s.items.length) return s.deal();
        s.over = true;
        if (s.teams) { var d = s.pts[0] - s.pts[1]; results(s, d ? (d > 0 ? 'Red Team wins!' : 'Blue Team wins!') : 'It is a draw!', s.pts[0] + ' : ' + s.pts[1], 'Red : Blue'); }
        else soloEnd(s, s.score, (s.right || 0) + ' of ' + s.items.length + ' right');
      });
    }
  }
  function shrink2(t, w) { if (t.width * t.scaleX > w) t.setScale(t.scaleX * w / (t.width * t.scaleX)); }

  /* ---------------- wheel ---------------- */
  class Wheel extends Act {
    constructor() { super('Wheel'); }
    create() {
      var s = this, a = s.act, seg = s.seg = a.segments, n = seg.length, cx = 330, cy = 400, r = 250; back(s); bar(s);
      KS.panel(s, 40, 100, 580, 590, { radius: 36, alpha: 0.95, id: 'wheel-card' }); KS.panel(s, 640, 100, 600, 590, { radius: 36, alpha: 0.95, id: 'out-card' });
      var w = s.wheel = s.add.container(cx, cy), g = s.add.graphics(), cols = [0x2f6fe4, 0xffc83d, 0xff6a5c, 0x12a594, 0x7758ee, 0xff8d5c];
      for (var i = 0; i < n; i++) {
        g.fillStyle(cols[i % cols.length === 0 && i === n - 1 && n % cols.length === 1 ? 3 : i % cols.length], 1); g.slice(0, 0, r, Phaser.Math.DegToRad(i * 360 / n - 90), Phaser.Math.DegToRad((i + 1) * 360 / n - 90), false); g.fillPath();
      }
      g.lineStyle(8, 0xffffff, 1); g.strokeCircle(0, 0, r); w.add(g);
      seg.forEach(function (t, i) {
        var ang = (i + 0.5) * 360 / n - 90, rad = Phaser.Math.DegToRad(ang), lab = a.short ? a.short[i] : (t.length > 14 ? String(i + 1) : t);
        var tx = s.add.text(Math.cos(rad) * r * 0.62, Math.sin(rad) * r * 0.62, lab, { fontFamily: KS.HF, fontSize: (lab.length > 8 ? 22 : 30) + 'px', fontStyle: '600', color: '#ffffff', resolution: 2 }).setOrigin(0.5).setAngle(ang + (ang > 90 ? 180 : 0)); w.add(tx);
      });
      var hub = s.add.graphics(); hub.fillStyle(0xffffff, 1); hub.fillCircle(cx, cy, 34); hub.fillStyle(0x1b2659, 1); hub.fillTriangle(cx - 22, cy - r - 22, cx + 22, cy - r - 22, cx, cy - r + 26);
      s.out = KS.text(s, 940, 300, a.intro || 'Spin the wheel!', { size: 46, color: C.ink, id: 'out', wrap: 540, lineSpacing: 6 });
      s.tip = KS.text(s, 940, 470, a.tip || '', { size: 31, font: 'body', color: C.muted, id: 'tip', wrap: 520 });
      s.spinB = KS.button(s, 810, 610, 250, 96, 'Spin', { style: 'pink', size: 47, id: 'spin', onTap: function () { s.spin(); } });
      KS.button(s, 1080, 610, 230, 96, 'Say it', { style: 'main', size: 38, id: 'say', onTap: function () { if (s.cur != null) KS.speak(a.say ? a.say[s.cur] : seg[s.cur]); } });
      s.cur = null; s.n = 0;
      KS.state = function () { return { scene: 'Wheel', spins: s.n, busy: !!s.busy, cur: s.cur }; }; s.ksReady = true;
    }
    spin() {
      var s = this, n = s.seg.length; if (s.busy) return; s.busy = true; s.spinB.setEnabled(false);
      var pick; do { pick = R(0, n - 1); } while (n > 2 && pick === s.cur);
      var target = 360 * 4 - (pick + 0.5) * 360 / n + R(-Math.floor(140 / n), Math.floor(140 / n));
      s.wheel.angle = s.wheel.angle % 360; var tick = s.time.addEvent({ delay: 110, loop: true, callback: function () { KS.sfx('tap'); } });
      s.tweens.add({ targets: s.wheel, angle: target, duration: 2600, ease: 'Cubic.easeOut', onComplete: function () {
        tick.remove(); s.cur = pick; s.n++; s.busy = false; s.spinB.setEnabled(true); s.out.setText(s.seg[pick]).setScale(1); if (s.out.height > 300) s.out.setScale(300 / s.out.height);
        KS.pop(s, s.out, s.out.scale, 300); KS.sfx('ok'); KS.burst(s, 940, 240); KS.speak(s.act.say ? s.act.say[pick] : s.seg[pick]);
      } });
    }
  }

  /* ---------------- doors: tap a spot in the scene ---------------- */
  class Doors extends Act {
    constructor() { super('Doors'); }
    create() {
      var s = this, a = s.act; a.dim = a.dim != null ? a.dim : 0.05; back(s); bar(s); s.seen = {}; s.card = null;
      a.items.forEach(function (it, i) {
        var p = a.spots[i], b = KS.button(s, p[0], p[1], p[2] || 96, p[3] || 96, String(i + 1), { style: STYLES[i % 5], size: 47, radius: 22, id: 'door-' + i, onTap: function () { s.open(i, b); } });
        s.tweens.add({ targets: b, y: p[1] - 6, duration: 900 + i * 130, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      });
      s.hCount = hud(s, 'count', 330, '0 / ' + a.items.length);
      KS.state = function () { return { scene: 'Doors', seen: Object.keys(s.seen).length, of: a.items.length, open: !!s.card, over: s.over }; }; s.ksReady = true;
    }
    open(i, b) {
      var s = this, it = s.act.items[i]; if (s.card) return; s.seen[i] = 1; b.setStyle('good'); s.hCount.setLabel(Object.keys(s.seen).length + ' / ' + s.act.items.length);
      var c = s.card = s.add.container(0, 0).setDepth(300); KS.reg(s, 'modal', 'door-card', c);
      c.add(s.add.rectangle(640, 360, 1280, 720, 0x17204f, 0.5).setInteractive()); c.add(KS.panel(s, 340, 110, 600, 520, { radius: 40, alpha: 1, id: 'door-panel' }));
      if (has(s, it.k)) { var im = s.add.image(640, 290, A(it.k)); fit(im, 420, 260); c.add(im); KS.pop(s, im, im.scale, 360); }
      c.add(shrink(KS.text(s, 640, has(s, it.k) ? 468 : 320, it.w, { size: 54, color: C.ink, id: 'door-word', wrap: 540 }), 540));
      c.add(KS.button(s, 510, 566, 220, 80, 'Say it', { style: 'main', size: 35, id: 'say', onTap: function () { KS.speak(it.say || it.w); } }));
      c.add(KS.button(s, 770, 566, 220, 80, 'Close', { style: 'soft', size: 35, id: 'close', onTap: function () { c.destroy(); s.card = null; if (Object.keys(s.seen).length === s.act.items.length && !s.cheered) { s.cheered = true; s.over = true; KS.sfx('win'); KS.burst(s, 640, 200); } } }));
      KS.sfx('pop'); KS.speak(it.say || it.w);
    }
  }

  /* ---------------- shelf: next to, between, opposite ---------------- */
  class Shelf extends Act {
    constructor() { super('Shelf'); }
    create() {
      var s = this, a = s.act; back(s); bar(s); s.rows = a.rows || 1; s.cols = a.cols || 5; s.r = 0; s.score = 0; s.total = a.rounds || 6; s.objs = [];
      s.hScore = hud(s, 'score', 330, 'Score 0'); s.hRound = hud(s, 'round', 950, '');
      KS.panel(s, 60, 100, 1160, 150, { radius: 32, alpha: 0.96, id: 'task' });
      s.task = KS.text(s, 520, 175, '', { size: 45, color: C.ink, id: 'task-text', wrap: 760 });
      s.hand = s.add.image(1090, 175, 'logo'); KS.button(s, 960, 175, 0, 0, '', { static: true, style: 'slot', id: 'hand-pad' }).setVisible(false);
      s.deal();
      KS.state = function () { return { scene: 'Shelf', round: s.r + 1, of: s.total, valid: s.valid, score: s.score, over: s.over }; }; s.ksReady = true;
    }
    at(i) { var s = this, c = i % s.cols, r = Math.floor(i / s.cols), w = Math.min(210, 1100 / s.cols), h = s.rows === 1 ? 300 : 196; return [640 + (c - (s.cols - 1) / 2) * (w + 12), (s.rows === 1 ? 450 : 370) + r * (h + 16), w, h]; }
    deal() {
      var s = this, a = s.act, n = s.rows * s.cols, tries = 0, pool, lay, item, rel, valid;
      s.objs.forEach(function (o) { o.destroy(); }); s.objs = []; s.miss = 0;
      var nb = function (i) { var o = []; if (i % s.cols > 0) o.push(i - 1); if (i % s.cols < s.cols - 1) o.push(i + 1); return o; };
      do {
        pool = shuffle(a.items); item = pool[0]; lay = {}; var slots = shuffle(Array.apply(null, { length: n }).map(function (_, i) { return i; })), k = Math.min(pool.length - 1, n - 2);
        for (var i = 0; i < k; i++) lay[slots[i]] = pool[i + 1];
        var empty = slots.slice(k), rels = shuffle((a.rels || ['next to', 'between']).slice()); valid = [];
        for (var q = 0; q < rels.length && !valid.length; q++) {
          rel = rels[q];
          if (rel === 'next to') { var anchor = shuffle(Object.keys(lay))[0]; valid = empty.filter(function (e) { return nb(e).indexOf(+anchor) >= 0; }); s.text = 'Put the ' + item.w + ' next to the ' + lay[anchor].w + '.'; }
          else if (rel === 'between') { valid = empty.filter(function (e) { return e % s.cols > 0 && e % s.cols < s.cols - 1 && lay[e - 1] && lay[e + 1]; }).slice(0, 1); if (valid.length) s.text = 'Put the ' + item.w + ' between the ' + lay[valid[0] - 1].w + ' and the ' + lay[valid[0] + 1].w + '.'; }
          else if (rel === 'opposite' && s.rows === 2) { valid = empty.filter(function (e) { return lay[(e + s.cols) % n]; }).slice(0, 1); if (valid.length) s.text = 'Put the ' + item.w + ' opposite the ' + lay[(valid[0] + s.cols) % n].w + '.'; }
        }
      } while (!valid.length && ++tries < 60);
      s.valid = valid.map(function (v) { return 'slot-' + v; }); s.item = item;
      s.hRound.setLabel((s.r + 1) + ' / ' + s.total); s.task.setText(s.text).setScale(1); if (s.task.height > 124) s.task.setScale(124 / s.task.height);
      s.hand.setTexture(A(item.k)); fit(s.hand, 150, 120); KS.pop(s, s.hand, s.hand.scale, 300);
      for (var j = 0; j < n; j++) (function (j) {
        var p = s.at(j), it = lay[j];
        var b = KS.button(s, p[0], p[1], p[2], p[3], '', { style: it ? 'pic' : 'slot', radius: 24, static: !!it, id: 'slot-' + j, fast: true, onTap: function () { s.put(j, b); } });
        if (it) { var im = s.add.image(0, -16, A(it.k)); fit(im, p[2] - 30, p[3] - 76); b.add(im); var t = s.add.text(0, p[3] / 2 - 28, it.w, { fontFamily: KS.HF, fontSize: '24px', fontStyle: '600', color: C.ink, resolution: 2 }).setOrigin(0.5); shrink(t, p[2] - 16); b.add(t); b.ksLabel = t; }
        s.objs.push(b);
      })(j);
      KS.sfx('swish'); s.time.delayedCall(300, function () { KS.speak(s.text); });
    }
    put(j, b) {
      var s = this; if (s.busy || s.over) return;
      if (s.valid.indexOf('slot-' + j) < 0) { s.miss++; KS.sfx('no'); b.ksX = b.x; KS.shake(s, b); return; }
      s.busy = true; var p = s.at(j), im = s.add.image(p[0], p[1] - 16, A(s.item.k)); fit(im, p[2] - 30, p[3] - 76); KS.pop(s, im, im.scale, 300); s.objs.push(im); b.setStyle('done');
      s.score += Math.max(2, 10 - s.miss * 3); s.hScore.setLabel('Score ' + s.score); KS.sfx('ok'); KS.burst(s, p[0], p[1]);
      s.time.delayedCall(1300, function () { s.busy = false; s.r++; if (s.r >= s.total) soloEnd(s, s.score, s.total + ' tasks'); else s.deal(); });
    }
  }

  /* ---------------- reader: story with voice and highlight, then questions ---------------- */
  class Reader extends Act {
    constructor() { super('Reader'); }
    create() {
      var s = this, a = s.act, T = s.T = a.text; back(s); bar(s); s.cur = -1; s.playing = false; s.lines = [];
      var sc = a.scene && s.textures.exists('b-' + a.scene) ? 'b-' + a.scene : null;   // the story picture beside the text
      var pw = sc ? (T.length > 9 ? 760 : 640) : has(s, a.k) ? 800 : 1160; KS.panel(s, 60, 100, pw, 500, { radius: 36, alpha: 0.96, id: 'page' });
      if (sc) { var cw = 1140 - pw; KS.panel(s, 80 + pw, 100, cw, 500, { radius: 36, alpha: 0.96, id: 'pic-card' }); cw -= 28; var im2 = s.add.image(1220 - 14 - cw / 2, 350, sc), z = Math.max(cw / im2.width, 472 / im2.height); im2.setScale(z).setCrop((im2.width - cw / z) / 2, (im2.height - 472 / z) / 2, cw / z, 472 / z); }
      if (has(s, a.k)) { KS.panel(s, 880, 100, 340, 500, { radius: 36, alpha: 0.96, id: 'pic-card' }); var im = s.add.image(1050, 350, A(a.k)); fit(im, 300, 440); }
      else if (a.pic && s.textures.exists('b-' + a.pic)) { /* scene picture is the background */ }
      var size = T.length > 9 ? 34 : T.length > 7 ? 38 : sc ? 44 : 42, y = 128, lh;
      var mk = function () { s.lines.forEach(function (l) { l.destroy(); }); s.lines = []; y = 128; T.forEach(function (t, i) {
        var l = s.add.text(92, y, t, { fontFamily: KS.BF, fontSize: size + 'px', fontStyle: '400', color: C.ink, resolution: 2, wordWrap: { width: pw - 64, useAdvancedWrap: true }, padding: { x: 6, y: 1 } }).setInteractive({ useHandCursor: true });
        l.on('pointerdown', function () { s.stop(); s.read(i, false); }); KS.reg(s, 'text', 'line-' + i, l); s.lines.push(l); y += l.height; }); };
      mk(); while (y > 590 && size > 17) { s.ksReg = s.ksReg.filter(function (r) { return !/^line-/.test(r.id); }); size -= 2; mk(); }
      s.playB = KS.button(s, 250, 650, 300, 84, 'Read to me', { style: 'main', size: 35, id: 'play', onTap: function () { if (s.playing) s.stop(); else { s.playing = true; s.playB.setLabel('Stop'); s.read(s.cur + 1 >= T.length ? 0 : s.cur + 1, true); } } });
      KS.button(s, 560, 650, 280, 84, 'Next sentence', { style: 'soft', size: 33, id: 'next', onTap: function () { s.stop(); s.read((s.cur + 1) % T.length, false); } });
      if (a.quiz != null) KS.button(s, 960, 650, 400, 84, ACTS[a.quiz].label, { style: 'pink', size: 33, id: 'quiz', onTap: function () { s.stop(); s.scene.start(SCENE[ACTS[a.quiz].type], { i: a.quiz }); } });
      s.events.once('shutdown', stopTalk);
      KS.state = function () { return { scene: 'Reader', cur: s.cur, n: T.length, playing: s.playing }; }; s.ksReady = true;
    }
    stop() { this.playing = false; this.token = {}; stopTalk(); if (this.playB.scene) this.playB.setLabel('Read to me'); }
    read(i, chain) {
      var s = this, tok = s.token = {}; s.cur = i;
      s.lines.forEach(function (l, j) { l.setBackgroundColor(j === i ? '#ffe59a' : null); l.setColor(j === i ? '#1b2659' : C.ink); });
      var next = function () { if (s.token !== tok || !s.playing) return; if (i + 1 < s.T.length) s.read(i + 1, true); else s.stop(); };
      if (KS.isMuted() || !('speechSynthesis' in window)) { if (chain) s.time.delayedCall(1200 + s.T[i].length * 45, next); return; }
      stopTalk(); var u = new SpeechSynthesisUtterance(KS.sayable ? KS.sayable(s.T[i]) : s.T[i]); u.lang = 'en-GB'; u.rate = 0.66;
      var done = false, fin = function () { if (done) return; done = true; if (chain) s.time.delayedCall(250, next); };
      u.onend = fin; u.onerror = fin; if (chain) s.time.delayedCall(2500 + s.T[i].length * 110, fin);   // some browsers never fire onend
      speechSynthesis.speak(u);
    }
  }

  /* ---------------- order: put the words in order ---------------- */
  class Order extends Act {
    constructor() { super('Order'); }
    create() {
      var s = this, a = s.act; back(s); bar(s); s.items = (a.keep ? a.sentences.slice() : shuffle(a.sentences)).slice(0, a.rounds || 6); s.r = 0; s.score = 0; s.slots = []; s.tiles = [];
      s.hScore = hud(s, 'score', 330, 'Score 0'); s.hRound = hud(s, 'round', 950, '');
      KS.panel(s, 60, 100, 1160, 590, { radius: 40, alpha: 0.95, id: 'board' });
      KS.text(s, 640, 180, a.tip || 'Tap the words in the right order', { size: 35, font: 'body', color: C.muted, id: 'tip' });
      KS.button(s, 1080, 160, 190, 70, 'Hear it', { style: 'sun', size: 31, id: 'hear', onTap: function () { KS.speak(s.say); } });
      s.deal(); KS.state = function () { return { scene: 'Order', round: s.r + 1, of: s.items.length, next: s.parts[s.k], score: s.score, over: s.over }; }; s.ksReady = true;
    }
    row(parts, y, style, stat, idp) {
      var s = this, out = [], rows = [[]], x = 0, ws = parts.map(function (p) { return Math.max(90, Math.round(p.length * 19 + 44)); });
      parts.forEach(function (p, i) { if (x + ws[i] > 1080 && rows[rows.length - 1].length) { rows.push([]); x = 0; } rows[rows.length - 1].push(i); x += ws[i] + 12; });
      rows.forEach(function (rw, ri) { var tot = rw.reduce(function (t, i) { return t + ws[i] + 12; }, -12), cx = 640 - tot / 2; rw.forEach(function (i) {
        var b = KS.button(s, cx + ws[i] / 2, y + ri * 82, ws[i], 70, stat ? '' : parts[i], { style: style, size: 35, radius: 18, static: stat, id: idp + i, fast: true, onTap: function () { s.tap(b); } }); b.ksPart = parts[i]; cx += ws[i] + 12; out.push(b); }); });
      out.rows = rows.length; return out;
    }
    deal() {
      var s = this, it = s.items[s.r]; s.slots.concat(s.tiles).forEach(function (b) { b.destroy(); }); s.parts = it.split(' '); s.k = 0; s.miss = 0; s.say = it; s.hRound.setLabel((s.r + 1) + ' / ' + s.items.length);
      s.slots = s.row(s.parts, 290, 'slot', true, 'slot-'); var sh = shuffle(s.parts); if (sh.join('|') === s.parts.join('|') && sh.length > 1) sh.push(sh.shift());
      s.tiles = s.row(sh, 290 + s.slots.rows * 82 + 40, 'soft', false, 'tile-'); s.tiles.forEach(function (b, i) { KS.pop(s, b, 1, 260 + i * 40); }); KS.sfx('swish');
    }
    tap(b) {
      var s = this; if (s.over || s.busy || !b.ksEnabled) return;
      if (b.ksPart !== s.parts[s.k]) { s.miss++; KS.sfx('no'); b.ksX = b.x; KS.shake(s, b); return; }
      var slot = s.slots[s.k]; slot.setLabel(b.ksPart); slot.setStyle('done'); b.setEnabled(false); b.setVisible(false); KS.sfx('pop'); s.k++;
      if (s.k < s.parts.length) return;
      s.busy = true; s.score += Math.max(2, 10 - s.miss * 2); s.hScore.setLabel('Score ' + s.score); KS.sfx('ok'); KS.burst(s, 640, 320); KS.speak(s.say);
      s.time.delayedCall(2000, function () { s.busy = false; s.r++; if (s.r >= s.items.length) soloEnd(s, s.score, s.items.length + ' sentences'); else s.deal(); });
    }
  }

  /* ---------------- simon: do it only when the leader says so ---------------- */
  class Simon extends Act {
    constructor() { super('Simon'); }
    create() {
      var s = this, a = s.act; back(s); bar(s); s.n = 0; s.who = a.leader || 'Simon';
      KS.panel(s, 150, 100, 980, 440, { radius: 40, alpha: 0.96, id: 'card' });
      s.pic = s.add.image(640, 230, 'logo').setVisible(false);
      s.lead = KS.text(s, 640, 190, 'Listen to ' + s.who + '!', { size: 47, color: C.pink, id: 'lead' });
      s.cmd = KS.text(s, 640, 330, 'Tap Next to start', { size: 60, color: C.ink, id: 'cmd', wrap: 900 });
      s.rule = KS.text(s, 640, 480, 'Do it only when ' + s.who + ' says.', { size: 31, font: 'body', color: C.muted, id: 'rule' });
      s.hCount = hud(s, 'count', 330, '0');
      KS.button(s, 420, 624, 300, 92, 'Say it', { style: 'main', size: 38, id: 'say', onTap: function () { if (s.line) KS.speak(s.line); } });
      KS.button(s, 860, 624, 300, 92, 'Next', { style: 'pink', size: 42, id: 'next', onTap: function () { s.next(); } });
      KS.state = function () { return { scene: 'Simon', n: s.n }; }; s.ksReady = true;
    }
    next() {
      var s = this, a = s.act, c; do { c = a.commands[R(0, a.commands.length - 1)]; } while (a.commands.length > 1 && c === s.last); s.last = c; s.n++;
      var says = R(0, 9) < 7, text = typeof c === 'string' ? c : c.t, k = typeof c === 'string' ? null : c.k;
      s.line = says ? s.who + ' says: ' + text : text; s.lead.setText(says ? s.who + ' says:' : '').setColor(C.pink);
      shrink(s.cmd.setText(text), 900); KS.pop(s, s.cmd, s.cmd.scale, 280);
      if (has(s, k)) { s.pic.setTexture(A(k)).setVisible(true).setPosition(240, 320); fit(s.pic, 150, 190); s.cmd.setX(700).setWordWrapWidth(700); shrink(s.cmd, 700); } else { s.pic.setVisible(false); s.cmd.setX(640); }
      s.rule.setText(says ? 'Do it!' : "Don't move! " + s.who + " didn't say."); s.hCount.setLabel(String(s.n)); KS.sfx('swish'); KS.speak(s.line);
    }
  }

  /* ---------------- money: pay with coins ---------------- */
  function price(p) { return p >= 100 ? '£' + (p / 100).toFixed(2) : p + 'p'; }
  class Money extends Act {
    constructor() { super('Money'); }
    create() {
      var s = this, a = s.act; back(s); bar(s); s.items = shuffle(a.items).slice(0, a.rounds || 6); s.r = 0; s.score = 0;
      s.hScore = hud(s, 'score', 330, 'Score 0'); s.hRound = hud(s, 'round', 950, '');
      KS.panel(s, 60, 100, 500, 590, { radius: 36, alpha: 0.96, id: 'shop' }); KS.panel(s, 580, 100, 640, 590, { radius: 36, alpha: 0.96, id: 'till' });
      s.pic = s.add.image(310, 290, 'logo'); s.name = KS.text(s, 310, 470, '', { size: 47, color: C.ink, id: 'name' }); s.tag = KS.button(s, 310, 580, 260, 96, '', { static: true, style: 'sun', size: 50, id: 'price' });
      KS.text(s, 900, 150, 'Tap the coins to pay', { size: 31, font: 'body', color: C.muted, id: 'tip' });
      s.sum = KS.text(s, 900, 230, '', { size: 64, color: C.violet, id: 'sum' });
      [100, 50, 20, 10, 5].forEach(function (v, i) { KS.button(s, 664 + i * 118, 380, 104, 104, price(v).replace('.00', ''), { style: v >= 100 ? 'sun' : 'soft', size: 35, radius: 52, id: 'coin-' + v, fast: true, onTap: function () { if (!s.busy) { s.paid += v; s.draw(); KS.sfx('pop'); } } }); });
      KS.button(s, 760, 580, 250, 92, 'Start again', { style: 'soft', size: 33, id: 'clear', onTap: function () { if (!s.busy) { s.paid = 0; s.draw(); } } });
      KS.button(s, 1040, 580, 250, 92, 'Pay', { style: 'pink', size: 42, id: 'pay', onTap: function () { s.pay(); } });
      s.deal(); KS.state = function () { return { scene: 'Money', round: s.r + 1, of: s.items.length, price: s.it.p, paid: s.paid, over: s.over }; }; s.ksReady = true;
    }
    draw() { this.sum.setText(price(this.paid)); }
    deal() { var s = this, it = s.it = s.items[s.r]; s.paid = 0; s.miss = 0; s.draw(); s.hRound.setLabel((s.r + 1) + ' / ' + s.items.length); s.pic.setTexture(A(it.k)); KS.pop(s, s.pic, fit(s.pic, 380, 280), 300); s.name.setText(it.w); s.tag.setLabel(price(it.p)); KS.sfx('swish'); KS.speak('How much does it cost? ' + it.say); }
    pay() {
      var s = this; if (s.busy || s.over) return;
      if (s.paid !== s.it.p) { s.miss++; KS.sfx('no'); s.sum.ksX = 900; KS.shake(s, s.sum); return; }
      s.busy = true; s.score += Math.max(2, 10 - s.miss * 3); s.hScore.setLabel('Score ' + s.score); KS.sfx('ok'); KS.burst(s, 900, 230); KS.speak('Here you are. Thank you!');
      s.time.delayedCall(1500, function () { s.busy = false; s.r++; if (s.r >= s.items.length) soloEnd(s, s.score, s.items.length + ' things'); else s.deal(); });
    }
  }

  /* ---------------- vote: the class votes, the bars grow ---------------- */
  class Vote extends Act {
    constructor() { super('Vote'); }
    create() {
      var s = this, a = s.act; back(s); bar(s); s.i = 0; s.v = [0, 0];
      KS.panel(s, 60, 100, 440, 590, { radius: 36, alpha: 0.96, id: 'item' }); KS.panel(s, 520, 100, 700, 590, { radius: 36, alpha: 0.96, id: 'chart' });
      s.pic = s.add.image(280, 300, 'logo'); s.name = KS.text(s, 280, 480, '', { size: 44, color: C.ink, id: 'name', wrap: 400 });
      KS.button(s, 280, 610, 300, 84, 'Next', { style: 'soft', size: 35, id: 'next', onTap: function () { s.i = (s.i + 1) % a.items.length; s.v = [0, 0]; s.draw(); KS.sfx('swish'); } });
      s.q = KS.text(s, 870, 150, '', { size: 35, color: C.violet, id: 'q', wrap: 640 }); s.g = s.add.graphics();
      s.n = [KS.text(s, 700, 0, '0', { size: 44, color: C.ink, id: 'n0' }), KS.text(s, 1040, 0, '0', { size: 44, color: C.ink, id: 'n1' })];
      s.b = a.a.map(function (lab, i) { return KS.button(s, 700 + i * 340, 610, 300, 96, lab, { style: i ? 'pink' : 'main', size: 38, id: 'vote-' + i, fast: true, onTap: function () { s.v[i]++; KS.sfx('pop'); s.draw(); } }); });
      s.say = KS.text(s, 870, 220, '', { size: 31, font: 'body', color: C.muted, id: 'say', wrap: 640 });
      s.draw(); KS.state = function () { return { scene: 'Vote', i: s.i, v: s.v }; }; s.ksReady = true;
    }
    draw() {
      var s = this, a = s.act, it = a.items[s.i], mx = Math.max(6, s.v[0], s.v[1]);
      if (has(s, it.k)) { s.pic.setTexture(A(it.k)).setVisible(true); fit(s.pic, 360, 300); s.name.setY(480); } else { s.pic.setVisible(false); s.name.setY(320); }
      shrink(s.name.setText(it.w), 400); s.q.setText(a.q.replace('%', it.w));
      s.g.clear(); [0, 1].forEach(function (i) { var h = 250 * s.v[i] / mx, x = 620 + i * 340; s.g.fillStyle(0xeef2ff, 1); s.g.fillRoundedRect(x, 270, 160, 250, 18); if (h > 0) { s.g.fillStyle(i ? 0xff6a5c : 0x2f6fe4, 1); s.g.fillRoundedRect(x, 520 - h, 160, h, Math.min(18, h / 2)); } s.n[i].setPosition(x + 80, 520 - h - 34 < 286 ? 300 : 520 - h - 34).setText(String(s.v[i])); });
      var t = s.v[0] + s.v[1]; s.say.setText(t ? (s.v[0] === s.v[1] ? 'It is a tie.' : a.sum[s.v[0] > s.v[1] ? 0 : 1].replace('%', it.w)) : 'Tap a button for each vote.');
    }
  }

  /* ---------------- picker: choose step by step, then read the result ---------------- */
  class Picker extends Act {
    constructor() { super('Picker'); }
    create() { var s = this; back(s); bar(s); s.step = 0; s.ch = []; s.objs = []; KS.panel(s, 60, 100, 1160, 590, { radius: 40, alpha: 0.95, id: 'board' }); s.head = KS.text(s, 640, 160, '', { size: 47, color: C.violet, id: 'head' }); s.draw(); KS.state = function () { return { scene: 'Picker', step: s.step, of: s.act.steps.length, over: s.over }; }; s.ksReady = true; }
    draw() {
      var s = this, a = s.act; s.objs.forEach(function (o) { o.destroy(); }); s.objs = [];
      if (s.step >= a.steps.length) {
        s.over = true; s.head.setText(a.done || 'Our team'); var lines = a.out.map(function (t) { return t.replace(/\{(\d)\}/g, function (_, i) { return s.ch[+i].w; }); });
        var pk = s.ch.filter(function (c) { return has(s, c.k); })[0]; if (pk) { var im = s.add.image(300, 400, A(pk.k)); fit(im, 360, 360); s.objs.push(im); KS.pop(s, im, im.scale, 400); }
        var t = KS.text(s, pk ? 800 : 640, 380, lines.join('\n'), { size: 42, color: C.ink, id: 'poster', wrap: pk ? 720 : 1000, lineSpacing: 10 }); if (t.height > 330) t.setScale(330 / t.height); s.objs.push(t);
        s.objs.push(KS.button(s, 660, 620, 260, 84, 'Read it', { style: 'main', size: 35, id: 'say', onTap: function () { KS.speak(lines.join(' ')); } }));
        s.objs.push(KS.button(s, 960, 620, 260, 84, 'Start again', { style: 'soft', size: 33, id: 'again', onTap: function () { s.scene.restart(); } }));
        KS.sfx('win'); KS.burst(s, 640, 200); return;
      }
      var st = a.steps[s.step], n = st.opts.length, w = Math.min(250, 1080 / n - 16); s.head.setText(st.q);
      st.opts.forEach(function (o, i) {
        var pic = has(s, o.k), b = KS.button(s, 640 + (i - (n - 1) / 2) * (w + 16), 420, w, pic ? 340 : 150, pic ? '' : o.w, { style: pic ? 'pic' : STYLES[i % 5], size: 32, radius: 28, id: 'pick-' + i, onTap: function () { s.ch[s.step] = o; s.step++; KS.speak(o.w); s.draw(); } });
        if (pic) { var im = s.add.image(0, -24, A(o.k)); fit(im, w - 30, 240); b.add(im); var t = s.add.text(0, 136, o.w, { fontFamily: KS.HF, fontSize: '28px', fontStyle: '600', color: C.ink, resolution: 2 }).setOrigin(0.5); shrink(t, w - 20); b.add(t); b.ksLabel = t; }
        s.objs.push(b); KS.pop(s, b, 1, 260 + i * 60);
      });
    }
  }

  KS.A = { Act: Act, back: back, bar: bar, hud: hud, results: results, soloEnd: soloEnd, shuffle: shuffle, fit: fit, shrink: shrink, has: has, best: best, SCENE: SCENE,
    boot: function (more) { KS.start([Boot, Title, Cards, Choose, Wheel, Doors, Shelf, Reader, Order, Simon, Money, Vote, Picker].concat(more || [])); } };
  if (!D.arcade) KS.A.boot();
})();
