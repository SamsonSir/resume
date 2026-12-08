'use strict';

// 窄屏：展开 / 收起全部联系方式
const sidebar = document.querySelector('[data-sidebar]');
document.querySelector('[data-sidebar-btn]').addEventListener('click', () => sidebar.classList.toggle('active'));

// 分页切换，页名记在网址 # 后面，方便直接发某一页
const links = document.querySelectorAll('[data-nav-link]');
const pages = document.querySelectorAll('[data-page]');

function show(name, scroll) {
  if (![...pages].some(p => p.dataset.page === name)) name = 'about';
  pages.forEach(p => p.classList.toggle('active', p.dataset.page === name));
  links.forEach(l => l.classList.toggle('active', l.dataset.navLink === name));
  if (scroll) window.scrollTo(0, 0);
}

links.forEach(l => l.addEventListener('click', () => {
  history.replaceState(null, '', '#' + l.dataset.navLink);
  show(l.dataset.navLink, true);
}));

document.querySelectorAll('[data-go]').forEach(a => a.addEventListener('click', e => {
  e.preventDefault();
  history.replaceState(null, '', '#' + a.dataset.go);
  show(a.dataset.go, true);
}));

show(location.hash.slice(1), false);

// 按岗位看：三页共用一套状态，高亮相关条目，其余变淡；网址带 ?role=fde 时打开就高亮
const chips = document.querySelectorAll('.chip[data-role]');
const marked = document.querySelectorAll('.t[data-roles]');
function lens(role) {
  if (![...chips].some(c => c.dataset.role === role)) role = 'all';
  chips.forEach(c => {
    c.setAttribute('aria-pressed', c.dataset.role === role);
    if (c.dataset.role === role) c.parentNode.scrollLeft = Math.max(0, c.offsetLeft - c.parentNode.offsetLeft - 40);
  });
  document.body.classList.toggle('filtering', role !== 'all');
  document.body.dataset.role = role;
  marked.forEach(el => el.classList.toggle('hit', role !== 'all' && el.dataset.roles.split(' ').includes(role)));
  const u = new URL(location.href);
  if (role === 'all') u.searchParams.delete('role'); else u.searchParams.set('role', role);
  history.replaceState(null, '', u);
}
chips.forEach(c => c.addEventListener('click', () => { lens(c.dataset.role); dispatchEvent(new CustomEvent('spf:role', { detail: document.body.dataset.role })); }));
const preRole = new URLSearchParams(location.search).get('role');
if (preRole) {
  lens(preRole);
  if (!location.hash) show('work', false);
}
