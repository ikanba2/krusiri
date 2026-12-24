/* KruSiri arcade scenes (Phaser 3, needs ks-phaser.js + ks-acts.js) · action games with the 3D students of Techno Arena
   battle  a friend asks, the hero answers (solo, or Red and Blue take turns)         run    run and pick the right lane
   race    Red and Blue runners on the track                                         catch  move and catch the right falling thing
   hop     jump across the river on the right stone                                  map    walk to the right place
   belt    grab the right thing from the moving belt                                 memory flip two cards that match
   whack   tap the right one when it pops up
   Characters: VRoid sample models (CC0) rendered to sprites · monsters: Quaternius (CC0). */
(function () {
  'use strict';
  var D = window.KS_DATA, K = KS.A, C = KS.C, R = Phaser.Math.Between, shuffle = K.shuffle, fit = K.fit, shrink = K.shrink;
  var FPS = { idle: 4, run: 14, walk: 10, jump: 6, cheer: 9, hit: 7, throw: 13, talk: 5, yes: 6, death: 5 }, ONCE = { hit: 1, throw: 1, yes: 1, death: 1, jump: 1 };

  /* a 3D character as a sprite: sp.act('run'), sp.act('throw', 'idle') */
  function mkHero(s, key, x, y, h) {
    var m = D.heroes[key], tex = 's-' + key, sp = s.add.sprite(x, y, tex, 0).setOrigin(0.5, 1);
    sp.setScale(h / m.fh); sp.ksS = h / m.fh;
    Object.keys(m.anims).forEach(function (n) { var k = key + '-' + n; if (!s.anims.exists(k)) s.anims.create({ key: k, frames: s.anims.generateFrameNumbers(tex, { frames: m.anims[n] }), frameRate: FPS[n] || 8, repeat: ONCE[n] ? 0 : -1 }); });
    sp.act = function (n, then) { if (!m.anims[n]) n = 'idle'; sp.off('animationcomplete'); sp.play(key + '-' + n, !ONCE[n]); if (then) sp.once('animationcomplete', function () { sp.act(then); }); return sp; };
    sp.cur = function () { return sp.anims.currentAnim ? sp.anims.currentAnim.key.split('-').pop() : ''; };
    return sp.act('idle');
  }
  K.mkHero = mkHero;
  /* waist-up view: a big character cut off at the line y = cut */
  function halfHero(s, key, x, cut, H) { var m = D.heroes[key], sp = mkHero(s, key, x, cut + H * 0.45, H); sp.setCrop(0, 0, m.fw, m.fh * 0.55); return sp; }
  K.halfHero = halfHero;
  function stage(s, dim) { s.act.dim = s.act.dim != null ? s.act.dim : (dim || 0); K.back(s); K.bar(s); }
  function banner(s, w, y) {
    y = y || 92; KS.panel(s, 640 - w / 2, y, w, 104, { radius: 28, alpha: 0.96, id: 'banner' });
    s.qt = KS.text(s, 640 - 60, y + 52, '', { size: 46, color: C.ink, id: 'q' }); s.qw = w - 190;
    KS.button(s, 640 + w / 2 - 78, y + 52, 128, 68, 'Hear', { style: 'sun', size: 28, id: 'hear', onTap: function () { if (s.sayText) KS.speak(s.sayText); } });
  }
  function setQ(s, text, say, quiet) { var q = s.qt; q.setScale(1).setFontSize(46).setWordWrapWidth(null).setAlign('center').setText(text); if (q.width > s.qw) { q.setFontSize(38).setWordWrapWidth(s.qw, true); if (q.height > 96) q.setScale(96 / q.height); } s.sayText = say || text; if (!quiet && s.act.speak !== false) s.time.delayedCall(250, function () { KS.speak(s.sayText); }); }
  function huds(s) { s.score = 0; s.lives = 3; s.hScore = K.hud(s, 'score', 310, 'Score 0'); s.hLives = K.hud(s, 'lives', 970, 'Lives 3'); }
  function gain(s, n, x, y) { s.score += n; s.hScore.setLabel('Score ' + s.score); KS.bump(s, s.hScore); KS.sfx('ok'); if (x != null) KS.burst(s, x, y); }
  function lose(s) { s.lives--; s.hLives.setLabel('Lives ' + Math.max(0, s.lives)); KS.sfx('no'); s.cameras.main.shake(160, 0.006); if (s.lives <= 0 && !s.over) { s.over = true; s.time.delayedCall(900, function () { K.results(s, 'Game over', 'Score ' + s.score, 'Best ' + K.best(s.act.id, s.score)); }); return true; } return false; }
  function win(s, line) { if (s.over) return; s.over = true; s.time.delayedCall(900, function () { K.results(s, 'You did it!', 'Score ' + s.score, line + '   Best ' + K.best(s.act.id, s.score)); }); }
  function optsOf(s, it, n) { var all = (it.opts || s.act.opts || []).filter(function (o) { return o !== it.a; }); return (s.act.fixed && !it.opts ? (s.act.opts || []).slice() : shuffle([it.a].concat(shuffle(all).slice(0, n - 1)))); }
  function items(s) { var a = s.act; return (a.keep ? a.items.slice() : shuffle(a.items)).slice(0, a.rounds || 10); }
  /* a card with a picture and a word (or only a word) */
  function tile(s, x, y, w, h, it, o) {
    o = o || {}; if (o.noLabel == null) o.noLabel = s.act.noLabel; var b = KS.button(s, x, y, w, h, '', { style: o.style || 'pic', radius: o.radius || 24, id: o.id, fast: true, static: o.static, onTap: o.onTap });
    b.ksImg = s.add.image(0, -14, 'logo'); b.add(b.ksImg); b.ksLabel.setColor(C.ink);
    b.setItem = function (it) {
      var w0 = typeof it === 'string' ? it : it.w, k = typeof it === 'string' ? (s.act.optArt && s.act.optArt[it]) : it.k, pic = K.has(s, k);
      b.ksItem = w0; b.ksImg.setVisible(pic); b.ksLabel.setScale(1).setText(o.noLabel && pic ? '' : w0).setFontSize(pic ? Math.min(32, h * 0.19) : Math.min(46, h * 0.36)).setWordWrapWidth(w0.indexOf(' ') < 0 ? null : w - 20, true);
      if (pic) { b.ksImg.setTexture('a-' + k); fit(b.ksImg, w - 24, h - (o.noLabel ? 20 : 60)); b.ksImg.setY(o.noLabel ? 0 : -16); b.ksLabel.setY(h / 2 - 27); } else b.ksLabel.setY(0);
      shrink(b.ksLabel, w - 16); if (!pic && b.ksLabel.height * b.ksLabel.scaleY > h - 14) b.ksLabel.setScale((h - 14) / b.ksLabel.height); return b;
    };
    return it != null ? b.setItem(it) : b;
  }

  /* ---------------- talk: a friend asks, the hero answers (no fighting) ---------------- */
  class Battle extends K.Act {
    constructor() { super('Battle'); }
    create() {
      var s = this, a = s.act; s.pal = null; s.hero2 = null; stage(s); s.teams = a.mode === 'teams'; s.items = items(s); s.r = 0; s.opts = []; s.pts = [0, 0]; s.turn = 0;
      if (s.teams) { s.score = 0; s.lives = 9; s.hA = K.hud(s, 'red', 310, 'Red 0', 'pillR'); s.hB = K.hud(s, 'blue', 970, 'Blue 0', 'pillB'); } else huds(s);
      banner(s, 980); s.gy = 548; s.cut = 566; s.HH = s.teams ? 560 : 640;
      s.hero = halfHero(s, a.hero || D.cast[0], s.teams ? 200 : 250, s.cut, s.HH);
      if (s.teams) { s.hero2 = halfHero(s, a.hero2 || D.cast[1], 1080, s.cut, s.HH); s.hero2.setFlipX(true); }
      s.pals = a.pals || [D.cast[1] || D.cast[0]]; s.mi = 0; s.per = Math.ceil(s.items.length / s.pals.length); s.barG = s.add.graphics();
      s.spawn(); s.deal();
      KS.state = function () { var b = s.opts.filter(function (o) { return o.ksOpt === s.it.a; })[0]; return { scene: 'Battle', round: s.r + 1, of: s.items.length, tap: s.lock ? null : b && b.ksId, lives: s.lives, score: s.score, pts: s.pts, over: s.over }; };
      s.ksReady = true;
    }
    /* the next friend walks in */
    spawn() {
      var s = this, x = s.teams ? 640 : 1010, old = s.pal, key = s.pals[s.mi % s.pals.length], human = key.indexOf('h_') === 0;
      if (old) s.tweens.add({ targets: old, alpha: 0, x: old.x + (s.teams ? 0 : 120), duration: 320, onComplete: function () { old.destroy(); } });
      var p = s.pal = human ? halfHero(s, key, s.teams ? 640 : 1500, s.cut, s.HH) : mkHero(s, key, s.teams ? 640 : 1420, s.gy, s.act.palH || 300); if (human && !s.teams) p.setFlipX(true); p.ksY = p.y;
      s.px = x; s.got = 0; s.seen = 0; s.need = Math.min(s.per, s.items.length - s.r);
      if (s.teams) { p.setAlpha(0); s.tweens.add({ targets: p, alpha: 1, duration: 400 }); } else { p.act('walk'); s.tweens.add({ targets: p, x: x, duration: 900, onComplete: function () { if (p.active) p.act('talk'); } }); }
      s.drawBar();
    }
    /* how many answers this friend has heard */
    drawBar() { var s = this, g = s.barG, w = 220, x = s.px - w / 2, y = 214; g.clear(); g.fillStyle(0xffffff, 0.9); g.fillRoundedRect(x - 4, y - 4, w + 8, 26, 13); g.fillStyle(0xdfe6f7, 1); g.fillRoundedRect(x, y, w, 18, 9); if (s.got > 0) { g.fillStyle(0xffc83d, 1); g.fillRoundedRect(x, y, Math.max(18, w * s.got / s.need), 18, 9); } }
    deal() {
      var s = this, it = s.it = s.items[s.r], o = optsOf(s, it, 4), n = o.length, w = (1180 - (n - 1) * 14) / n, p = s.pal; s.opts.forEach(function (b) { b.destroy(); }); s.opts = []; s.lock = false;
      setQ(s, (s.teams ? (s.turn ? 'Blue: ' : 'Red: ') : '') + (it.q || s.act.ask), it.say || it.q);
      s.qt.setColor(s.teams ? (s.turn ? C.blueDeep : C.redDeep) : C.ink);
      if (p.cur() !== 'walk') p.act('talk'); s.time.delayedCall(1900, function () { if (p.active && p === s.pal && p.cur() === 'talk') p.act('idle'); });
      o.forEach(function (t, i) { var b = KS.button(s, 50 + w / 2 + i * (w + 14), 632, w, 116, t, { style: ['main', 'pink', 'teal', 'vio'][i % 4], size: 44, radius: 28, id: 'opt-' + i, fast: true, onTap: function () { s.pick(b, t); } }); b.ksOpt = t; b.ksLabel.setWordWrapWidth(t.indexOf(' ') < 0 ? null : w - 24, true).setAlign('center'); if (b.ksLabel.height > 100) b.ksLabel.setScale(100 / b.ksLabel.height); shrink2(b.ksLabel, w - 20); s.opts.push(b); KS.pop(s, b, 1, 240 + i * 50); });
    }
    next(wait) {
      var s = this; s.seen++; var done = s.seen >= s.need;
      s.time.delayedCall(wait + (done ? 300 : 0), function () { s.hero.act('idle'); if (s.hero2) s.hero2.act('idle'); s.r++; s.turn = 1 - s.turn; if (s.r >= s.items.length) return s.end(); if (done) { s.mi++; s.spawn(); } s.deal(); });
    }
    pick(b, t) {
      var s = this, me = s.teams && s.turn ? s.hero2 : s.hero, p = s.pal; if (s.lock || s.over) return;
      if (t === s.it.a) {
        s.lock = true; b.setStyle('good'); me.act('talk'); if (s.act.sayAnswer !== false) KS.speak(t);
        s.got++; s.drawBar(); p.act('yes', 'idle'); s.tweens.add({ targets: p, y: p.ksY - 22, duration: 150, yoyo: true, ease: 'Sine.easeOut' });
        if (s.teams) { s.pts[s.turn]++; (s.turn ? s.hB : s.hA).setLabel((s.turn ? 'Blue ' : 'Red ') + s.pts[s.turn]); KS.sfx('ok'); KS.burst(s, me.x, 300); } else gain(s, 10, s.px, 300);
        s.time.delayedCall(700, function () { if (me.active && !s.over) me.act('cheer'); });
        s.next(1500);
      } else if (s.teams) {
        s.lock = true; b.setStyle('off'); KS.sfx('no'); s.opts.forEach(function (x) { if (x.ksOpt === s.it.a) x.setStyle('good'); });
        s.next(1500);
      } else {
        b.setStyle('off'); b.setEnabled(false); if (p.cur() !== 'walk') { p.act('talk'); s.time.delayedCall(900, function () { if (p.active && p.cur() === 'talk') p.act('idle'); }); } lose(s);
      }
    }
    end() { var s = this; s.hero.act('cheer'); if (s.hero2) s.hero2.act('cheer'); if (s.pal.active) s.pal.act('cheer'); if (!s.teams) return win(s, 'Great talking'); s.over = true; var d = s.pts[0] - s.pts[1]; s.time.delayedCall(900, function () { K.results(s, d ? (d > 0 ? 'Red Team wins!' : 'Blue Team wins!') : 'It is a draw!', s.pts[0] + ' : ' + s.pts[1], 'Red : Blue'); }); }
  }
  function shrink2(t, w) { if (t.width * t.scaleX > w) t.setScale(t.scaleX * w / (t.width * t.scaleX)); }

  /* ---------------- run: three lanes on a plain track ----------------
     v2 (13 Dec 2026, teacher: the old one looked odd and was too fast to read):
     no scene picture (pictures in it clashed with the answers), three drawn lanes, cards wait fully on screen
     while the student reads and listens (the yellow bar under the question shows the wait), then crawl to the runner */
  class Run extends K.Act {
    constructor() { super('Run'); }
    create() {
      var s = this, a = s.act; s.live = false; s.act = Object.assign({}, a, { bg: null }); K.back(s); s.act = a;
      s.LY = [356, 486, 616]; s.top = s.LY[0] - 110; s.lane = 1; s.gates = []; s.off = 0;
      var g = s.add.graphics(); g.fillStyle(0x8fd694, 1); g.fillRect(0, s.top - 22, 1280, 22); g.fillRect(0, s.LY[2] + 20, 1280, 720 - s.LY[2] - 20);
      s.LY.forEach(function (y, i) { g.fillStyle(i % 2 ? 0xf29a74 : 0xee8a62, 1); g.fillRect(0, y - 110, 1280, 130); });
      g.fillStyle(0xffffff, 0.95); [s.top, s.LY[2] + 20].forEach(function (y) { g.fillRect(0, y - 4, 1280, 8); });
      s.dash = s.add.graphics(); s.mark = s.add.graphics(); s.drawTrack();
      K.bar(s); huds(s); banner(s, 980); s.items = items(s); s.r = 0;
      s.waitG = s.add.graphics();
      s.LY.forEach(function (y, i) { var z = s.add.zone(640, y - 45, 1280, 130).setInteractive(); z.on('pointerdown', function () { s.go(i); }); KS.reg(s, 'zone', 'lane-' + i, z); });
      s.hero = mkHero(s, a.hero || D.cast[0], 190, s.LY[1], 172).act('run');
      s.input.keyboard && s.input.keyboard.on('keydown', function (e) { if (e.key === 'ArrowUp') s.go(Math.max(0, s.lane - 1)); if (e.key === 'ArrowDown') s.go(Math.min(2, s.lane + 1)); });
      s.deal();
      KS.state = function () { return { scene: 'Run', round: s.r + 1, of: s.items.length, tap: s.live ? 'lane-' + s.ansLane : null, lives: s.lives, score: s.score, over: s.over }; }; s.ksReady = true;
    }
    /* moving dashes between the lanes and a soft glow on the runner's lane */
    drawTrack() {
      var s = this, d = s.dash, m = s.mark, x; d.clear(); d.fillStyle(0xffffff, 0.9);
      [s.LY[0] + 20, s.LY[1] + 20].forEach(function (y) { for (x = -s.off % 120 - 120; x < 1280; x += 120) d.fillRoundedRect(x, y - 3, 70, 6, 3); });
      m.clear(); m.fillStyle(0xffffff, 0.2); m.fillRect(0, s.LY[s.lane] - 106, 1280, 122);
    }
    go(i) { var s = this; if (s.over) return; s.lane = i; s.tweens.add({ targets: s.hero, y: s.LY[i], duration: 160 }); KS.sfx('tap'); }
    deal() {
      var s = this, it = s.it = s.items[s.r], o = optsOf(s, it, 3); while (o.length < 3) o.push(''); if (!s.act.fixed) o = shuffle(o); s.ansLane = o.indexOf(it.a); setQ(s, it.q || s.act.ask, it.say || it.q);
      s.gates.forEach(function (b) { b.destroy(); }); s.gx = 1090; s.speed = 120 + Math.min(40, s.r * 4); s.live = true;
      /* reading time: about 3 s plus time for every letter of the question and the three cards; never moves while the voice is still reading */
      s.read = Math.min(11000, 2800 + 75 * (String(it.q || s.act.ask || '').length + o.join(' ').length)); s.t0 = s.time.now;
      s.gates = o.map(function (t, i) { var b = tile(s, s.gx, s.LY[i] - 48, 300, 112, t || ' ', { id: 'gate-' + i, static: true, style: 'soft' }); b.ksOpt = t; b.setVisible(!!t);
        /* picture on the left, word big on the right, so the word is easy to read from the back of the room */
        if (t && b.ksImg.visible) { fit(b.ksImg, 104, 96); b.ksImg.setPosition(-92, 0); b.ksLabel.setScale(1).setFontSize(38).setWordWrapWidth(null).setPosition(54, 0); shrink(b.ksLabel, 172); }
        if (t) KS.pop(s, b, 1, 80 + i * 90); return b; });
    }
    update(t, dt) {
      var s = this; if (s.over) return; var el = s.time.now - (s.t0 || 0), talk = false;
      try { talk = window.speechSynthesis && speechSynthesis.speaking; } catch (e) {}
      var hold = s.live && (el < s.read || (talk && el < 15000)), v = (hold || !s.live ? 60 : s.speed) * dt / 1000;
      s.off += v; s.drawTrack();
      var g = s.waitG, left = s.live ? Math.max(0, 1 - el / s.read) : 0; g.clear();
      if (left > 0) { g.fillStyle(0xffffff, 0.9); g.fillRoundedRect(390, 204, 500, 18, 9); g.fillStyle(0xffc83d, 1); g.fillRoundedRect(394, 208, Math.max(10, 492 * left), 10, 5); }
      if (!s.gates.length || hold || !s.live) return; s.gx -= v; s.gates.forEach(function (b) { b.x = s.gx; });
      if (s.gx <= 420) {
        s.live = false; var ok = s.lane === s.ansLane;
        if (ok) { s.gates[s.lane].setStyle('good'); gain(s, 10 + Math.min(10, s.r), 420, s.LY[s.lane] - 50); s.hero.act('jump', 'run'); }
        else { s.gates[s.ansLane].setStyle('good'); if (s.gates[s.lane].visible) s.gates[s.lane].setStyle('off'); s.hero.act('hit', 'run'); if (lose(s)) return; }
        s.time.delayedCall(1500, function () { if (s.over) return; s.r++; if (s.r >= s.items.length) { s.hero.act('cheer'); s.gates.forEach(function (b) { b.destroy(); }); s.gates = []; return win(s, 'You finished the run'); } s.deal(); });
      }
    }
  }

  /* ---------------- race: Red and Blue on the track ---------------- */
  class Race extends K.Act {
    constructor() { super('Race'); }
    create() {
      var s = this, a = s.act; stage(s, 0.1); s.items = items(s); s.r = 0; s.turn = 0; s.pts = [0, 0]; s.opts = []; s.goal = Math.ceil(s.items.length / 2);
      s.hA = K.hud(s, 'red', 310, 'Red 0', 'pillR'); s.hB = K.hud(s, 'blue', 970, 'Blue 0', 'pillB'); banner(s, 980);
      var g = s.add.graphics(); [392, 532].forEach(function (y, i) { g.fillStyle(i ? 0xdfeaff : 0xffe1e3, 0.92); g.fillRoundedRect(40, y - 26, 1200, 40, 20); }); g.fillStyle(0x1b2659, 1); g.fillRect(1150, 250, 8, 300);
      KS.text(s, 1196, 234, 'Finish', { size: 24, color: C.ink, stroke: '#ffffff', strokeW: 6, id: 'finish' });
      s.run = [mkHero(s, a.hero || D.cast[0], 110, 400, 175), mkHero(s, a.hero2 || D.cast[1], 110, 540, 175)];
      s.deal(); KS.state = function () { var b = s.opts.filter(function (o) { return o.ksOpt === s.it.a; })[0]; return { scene: 'Race', round: s.r + 1, of: s.items.length, tap: s.lock ? null : b && b.ksId, pts: s.pts, over: s.over }; }; s.ksReady = true;
    }
    deal() {
      var s = this, it = s.it = s.items[s.r], o = optsOf(s, it, 3), n = o.length, w = (1180 - (n - 1) * 14) / n; s.opts.forEach(function (b) { b.destroy(); }); s.opts = []; s.lock = false;
      setQ(s, (s.turn ? 'Blue: ' : 'Red: ') + (it.q || s.act.ask), it.say || it.q); s.qt.setColor(s.turn ? C.blueDeep : C.redDeep);
      o.forEach(function (t, i) { var b = KS.button(s, 50 + w / 2 + i * (w + 14), 640, w, 104, t, { style: s.turn ? 'blue' : 'red', size: 34, radius: 28, id: 'opt-' + i, fast: true, onTap: function () { s.pick(b, t); } }); b.ksOpt = t; shrink(b.ksLabel, w - 24); s.opts.push(b); KS.pop(s, b, 1, 240 + i * 50); });
    }
    pick(b, t) {
      var s = this, me = s.run[s.turn]; if (s.lock || s.over) return; s.lock = true;
      if (t === s.it.a) { b.setStyle('good'); s.pts[s.turn]++; (s.turn ? s.hB : s.hA).setLabel((s.turn ? 'Blue ' : 'Red ') + s.pts[s.turn]); KS.sfx('ok'); me.act('run'); s.tweens.add({ targets: me, x: 110 + 1000 * Math.min(1, s.pts[s.turn] / s.goal), duration: 650, onComplete: function () { me.act('idle'); KS.burst(s, me.x, me.y - 90, s.turn ? [0x2f6fe4, 0x9cc0ff, 0xffffff] : [0xe5484d, 0xff9ea1, 0xffffff]); } }); }
      else { b.setStyle('off'); KS.sfx('no'); me.act('hit', 'idle'); s.opts.forEach(function (x) { if (x.ksOpt === s.it.a) x.setStyle('good'); }); }
      s.time.delayedCall(1500, function () {
        s.r++; s.turn = 1 - s.turn; if (s.r < s.items.length && Math.max(s.pts[0], s.pts[1]) < s.goal) return s.deal();
        s.over = true; var d = s.pts[0] - s.pts[1]; s.run.forEach(function (h, i) { if (!d || (d > 0) === !i) h.act('cheer'); });
        s.time.delayedCall(800, function () { K.results(s, d ? (d > 0 ? 'Red Team wins!' : 'Blue Team wins!') : 'It is a draw!', s.pts[0] + ' : ' + s.pts[1], 'Red : Blue'); });
      });
    }
  }

  /* ---------------- catch ---------------- */
  class Catch extends K.Act {
    constructor() { super('Catch'); }
    create() {
      var s = this, a = s.act; stage(s, 0.08); huds(s); banner(s, 980); s.rule = !!a.good; s.fall = []; s.got = 0; s.gy = 700; s.tx = 640; s.since = 9;
      s.goal = s.rule ? (a.goal || 10) : 0; if (!s.rule) { s.items = items(s); s.r = 0; s.goal = s.items.length; s.pool = a.pool || a.opts || a.items.map(function (i) { return i.a; }); }
      s.hero = mkHero(s, a.hero || D.cast[0], 640, s.gy, 215); s.hCount = K.hud(s, 'count', 640, '0 / ' + s.goal, 'pillV'); s.hCount.setY(214);
      var mv = function (p) { s.tx = Phaser.Math.Clamp(p.worldX, 70, 1210); }; s.input.on('pointerdown', mv); s.input.on('pointermove', function (p) { if (p.isDown || !p.wasTouch) mv(p); });
      s.keys = s.input.keyboard ? s.input.keyboard.createCursorKeys() : null;
      s.target(); s.time.addEvent({ delay: a.every || 950, loop: true, callback: function () { s.drop(); } }); s.drop();
      KS.state = function () { var f = s.fall.filter(function (o) { return s.ok(o.ksItem) && o.y > 230 && o.y < 520; })[0]; return { scene: 'Catch', got: s.got, of: s.goal, tap: f ? [f.x, 640] : [s.safeX(), 640], lives: s.lives, score: s.score, over: s.over }; }; s.ksReady = true;
    }
    safeX() { var s = this, xs = [120, 380, 640, 900, 1160], bad = s.fall.filter(function (o) { return o.y > 300; }); return xs.sort(function (a, b) { var d = function (x) { return Math.min.apply(null, bad.map(function (o) { return Math.abs(o.x - x); }).concat([999])); }; return d(b) - d(a); })[0]; }
    ok(w) { var s = this; return s.rule ? s.act.good.some(function (g) { return (g.w || g) === w; }) : w === s.it.a; }
    target() { var s = this; if (s.rule) return setQ(s, s.act.rule, s.act.say || s.act.rule); s.it = s.items[s.r]; setQ(s, s.it.q || ('Catch: ' + s.it.a), s.it.say || s.it.a); }
    drop() {
      var s = this, a = s.act, it; if (s.over) return;
      if (s.rule) { var good = R(0, 9) < 6 || s.since > 1; it = (good ? a.good : a.bad)[R(0, (good ? a.good : a.bad).length - 1)]; s.since = good ? 0 : s.since + 1; }
      else { var want = s.since >= 2 || R(0, 9) < 4; it = want ? s.it.a : shuffle(s.pool.filter(function (p) { return p !== s.it.a; }))[0]; s.since = want ? 0 : s.since + 1; if (s.it.k && it === s.it.a && !a.optArt) it = { w: s.it.a, k: s.it.k }; }
      var xs = shuffle([130, 300, 470, 640, 810, 980, 1150]).filter(function (x) { return !s.fall.some(function (o) { return o.y < 330 && Math.abs(o.x - x) < 180; }); });
      if (!xs.length) return; var b = tile(s, xs[0], 170, 164, 124, it, { static: true }); b.setAlpha(0); b.ksV = (a.speed || 125) + R(0, 30) + s.got * 2; b.setDepth(2); s.fall.push(b);
    }
    update(t, dt) {
      var s = this; if (s.over) return; var h = s.hero, d = dt / 1000;
      if (s.keys) { if (s.keys.left.isDown) s.tx = Math.max(70, h.x - 40); if (s.keys.right.isDown) s.tx = Math.min(1210, h.x + 40); }
      var dx = s.tx - h.x; if (Math.abs(dx) > 6) { h.x += Math.sign(dx) * Math.min(Math.abs(dx), 760 * d); h.setFlipX(dx < 0); if (h.cur() === 'idle') h.act('run'); } else if (h.cur() === 'run') h.act('idle');
      for (var i = s.fall.length - 1; i >= 0; i--) {
        var o = s.fall[i]; o.y += o.ksV * d; o.setAlpha(Phaser.Math.Clamp((o.y - 190) / 70, 0, 1));
        if (o.y > 520 && o.y < 600 && Math.abs(o.x - h.x) < 84) {
          s.fall.splice(i, 1); var ok = s.ok(o.ksItem); o.destroy();
          if (ok) { s.got++; s.hCount.setLabel(s.got + ' / ' + s.goal); gain(s, 10, h.x, h.y - 200); h.act('jump', 'idle'); if (s.got >= s.goal) { h.act('cheer'); s.fall.forEach(function (f) { f.destroy(); }); s.fall = []; return win(s, s.got + ' caught'); } if (!s.rule) { s.r++; s.target(); } }
          else { h.act('hit', 'idle'); if (lose(s)) return; }
        } else if (o.y > 760) { s.fall.splice(i, 1); o.destroy(); }
      }
    }
  }

  /* ---------------- hop: cross the river ---------------- */
  class Hop extends K.Act {
    constructor() { super('Hop'); }
    create() {
      var s = this, a = s.act; stage(s, 0.05); huds(s); banner(s, 980); s.items = items(s); s.r = 0; s.st = [];
      KS.panel(s, 520, 204, 720, 492, { radius: 44, fill: 0x8fd3ff, alpha: 0.42, line: 0xffffff, lineA: 0.7, shadow: false, id: 'water' });
      s.hCount = K.hud(s, 'count', 640, '', 'pillV'); s.hCount.setY(50); s.hCount.setVisible(false);
      s.hero = mkHero(s, a.hero || D.cast[0], 300, 560, 210); s.hx = 300; s.hy = 560; s.deal();
      KS.state = function () { var b = s.st.filter(function (o) { return o.ksOpt === s.it.a && o.ksEnabled; })[0]; return { scene: 'Hop', round: s.r + 1, of: s.items.length, tap: s.lock ? null : b && b.ksId, lives: s.lives, score: s.score, over: s.over }; }; s.ksReady = true;
    }
    deal() {
      var s = this, it = s.it = s.items[s.r], o = optsOf(s, it, 3); s.lock = false; setQ(s, (s.r + 1) + '/' + s.items.length + '  ' + (it.q || s.act.ask), it.say || it.q);
      s.st = o.map(function (t, i) { var b = tile(s, 880, 290 + i * 142, 420, 120, t, { id: 'stone-' + i, style: 'soft', radius: 60, onTap: function () { s.pick(b, t); } }); b.ksOpt = t; KS.pop(s, b, 1, 260 + i * 70); return b; });
    }
    jump(x, y, then) { var s = this, h = s.hero; h.act('jump'); h.setFlipX(x < h.x); s.tweens.add({ targets: h, x: x, duration: 420, ease: 'Sine.easeInOut' }); s.tweens.add({ targets: h, y: Math.min(h.y, y) - 60, duration: 210, ease: 'Quad.easeOut', onComplete: function () { s.tweens.add({ targets: h, y: y, duration: 210, ease: 'Quad.easeIn', onComplete: function () { h.setFlipX(false); then(); } }); } }); KS.sfx('swish'); }
    pick(b, t) {
      var s = this; if (s.lock || s.over) return; s.lock = true;
      s.jump(b.x - 280, b.y + 96, function () {
        if (t === s.it.a) {
          b.setStyle('good'); gain(s, 10, b.x, b.y); s.hero.act('idle'); s.r++;
          s.time.delayedCall(650, function () { if (s.r >= s.items.length) { s.st.forEach(function (o) { s.tweens.add({ targets: o, alpha: 0, duration: 300 }); }); return s.jump(1130, 600, function () { s.hero.act('cheer'); win(s, 'You crossed the river'); }); }
            s.st.forEach(function (o) { s.tweens.add({ targets: o, x: o.x - 600, alpha: 0, duration: 420, onComplete: function () { o.destroy(); } }); }); s.tweens.add({ targets: s.hero, x: s.hx, y: s.hy, duration: 420, onComplete: function () { s.deal(); } }); });
        } else {
          b.setStyle('off'); b.setEnabled(false); s.tweens.add({ targets: b, y: b.y + 60, alpha: 0.25, duration: 300 }); KS.burst(s, b.x - 280, b.y + 40, [0x7cc7f2, 0xffffff, 0xbfe6ff]);
          s.hero.act('hit'); var dead = lose(s); s.time.delayedCall(450, function () { if (dead) return; s.jump(s.hx, s.hy, function () { s.hero.act('idle'); s.lock = false; }); });
        }
      });
    }
  }

  /* ---------------- map: walk to the place ---------------- */
  class Map extends K.Act {
    constructor() { super('Map'); }
    create() {
      var s = this, a = s.act; stage(s, 0.25); huds(s); banner(s, 980); var sp = a.spots, n = sp.length, cols = a.cols || Math.ceil(n / 2), rows = Math.ceil(n / cols), w = Math.min(250, 1180 / cols - 16), h = rows > 1 ? 196 : 300;
      s.items = (a.items ? items(s) : shuffle(sp).slice(0, a.rounds || 8).map(function (p) { return { q: (a.tpl || 'Go to the %.').replace('%', p.w), a: p.w }; })); s.r = 0;
      s.cells = sp.map(function (p, i) { var c = i % cols, r = Math.floor(i / cols), inRow = Math.min(cols, n - r * cols), x = 640 + (c - (inRow - 1) / 2) * (w + 16), y = (rows > 1 ? 318 : 400) + r * (h + 54);
        var b = tile(s, x, y, w, h, p, { id: 'spot-' + i, noLabel: a.noLabel, onTap: function () { s.walk(b); } }); b.ksOpt = p.w; return b; });
      s.hero = mkHero(s, a.hero || D.cast[0], 640, rows > 1 ? 470 : 640, 150).setDepth(5); s.deal();
      KS.state = function () { var b = s.cells.filter(function (o) { return o.ksOpt === s.it.a; })[0]; return { scene: 'Map', round: s.r + 1, of: s.items.length, tap: s.lock ? null : b && b.ksId, lives: s.lives, score: s.score, over: s.over }; }; s.ksReady = true;
    }
    deal() { var s = this; s.it = s.items[s.r]; s.lock = false; setQ(s, s.it.q, s.it.say || s.it.q); }
    walk(b) {
      var s = this, h = s.hero; if (s.lock || s.over) return; s.lock = true; var tx = b.x, ty = b.y + b.ksH / 2 + 46, d = Phaser.Math.Distance.Between(h.x, h.y, tx, ty);
      h.setFlipX(tx < h.x); h.act('run'); s.tweens.add({ targets: h, x: tx, y: ty, duration: Math.max(200, d / 0.62), onComplete: function () {
        h.setFlipX(false);
        if (b.ksOpt === s.it.a) { h.act('yes', 'idle'); b.setStyle('good'); gain(s, 10, b.x, b.y); s.r++; s.time.delayedCall(950, function () { b.setStyle('pic'); if (s.r >= s.items.length) { h.act('cheer'); return win(s, s.items.length + ' places'); } s.deal(); }); }
        else { h.act('hit', 'idle'); b.setStyle('off'); s.time.delayedCall(600, function () { b.setStyle('pic'); }); if (!lose(s)) s.lock = false; }
      } });
    }
  }

  /* ---------------- belt: grab it as it passes ---------------- */
  class Belt extends K.Act {
    constructor() { super('Belt'); }
    create() {
      var s = this, a = s.act; stage(s, 0.12); huds(s); s.items = items(s); s.r = 0; s.pool = a.pool; s.cells = [];
      KS.panel(s, 330, 100, 900, 150, { radius: 36, alpha: 0.97, id: 'bubble' }); s.qt = KS.text(s, 720, 175, '', { size: 36, color: C.ink, id: 'q', wrap: 700 }); s.qw = 700;
      KS.button(s, 1150, 175, 124, 60, 'Hear', { style: 'sun', size: 24, id: 'hear', onTap: function () { KS.speak(s.sayText); } });
      s.who = mkHero(s, a.who || D.cast[1] || D.cast[0], 180, 470, 330).act('talk');
      var g = s.add.graphics(); g.fillStyle(0x1b2659, 0.9); g.fillRoundedRect(0, 640, 1280, 34, 0); g.fillStyle(0x48548a, 1); g.fillRect(0, 674, 1280, 46);
      var n = Math.max(7, s.pool.length), gap = 236; s.span = n * gap; var order = shuffle(s.pool); while (order.length < n) order = order.concat(shuffle(s.pool));
      for (var i = 0; i < n; i++) (function (i) { var b = tile(s, 400 + i * gap, 540, 210, 196, order[i], { id: 'belt-' + i, onTap: function () { s.grab(b); } }); s.cells.push(b); })(i);
      s.deal(); KS.state = function () { var b = s.cells.filter(function (o) { return o.ksItem === s.it.a && o.x > 430 && o.x < 1160 && o.visible; })[0]; return { scene: 'Belt', round: s.r + 1, of: s.items.length, tap: s.lock || !b ? null : [b.x - 30, b.y], lives: s.lives, score: s.score, over: s.over }; }; s.ksReady = true;
    }
    deal() { var s = this; s.it = s.items[s.r]; s.lock = false; s.qt.setText(s.it.q).setScale(1); if (s.qt.height > 130) s.qt.setScale(130 / s.qt.height); s.sayText = s.it.say || s.it.q; s.who.act('talk'); s.time.delayedCall(250, function () { KS.speak(s.sayText); }); if (!s.cells.some(function (c) { return c.ksItem === s.it.a; })) s.cells[R(0, s.cells.length - 1)].setItem(s.pool.filter(function (p) { return (p.w || p) === s.it.a; })[0] || s.it.a); }
    update(t, dt) { var s = this; if (s.over) return; var v = ((s.act.speed || 120) + s.r * 6) * dt / 1000; s.cells.forEach(function (b) { if (b.ksFly) { b.ksBX -= v; if (b.ksBX < 300) b.ksBX += s.span; return; } b.x -= v; if (b.x < 300) { b.x += s.span; b.setVisible(true); } b.setAlpha(b.x < 400 ? Math.max(0, (b.x - 300) / 100) : 1); }); }
    grab(b) {
      var s = this; if (s.lock || s.over || b.x < 380) return;
      if (b.ksItem !== s.it.a) { b.ksX = b.x; KS.sfx('no'); s.tweens.add({ targets: b, angle: 8, duration: 60, yoyo: true, repeat: 2 }); lose(s); return; }
      s.lock = true; b.ksFly = true; b.ksBX = b.x; gain(s, 10, b.x, b.y); s.who.act('yes', 'idle');
      s.tweens.add({ targets: b, x: 200, y: 330, scale: 0.4, duration: 420, onComplete: function () { b.setScale(1); b.y = 540; b.x = b.ksBX; b.ksFly = false; b.setItem(shuffle(s.pool)[0]); b.setAlpha(0); s.tweens.add({ targets: b, alpha: 1, duration: 200 });
        s.r++; if (s.r >= s.items.length) { s.who.act('cheer'); return win(s, s.items.length + ' orders'); } s.deal(); } });
    }
  }

  /* ---------------- memory ---------------- */
  class Memory extends K.Act {
    constructor() { super('Memory'); }
    create() {
      var s = this, a = s.act; stage(s, 0.3); s.teams = a.mode === 'teams'; s.pts = [0, 0]; s.turn = 0; s.moves = 0; s.found = 0; s.open = [];
      var pairs = shuffle(a.pairs).slice(0, a.n || 6), cards = []; s.n = pairs.length; pairs.forEach(function (p, i) { cards.push({ id: i, it: p[0] }); cards.push({ id: i, it: p[1] }); }); cards = shuffle(cards);
      if (s.teams) { s.hA = K.hud(s, 'red', 310, 'Red 0', 'pillR'); s.hB = K.hud(s, 'blue', 970, 'Blue 0', 'pillB'); } else { s.hScore = K.hud(s, 'score', 310, 'Moves 0'); s.hLives = K.hud(s, 'lives', 970, 'Pairs 0/' + s.n); }
      var cols = cards.length > 12 ? 5 : 4, rows = Math.ceil(cards.length / cols), w = Math.min(196, 900 / cols - 14), h = Math.min(184, 580 / rows - 14);
      s.hero = mkHero(s, a.hero || D.cast[0], 150, 660, 300); KS.panel(s, 22, 200, 256, 100, { radius: 28, alpha: 0.94, id: 'tipbox' }); s.tip = KS.text(s, 150, 250, a.tip || 'Find the pairs', { size: 26, color: C.ink, stroke: '#ffffff', strokeW: 6, id: 'tip', wrap: 240 });
      s.cards = cards.map(function (c, i) { var x = 780 + (i % cols - (cols - 1) / 2) * (w + 14), y = 400 + (Math.floor(i / cols) - (rows - 1) / 2) * (h + 14);
        var b = tile(s, x, y, w, h, c.it, { id: 'card-' + i, onTap: function () { s.flip(b); } }); b.ksPair = c.id; b.ksIt = c.it; s.hide(b); KS.pop(s, b, 1, 200 + i * 35); return b; });
      KS.state = function () { var tap = null, cl = s.cards.filter(function (c) { return !c.ksDone && !c.ksUp; }); if (!s.lock && cl.length) { if (s.open.length) { var m = cl.filter(function (c) { return c.ksPair === s.open[0].ksPair; })[0]; tap = m && m.ksId; } else tap = cl[0].ksId; } return { scene: 'Memory', found: s.found, of: s.n, tap: tap, moves: s.moves, over: s.over }; }; s.ksReady = true;
    }
    hide(b) { b.ksUp = false; b.setStyle(['main', 'teal', 'vio', 'pink'][b.ksPair % 4]); b.ksImg.setVisible(false); b.ksLabel.setScale(1).setFontSize(54).setText('?').setY(0).setColor('#ffffff'); }
    flip(b) {
      var s = this; if (s.lock || s.over || b.ksUp || b.ksDone) return; b.ksUp = true; b.setStyle('pic'); b.setItem(b.ksIt); b.ksLabel.setColor(C.ink); KS.sfx('pop'); var say = typeof b.ksIt === 'string' ? b.ksIt : b.ksIt.w; if (s.act.speak !== false) KS.speak(say);
      s.open.push(b); if (s.open.length < 2) return; s.lock = true; s.moves++; var a = s.open[0], c = s.open[1]; s.open = [];
      if (a.ksPair === c.ksPair) { s.time.delayedCall(450, function () { [a, c].forEach(function (x) { x.ksDone = true; x.setStyle('good'); x.ksLabel.setColor('#ffffff'); KS.burst(s, x.x, x.y); }); KS.sfx('ok'); s.found++; s.hero.act('yes', 'idle'); if (s.teams) { s.pts[s.turn]++; (s.turn ? s.hB : s.hA).setLabel((s.turn ? 'Blue ' : 'Red ') + s.pts[s.turn]); } s.hudUp(); s.lock = false; if (s.found >= s.n) s.end(); }); }
      else s.time.delayedCall(1100, function () { s.hide(a); s.hide(c); KS.sfx('swish'); s.turn = 1 - s.turn; s.hudUp(); s.lock = false; });
    }
    hudUp() { var s = this; if (s.teams) s.tip.setText((s.turn ? 'Blue' : 'Red') + ' Team').setColor(s.turn ? C.blueDeep : C.redDeep); else { s.hScore.setLabel('Moves ' + s.moves); s.hLives.setLabel('Pairs ' + s.found + '/' + s.n); } }
    end() { var s = this; s.over = true; s.hero.act('cheer'); var sc = Math.max(10, 100 - (s.moves - s.n) * 5), d = s.pts[0] - s.pts[1]; s.time.delayedCall(900, function () { if (s.teams) K.results(s, d ? (d > 0 ? 'Red Team wins!' : 'Blue Team wins!') : 'It is a draw!', s.pts[0] + ' : ' + s.pts[1], 'Red : Blue'); else K.results(s, 'All pairs found!', 'Score ' + sc, s.moves + ' moves   Best ' + K.best(s.act.id, sc)); }); }
  }

  /* ---------------- whack: tap it when it pops up ---------------- */
  class Whack extends K.Act {
    constructor() { super('Whack'); }
    create() {
      var s = this, a = s.act; stage(s, 0.12); huds(s); banner(s, 980); s.items = items(s); s.r = 0; s.miss = 0;
      var sp = a.spots || [[330, 330], [640, 330], [950, 330], [330, 560], [640, 560], [950, 560]];
      s.hero = mkHero(s, a.hero || D.cast[0], 110, 690, 230);
      s.cells = sp.map(function (p, i) { var hole = KS.button(s, p[0], p[1] + 78, 250, 40, '', { static: true, style: 'slot', id: 'hole-' + i, radius: 20 }); hole.setAlpha(0.85);
        var b = tile(s, p[0], p[1], 236, 176, ' ', { id: 'pop-' + i, onTap: function () { s.hit(b); } }); b.setVisible(false); b.ksHome = p[1]; return b; });
      s.pool = a.pool || a.opts || a.items.map(function (i) { return i.a; });
      s.deal(); s.time.addEvent({ delay: a.every || 1500, loop: true, callback: function () { s.wave(); } }); s.time.delayedCall(500, function () { s.wave(); });
      KS.state = function () { var b = s.cells.filter(function (o) { return o.visible && o.ksUpOk && o.ksItem === s.it.a; })[0]; return { scene: 'Whack', round: s.r + 1, of: s.items.length, tap: b ? b.ksId : null, lives: s.lives, score: s.score, over: s.over }; }; s.ksReady = true;
    }
    deal() { var s = this; s.it = s.items[s.r]; s.since = 2; setQ(s, s.it.q || ('Find: ' + s.it.a), s.it.say || s.it.q || s.it.a); }
    wave() {
      var s = this; if (s.over) return; var free = shuffle(s.cells.filter(function (c) { return !c.visible; })).slice(0, 3), want = s.since >= 1 || R(0, 9) < 5; s.since = want ? 0 : s.since + 1;
      var others = shuffle(s.pool.filter(function (p) { return (p.w || p) !== s.it.a; }));
      free.forEach(function (b, i) { var it = (i === 0 && want) ? (s.pool.filter(function (p) { return (p.w || p) === s.it.a; })[0] || s.it.a) : others[i]; if (it == null) return; b.setItem(it).setStyle('pic'); b.setVisible(true).setAlpha(1); b.ksUpOk = true; b.y = b.ksHome + 50; b.setScale(0.6);
        s.tweens.add({ targets: b, y: b.ksHome, scale: 1, duration: 220, ease: 'Back.easeOut' }); b.ksT = s.time.delayedCall((s.act.stay || 1900), function () { b.ksUpOk = false; s.tweens.add({ targets: b, y: b.ksHome + 50, alpha: 0, duration: 180, onComplete: function () { b.setVisible(false); } }); }); });
    }
    hit(b) {
      var s = this; if (s.over || !b.ksUpOk) return; b.ksUpOk = false; if (b.ksT) b.ksT.remove();
      var ok = b.ksItem === s.it.a; b.setStyle(ok ? 'good' : 'off'); if (ok) s.hero.act('yes', 'idle');
      s.tweens.add({ targets: b, scale: 0.7, alpha: 0, delay: 260, duration: 200, onComplete: function () { b.setVisible(false); } });
      if (!ok) { lose(s); return; } gain(s, 10, b.x, b.y); s.r++; if (s.r >= s.items.length) { s.hero.act('cheer'); return win(s, s.items.length + ' found'); } s.deal();
    }
  }

  Object.assign(K.SCENE, { battle: 'Battle', run: 'Run', race: 'Race', catch: 'Catch', hop: 'Hop', map: 'Map', belt: 'Belt', memory: 'Memory', whack: 'Whack' });
  K.boot([Battle, Run, Race, Catch, Hop, Map, Belt, Memory, Whack]);
})();
