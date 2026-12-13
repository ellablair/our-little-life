import { DISPLAY_BOUQUET } from './bouquet-display.mjs';
import { FURNITURE } from './model.mjs?v=bouquet-display-1';
import { collection, control, el, hero } from './pocket-ui.mjs?v=bouquet-display-1';

export function arrangementList({ world, state, section, change, refresh, selected, enabled, adjust, pack, place, footer }) {
  const placed = section === 'placed';
  if (selected && world.house.furniture.some(item => item.id === selected)) state.selected.placed = selected;
  const items = placed ? world.house.furniture.map(item => ({
    key: item.id, title: FURNITURE[item.item].name, art: 'furniture:' + item.item,
    accessibleName: FURNITURE[item.item].name + '，位置 ' + (item.x + 1) + '，' + (item.y + 1),
    source: item
  })) : Object.entries(FURNITURE).filter(([id]) => world.inventory['furniture:' + id] > 0).map(([id, def]) => ({
    key: id, title: def.name, art: 'furniture:' + id, count: world.inventory['furniture:' + id]
  }));
  return collection({
    id: 'arrangement', title: '布置小屋', world, state, section, change, refresh, items,
    showOverview: false, footer,
    categories: [['placed', '屋内家具', 'home'], ['stored', '背包家具', 'bag']],
    emptyText: placed ? '小屋还没有摆家具' : '背包里还没有家具',
    emptyHint: placed ? '在「背包家具」里挑一件，开始布置吧。' : '可以在工具台制作，或去种子铺选购。',
    detail: tile => {
      const detail = el('div');
      detail.append(hero(tile.art, tile.title, placed ? '选好位置和朝向后，点「确认摆放」。' : '选一个位置，把它放进小屋。'));
      if (placed) {
        const p = tile.source;
        detail.append(el('p', '位置 ' + (p.x + 1) + ' · ' + (p.y + 1), 'pocket-notice'));
        detail.append(control('调整位置与朝向', () => adjust(p), { enabled, key: 'arrange:' + p.id, primary: true, icon: 'furniture' }));
        detail.append(control(p.item===DISPLAY_BOUQUET?'收回信箱':'收回背包', () => pack(p), { enabled, key: 'pack:' + p.id, icon: 'bag' }));
      } else detail.append(control('摆放', () => place(tile.key), { enabled, key: 'place:' + tile.key, primary: true, icon: 'furniture' }));
      return detail;
    }
  });
}
