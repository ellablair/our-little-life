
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
  const opening = el('opening-song');
  if (opening) {
    // A first tap can start the song when the browser blocks audible autoplay.
    document.addEventListener('click', event => {
      if (event.target === opening || !opening.paused || opening.played.length) return;
      opening.play().catch(error => {
        if (error.name !== 'NotAllowedError') console.warn('Song playback failed', error);
      });
    }, { once: true });
  }

  const start = document.querySelector('.love-calendar').dataset.start;
  const home = document.querySelector('link[rel=canonical]').href;
  const pad = n => String(n).padStart(2, '0');
  const key = d => [d.getFullYear(), pad(d.getMonth()+1), pad(d.getDate())].join('-');
  const firstOfMonth = d => new Date(d.getFullYear(), d.getMonth(), 1);
  const fullDate = d => d.toLocaleDateString('en-US', {dateStyle:'long'});
  let today = key(new Date()), month = firstOfMonth(new Date()), selected = '', status = '';
  let entries = new Map(), opened = false;
  const milestones = [30,100,200,300,500,1000];
  const dayNumber = day => 1 + (Date.parse(day) - Date.parse(start)) / 86400000;
  const dateAtDay = n => new Date(Date.parse(start) + (n-1)*86400000).toISOString().slice(0,10);
  const validStart = /^\d{4}-\d{2}-\d{2}$/.test(start) && Number.isFinite(Date.parse(start));
  function milestone(day) {
    if (!validStart || day <= start) return '';
    if (day.slice(5) === start.slice(5)) return 'Our anniversary';
    return milestones.includes(dayNumber(day)) ? dayNumber(day)+' days together' : '';
  }
  function updateMilestone() {
    const card = el('love-milestone');
    if (!card || !validStart) return;
    const candidates = milestones.map(n => ({day:dateAtDay(n),title:n+' days together'}));
    const y = Math.max(Number(today.slice(0,4)), Number(start.slice(0,4))+1);
    for (let year=y; year<=y+1; year++) {
      const d = year+start.slice(4);
      if (Number.isFinite(Date.parse(d))) candidates.push({day:d,title:'Our anniversary'});
    }
    const next = candidates.filter(x=>x.day>today).sort((a,b)=>a.day.localeCompare(b.day))[0];
    if (!next) { card.hidden=true; return; }
    card.hidden=false;
    el('milestone-title').textContent=next.title;
    el('milestone-date').textContent=fullDate(new Date(next.day+'T12:00:00'));
    el('milestone-left').textContent=Math.round((Date.parse(next.day)-Date.parse(today))/86400000);
    const percent=Math.max(0,Math.min(100,100*dayNumber(today)/dayNumber(next.day)));
    el('milestone-bar').style.width=percent+'%';
    card.querySelector('.milestone-progress')?.setAttribute('aria-valuenow',String(Math.round(percent)));
  }
  function marker(kind) {
    const icon=document.createElement('i');
    icon.className='love-icon '+kind+'-icon';
    icon.setAttribute('aria-hidden','true');
    return icon;
  }
  function collect(root, base) {
    const result = new Map();
    const index = root.getElementById('calendar-entries');
    const cards = index ? index.content.querySelectorAll('a[data-date]') : root.querySelectorAll('#journal .entry-card, #moments .moment, #workshop .workshop-entry[data-date]');
    for (const card of cards) {
      const day = card.dataset.date;
      if (!day) continue;
      const url = new URL(card.getAttribute('href'), base);
      if (!['http:', 'https:'].includes(url.protocol)) continue;
      if (!result.has(day)) result.set(day, []);
      result.get(day).push({url:url.href, title:card.dataset.entryTitle || card.querySelector('h3, strong')?.textContent || 'Open entry', kind:card.dataset.entryKind || (card.className?.includes('moment') ? 'moment' : 'journal'), photo:card.querySelector('img')?.getAttribute?.('src')});
    }
    return result;
  }
  function details() {
    const box = el('day-details');
    box.replaceChildren();
    box.removeAttribute('data-letter-state');
    if (!selected) { box.textContent=status; return; }
    const items=entries.get(selected)||[];
    const hasContent=items.length>0;
    if (!hasContent && selected!==start && !milestone(selected)) { box.textContent=status; return; }
    const isPaper=opened || !hasContent;
    box.setAttribute('data-letter-state',isPaper?'paper':'sealed');
    const heading=document.createElement('strong');
    heading.className='love-letter-date';
    heading.textContent=fullDate(new Date(selected+'T12:00:00'));
    box.append(heading);
    const subtitle=document.createElement('span');
    subtitle.className='love-letter-subtitle';
    subtitle.textContent=validStart && selected>=start ? 'Day '+dayNumber(selected)+' of us' : 'Before our story began';
    box.append(subtitle);
    if (isPaper) {
      const stamp=document.createElement('span');
      stamp.className='letter-postage';stamp.setAttribute('aria-hidden','true');
      box.append(stamp);
      const rule=document.createElement('span');
      rule.className='letter-paper-rule';rule.setAttribute('aria-hidden','true');
      rule.textContent='♥';box.append(rule);
    }
    if (hasContent && !opened) {
      const toggle=document.createElement('button');
      toggle.type='button';toggle.className='love-envelope-toggle';
      toggle.setAttribute('aria-expanded','false');
      toggle.textContent='Open our love letter';
      toggle.onclick=()=>{
        opened=true;
        details();
        box.querySelector('.love-letter-entry')?.focus();
      };
      box.append(toggle);
    }
    function note(text) {
      const p=document.createElement('p');p.className='love-letter-note';p.textContent=text;p.hidden=hasContent&&!opened;box.append(p);
    }
    if (selected===start) note('♡ The day our story began.');
    if (milestone(selected)) note('✧ '+milestone(selected)+' ♡');
    for (const entry of items) {
      const link=document.createElement('a');
      link.href=entry.url;link.className='love-letter-entry';link.hidden=!opened;
      link.setAttribute('data-kind',entry.kind);
      const icon=document.createElement('span');
      icon.className='letter-entry-icon';icon.setAttribute('aria-hidden','true');
      link.append(icon);
      const title=document.createElement('span');
      title.className='letter-entry-title';title.textContent=entry.title;
      link.append(title);
      const arrow=document.createElement('span');
      arrow.className='letter-entry-arrow';arrow.textContent='↗';arrow.setAttribute('aria-hidden','true');
      link.append(arrow);
      box.append(link);
    }
    if (status) note(status);
    if (isPaper) {
      const sign=document.createElement('div');sign.className='letter-paper-signoff';
      const intro=document.createElement('span');intro.textContent='with love,';
      const names=document.createElement('span');names.className='letter-signature';names.textContent='Ella & Blair ♡';
      sign.append(intro,names);box.append(sign);
    }
  }
  function render() {
    const days = 1 + (Date.parse(today) - Date.parse(start)) / 86400000;
    el('love-days').textContent = Number.isFinite(days) ? Math.max(0, days) : '—';
    el('month').textContent = month.toLocaleDateString('en-US',{month:'long',year:'numeric'});
    const grid = el('days');
    const focusedDay = grid.contains(document.activeElement) ? document.activeElement.dataset.day : null;
    grid.replaceChildren();
    const count = new Date(month.getFullYear(), month.getMonth()+1, 0).getDate();
    for (let n=1; n<=count; n++) {
      const date = new Date(month.getFullYear(), month.getMonth(), n), day = key(date);
      const items = entries.get(day), special=milestone(day);
      const cell = document.createElement('button');
      cell.type='button';
      cell.dataset.day=day;
      cell.tabIndex = day === (selected || (today.slice(0,7) === key(month).slice(0,7) ? today : key(month))) ? 0 : -1;
      cell.className = 'cal-day' + (items ? ' has-entry' : '') + (day === start ? ' first' : '');
      const number=document.createElement('span');number.textContent=n;cell.append(number);
      const markers=document.createElement('span');markers.className='love-day-markers';
      if (day===start) markers.append(marker('first'));
      for (const kind of new Set((items||[]).map(e=>e.kind))) markers.append(marker(kind));
      if (special) markers.append(marker('milestone'));
      cell.append(markers);
      if(special) cell.className+=' has-milestone';
      if (n === 1) cell.style.gridColumnStart = month.getDay()+1;
      if (day === today) cell.setAttribute('aria-current','date');
      {
        cell.setAttribute('aria-label',[fullDate(date), day === start ? 'Our first day' : '', items ? items.length+' entries' : '', special].filter(Boolean).join(', '));
        cell.setAttribute('aria-pressed', String(selected === day));
        cell.onclick = () => {
          grid.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed','false');
          cell.setAttribute('aria-pressed','true');
          if (selected!==day) opened=false;
          selected = day;
          for (const button of grid.querySelectorAll('button')) button.tabIndex = button === cell ? 0 : -1;
          details();
        };
      }
      grid.append(cell);
    }
    if (focusedDay) grid.querySelector('[data-day="'+focusedDay+'"]')?.focus({preventScroll:true});
    details(); updateMilestone();
  }
  function move(step) {
    month = new Date(month.getFullYear(),month.getMonth()+step,1);
    selected = ''; opened=false; render();
  }
  el('days').addEventListener('keydown', event => {
    const cell = event.target.closest?.('button[data-day]');
    if (!cell || !['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const date = new Date(cell.dataset.day+'T12:00:00');
    const offset = {ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7,Home:-date.getDay(),End:6-date.getDay()}[event.key];
    date.setDate(date.getDate()+offset);
    const target = key(date);
    if (date.getMonth() !== month.getMonth() || date.getFullYear() !== month.getFullYear()) { month=firstOfMonth(date); render(); }
    const next = el('days').querySelector('[data-day="'+target+'"]');
    for (const button of el('days').querySelectorAll('button')) button.tabIndex=button===next?0:-1;
    next?.focus();
  });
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

