/* 经历页：运单收件人、沿轨迹跑的小人、签收撒彩纸 */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const to = (new URLSearchParams(location.search).get('to') || '').replace(/\s+/g, ' ').trim().slice(0, 24);
  if (to) {
    document.querySelectorAll('[data-to]').forEach(n => { n.textContent = to; });
    document.querySelectorAll('[data-to-team]').forEach(n => { n.textContent = to; });
  }

  /* 轨迹上的小人：页面往下滚，他沿虚线往下跑，跑过的线变红 */
  const track = $('.track'), line = $('.track-line'), fill = $('.track-fill'), rn = $('.track-rn');
  if (track && rn) {
    const FW = 220;
    let k = 0, runT = null, stopT = null, lastY = -1;
    const frame = i => { rn.style.backgroundPosition = `calc(var(--rs) * ${-i * FW}px) 0`; };
    const run = () => {
      clearTimeout(stopT);
      if (!runT && !reduce) runT = setInterval(() => frame(k++ % 4), 95);
      stopT = setTimeout(() => { clearInterval(runT); runT = null; frame(4); }, 160);
    };
    function place() {
      if (!track.offsetParent) return; // 经历页没在显示
      const box = line.getBoundingClientRect();
      const h = box.height; if (!h) return;
      // 视口 45% 高度处对应的轨迹位置
      const y = Math.max(0, Math.min(h, innerHeight * .45 - box.top));
      rn.style.top = y + 'px'; fill.style.height = y + 'px';
      if (lastY >= 0 && Math.abs(y - lastY) > .5) { rn.style.transform = y < lastY ? 'scaleX(-1)' : ''; run(); }
      lastY = y;
    }
    addEventListener('scroll', place, { passive: true });
    addEventListener('resize', place);
    document.querySelectorAll('[data-nav-link="work"]').forEach(n => n.addEventListener('click', () => { lastY = -1; requestAnimationFrame(place); }));
    requestAnimationFrame(place);
  }

  /* 签收：盖章 + 撒彩纸 + 换成联系方式 */
  const btn = $('.sign-btn');
  if (btn) btn.addEventListener('click', () => {
    const card = btn.closest('.next-card');
    const snd = (window.SPF || {}).snd;
    card.classList.add('signed');
    $('.next-body', card).hidden = true;
    $('.signed-body', card).hidden = false;
    $('.signed-body a', card).focus({ preventScroll: true });
    const st = $('.wb-st'); if (st) st.textContent = '已签收';
    const stop = btn.closest('.stop'); stop.classList.add('signed'); $('.st', stop).textContent = '已签收'; $('.when', stop).textContent = '刚刚';
    setTimeout(() => snd && snd.stamp(), 250);
    snd && snd.pop();
    if (window.SPF && window.SPF.buddySay) window.SPF.buddySay('签收成功！等你联系 🎉');
    if (!reduce) confetti(card.getBoundingClientRect());
  });

  /* 项目：包裹，划开胶带才看得到里面 */
  document.documentElement.classList.add('pjs');
  const parcels = [...document.querySelectorAll('.parcel')];
  const allBtn = $('.unbox-all');
  let saidOpen = false;
  function setParcel(card, open, quiet) {
    const b = $('.unbox', card);
    if (open === card.classList.contains('open')) return;
    b.setAttribute('aria-expanded', open);
    $('.unbox-txt', b).textContent = open ? '↑ 合上' : '✂ 沿虚线拆开';
    if (open) {
      card.classList.add('opening');
      setTimeout(() => { card.classList.remove('opening'); card.classList.add('open'); }, reduce ? 0 : 420);
      const snd = (window.SPF || {}).snd;
      if (!quiet && snd) snd.pop();
      if (!quiet && !saidOpen && window.SPF && window.SPF.buddySay) { saidOpen = true; window.SPF.buddySay('里面都是我自己做的 📦'); }
    } else card.classList.remove('open', 'opening');
    syncAll();
  }
  function syncAll() {
    if (!allBtn) return;
    const n = parcels.filter(c => c.classList.contains('open') || c.classList.contains('opening')).length;
    allBtn.textContent = n === parcels.length ? '全部合上' : '全部拆开';
    const left = parcels.length - n, msg = $('.parcel-bar span');
    if (msg) msg.textContent = left ? `${left} 个包裹待拆，都是我自己做的` : '都拆开了，慢慢看';
  }
  parcels.forEach(c => $('.unbox', c).addEventListener('click', () => setParcel(c, !c.classList.contains('open') && !c.classList.contains('opening'))));
  if (allBtn) allBtn.addEventListener('click', () => {
    const openAll = allBtn.textContent === '全部拆开';
    parcels.forEach((c, i) => setTimeout(() => setParcel(c, openAll, i > 0), openAll ? i * 220 : 0));
  });
  // 按岗位看：相关的包裹自动拆开
  const openHits = () => parcels.forEach((c, i) => { if (c.classList.contains('hit')) setTimeout(() => setParcel(c, true, true), i * 180); });
  openHits();
  addEventListener('spf:role', openHits);

  /* 小人按岗位换装：像素配件叠在小人身上 */
  const P = (x, y, w, h, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`;
  const K = '#1d1a16';
  const outline = rows => rows.map(([x, y, w, h]) => P(x - 5, y - 5, w + 10, h + 10, K)).join('');
  const paint = (rows, f) => rows.map(([x, y, w, h]) => P(x, y, w, h, f)).join('');
  const helmet = [[84, 32, 52, 6], [70, 38, 80, 6], [60, 44, 100, 6], [56, 50, 108, 28]];
  const brim = [[46, 78, 128, 8]];
  const kit = {
    fde: outline(helmet) + outline(brim) + paint(helmet, '#f4c20d') + paint(brim, '#e0ad00') + P(106, 32, 8, 46, '#e0ad00') + P(76, 46, 14, 6, '#fff6c8'),
    dev: P(76, 22, 68, 7, K) + P(64, 29, 14, 7, K) + P(142, 29, 14, 7, K) + P(57, 36, 9, 58, K) + P(154, 36, 9, 58, K)
       + P(50, 90, 24, 40, K) + P(146, 90, 24, 40, K) + P(54, 94, 16, 32, '#d23a2f') + P(150, 94, 16, 32, '#d23a2f') + P(56, 97, 4, 10, '#ff8a7a') + P(152, 97, 4, 10, '#ff8a7a'),
    sol: P(141, 180, 18, 5, K) + P(141, 180, 4, 12, K) + P(155, 180, 4, 12, K)
       + P(124, 190, 52, 34, K) + P(129, 195, 42, 24, '#8a5a2b') + P(129, 203, 42, 3, '#6b4320') + P(146, 199, 8, 8, '#f4c20d'),
    pm: `<g transform="rotate(-12 74 52)">${P(58, 38, 30, 28, K)}${P(61, 41, 24, 22, '#ffe066')}${P(65, 48, 16, 3, '#b89b2a')}${P(65, 54, 11, 3, '#b89b2a')}</g>`
      + `<g transform="rotate(9 132 158)">${P(117, 144, 30, 28, K)}${P(120, 147, 24, 22, '#ff9fb4')}${P(124, 154, 16, 3, '#c0566c')}${P(124, 160, 10, 3, '#c0566c')}</g>`
      + `<g transform="rotate(-6 94 166)">${P(80, 154, 26, 24, K)}${P(83, 157, 20, 18, '#9fd8ff')}${P(86, 163, 12, 3, '#4d7cff')}</g>`,
    ec: P(66, 158, 88, 58, K) + P(71, 163, 78, 48, '#c9a26b') + P(71, 163, 78, 6, '#b48a52') + P(104, 163, 12, 48, '#f4c20d')
      + P(78, 188, 20, 16, '#fffdf6') + P(81, 192, 14, 2, K) + P(81, 197, 10, 2, K),
  };
  const svg = '<svg class="outfit" viewBox="0 0 220 250" shape-rendering="crispEdges" aria-hidden="true">'
    + Object.entries(kit).map(([k, v]) => `<g class="o-${k}">${v}</g>`).join('') + '</svg>';
  const dress = node => { if (node && !node.querySelector('.outfit')) node.insertAdjacentHTML('beforeend', svg); };
  if (rn) dress(rn);
  new MutationObserver(() => dress(document.querySelector('.buddy .rn'))).observe(document.body, { childList: true });
  const lines = {
    all: '换回日常装 👔', sol: '拎上公文包，去见客户 💼', fde: '戴好安全帽，下现场交付 ⛑️',
    dev: '戴上耳机，开始写代码 🎧', pm: '贴满便利贴，开始理需求 📝', ec: '抱上货，准备上新 📦',
  };
  addEventListener('spf:role', e => {
    const b = document.querySelector('.buddy .rn');
    if (b && !reduce) { b.classList.remove('jump'); void b.offsetWidth; b.classList.add('jump'); }
    if (window.SPF && window.SPF.buddySay) window.SPF.buddySay(lines[e.detail] || lines.all);
  });

  function confetti(rect) {
    const colors = ['#f4c20d', '#d23a2f', '#1d1a16', '#fffdf6', '#c9a26b', '#4d7cff'];
    const ox = rect.left + rect.width / 2, oy = rect.top + 30;
    for (let i = 0; i < 70; i++) {
      const p = document.createElement('i');
      p.className = 'confetti';
      p.style.background = colors[i % colors.length];
      if (i % 3 === 0) p.style.borderRadius = '50%';
      p.style.border = '1px solid #1d1a16';
      document.body.appendChild(p);
      const ang = -Math.PI / 2 + (Math.random() - .5) * 2.2;
      const v = 6 + Math.random() * 7;
      let x = ox, y = oy, vx = Math.cos(ang) * v, vy = Math.sin(ang) * v, rot = Math.random() * 360, vr = (Math.random() - .5) * 24, t = 0;
      (function tick() {
        t++; vy += .32; vx *= .985; x += vx; y += vy; rot += vr;
        p.style.transform = `translate(${x}px, ${y}px) rotate(${rot}deg) scaleY(${Math.cos(t / 6)})`;
        p.style.opacity = Math.max(0, 1 - t / 110);
        if (t < 110 && y < innerHeight + 30) requestAnimationFrame(tick); else p.remove();
      })();
    }
  }
})();
