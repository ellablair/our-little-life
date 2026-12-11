(() => {
  // These are published, same-origin, transparent sticker assets, not media uploads.
  const base = 'https://ellablair.github.io/our-little-life/assets/bunny-emojis/';
  const categories = Object.freeze([{"id":"love","label":"恋爱"},{"id":"mood","label":"心情"},{"id":"daily","label":"日常"}]);
  const definitions = Object.freeze([["love","爱你","love"],["kiss","亲亲","love"],["shy","害羞","love"],["hug","抱抱","love"],["miss","想你","love"],["cuddle","贴贴","love"],["blush","心动","love"],["goodmorning","早安","love"],["sleep","晚安","love"],["date","约会","love"],["sweetheart","宝宝","love"],["promise","拉勾","love"],["happy","开心","mood"],["sad","委屈","mood"],["angry","生气","mood"],["excited","期待","mood"],["confused","疑惑","mood"],["cheer","加油","mood"],["wink","眨眼","mood"],["laugh","大笑","mood"],["cry","哭哭","mood"],["sulk","哼哼","mood"],["surprised","惊讶","mood"],["proud","得意","mood"],["snack","吃饭","daily"],["coffee","喝咖啡","daily"],["work","忙碌","daily"],["study","学习","daily"],["tired","好累","daily"],["sorry","对不起","daily"],["thanks","谢谢","daily"],["ok","好的","daily"],["wait","等等","daily"],["bored","发呆","daily"],["sick","不舒服","daily"],["goodjob","真棒","daily"]].map(([id, label, category]) => Object.freeze({ id, label, category, url: base + id + '.svg' })));
  const byId = id => definitions.find(item => item.id === id);
  const isAsset = path => typeof path === 'string' && definitions.some(item => path === item.url || path === item.url.replace('https://ellablair.github.io', ''));
  const target = root => root?.querySelector('[data-slate-editor="true"][contenteditable="true"]');
  function inEditor(editor, range) {
    if (!editor || !range || !editor.contains(range.startContainer) || !editor.contains(range.endContainer)) return false;
    const editable = node => {
      const element = node.nodeType === 1 ? node : node.parentElement;
      const blocked = element?.closest('[contenteditable="false"]');
      return !blocked || !editor.contains(blocked);
    };
    return editable(range.startContainer) && editable(range.endContainer);
  }
  function capture(root) {
    const editor = target(root), selection = window.getSelection();
    if (!selection?.rangeCount) return null;
    const range = selection.getRangeAt(0);
    return inEditor(editor, range) ? range.cloneRange() : null;
  }
  function restore(root, range) {
    const editor = target(root);
    if (!inEditor(editor, range) || editor.getAttribute('aria-disabled') === 'true') return null;
    try {
      editor.focus({ preventScroll: true });
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      return editor;
    } catch { return null; }
  }
  function paste(root, editor, id) {
    const item = byId(id);
    if (!item || editor !== target(root) || !capture(root) || editor.getAttribute('aria-disabled') === 'true') return false;
    // The pinned Decap 3.18 rich-text editor already supports inline, void image
    // nodes and its native HTML paste handler inserts at the Slate selection.
    // In raw Markdown mode use the same image syntax as the serializer.
    const visual = !!root.querySelector('button[title="Add Component"]:not(:disabled)');
    const plain = '![' + item.label + '](' + item.url + ')';
    const html = '<p><img src="' + item.url + '" alt="' + item.label + '" /></p>';
    const values = { 'text/plain': plain, ...(visual ? { 'text/html': html } : {}) };
    let data;
    try {
      data = new DataTransfer();
      for (const [type, value] of Object.entries(values)) data.setData(type, value);
    } catch { data = { getData: type => values[type] || '', types: Object.keys(values), files: [], items: [] }; }
    let event;
    try { event = new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: data }); }
    catch { event = new Event('paste', { bubbles: true, cancelable: true }); }
    if (!event.clipboardData) {
      try { Object.defineProperty(event, 'clipboardData', { value: data }); } catch { return false; }
    }
    // Do not directly mutate the DOM or append to the saved Markdown string.
    // Native paste preserves the editor's undo history and selected position.
    return !editor.dispatchEvent(event) || event.defaultPrevented;
  }
  function picker(h, onInsert, onClose, remember, category = 'love', onCategory = () => {}) {
    const selected = categories.some(item => item.id === category) ? category : categories[0].id;
    const visible = definitions.filter(item => item.category === selected);
    return h('div', { className: 'bunny-emoji-panel', role: 'group', 'aria-label': '兔兔表情包',
        onKeyDown: event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); onClose(); } } },
      h('div', { className: 'bunny-emoji-heading' },
        h('div', { className: 'bunny-emoji-title' }, h('span', null, 'Our little bunnies'), h('small', null, '36 little feelings')),
        h('button', { type: 'button', className: 'bunny-emoji-close', 'aria-label': '关闭表情包', onMouseDown: e => e.preventDefault(), onClick: onClose }, '×')),
      h('p', { className: 'bunny-emoji-hint' }, '点选一只兔兔，插入到正文光标处。'),
      h('div', { className: 'bunny-emoji-categories', role: 'group', 'aria-label': '表情分类' },
        ...categories.map(item => h('button', { key: item.id, type: 'button', className: 'bunny-emoji-category',
          'aria-pressed': selected === item.id, onPointerDown: remember, onMouseDown: event => event.preventDefault(),
          onClick: event => { event.stopPropagation(); onCategory(item.id); } }, item.label))),
      h('div', { className: 'bunny-emoji-grid' }, ...visible.map(item =>
        h('button', { key: item.id, type: 'button', className: 'bunny-emoji-option', title: item.label,
            'aria-label': '插入' + item.label + '兔兔', onPointerDown: remember, onMouseDown: event => event.preventDefault(),
            onClick: event => { event.stopPropagation(); onInsert(item.id); } },
          h('img', { src: item.url, alt: '', width: 48, height: 48 }), h('span', null, item.label)))));
  }
  window.OursBunnyEmoji = { definitions, categories, isAsset, capture, restore, paste, picker };
})();
