import { MESSAGE_LIMIT, messageText } from './messages.mjs';
import { control, costs, el, resourceIcon } from './pocket-ui.mjs?v=glasshouse-1';
import { BOUQUET_COST } from './village-spaces.mjs?v=flower-beds-1';

const bouquet = 'flower:bouquet';
const dateFormat = new Intl.DateTimeFormat('zh-CN', {
  month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
});

export function createBouquetWorkshop(send, openSeedShop) {
  const element = el('div', null, 'pocket-content bouquet-workshop');
  const count = el('p', null, 'bouquet-count');
  const materials = el('div');
  const craft = control('扎一束花', () => send('make-bouquet'));
  const seeds = control('购买花种', openSeedShop, { key: 'flower-shop:open', icon: 'seeds' });
  seeds.hidden = true;
  const form = el('form', null, 'bouquet-letter');
  const label = el('label');
  const note = el('textarea');
  const hint = el('p', null, 'bouquet-hint');
  const status = el('p', null, 'bouquet-status');
  const submit = el('button', null, 'pocket-primary');
  let actor, available = false, draft = null, composing = false, materialCounts = '', rendered = '';

  form.autocomplete = 'off';
  note.id = 'bouquet-note';
  note.name = 'bouquet-note';
  note.rows = 3;
  note.maxLength = MESSAGE_LIMIT;
  note.placeholder = '写一句想对对方说的话…';
  label.htmlFor = note.id;
  hint.id = 'bouquet-hint';
  note.setAttribute('aria-describedby', hint.id);
  status.setAttribute('role', 'status');
  submit.type = 'submit';
  form.append(label, note, hint, submit, status);
  const title = el('div', null, 'bouquet-workshop-heading');
  const titleText = el('div');
  titleText.append(el('h3', '四季花束'), count);
  title.append(resourceIcon(bouquet), titleText);
  const actions = el('div', null, 'pocket-actions');
  actions.append(craft, seeds);
  element.append(title, materials, actions, form);

  function report(text) {
    status.textContent = text;
    status.hidden = !text;
  }
  function updateSubmit() {
    submit.disabled = !available || !note.value.trim() || composing || Boolean(draft);
  }
  note.addEventListener('input', updateSubmit);
  note.addEventListener('compositionstart', () => { composing = true; updateSubmit(); });
  note.addEventListener('compositionend', () => { composing = false; updateSubmit(); });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (submit.disabled) return;
    try {
      const value = note.value;
      const id = send('send-bouquet', { text: messageText(value) });
      if (!id) return;
      draft = { id, value };
      report('正在送出…');
      updateSubmit();
    } catch (error) {
      report(error.message);
      note.focus();
    }
  });
  report('');

  return {
    element,
    setActor(next) {
      if (actor === next) return;
      actor = next;
      note.value = '';
      draft = null;
      composing = false;
      report('');
      updateSubmit();
    },
    render(world, recipientName, enabled, busy) {
      const total = world.inventory[bouquet] || 0;
      const quantities = Object.keys(BOUQUET_COST).map(item => world.inventory[item] || 0).join(',');
      const next = JSON.stringify([recipientName, total, quantities, enabled, busy, world.flowerSeedShop]);
      if (next === rendered) return;
      rendered = next;
      if (materialCounts !== quantities) {
        materialCounts = quantities;
        materials.replaceChildren(costs(world, BOUQUET_COST));
      }
      count.textContent = '共享背包里有 ' + total + ' 束';
      seeds.hidden = !world.flowerSeedShop;
      seeds.disabled = !enabled || busy;
      craft.disabled = !enabled || busy || !Object.entries(BOUQUET_COST).every(([item, amount]) => world.inventory[item] >= amount);
      label.textContent = '给 ' + recipientName + ' 的留言';
      submit.textContent = '送花束给 ' + recipientName;
      hint.textContent = total
        ? '送出时会用掉 1 束花。对方离线也能收到。'
        : '扎好一束花后，就可以连同留言一起送出。';
      available = enabled && !busy && total > 0;
      updateSubmit();
    },
    finish(command, error = '') {
      if (command?.id !== draft?.id || !draft) return;
      if (!error && note.value === draft.value) note.value = '';
      draft = null;
      report(error || '花束和留言已送出。');
      updateSubmit();
    },
  };
}

export function bouquetInbox(gifts, people, receive, pending, canReceive, display) {
  if (!gifts.length) return el('p', '这里还没有收到花束。');
  const list = el('ul', null, 'bouquet-inbox');
  list.setAttribute('aria-label', '收到的花束');
  for (const gift of [...gifts].sort((a, b) => b.createdAt - a.createdAt)) {
    const card = el('li', null, 'bouquet-card');
    const details = el('div', null, 'bouquet-card-body');
    const date = new Date(gift.createdAt);
    const sent = el('time', dateFormat.format(date));
    sent.dateTime = date.toISOString();
    const message = el('blockquote', gift.text);
    message.dir = 'auto';
    details.append(el('h3', people[gift.actor] + ' 送来的四季花束'), sent, message);
    if (gift.openedAt == null) {
      const busy = pending.has(gift.id);
      details.append(control(busy ? '正在收下…' : '收下花束', () => receive(gift.id), {
        enabled: canReceive && !busy, key: 'bouquet:' + gift.id, primary: true,
      }));
    } else if (gift.furnitureId) {
      details.append(el('span', '已摆在主屋', 'bouquet-opened'));
    } else {
      details.append(el('span', '已收下', 'bouquet-opened'));
      if (display) details.append(control('摆到主屋', () => display(gift), {
        enabled: canReceive, key: 'display-bouquet:' + gift.id, primary: true, icon: 'furniture',
      }));
    }
    card.append(resourceIcon(bouquet), details);
    list.append(card);
  }
  return list;
}
