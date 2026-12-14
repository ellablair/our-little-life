import { MESSAGE_LIMIT, messageText } from './messages.mjs';
import { control, costs, el, resourceIcon } from './pocket-ui.mjs?v=nemophila-1';
import { BOUQUETS, SPACE_ITEMS, bouquetName, bouquetType } from './village-spaces.mjs?v=nemophila-1';

const designs = Object.keys(BOUQUETS);
const dateFormat = new Intl.DateTimeFormat('zh-CN', {
  month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
});

export function createBouquetWorkshop(send, openSeedShop) {
  const element = el('div', null, 'pocket-content bouquet-workshop');
  const count = el('p', null, 'bouquet-count');
  const materials = el('div');
  let chosen = 'bouquet', current = null;
  const cards = el('div', null, 'garden-designs');
  cards.setAttribute('role', 'group');
  cards.setAttribute('aria-label', '选择花束');
  const recipe = el('p', null, 'garden-recipe');
  const craft = control('扎一束花', () => send('make-bouquet', selection()), {primary:true});
  function selection() { return chosen === 'bouquet' ? {} : {bouquet:chosen}; }
  const choices = designs.map(type => {
    const choice = control(bouquetName(type), () => {
      if (draft || chosen === type) return;
      chosen = type;
      report('');
      render(...current);
    }, {key:'design:' + type});
    choice.prepend(resourceIcon('flower:' + type));
    const badge = el('small');
    choice.append(badge);
    cards.append(choice);
    return {type, choice, badge};
  });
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
  const name = el('h3');
  titleText.append(name, count);
  title.append(titleText);
  const actions = el('div', null, 'pocket-actions');
  actions.append(craft, seeds);
  element.append(cards, title, recipe, materials, actions, form);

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
      const id = send('send-bouquet', { ...selection(), text: messageText(value) });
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

  function render(world, recipientName, enabled, busy) {
    current = [world, recipientName, enabled, busy];
    const local = type => world.localGarden && !world.flowerGarden && type !== 'bouquet';
    const stock = type => local(type) ? world.localGarden.inventory : world.inventory;
    const amount = type => stock(type)['flower:' + type] || 0;
    const total = amount(chosen), base = amount('bouquet');
    const inventory = stock(chosen), cost = BOUQUETS[chosen];
    const quantities = [chosen, ...Object.keys(cost).map(item => inventory[item] || 0)].join(',');
    const next = JSON.stringify([recipientName, designs.map(amount), quantities, enabled, busy,
      Boolean(world.localGarden), world.flowerSeedShop]);
    if (next === rendered) return;
    rendered = next;
    for (const {type,choice,badge} of choices) {
      choice.setAttribute('aria-pressed', String(chosen === type));
      choice.disabled = busy;
      badge.hidden = amount(type) === 0;
      badge.textContent = '×' + amount(type);
    }
    if (materialCounts !== quantities) {
      materialCounts = quantities;
      materials.replaceChildren(costs({inventory}, cost));
      title.replaceChildren(resourceIcon('flower:' + chosen), titleText);
      name.textContent = bouquetName(chosen);
      recipe.textContent = Object.keys(cost).map(item => SPACE_ITEMS[item].name).join(' ＋ ') + '  ·  各 1 朵';
    }
    count.textContent = (local(chosen) ? '本机花篮' : '共享背包') + ' · 已扎好 ' + total + ' 束';
    craft.disabled = !enabled || busy || !Object.entries(cost).every(([item,n]) => inventory[item] >= n);
    craft.textContent = '扎一束' + bouquetName(chosen);
    seeds.hidden = !world.flowerSeedShop;
    seeds.disabled = !enabled || busy;
    label.textContent = '给 ' + recipientName + ' 的留言';
    submit.textContent = '把' + bouquetName(chosen) + '送给 ' + recipientName;
    hint.textContent = local(chosen)
      ? '这些花和花券保存在本机。送出时会用掉这束花和 1 束共享四季花束（现有 ' + base + ' 束），对方离线也能收到。'
      : total ? '送出时会用掉 1 束花。对方离线也能收到。'
        : '扎好一束花后，就可以连同留言一起送出。';
    available = enabled && !busy && total > 0 && (!local(chosen) || base > 0);
    updateSubmit();
  }

  return {
    element,
    setActor(next) {
      if (actor === next) return;
      actor = next;
      chosen = 'bouquet';
      current = null;
      rendered = '';
      note.value = '';
      draft = null;
      composing = false;
      report('');
      updateSubmit();
    },
    render,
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
    const type = bouquetType(gift);
    const card = el('li', null, 'bouquet-card');
    const details = el('div', null, 'bouquet-card-body');
    const date = new Date(gift.createdAt);
    const sent = el('time', dateFormat.format(date));
    sent.dateTime = date.toISOString();
    const message = el('blockquote', gift.text);
    message.dir = 'auto';
    details.append(el('h3', people[gift.actor] + ' 送来的' + bouquetName(type)), sent, message);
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
    card.append(resourceIcon('flower:' + type), details);
    list.append(card);
  }
  return list;
}
