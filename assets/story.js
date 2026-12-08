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
