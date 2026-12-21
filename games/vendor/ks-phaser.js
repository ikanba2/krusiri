/* KruSiri game kit for Phaser 3 (KS)
   Shared by every KruSiri class game. The canvas is always 1280x720 landscape and scales to fit (Scale.FIT).
   - Fonts: Mali (headings, cute rounded) + Sarabun (body), self-hosted in games/vendor/fonts
   - Sound: UI sounds made with Web Audio (no audio files) + English voice with speechSynthesis, Sound on/off is remembered
   - Fullscreen: Fullscreen API where it exists; iPhone has none, so the button opens an Add to Home Screen guide
     (the page ships a manifest + Apple meta, so the game opens full screen from the icon); inside a frame with no
     fullscreen permission it opens the game in a new tab
   - Phones held upright show "Turn your device sideways" (#rotate in the page shell)
   - window.KSQA lets the QA script read every button and text on screen (game coordinates) and the game state
   Every on-screen word is English. */
(function () {
  'use strict';
  var KS = window.KS = {};
  KS.W = 1280; KS.H = 720;
  KS.HF = 'Mali'; KS.BF = 'Sarabun';
  KS.C = {
    ink: '#2a1f5c', muted: '#6b6390', violet: '#6d3fd1', pink: '#d63c86', good: '#14945f',
    red: '#e5484d', redDeep: '#b4232a', redBg: '#ffe9ea', blue: '#2f6fe4', blueDeep: '#1b4fb8', blueBg: '#e6efff'
  };
  var hex = KS.hex = function (s) { return parseInt(s.slice(1), 16); };

  /* ---------- sound ---------- */
  var ac = null, muted = false;
  try { muted = localStorage.getItem('ks_mute') === '1'; } catch (e) { }
  function actx() {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function tone(f, t0, d, type, vol, f2) {
    var a = actx(); if (!a) return;
    var t = a.currentTime + t0, o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + d + 0.05);
  }
  KS.sfx = function (n) {
    if (muted) { actx(); return; }
    if (n === 'tap') tone(620, 0, 0.09, 'triangle', 0.14, 900);
    else if (n === 'pop') tone(500, 0, 0.14, 'sine', 0.22, 1100);
    else if (n === 'ok') { tone(660, 0, 0.12, 'triangle', 0.2); tone(880, 0.1, 0.12, 'triangle', 0.2); tone(1320, 0.2, 0.22, 'triangle', 0.2); }
    else if (n === 'no') tone(240, 0, 0.24, 'square', 0.07, 150);
    else if (n === 'swish') tone(320, 0, 0.2, 'sine', 0.1, 960);
    else if (n === 'win') { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, i * 0.12, 0.26, 'triangle', 0.2); }); tone(1568, 0.5, 0.6, 'sine', 0.14); }
  };
  var voice = null;
  function pickVoice() {
    var vs = window.speechSynthesis ? speechSynthesis.getVoices() : [];
    voice = vs.find(function (v) { return /en-GB/i.test(v.lang) && /female|Libby|Sonia|Hazel|Serena|Google UK English Female/i.test(v.name); }) ||
      vs.find(function (v) { return /en-GB/i.test(v.lang); }) || vs.find(function (v) { return /en-US/i.test(v.lang); }) ||
      vs.find(function (v) { return /^en/i.test(v.lang); }) || null;
  }
  if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  /* what the voice says: a gap ( ___ ) is a short silent pause (the word "blank" confused the class), stray symbols are dropped */
  KS.sayable = function (text) { return String(text == null ? '' : text).replace(/[_\uFF3F]{2,}|\(\s*\)|\.{4,}/g, ' , ').replace(/[_*#|~^<>{}\[\]\\]/g, ' ').replace(/\s*\/\s*/g, ' ').replace(/\s+/g, ' ').replace(/ ([,.?!])/g, '$1').replace(/,(\s*,)+/g, ',').replace(/^[\s,]+/, '').replace(/,\s*([.?!])/g, '$1').trim(); };
  KS.speak = function (text) {
    if (muted || !('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    text = KS.sayable(text); if (!text) return;
    var u = new SpeechSynthesisUtterance(text);
    u.lang = voice ? voice.lang : 'en-GB'; if (voice) u.voice = voice;
    u.rate = 0.68; u.pitch = 1.02;
    speechSynthesis.speak(u);
  };
  KS.isMuted = function () { return muted; };
  KS.setMuted = function (m) {
    muted = m; try { localStorage.setItem('ks_mute', m ? '1' : '0'); } catch (e) { }
    if (m && window.speechSynthesis) speechSynthesis.cancel();
  };

  /* ---------- registry (for QA) ---------- */
  KS.reg = function (scene, kind, id, obj) { (scene.ksReg = scene.ksReg || []).push({ kind: kind, id: id, obj: obj }); obj.ksId = id; return obj; };
  function shown(o) { while (o) { if (o.visible === false || o.alpha === 0) return false; o = o.parentContainer; } return true; }

  /* ---------- text ---------- */
  KS.text = function (scene, x, y, str, o) {
    o = o || {};
    var st = {
      fontFamily: o.font === 'body' ? KS.BF : KS.HF, fontSize: (o.size || 28) + 'px', fontStyle: o.weight || (o.font === 'body' ? '700' : '600'),
      color: o.color || KS.C.ink, align: o.align || 'center', resolution: 2
    };
    if (o.wrap) st.wordWrap = { width: o.wrap, useAdvancedWrap: true };
    if (o.stroke) { st.stroke = o.stroke; st.strokeThickness = o.strokeW || 8; }
    if (o.lineSpacing) st.lineSpacing = o.lineSpacing;
    var t = scene.add.text(x, y, str, st);
    t.setOrigin(o.ox != null ? o.ox : 0.5, o.oy != null ? o.oy : 0.5);
    if (o.shadow !== false && o.stroke) t.setShadow(0, 4, 'rgba(60,30,120,0.18)', 6, true, false);
    if (o.id) KS.reg(scene, 'text', o.id, t);
    return t;
  };

  /* ---------- panels ---------- */
  KS.panel = function (scene, x, y, w, h, o) {
    o = o || {};
    var g = scene.add.graphics(), r = o.radius != null ? o.radius : 30;
    if (o.shadow !== false) { g.fillStyle(0x3c1e78, 0.12); g.fillRoundedRect(x, y + 8, w, h, r); }
    g.fillStyle(o.fill != null ? o.fill : 0xffffff, o.alpha != null ? o.alpha : 0.86); g.fillRoundedRect(x, y, w, h, r);
    g.lineStyle(o.lineW || 3, o.line != null ? o.line : 0xffffff, o.lineA != null ? o.lineA : 0.95); g.strokeRoundedRect(x, y, w, h, r);
    if (o.id) KS.reg(scene, 'panel', o.id, g);
    g.ksRect = { x: x, y: y, w: w, h: h };
    return g;
  };

  /* ---------- buttons ---------- */
  var STY = {
    main:  { fill: 0x7c4ddb, text: '#ffffff', glow: 0xb99cff },
    pink:  { fill: 0xe0478f, text: '#ffffff', glow: 0xff9cc8 },
    soft:  { fill: 0xffffff, text: KS.C.ink, line: 0xe4d9ff },
    red:   { fill: 0xe5484d, text: '#ffffff', glow: 0xff9ea1 },
    blue:  { fill: 0x2f6fe4, text: '#ffffff', glow: 0x9cc0ff },
    redOpt:  { fill: 0xffffff, text: KS.C.redDeep, line: 0xffc4c7 },
    blueOpt: { fill: 0xffffff, text: KS.C.blueDeep, line: 0xc4d8ff },
    good:  { fill: 0x16a36a, text: '#ffffff', glow: 0x8fe3bd },
    off:   { fill: 0xeeedf3, text: '#a29db5', line: 0xe2e0ea, flat: true },
    pillV: { fill: 0xece4ff, text: KS.C.violet, flat: true },
    thumb: { fill: 0xffffff, text: KS.C.ink, line: 0xffffff },
    thumbOn: { fill: 0xffffff, text: KS.C.ink, line: 0x7c4ddb, lineW: 5 }
  };
  KS.STY = STY;
  KS.button = function (scene, x, y, w, h, label, o) {
    o = o || {};
    var c = scene.add.container(x, y); c.setSize(w, h);
    var r = o.radius != null ? o.radius : Math.min(h / 2, 26);
    var g = scene.add.graphics(); c.add(g);
    var t = scene.add.text(0, o.sub ? -h * 0.15 : 0, label, {
      fontFamily: o.font === 'body' ? KS.BF : KS.HF, fontSize: (o.size || 30) + 'px', fontStyle: o.font === 'body' ? '700' : '600',
      color: '#fff', align: 'center', resolution: 2
    }).setOrigin(0.5);
    c.add(t); c.ksLabel = t; c.ksW = w; c.ksH = h;
    var sub = null;
    if (o.sub) { sub = scene.add.text(0, h * 0.2, o.sub, { fontFamily: KS.BF, fontSize: (o.subSize || 20) + 'px', fontStyle: '700', color: '#fff', resolution: 2 }).setOrigin(0.5); c.add(sub); c.ksSub = sub; }
    if (o.image) {
      var im = scene.add.image(0, 0, o.image); var s = Math.min((w - 14) / im.width, (h - 14) / im.height); im.setScale(s); c.add(im); c.ksImg = im;
    }
    c.ksStyle = o.style || 'soft';
    c.draw = function () {
      var s = STY[c.ksStyle]; g.clear();
      if (!s.flat) { g.fillStyle(0x3c1e78, 0.16); g.fillRoundedRect(-w / 2, -h / 2 + 5, w, h, r); }
      g.fillStyle(s.fill, 1); g.fillRoundedRect(-w / 2, -h / 2, w, h, r);
      if (s.glow) { g.fillStyle(s.glow, 0.45); g.fillRoundedRect(-w / 2 + 8, -h / 2 + 5, w - 16, Math.max(8, h * 0.3), { tl: Math.max(4, r - 6), tr: Math.max(4, r - 6), bl: 6, br: 6 }); }
      if (s.line) { g.lineStyle(s.lineW || 3, s.line, 1); g.strokeRoundedRect(-w / 2 + 1.5, -h / 2 + 1.5, w - 3, h - 3, r); }
      t.setColor(s.text); if (sub) sub.setColor(s.text);
    };
    c.draw();
    c.setStyle = function (s) { c.ksStyle = s; c.draw(); return c; };
    c.setLabel = function (s) { t.setText(s); return c; };
    c.ksEnabled = true;
    c.setEnabled = function (b) { c.ksEnabled = b; if (o.dim !== false) c.setAlpha(b ? 1 : 0.45); return c; };
    if (!o.static) {
      c.setInteractive({ useHandCursor: true });
      var base = 1;
      c.on('pointerover', function (p) { if (c.ksEnabled && !p.wasTouch) scene.tweens.add({ targets: c, scale: base * 1.04, duration: 120 }); });
      c.on('pointerout', function () { c.ksDown = false; scene.tweens.add({ targets: c, scale: base, duration: 120 }); });
      c.on('pointerdown', function (p) {
        if (!c.ksEnabled) return;
        c.ksDown = true;
        scene.tweens.add({ targets: c, scale: base * 0.94, duration: 70, yoyo: true });
        if (!o.silent) KS.sfx('tap');
        if (o.fast && o.onTap) o.onTap(p);
      });
      c.on('pointerup', function (p) {
        if (!c.ksEnabled || !c.ksDown) return; c.ksDown = false;
        if (!o.fast && o.onTap) o.onTap(p);
      });
    }
    KS.reg(scene, o.static ? 'pill' : 'button', o.id || label, c);
    return c;
  };

  /* ---------- background + effects ---------- */
  KS.textures = function (scene) {
    if (scene.textures.exists('ks-dot')) return;
    var g = scene.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0xffffff, 1); g.fillCircle(10, 10, 10); g.generateTexture('ks-dot', 20, 20); g.clear();
    g.fillStyle(0xffffff, 1); g.fillRoundedRect(0, 0, 12, 20, 4); g.generateTexture('ks-conf', 12, 20); g.destroy();
  };
  KS.bg = function (scene) {
    var im = scene.add.image(KS.W / 2, KS.H / 2, 'bg');
    im.setScale(Math.max(KS.W / im.width, KS.H / im.height));
    scene.add.rectangle(KS.W / 2, KS.H / 2, KS.W, KS.H, 0xffffff, 0.28);
    for (var i = 0; i < 16; i++) {   // soft twinkles
      var d = scene.add.image(Phaser.Math.Between(20, KS.W - 20), Phaser.Math.Between(20, KS.H - 20), 'ks-dot').setScale(Phaser.Math.FloatBetween(0.15, 0.4)).setAlpha(0);
      scene.tweens.add({ targets: d, alpha: { from: 0, to: 0.9 }, duration: Phaser.Math.Between(900, 1800), yoyo: true, repeat: -1, delay: Phaser.Math.Between(0, 2400) });
    }
  };
  KS.pop = function (scene, obj, to, d) {
    obj.setScale(to * 0.55); obj.setAlpha(0.2);
    scene.tweens.add({ targets: obj, scale: to, alpha: 1, duration: d || 380, ease: 'Back.easeOut' });
  };
  KS.bump = function (scene, obj) { scene.tweens.add({ targets: obj, scale: 1.25, duration: 140, yoyo: true, ease: 'Quad.easeOut' }); };
  KS.shake = function (scene, obj) {
    var x0 = obj.ksX != null ? obj.ksX : (obj.ksX = obj.x);
    scene.tweens.add({ targets: obj, x: x0 + 10, duration: 50, yoyo: true, repeat: 3, onComplete: function () { obj.x = x0; } });
  };
  KS.burst = function (scene, x, y, colors) {
    colors = colors || [0xffd23f, 0xff7eb6, 0x8b5cf6, 0x4fc3ff, 0x34d399];
    var e = scene.add.particles(x, y, 'ks-conf', {
      speed: { min: 260, max: 620 }, angle: { min: 200, max: 340 }, rotate: { min: 0, max: 360 }, scale: { start: 1, end: 0.5 },
      lifespan: 1100, gravityY: 900, tint: colors, emitting: false
    });
    e.setDepth(200); e.explode(40);
    scene.time.delayedCall(1400, function () { e.destroy(); });
  };

  /* ---------- fullscreen ---------- */
  function fsInfo() {
    var de = document.documentElement, ua = navigator.userAgent || '';
    var mm = function (q) { try { return matchMedia(q).matches; } catch (e) { return false; } };
    var inFrame; try { inFrame = window.top !== window.self; } catch (e) { inFrame = true; }
    return {
      api: !!(de.requestFullscreen || de.webkitRequestFullscreen),
      allowed: !!(document.fullscreenEnabled || document.webkitFullscreenEnabled),
      stand: navigator.standalone === true || mm('(display-mode: standalone)') || mm('(display-mode: fullscreen)'),
      ios: /iPhone|iPod|iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1),
      inFrame: inFrame
    };
  }
  KS.fsInfo = fsInfo;
  KS.isFull = function () { return !!(document.fullscreenElement || document.webkitFullscreenElement); };
  KS.toggleFull = function () {
    var s = fsInfo();
    if (s.stand) return;
    if (KS.isFull()) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
    if (s.api && s.allowed) {
      var de = document.documentElement, p = (de.requestFullscreen || de.webkitRequestFullscreen).call(de);
      var lock = function () { try { var q = screen.orientation.lock('landscape'); if (q && q.catch) q.catch(function () { }); } catch (e) { } };
      if (p && p.then) p.then(lock).catch(function () { }); else lock();
      return;
    }
    if (s.ios) { KS.iosGuide(s.inFrame); return; }
    if (s.inFrame) window.open(location.href, '_blank', 'noopener');
  };
  KS.iosGuide = function (inFrame) {
    if (document.getElementById('ks-ios')) return;
    var el = document.createElement('div'); el.id = 'ks-ios'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    var html = inFrame
      ? '<h3>Open the game on its own page</h3><p>iPhone cannot go full screen from inside another page.</p>' +
        '<ol><li><i>1</i><span>Tap <b>Open in a new tab</b> below.</span></li><li><i>2</i><span>On the new page, tap <b>Fullscreen</b> again.</span></li></ol>' +
        '<div class="bt"><button type="button" class="no" data-x="1">Close</button><a class="ok" href="' + location.href.replace(/"/g, '%22') + '" target="_blank" rel="noopener">Open in a new tab</a></div>'
      : '<h3>Play full screen on iPhone</h3><p>Add the game to your Home Screen once, then open it from the icon.</p>' +
        '<ol><li><i>1</i><span>Tap the <b>Share</b> button in Safari.</span></li><li><i>2</i><span>Choose <b>Add to Home Screen</b>, then <b>Add</b>.</span></li><li><i>3</i><span>Open the game from the new icon.</span></li></ol>' +
        '<div class="bt"><button type="button" class="ok" data-x="1">Got it</button></div>';
    el.innerHTML = '<div class="kb">' + html + '</div>';
    el.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button,a') : null;
      if (e.target === el || (b && (b.dataset.x || b.tagName === 'A'))) setTimeout(function () { el.remove(); }, b && b.tagName === 'A' ? 300 : 0);
    });
    ['pointerdown', 'touchstart', 'mousedown'].forEach(function (k) { el.addEventListener(k, function (e) { e.stopPropagation(); }, { passive: true }); });
    document.body.appendChild(el);
  };

  /* ---------- top bar: left button, title, Sound, Fullscreen ---------- */
  KS.topBar = function (scene, o) {
    o = o || {};
    if (o.left) KS.button(scene, 24 + o.left.w / 2, 50, o.left.w, 58, o.left.label, { size: 24, font: 'body', style: 'soft', id: o.left.id, onTap: o.left.onTap });
    if (o.title) KS.text(scene, KS.W / 2, 50, o.title, { size: 36, color: KS.C.violet, stroke: '#ffffff', strokeW: 8, id: 'bar-title' });
    var fsb = null, s = fsInfo(), right = KS.W - 24;
    if (!s.stand) {
      fsb = KS.button(scene, right - 105, 50, 210, 58, KS.isFull() ? 'Exit fullscreen' : 'Fullscreen', { size: 24, font: 'body', id: 'fs', onTap: function () { KS.toggleFull(); } });
      right -= 222;
      var upd = function () { if (fsb.scene) fsb.setLabel(KS.isFull() ? 'Exit fullscreen' : 'Fullscreen'); };
      document.addEventListener('fullscreenchange', upd); document.addEventListener('webkitfullscreenchange', upd);
      scene.events.once('shutdown', function () { document.removeEventListener('fullscreenchange', upd); document.removeEventListener('webkitfullscreenchange', upd); });
    }
    var snd = KS.button(scene, right - 85, 50, 170, 58, muted ? 'Sound off' : 'Sound on', {
      size: 24, font: 'body', id: 'sound', silent: true,
      onTap: function () { KS.setMuted(!muted); snd.setLabel(muted ? 'Sound off' : 'Sound on'); KS.sfx('tap'); }
    });
  };
  /* back to the unit page: only when the game is its own page on the site (not inside Google Sites or a frame) */
  KS.canGoBack = function () {
    var top; try { top = window.top === window.self; } catch (e) { top = false; }
    return top && /\/games\//.test(location.pathname) && !fsInfo().stand;
  };

  /* ---------- start ---------- */
  KS.start = function (scenes) {
    var rot = document.getElementById('rotOff');
    if (rot) rot.addEventListener('click', function () { document.body.classList.add('rot-off'); });
    var fonts = ['600 40px Mali', '400 40px Mali', '400 20px Sarabun', '700 20px Sarabun'].map(function (f) { return document.fonts ? document.fonts.load(f) : null; });
    var go = function () {
      if (KS.game) return;
      KS.game = new Phaser.Game({
        type: Phaser.AUTO, parent: 'game', width: KS.W, height: KS.H, backgroundColor: '#efe6ff', banner: false,
        scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
        input: { activePointers: 4 }, render: { antialias: true, roundPixels: false },
        scene: scenes
      });
    };
    Promise.race([Promise.all(fonts), new Promise(function (r) { setTimeout(r, 3500); })]).then(go, go);
    document.addEventListener('pointerdown', function () { actx(); }, { once: true, capture: true });
  };

  /* ---------- QA hook ---------- */
  window.KSQA = {
    ready: function () { return !!(KS.game && KS.game.isBooted && KS.game.scene.getScenes(true).some(function (s) { return s.ksReady; })); },
    scene: function () { return KS.game.scene.getScenes(true).map(function (s) { return s.scene.key; }).join(','); },
    items: function () {
      var out = [];
      var topDepth = function (o) { while (o.parentContainer) o = o.parentContainer; return o.depth || 0; };
      KS.game.scene.getScenes(true).forEach(function (sc) {
        // a modal (for example the results box) covers everything under it: list only what is on top
        var floor = -1e9;
        (sc.ksReg || []).forEach(function (r) { if (r.kind === 'modal' && r.obj.active && shown(r.obj)) floor = Math.max(floor, topDepth(r.obj)); });
        (sc.ksReg || []).forEach(function (r) {
          var o = r.obj; if (!o.scene || !o.active || !shown(o) || r.kind === 'modal' || topDepth(o) < floor) return;
          var it = { kind: r.kind, id: r.id, text: '' };
          if (r.kind === 'button' || r.kind === 'pill') {
            it.x = o.x - o.ksW / 2; it.y = o.y - o.ksH / 2; it.w = o.ksW; it.h = o.ksH; it.on = o.ksEnabled; it.style = o.ksStyle;
            it.text = o.ksLabel.text + (o.ksSub ? ' ' + o.ksSub.text : '');
            var lb = o.ksLabel.getBounds(), sb = o.ksSub ? o.ksSub.getBounds() : null;
            var L = Math.min(lb.x, sb ? sb.x : 1e9), R = Math.max(lb.right, sb ? sb.right : -1e9), T = Math.min(lb.y, sb ? sb.y : 1e9), B = Math.max(lb.bottom, sb ? sb.bottom : -1e9);
            it.pad = o.ksLabel.text ? Math.min(L - it.x, it.x + it.w - R) : 99;
            it.padY = o.ksLabel.text ? Math.min(T - it.y, it.y + it.h - B) : 99;
          } else if (r.kind === 'panel') {
            var k = o.ksRect; it.x = k.x; it.y = k.y; it.w = k.w; it.h = k.h;
          } else {
            var b = o.getBounds(); it.x = b.x; it.y = b.y; it.w = b.width; it.h = b.height; it.text = o.text || '';
          }
          out.push(it);
        });
      });
      return out;
    },
    state: function () { return KS.state ? KS.state() : null; },
    toPage: function (x, y) {
      var r = KS.game.canvas.getBoundingClientRect();
      return { x: r.left + x * r.width / KS.W, y: r.top + y * r.height / KS.H };
    }
  };
})();
