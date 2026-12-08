/* 开场动画：拆快递 + 像素小人向导
   - 每个会话首次打开播放一次；?intro=1 强制播放；系统开了「减少动态效果」则跳过
   - ?to=公司名 会写到面单收件人上
   - 声音用 Web Audio 现场合成，只在对方点过/按过之后才出声，可关 */
(() => {
  'use strict';
  const qs = new URLSearchParams(location.search);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FW = 220, FH = 250;
  const store = {
    get: (s, k) => { try { return window[s].getItem(k); } catch (e) { return null; } },
    set: (s, k, v) => { try { window[s].setItem(k, v); } catch (e) {} },
  };
  const toName = (qs.get('to') || '').replace(/\s+/g, ' ').trim().slice(0, 24);
  const $ = (sel, root = document) => root.querySelector(sel);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const rand = (a, b) => a + Math.random() * (b - a);

  /* ---------- 小人 ---------- */
  function makeRunner(scale, extra) {
    const node = el('div', 'rn' + (extra ? ' ' + extra : ''));
    node.style.setProperty('--rs', scale);
    node.appendChild(el('span', 'rn-sign', '已签收 ✓'));
    let timer = null;
    const set = i => { node.style.backgroundPosition = `calc(var(--rs) * ${-i * FW}px) 0`; node.classList.toggle('is-sign', i === 6); };
    const stop = () => { if (timer) { clearInterval(timer); timer = null; } };
    set(4);
    return {
      el: node, w: FW * scale, h: FH * scale,
      frame(i) { stop(); set(i); },
      run() { stop(); let k = 0; set(0); timer = setInterval(() => set(++k % 4), 105); },
      stop,
    };
  }

  /* ---------- 声音（Web Audio 合成） ---------- */
  const snd = (() => {
    let ctx = null, noise = null;
    let on = store.get('localStorage', 'spf-sound') !== 'off';
    function unlock() {
      if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ctx = new AC();
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const ok = () => on && ctx && ctx.state === 'running';
    function tone(f0, f1, dur, type = 'sine', vol = .4, delay = 0) {
      if (!ok()) return; const t = ctx.currentTime + delay;
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type;
      o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur + .02);
    }
    function hiss(dur, freq, q, vol, type = 'bandpass', delay = 0) {
      if (!ok()) return; const t = ctx.currentTime + delay;
      const s = ctx.createBufferSource(); s.buffer = noise; s.playbackRate.value = rand(.8, 1.2);
      const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
      s.connect(f).connect(g).connect(ctx.destination); s.start(t, rand(0, .5)); s.stop(t + dur + .02);
    }
    return {
      unlock, get on() { return on; },
      toggle() { on = !on; store.set('localStorage', 'spf-sound', on ? 'on' : 'off'); if (on) unlock(); return on; },
      thump() { tone(150, 38, .32, 'sine', .9); hiss(.18, 300, .7, .5, 'lowpass'); },
      ding() { tone(988, 980, .7, 'triangle', .28); tone(784, 780, .9, 'triangle', .28, .32); },
      zip(speed) { hiss(.07, 1400 + Math.min(speed, 4) * 1300, 1.4, .18 + Math.min(speed, 4) * .1); },
      pop() { hiss(.35, 2400, .5, .45, 'highpass'); tone(260, 720, .16, 'square', .08); },
      whoosh() { hiss(.5, 900, .6, .25); },
      stamp() { tone(110, 45, .2, 'sine', 1); hiss(.06, 3000, 1, .5, 'highpass'); },
      boing() { tone(330, 880, .18, 'square', .07); },
      blip() { tone(880, 1320, .08, 'square', .05); },
    };
  })();
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, snd.unlock, { passive: true }));
  window.SPF = Object.assign(window.SPF || {}, { snd });

  /* ---------- 开场 ---------- */
  function playIntro(onDone) {
    let dead = false, finished = false;
    const body = document.body;
    body.classList.add('intro-on');
    body.classList.remove('intro-reveal');

    const ov = el('div', 'intro');
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', '开场动画：拆开苏鹏飞的简历快递');
    const tape = '<span>AI 落地 · 小心轻放 · AI 落地 · 小心轻放 · AI 落地 · 小心轻放 ·</span>';
    ov.innerHTML = `
      <div class="intro-spot"></div>
      <div class="intro-head"><p class="k">派送中</p><h2>你的快递<br>到了。</h2><p class="en">A parcel for you.</p></div>
      <div class="stage">
        <div class="ground"></div>
        <div class="shadow"></div>
        <div class="bar"><i></i></div>
        <div class="bar-txt"><span>正在派送：苏鹏飞的简历</span><b>LOADING 0%</b></div>
        <div class="boxwrap"><div class="box3d">
          <div class="f fb bottom kraft"></div><div class="f fb bottom inner"></div>
          <div class="f fw back kraft"></div><div class="f fw back inner"></div>
          <div class="f fd left kraft"><div class="tape-v"></div></div><div class="f fd left inner"></div>
          <div class="f fd right kraft"><div class="tape-v"></div></div><div class="f fd right inner"></div>
          <div class="f fw front kraft">
            <div class="lbl">
              <div class="t">AI · 交付 · 01<small>SPF-AI-0001</small></div>
              <div class="bc"></div>
              <p class="to"><i>收</i><b></b></p>
              <p><i>寄</i>苏鹏飞</p>
              <p><i>品名</i>AI 解决方案与交付 ×1</p>
              <p class="in">内含：5 项擅长 · 3 个项目 · 简历 1 份</p>
            </div>
            <div class="fragile">↑↑<br>易碎</div>
          </div>
          <div class="f fw front inner"></div>
          <div class="flap bk"><div class="o kraft"><div class="tape-h">${tape}</div></div><div class="i inner"></div></div>
          <div class="flap fr"><div class="o kraft"><div class="tape-h">${tape}</div></div><div class="i inner"></div><span class="slit"></span><i class="mk a"></i><i class="mk b"></i></div>
        </div></div>
        <div class="dong">咚!</div>
      </div>
      <div class="fx"></div>
      <div class="trail"></div><div class="knob" role="button" tabindex="0" aria-label="划开胶带"></div><div class="hand">👆</div>
      <div class="intro-hint"></div>
      <div class="intro-ui"><button class="intro-skip" type="button">跳过 →</button><button class="intro-sound" type="button"></button></div>`;
    body.appendChild(ov);

    const stage = $('.stage', ov), head = $('.intro-head', ov), fx = $('.fx', ov), hint = $('.intro-hint', ov);
    const knob = $('.knob', ov), hand = $('.hand', ov), trail = $('.trail', ov), box = $('.boxwrap', ov), box3d = $('.box3d', ov);
    const soundBtn = $('.intro-sound', ov);
    const paintSound = () => { soundBtn.textContent = snd.on ? '♪ 声音开' : '♪ 声音关'; };
    paintSound();
    soundBtn.addEventListener('click', e => { e.stopPropagation(); snd.toggle(); paintSound(); });
    $('.intro-skip', ov).addEventListener('click', e => { e.stopPropagation(); finish(true); });
    const onKey = e => { if (e.key === 'Escape') finish(true); };
    addEventListener('keydown', onKey);

    // 舞台缩放（手机）
    const narrow = innerWidth < 640, BAR = narrow ? 190 : 280;
    stage.classList.toggle('narrow', narrow);
    const fit = () => stage.style.setProperty('--k', Math.min(1, (innerWidth - 16) / (narrow ? 460 : 720), innerHeight / 640).toFixed(3));
    fit(); addEventListener('resize', fit);
    const K = () => parseFloat(stage.style.getPropertyValue('--k')) || 1;

    const runner = makeRunner(.6);
    stage.appendChild(runner.el);
    const bubble = el('div', 'bubble'); stage.appendChild(bubble);
    let rx = -BAR, ry = 0;
    const placeRunner = (x, down = 0) => { rx = x; ry = down; runner.el.style.left = (x - runner.w / 2) + 'px'; runner.el.style.top = (-runner.h + 4 + down) + 'px'; };
    const say = (txt) => {
      if (!txt) { bubble.classList.remove('on'); return; }
      bubble.textContent = txt; bubble.style.left = rx + 'px'; bubble.style.top = (-runner.h - 2 + ry) + 'px'; bubble.classList.add('on');
    };
    const setHead = (no, word, big) => { $('.k', head).textContent = word; head.classList.toggle('big', !!big); };

    const wait = ms => new Promise((res, rej) => setTimeout(() => (dead ? rej('skip') : res()), ms));
    const center = n => { const r = n.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };

    function finish(skipped) {
      if (finished) return; finished = true; dead = true;
      store.set('sessionStorage', 'spf-intro', '1');
      removeEventListener('keydown', onKey); removeEventListener('resize', fit);
      runner.stop();
      knob.classList.remove('on'); hand.style.opacity = 0; trail.classList.remove('on');
      const slip = $('.slip', fx), av = $('.avatar-box');
      if (slip && av && !skipped) {
        const a = av.getBoundingClientRect(), s = slip.getBoundingClientRect();
        slip.animate([{ transform: slip.style.transform, opacity: 1 },
          { transform: `translate(${a.left + a.width / 2 - s.width / 2}px, ${a.top + a.height / 2 - s.height / 2}px) scale(.2) rotate(-8deg)`, opacity: 0 }],
          { duration: 650, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' });
      }
      ov.classList.add('out');
      body.classList.remove('intro-on'); body.classList.add('intro-reveal');
      setTimeout(() => { ov.remove(); body.classList.remove('intro-reveal'); }, 900);
      onDone && onDone();
    }

    /* 碎纸 */
    const COLORS = ['#ffd66e', '#f6f2ea', '#efe4cc', '#d9b273', '#ffffff', '#ffcf3f'];
    function shred(x, y) {
      const s = el('div', 'shred'); const k = K();
      s.style.width = rand(3, 6) * k + 'px'; s.style.height = rand(10, 22) * k + 'px';
      s.style.background = COLORS[(Math.random() * COLORS.length) | 0];
      s.style.transform = `translate(${x}px, ${y}px)`; fx.appendChild(s); return s;
    }
    function fly(node, x0, y0, x1, y1, peak, dur, delay = 0, r = 540) {
      const rz = rand(-r, r);
      return node.animate([
        { transform: `translate(${x0}px, ${y0}px) rotate(0deg)`, easing: 'cubic-bezier(.2,.7,.4,1)' },
        { transform: `translate(${(x0 + x1) / 2}px, ${Math.min(y0, y1) - peak}px) rotate(${rz / 2}deg)`, easing: 'cubic-bezier(.6,0,.9,.5)', offset: .45 },
        { transform: `translate(${x1}px, ${y1}px) rotate(${rz}deg)` },
      ], { duration: dur, delay, fill: 'forwards' });
    }

    /* 划胶带 */
    function cut() {
      return new Promise(resolve => {
        let p = 0, dragging = false, done = false, lastT = 0, lastP = 0, demoTimer, autoTimer, demoAnim;
        const slit = $('.slit', ov), A = () => center($('.mk.a', ov)), B = () => center($('.mk.b', ov));
        const place = () => {
          const a = A(), b = B(), x = a.x + (b.x - a.x) * p, y = a.y + (b.y - a.y) * p;
          knob.style.transform = `translate(${x}px, ${y}px)`; knob.style.left = '0'; knob.style.top = '0';
          knob.style.transform = ''; knob.style.left = x + 'px'; knob.style.top = y + 'px';
          const len = Math.hypot(b.x - x, b.y - y), ang = Math.atan2(b.y - y, b.x - x);
          trail.style.width = len + 'px'; trail.style.transform = `translate(${x}px, ${y}px) rotate(${ang}rad)`;
        };
        const setP = v => {
          if (v <= p) return; p = Math.min(1, v);
          slit.style.transform = `translateZ(-1px) scaleX(${p})`; place();
          if (p >= .97 && !done) { done = true; p = 1; slit.style.transform = 'translateZ(-1px) scaleX(1)'; end(); }
        };
        const zipText = () => {
          const z = el('div', 'zip', 'zzzip'); const c = center(knob);
          z.style.left = c.x + 10 + 'px'; z.style.top = c.y - 40 + 'px'; ov.appendChild(z);
          z.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none', offset: .3 }, { opacity: 0, transform: 'translateY(-14px)' }], { duration: 700 }).onfinish = () => z.remove();
        };
        let lastZipText = 0;
        const proj = (x, y) => {
          const a = A(), b = B(), vx = b.x - a.x, vy = b.y - a.y;
          const t = ((x - a.x) * vx + (y - a.y) * vy) / (vx * vx + vy * vy);
          const px = a.x + vx * t, py = a.y + vy * t;
          return { t, off: Math.hypot(x - px, y - py) };
        };
        const stopDemo = () => { clearTimeout(demoTimer); clearTimeout(autoTimer); if (demoAnim) demoAnim.cancel(); hand.style.opacity = 0; };
        const arm = () => {
          stopDemo();
          demoTimer = setTimeout(demo, 5000);
          autoTimer = setTimeout(auto, 8500);
        };
        function demo() {
          if (done || dead) return;
          const a = A(), b = B();
          hint.innerHTML = '像这样<b>按住黄点往右拖</b>';
          demoAnim = hand.animate([
            { opacity: 0, transform: `translate(${a.x}px, ${a.y + 6}px)` },
            { opacity: 1, transform: `translate(${a.x}px, ${a.y}px)`, offset: .15 },
            { opacity: 1, transform: `translate(${b.x}px, ${b.y}px)`, offset: .8 },
            { opacity: 0, transform: `translate(${b.x}px, ${b.y}px)` },
          ], { duration: 1500, iterations: Infinity, easing: 'ease-in-out' });
        }
        function auto() {
          if (done || dead) return; stopDemo();
          hint.innerHTML = '帮你划开了';
          const p0 = p, t0 = performance.now();
          (function step(now) {
            if (dead || done) return;
            const t = Math.min(1, (now - t0) / 1000), v = p0 + (1 - p0) * (t * t * (3 - 2 * t));
            if (Math.random() < .5) snd.zip(2.2);
            if (now - lastZipText > 380) { lastZipText = now; zipText(); }
            setP(t >= 1 ? 1 : v);
            if (!done) requestAnimationFrame(step);
          })(t0);
        }
        function down(e) {
          if (done || e.target.closest('.intro-ui')) return;
          const c = center(knob), { t, off } = proj(e.clientX, e.clientY);
          if (Math.hypot(e.clientX - c.x, e.clientY - c.y) > 70 * Math.max(.7, K()) && !(off < 40 && t >= p - .1 && t <= p + .25)) return;
          dragging = true; stopDemo(); hint.innerHTML = '继续，<b>拖到头</b>';
          lastT = performance.now(); lastP = p; try { ov.setPointerCapture(e.pointerId); } catch (_) {}
          e.preventDefault();
        }
        function move(e) {
          if (!dragging || done) return;
          const { t } = proj(e.clientX, e.clientY), now = performance.now();
          if (t > p) {
            const len = Math.hypot(B().x - A().x, B().y - A().y);
            const speed = ((t - lastP) * len) / Math.max(8, now - lastT);   // px/ms
            if (now - lastT > 40) { snd.zip(speed); lastT = now; lastP = t; }
            if (now - lastZipText > 450 && speed > .3) { lastZipText = now; zipText(); }
            setP(t);
          }
        }
        function up() { if (!dragging) return; dragging = false; if (!done) { hint.innerHTML = '没划完，<b>接着拖</b>'; arm(); } }
        function key(e) { if ((e.key === 'Enter' || e.key === ' ') && document.activeElement === knob) { e.preventDefault(); auto(); } }
        function end() {
          stopDemo(); knob.classList.remove('on'); trail.classList.remove('on'); hint.classList.remove('on');
          ov.removeEventListener('pointerdown', down); ov.removeEventListener('pointermove', move);
          ov.removeEventListener('pointerup', up); ov.removeEventListener('pointercancel', up); knob.removeEventListener('keydown', key);
          resolve();
        }
        ov.addEventListener('pointerdown', down); ov.addEventListener('pointermove', move);
        ov.addEventListener('pointerup', up); ov.addEventListener('pointercancel', up); knob.addEventListener('keydown', key);
        place(); knob.classList.add('on'); trail.classList.add('on');
        hint.innerHTML = '按住<b>黄点</b>，沿胶带拖过去'; hint.classList.add('on');
        arm();
      });
    }

    async function timeline() {
      /* 1 加载：小人抱着箱子沿进度条跑 */
      placeRunner(-BAR); runner.run();
      const bar = $('.bar i', stage), pct = $('.bar-txt b', stage);
      let loaded = false;
      const img = new Image(); img.onload = img.onerror = () => { loaded = true; }; img.src = runner.el.style.backgroundImage || './assets/runner.png';
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => {});
      const t0 = performance.now(), MIN = 2300;
      await new Promise((res, rej) => {
        let shown = 0;
        (function step(now) {
          if (dead) return rej('skip');
          const target = Math.min((now - t0) / MIN, loaded ? 1 : .9);
          shown += (target - shown) * .18; if (target >= 1 && shown > .995) shown = 1;
          bar.style.width = shown * 100 + '%'; pct.textContent = 'LOADING ' + Math.round(shown * 100) + '%';
          placeRunner(-BAR + 2 * BAR * shown);
          if (shown >= 1) return res();
          requestAnimationFrame(step);
        })(t0);
      });
      pct.textContent = '已送达 ✓';
      await wait(250);

      /* 2 到货：箱子从天而降，小人按门铃 */
      // 走到按门铃的位置（手机上站到箱子右前方）
      runner.el.style.transition = 'left .4s linear, top .4s linear'; runner.el.classList.add('flip');
      narrow ? placeRunner(150, 46) : placeRunner(246, 0);
      await wait(410); runner.el.style.transition = ''; runner.el.classList.remove('flip');
      runner.frame(4); stage.classList.add('unbar'); ov.classList.add('lit');
      setHead('02', '到货', true);
      box.classList.add('drop');
      await wait(470);
      snd.thump(); ov.classList.add('shake'); stage.classList.add('landed'); $('.dong', stage).classList.add('on');
      const g = center($('.ground', stage));
      for (let i = 0; i < 16; i++) { const s = shred(g.x + rand(-150, 150) * K(), g.y - 4); s.style.background = 'rgba(200,170,120,.5)'; s.style.width = s.style.height = rand(3, 6) * K() + 'px'; s.style.borderRadius = '50%';
        fly(s, g.x + rand(-150, 150) * K(), g.y - 4, g.x + rand(-260, 260) * K(), g.y + rand(-8, 4), rand(10, 40), 600).onfinish = () => s.remove(); }
      await wait(420); ov.classList.remove('shake');
      await wait(420);
      runner.frame(5); say('叮咚～您的快递到了'); snd.ding();
      await wait(500);
      const toB = $('.lbl .to b', ov), name = toName || '正在看这页的你';
      for (const ch of name) { toB.textContent += ch; await wait(70); }
      await wait(900);

      /* 3 划开胶带 */
      say(''); runner.frame(4);
      setHead('03', '划开胶带', true);
      await cut();
      if (dead) return;

      /* 4 开箱：盖子弹开，碎纸喷出，小人被埋又钻出来 */
      setHead('04', '开箱', !narrow);
      box3d.classList.add('open'); snd.pop();
      const a = center($('.mk.a', ov)), b = center($('.mk.b', ov)), o = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const gr = center($('.ground', stage)), k = K();
      const rr = runner.el.getBoundingClientRect();
      for (let i = 0; i < 70; i++) {
        const s = shred(o.x, o.y);
        fly(s, o.x + rand(-60, 60) * k, o.y, gr.x + rand(-330, 330) * k, gr.y - rand(0, 8), rand(90, 260) * k, rand(900, 1400), rand(0, 250));
      }
      const pile = [];
      for (let i = 0; i < 46; i++) {
        const s = shred(o.x, o.y); s.style.width = rand(5, 8) * k + 'px'; s.style.height = rand(16, 26) * k + 'px';
        const ly = rr.bottom - 4 - Math.pow(Math.random(), .8) * rr.height * .95;
        const lx = rr.left + rr.width * rand(.18, .82);
        fly(s, o.x + rand(-40, 40) * k, o.y, lx, ly, rand(80, 180) * k, rand(800, 1150), rand(80, 380), 200);
        pile.push({ s, lx, ly });
      }
      // 卡片扇形飞出
      const items = [['擅长', 'AI 方案设计'], ['擅长', '项目交付'], ['擅长', 'Agent 搭建'], ['擅长', 'AI 接业务'], ['擅长', '0→1 做产品'],
        ['项目', 'AI 选品平台'], ['项目', '短视频投流'], ['项目', '多 Agent 助理']];
      const cards = items.map(([tag, t], i) => {
        const c = el('div', 'pcard' + (tag === '项目' ? ' pj' : ''), `<i>${tag}</i><br>${t}`); fx.appendChild(c);
        const ang = (-78 + (156 / (items.length - 1)) * i) * Math.PI / 180, R = (i % 2 ? 225 : 185) * k;
        const cw = 108, x1 = o.x + Math.sin(ang) * R - cw / 2, y1 = Math.max(56, o.y - Math.cos(ang) * R * .7 - 20 * k);
        c.animate([
          { transform: `translate(${o.x - cw / 2}px, ${o.y}px) scale(.2) rotate(0deg)`, opacity: 0 },
          { transform: `translate(${x1}px, ${y1}px) scale(${k}) rotate(${ang * 20}deg)`, opacity: 1 },
        ], { duration: 650, delay: 120 + i * 55, easing: 'cubic-bezier(.2,1.3,.4,1)', fill: 'forwards' });
        return c;
      });
      await wait(1450);
      runner.el.classList.add('wiggle'); snd.blip();
      await wait(700);
      runner.el.classList.remove('wiggle');
      pile.forEach(({ s, lx, ly }) => {
        const dir = lx < rr.left + rr.width / 2 ? -1 : 1;
        s.getAnimations().forEach(an => an.cancel());
        fly(s, lx, ly, lx + dir * rand(40, 170) * k, rr.bottom - rand(2, 8), rand(40, 110) * k, rand(500, 800));
      });
      snd.boing(); runner.frame(7);
      runner.el.animate([{ transform: 'translateY(0)' }, { transform: `translateY(-46px)`, offset: .45, easing: 'ease-in' }, { transform: 'translateY(0)' }],
        { duration: 520, easing: 'ease-out' });
      say('我在这儿！');
      await wait(1100);

      /* 5 签收：装箱单升起，小人举牌，盖章 */
      say('');
      setHead('05', '签收', !narrow);
      cards.forEach((c, i) => c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: i * 25, fill: 'forwards' }));
      const slip = el('div', 'slip', `<h3>装箱单<small>SPF-AI-0001</small></h3>
        <p><span>擅长</span><span>×5</span></p><p><span>项目</span><span>×3</span></p><p><span>简历 PDF</span><span>×1</span></p>
        <p class="to"><span></span></p><div class="stamp">已签收</div>`);
      $('.to span', slip).textContent = '收件：' + name;
      fx.appendChild(slip);
      const sw = 230 * k, sx = innerWidth / 2 - 115, sy = Math.max(70, o.y - 300 * k);
      slip.style.transform = `translate(${sx}px, ${sy}px) scale(${Math.max(k, .8)})`;
      slip.animate([{ transform: `translate(${sx}px, ${o.y}px) scale(.3)`, opacity: 0 }, { transform: slip.style.transform, opacity: 1 }],
        { duration: 600, easing: 'cubic-bezier(.2,1.2,.4,1)' });
      snd.whoosh(); void sw;
      runner.frame(6);
      await wait(800);
      $('.stamp', slip).classList.add('on');
      await wait(260); snd.stamp(); ov.classList.add('shake');
      await wait(1300);
      finish(false);
    }
    timeline().catch(() => {});
  }

  /* ---------- 页面上的小人向导 ---------- */
  let buddy = null;
  function startBuddy(fromIntro) {
    if (buddy || store.get('localStorage', 'spf-buddy') === 'off') return;
    const small = innerWidth < 600;
    const r = makeRunner(small ? .3 : .4);
    const wrap = el('div', 'buddy');
    wrap.style.setProperty('--rs', small ? .3 : .4);
    const bub = el('div', 'bubble'), x = el('button', 'buddy-x', '×');
    x.type = 'button'; x.setAttribute('aria-label', '关掉小人'); r.el.setAttribute('role', 'button'); r.el.setAttribute('aria-label', '像素小人');
    wrap.append(bub, r.el, x); document.body.appendChild(wrap);
    let cur = 0, busy = null, bubT = null, lineI = 0;
    const home = () => innerWidth - r.w - 14;
    const say = (t, ms = 2200) => {
      clearTimeout(bubT); bub.textContent = t; bub.classList.add('on');
      // 小人站在屏幕边上时，把气泡往里挪，箭头仍指着小人
      const box = wrap.getBoundingClientRect(), c = box.left + box.width / 2, half = bub.offsetWidth / 2;
      const shift = Math.min(0, innerWidth - 10 - (c + half)) || Math.max(0, 10 - (c - half));
      bub.style.marginLeft = shift + 'px'; bub.style.setProperty('--ax', `calc(50% - ${shift}px)`);
      bubT = setTimeout(() => bub.classList.remove('on'), ms);
    };
    const go = (tx, then) => {
      tx = Math.max(8, Math.min(innerWidth - r.w - 8, tx));
      const dist = Math.abs(tx - cur);
      clearTimeout(busy);
      if (reduce || dist < 4) { cur = tx; wrap.style.transition = 'none'; wrap.style.transform = `translateX(${cur}px)`; then && then(); return; }
      r.el.classList.toggle('flip', tx < cur); r.run(); wrap.classList.add('moving');
      const dur = dist / 320;
      wrap.style.transition = `transform ${dur}s linear`; wrap.style.transform = `translateX(${tx}px)`; cur = tx;
      busy = setTimeout(() => { r.el.classList.remove('flip'); r.frame(4); wrap.classList.remove('moving'); then && then(); }, dur * 1000);
    };
    const wave = (t) => { if (wrap.classList.contains('moving')) return; r.frame(7); if (t) say(t); clearTimeout(busy); busy = setTimeout(() => r.frame(4), 1400); };

    // 入场：从左边跑进来
    cur = fromIntro && !reduce ? -r.w : home();
    wrap.style.transition = 'none'; wrap.style.transform = `translateX(${cur}px)`;
    requestAnimationFrame(() => requestAnimationFrame(() => go(home(), () => wave(fromIntro ? '点我，可以问我问题 👋' : '有问题？点我问 👋'))));

    const names = { about: '这里是「关于我」', work: '往下滚，看包裹怎么送到你这', projects: '三个项目都在这', skills: '技能和教育在这' };
    document.querySelectorAll('[data-nav-link], [data-go]').forEach(n => n.addEventListener('click', () => {
      const page = n.dataset.navLink || n.dataset.go;
      const navBtn = $(`[data-nav-link="${page}"]`) || n;
      const c = navBtn.getBoundingClientRect();
      go(c.left + c.width / 2 - r.w / 2, () => wave(names[page]));
    }));
    document.querySelectorAll('.quick-contact a, .contact-link, .pdf-btn').forEach(n => n.addEventListener('mouseenter', () => {
      wave(/pdf/i.test(n.className) || n.hasAttribute('download') ? 'PDF 简历，一键下载' : '电话、邮箱都能找到我');
    }));
    // 点小人：打开「问像素版的我」对话框；对话框开着时再戳他，会说些闲话
    const lines = ['我是像素版的 Joker', '这个网页是我和我的 AI 助理一起做的', '点上面的导航，我带你逛', '想再看一遍开场？侧栏有「重播」'];
    const dot = el('span', 'hint-dot', '?'); wrap.appendChild(dot);
    let pokes = [], chat = null;
    r.el.addEventListener('click', () => {
      snd.blip();
      if (!chat || chat.panel.hidden) { dot.remove(); chat = chat || makeChat(); chat.open(); wave(); return; }
      const now = Date.now(); pokes = pokes.filter(t => now - t < 2500); pokes.push(now);
      if (pokes.length >= 4) { pokes = []; r.el.classList.remove('jump'); void r.el.offsetWidth; r.el.classList.add('jump'); say('再戳就要收你运费了 😆'); snd.boing && snd.boing(); return; }
      wave(lines[lineI++ % lines.length]);
    });

    function makeChat() {
      const panel = el('div', 'chat');
      panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', '问像素版的我');
      panel.innerHTML = '<div class="chat-head"><div>问像素版的我<small>答案都是我本人写好的，放心问</small></div><button type="button" class="chat-x" aria-label="关闭">×</button></div><div class="chat-log" aria-live="polite"></div><div class="chat-qs"></div>';
      document.body.appendChild(panel);
      const log = $('.chat-log', panel), qsBox = $('.chat-qs', panel);
      const contact = [['tel:15759388900', '📞 15759388900'], ['mailto:179369161@qq.com', '✉️ 179369161@qq.com'], ['./苏鹏飞-个人简历.pdf', '⬇ PDF 简历', 1]];
      const roleQ = {
        sol: ['为什么适合解决方案 / 售前？', '售前到招标这条线我完整跑过：和院校客户交流需求、做方案演示，协助完成项目申报材料和报价测算，梳理采购需求和技术参数，跟到招标挂网；中标后再按招标参数交付验收。'],
        fde: ['为什么适合 AI 交付 / FDE？', '院校和会展客户的 AI 项目，从需求调研、方案设计、私有化部署、教师培训到上线验收，都是我全程负责，项目已通过客户验收。在本地 GPU 服务器部署开源模型、解决算力调度这类现场问题，我也自己上手。'],
        dev: ['为什么适合 Agent / 全栈开发？', '10 年全栈研发背景，TypeScript、Vue、React、Node.js、Python 都在用。熟悉多 Agent 协作、Skill / Workflow、MCP 工具接入和 RAG；工作之外自己搭了一套多 Agent 助理，周报、待办、信息整理都交给它处理。'],
        pm: ['为什么适合 AI 产品？', '从电商团队的实际痛点出发，独立完成 Shopee ERP 的需求、原型和开发，经营驾驶舱已上线；还为公司 OA 做了 AI 报销助手。我习惯先做 MVP 验证，上线后按反馈迭代。'],
        ec: ['为什么适合跨境电商？', '跟过 Shopee 店铺运营，选品、上架、广告、活动都做过；还自己做了 AI 选品与商品 Listing 生成平台和 AI 电商短视频与投流自动化，把选品、上架、剪素材、建投放计划变成批量处理。'],
      };
      const base = [
        ['你现在在做什么？', '在颜值立方做研发项目经理：负责公司 AI 项目的售前方案和落地交付，带项目小组分工推进；同时是内部电商系统的产品负责人兼主开发。'],
        ['说一个印象深的项目？', '多语种语料库项目。我先调研可行路径，用小样跑通多语种采集、语音转写和机器翻译流程，确认效果后再搭成 GPU 批量产线。先做 POC 验证，再规模化，是我做 AI 项目的习惯。'],
        ['下班后在折腾什么？', '主要在做自媒体：运营自己的 AI 公众号「SupF说AI」，顺手给自己搭了一套写作工作台，每天自动抓 AI 热点、对照对标号给出选题，写稿、改稿、复盘都在里面做。另外养了一队 AI 助理，周报、待办、微信群干货小结都交给它们。这个网页简历，也是我和它们一起做出来的。'],
        ['什么时候能到岗？', '目前在职，到岗时间可以协商。想细聊的话，直接联系我：', contact],
        ['怎么联系你？', '电话、邮箱都可以，PDF 简历也能直接下载：', contact],
      ];
      let busyChat = false;
      function paintQs() {
        const role = new URLSearchParams(location.search).get('role');
        const list = (roleQ[role] ? [roleQ[role]] : []).concat(base);
        qsBox.innerHTML = '';
        list.forEach(q => {
          const b = el('button', null, q[0]); b.type = 'button';
          if (log.querySelector(`[data-q="${CSS.escape(q[0])}"]`)) b.disabled = true;
          b.addEventListener('click', () => ask(q, b));
          qsBox.appendChild(b);
        });
      }
      function add(cls, text) { const m = el('div', 'msg ' + cls); m.textContent = text; log.appendChild(m); log.scrollTop = log.scrollHeight; return m; }
      function ask(q, btn) {
        if (busyChat) return; busyChat = true; btn.disabled = true;
        add('you', q[0]).dataset.q = q[0];
        const m = add('me typing', ''); let i = 0;
        r.frame(7); clearTimeout(busy);
        const step = () => {
          if (i < q[1].length) { i += reduce ? q[1].length : 2; m.textContent = q[1].slice(0, i); log.scrollTop = log.scrollHeight; if (i % 16 === 0) snd.blip(); setTimeout(step, 28); return; }
          m.classList.remove('typing'); r.frame(4); busyChat = false;
          if (q[2]) { const acts = el('div', 'msg-acts'); q[2].forEach(([h, t, dl]) => { const a = el('a', null, t); a.href = h; if (dl) a.setAttribute('download', ''); acts.appendChild(a); }); m.appendChild(acts); log.scrollTop = log.scrollHeight; }
        };
        setTimeout(step, 380);
      }
      $('.chat-x', panel).addEventListener('click', () => { panel.hidden = true; });
      addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden && !document.body.classList.contains('intro-on')) panel.hidden = true; });
      let greeted = false;
      return {
        panel,
        open() {
          panel.hidden = false; paintQs();
          if (!greeted) { greeted = true; add('me', toName ? `你好，${toName}的朋友 👋 想了解我什么，点下面的问题就行。` : '你好 👋 想了解我什么，点下面的问题就行。'); }
        },
      };
    }
    x.addEventListener('click', () => { store.set('localStorage', 'spf-buddy', 'off'); stopBuddy(); paintTools(); });
    addEventListener('resize', () => go(home()));
    // 闲着的时候偶尔挥手
    const idle = setInterval(() => { if (!document.hidden && !wrap.classList.contains('moving') && Math.random() < .5) wave(); }, 11000);
    buddy = { wrap, r, idle, say, wave, get chat() { return chat; } };
    window.SPF = Object.assign(window.SPF || {}, { buddySay: t => wave(t) });
  }
  function stopBuddy() { if (!buddy) return; if (buddy.chat) buddy.chat.panel.remove(); clearInterval(buddy.idle); buddy.r.stop(); buddy.wrap.remove(); buddy = null; }

  /* 侧栏：重播开场 / 小人开关 */
  let toolsEl = null;
  function paintTools() {
    if (!toolsEl) return;
    $('.t-buddy', toolsEl).textContent = store.get('localStorage', 'spf-buddy') === 'off' ? '☺ 召回小人' : '☺ 收起小人';
  }
  function mountTools() {
    const host = $('.sidebar-info_more'); if (!host) return;
    toolsEl = el('div', 'intro-tools', '<button type="button" class="t-replay">↻ 重播开场</button><button type="button" class="t-buddy"></button>');
    host.appendChild(toolsEl); paintTools();
    $('.t-replay', toolsEl).addEventListener('click', () => { stopBuddy(); window.scrollTo(0, 0); playIntro(() => startBuddy(true)); });
    $('.t-buddy', toolsEl).addEventListener('click', () => {
      const off = store.get('localStorage', 'spf-buddy') === 'off';
      store.set('localStorage', 'spf-buddy', off ? 'on' : 'off');
      off ? startBuddy(true) : stopBuddy(); paintTools();
    });
  }

  mountTools();
  const shouldPlay = qs.has('intro') || (!reduce && store.get('sessionStorage', 'spf-intro') !== '1');
  if (shouldPlay) playIntro(() => startBuddy(true)); else startBuddy(false);
})();
