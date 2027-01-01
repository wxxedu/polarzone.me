// What flies between two pages: the planet of a post and its name, from a list to the top of the post and back.
(() => {
  const links = 'a.moon, .line a, .others a', root = document.documentElement;
  const mark = (planet, name) => { for (const c of ['flies', 'flies-name']) document.querySelectorAll('.' + c).forEach((e) => e.classList.remove(c)); planet?.classList.add('flies'); name?.classList.add('flies-name'); };
  const markLink = (a) => mark(a.querySelector('.planet'), a.querySelector('b') || a.querySelector('.name'));
  const depth = (path) => { const at = path.match(/\/(blog|works)\/(?:([^/]+)\/)?(?:index\.html)?$/); return !at ? 0 : at[2] && at[2] !== 'timeline' ? 2 : 1; };
  const keep = (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch {} }, kept = (k) => { try { return JSON.parse(sessionStorage.getItem(k)); } catch {} };
  addEventListener('click', (e) => { const a = e.target.closest?.('a[href]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    const r = (a.querySelector('.planet') || a).getBoundingClientRect(); keep('flown', [r.x + r.width / 2, r.y + r.height / 2]); if (a.matches(links)) markLink(a); });
  addEventListener('pagereveal', (e) => {
    const from = window.navigation?.activation?.from?.url; if (!e.viewTransition || !from) return;
    const was = new URL(from).pathname, a = depth(was), b = depth(location.pathname), cover = document.querySelector('.cover .planet'); let middle;
    if (cover) mark(cover, document.querySelector('.cover h1'));
    else { const link = [...document.querySelectorAll(links)].find((l) => l.pathname === was); if (link) { markLink(link); const r = link.querySelector('.planet').getBoundingClientRect(); middle = [r.x + r.width / 2, r.y + r.height / 2]; } else mark(); }
    root.dataset.fly = b > a ? 'in' : b < a ? 'out' : 'level'; if (b > a) middle = kept('flown');
    if (b < a && !middle) { const p = document.querySelector(was.includes('/works/') ? '.part.works' : '.part.posts'); if (p) { const r = p.getBoundingClientRect(); middle = [r.x + r.width / 2, r.y + r.height / 2]; } }
    if (middle) { root.style.setProperty('--from-x', middle[0] + 'px'); root.style.setProperty('--from-y', middle[1] + 'px'); }
    e.viewTransition.finished.finally(() => { delete root.dataset.fly; root.style.removeProperty('--from-x'); root.style.removeProperty('--from-y'); if (!cover) mark(); });
  });
})();
