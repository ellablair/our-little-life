
function refreshPublishedEntries(doc) {
  for (const id of ['journal', 'moments', 'workshop']) {
    const current = document.getElementById(id), fresh = doc.getElementById(id);
    if (!current || !fresh || current.innerHTML === fresh.innerHTML) continue;
    const focused = current.contains(document.activeElement) ? document.activeElement.closest('a[href]')?.getAttribute('href') : null;
    current.replaceChildren(...Array.from(fresh.childNodes, node => document.importNode(node, true)));
    if (focused) Array.from(current.querySelectorAll('a[href]')).find(link => link.getAttribute('href') === focused)?.focus({ preventScroll: true });
  }
}

(() => {
  const el = id => document.getElementById(id);
  const start = document.querySelector('.love-calendar').dataset.start;
  const home = document.querySelector('link[rel=canonical]').href;
  const pad = n => String(n).padStart(2, '0');
  const key = d => [d.getFullYear(), pad(d.getMonth()+1), pad(d.getDate())].join('-');
  const firstOfMonth = d => new Date(d.getFullYear(), d.getMonth(), 1);
  const fullDate = d => d.toLocaleDateString('en-US', {dateStyle:'long'});
  let today = key(new Date()), month = firstOfMonth(new Date()), selected = '', status = '';
  let entries = new Map();
  function collect(root, base) {
    const result = new Map();
    for (const card of root.querySelectorAll('#journal .entry-card, #moments .moment, #workshop .workshop-entry[data-date]')) {
      const day = card.dataset.date;
      if (!day) continue;
      const url = new URL(card.getAttribute('href'), base);
      if (!['http:', 'https:'].includes(url.protocol)) continue;
      if (!result.has(day)) result.set(day, []);
      result.get(day).push({url:url.href, title:card.dataset.entryTitle || card.querySelector('h3, strong')?.textContent || 'Open entry', kind:card.dataset.entryKind});
    }
    return result;
  }
  function details() {
    const box = el('day-details');
    box.replaceChildren();
    if (selected) {
      const heading = document.createElement('strong');
      heading.textContent = fullDate(new Date(selected + 'T12:00:00'));
      box.append(heading);
    }
    if (selected === start) box.append('Our first day together ♡');
    for (const entry of entries.get(selected) || []) {
      const link = document.createElement('a');
      link.href = entry.url;
      link.textContent = entry.kind === 'project' ? 'Finished: ' + entry.title : entry.title;
      box.append(link);
    }
    if (!box.hasChildNodes()) box.textContent = status;
  }
  function render() {
    const days = 1 + (Date.parse(today) - Date.parse(start)) / 86400000;
    el('love-days').textContent = Number.isFinite(days) ? Math.max(0, days) : '—';
    el('month').textContent = month.toLocaleDateString('en-US',{month:'long',year:'numeric'});
    const grid = el('days');
    grid.replaceChildren();
    const count = new Date(month.getFullYear(), month.getMonth()+1, 0).getDate();
    for (let n=1; n<=count; n++) {
      const date = new Date(month.getFullYear(), month.getMonth(), n), day = key(date);
      const items = entries.get(day), active = items || day === start;
      const cell = document.createElement(active ? 'button' : 'span');
      cell.className = 'cal-day' + (items ? ' has-entry' : '') + (day === start ? ' first' : '');
      cell.textContent = n;
      if (n === 1) cell.style.gridColumnStart = month.getDay()+1;
      if (day === today) cell.setAttribute('aria-current','date');
      if (active) {
        cell.setAttribute('aria-label',[fullDate(date), day === start ? 'Our first day' : '', items ? items.length+' entries' : ''].filter(Boolean).join(', '));
        cell.setAttribute('aria-pressed', String(selected === day));
        cell.onclick = () => {
          grid.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed','false');
          cell.setAttribute('aria-pressed','true');
          selected = day; details();
        };
      }
      grid.append(cell);
    }
    details();
  }
  function move(step) {
    month = new Date(month.getFullYear(),month.getMonth()+step,1);
    selected = ''; render();
  }
  el('prev').onclick = () => move(-1);
  el('next').onclick = () => move(1);
  entries = collect(document, home);
  render();
  async function sync() {
    try {
      const response = await fetch(home,{cache:'no-cache',credentials:'omit'});
      if (!response.ok) throw new Error();
      const doc = new DOMParser().parseFromString(await response.text(),'text/html');
      if (!doc.querySelector('#journal') || !doc.querySelector('#moments')) throw new Error();
      entries = collect(doc, home);
      refreshPublishedEntries(doc);
      status = '';
    } catch { status = 'Live updates unavailable. Showing saved entries.'; }
    render();
  }
  sync();
  function tick() {
    const now = new Date(), nextDay = key(now);
    if (today === nextDay) return;
    if (key(month).slice(0,7) === today.slice(0,7)) month = firstOfMonth(now);
    today = nextDay; selected = ''; render();
  }
  setInterval(tick, 15000);
  window.addEventListener('focus', () => { tick(); sync(); });
})();


function markNavigation() {
  const activeHash = location.hash || '#main';
  for (const link of document.querySelectorAll('.site-header nav a')) {
    if (link.hash && link.hash === activeHash) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
window.addEventListener('hashchange', markNavigation);
markNavigation();
