window.CMS_MANUAL_INIT = true;

document.addEventListener('DOMContentLoaded', () => {
  const notice = document.getElementById('editor-notice');
  const message = document.getElementById('editor-message');
  let auth;
  try {
    auth = new URL(document.body.dataset.authUrl);
    if (auth.protocol !== 'https:' || auth.username || auth.password || auth.pathname !== '/' || auth.search || auth.hash) throw new Error();
  } catch {
    message.textContent = 'Editor sign-in is being connected. Please check back shortly.';
    return;
  }
  if (!window.CMS) {
    message.textContent = 'The editor could not load. Please refresh and try again.';
    return;
  }
  const h = window.h;
  const english = CMS.getLocale('en');
  CMS.registerLocale('en', { ...english, editor: { ...english.editor, editorToolbar: {
    ...english.editor.editorToolbar, save: 'Save draft', saving: 'Saving draft…', changesSaved: 'Draft saved',
  } } });
  // Root-relative site URLs bypass Decap's draft asset lookup.
  const draftAsset = getAsset => (path, field) => window.OursBunnyEmoji?.isAsset(path) ? path : getAsset(
    typeof path === 'string' ? path.replace(/^\/(?:our-little-life\/)?assets\/photos\//, '') : path,
    field,
  );
  const isolateMediaForm = event => {
    const input = event.target.closest?.('input, textarea, select, button, label');
    // Keep Slate's selection and typing handlers out of embedded form controls.
    input?.closest('.slate-shortcode')?.firstElementChild?.setAttribute('data-slate-editor', 'false');
  };
  for (const name of ['image', 'file', 'richtext']) {
    const { control, preview: widgetPreview, ...options } = CMS.getWidget(name);
    const controlComponent = window.createClass({
      getInitialState() { return { reading: false, insertError: '', emojiOpen: false, emojiCategory: 'love' }; },
      componentDidMount() {
        if (name !== 'richtext') return;
        document.addEventListener('ours-editor-view', this.changeView);
        document.addEventListener('selectionchange', this.rememberEmojiCursor);
      },
      componentWillUnmount() {
        if (name !== 'richtext') return;
        document.removeEventListener('ours-editor-view', this.changeView);
        document.removeEventListener('selectionchange', this.rememberEmojiCursor);
        this.emojiRange = null;
      },
      rememberEmojiCursor() {
        const range = window.OursBunnyEmoji?.capture(this.element);
        if (range) this.emojiRange = range;
      },
      toggleEmoji() {
        this.rememberEmojiCursor();
        this.setState({ emojiOpen: !this.state.emojiOpen, insertError: '' });
      },
      insertEmoji(id) {
        if (this.props.isDisabled || this.state.reading) return;
        const emoji = window.OursBunnyEmoji;
        const range = emoji.capture(this.element) || this.emojiRange;
        const target = emoji.restore(this.element, range);
        if (!target) {
          this.setState({ insertError: '请先点击正文中想插入表情的位置，再选择兔兔。' });
          return;
        }
        // Allow Slate to synchronize the restored DOM selection before paste.
        requestAnimationFrame(() => {
          if (!this.element?.isConnected) return;
          let inserted = false;
          try { inserted = emoji.paste(this.element, target, id); } catch { /* report a safe retry */ }
          this.setState(inserted
            ? { emojiOpen: false, insertError: '' }
            : { insertError: '没有插入成功。请点击正文，再试一次。' });
        });
      },
      changeView(event) {
        if (event.detail.pane.contains(this.element)) this.setState({ reading: event.detail.view === 'read', emojiOpen: false });
      },
      insertMedia(label) {
        const button = this.element.querySelector('button[title="Add Component"]');
        if (!button || button.disabled) {
          this.setState({ insertError: 'Switch to Rich Text to insert a photo or video.' });
          return;
        }
        this.setState({ insertError: '', emojiOpen: false });
        // Keep the native Slate insertion command; restore the previous cursor
        // when the sticky toolbar is reached by scrolling or keyboard focus.
        const openMenu = () => {
          const item = () => Array.from(this.element.querySelectorAll('[role="menuitem"]')).find(element => element.textContent.trim() === label);
          const open = item();
          if (open) { open.click(); return; }
          button.click();
          requestAnimationFrame(() => {
            const option = item();
            if (option) option.click();
            else this.setState({ insertError: 'Click in your story, then try inserting the media again.' });
          });
        };
        const cursor = window.OursBunnyEmoji;
        if (cursor && !cursor.capture(this.element)) {
          if (!cursor.restore(this.element, this.emojiRange)) {
            this.setState({ insertError: 'Click in your story where the photo or video should go.' });
            return;
          }
          requestAnimationFrame(openMenu);
        } else openMenu();
      },
      getWrappedInstance() { return this.control || this; },
      getValidateValue() {
        return this.control?.getValidateValue ? this.control.getValidateValue() : this.props.value;
      },
      render() {
        const nativeControl = h(control, {
          ...this.props,
          isDisabled: this.props.isDisabled || !!this.state?.reading,
          ref: instance => { this.control = instance; },
          getAsset: draftAsset(this.props.getAsset),
        });
        return name === 'richtext'
          ? h('div', { className: 'integrated-writing', ref: element => { this.element = element; }, onPointerDownCapture: isolateMediaForm, onFocusCapture: isolateMediaForm }, nativeControl,
            h('div', { className: 'integrated-media-shortcuts integrated-sticky-tools', role: 'toolbar', 'aria-label': 'Insert at cursor' },
              h('button', { type: 'button', disabled: this.props.isDisabled || this.state?.reading, onPointerDown: this.rememberEmojiCursor, onMouseDown: event => event.preventDefault(), onClick: event => { event.stopPropagation(); this.insertMedia('Image'); } }, '+ Photo'),
              h('button', { type: 'button', disabled: this.props.isDisabled || this.state?.reading, onPointerDown: this.rememberEmojiCursor, onMouseDown: event => event.preventDefault(), onClick: event => { event.stopPropagation(); this.insertMedia('Video'); } }, '+ Video'),
              window.OursBunnyEmoji ? h('button', { type: 'button', className: 'bunny-emoji-toggle',
                disabled: this.props.isDisabled || this.state?.reading, 'aria-expanded': !!this.state?.emojiOpen,
                onPointerDown: this.rememberEmojiCursor, onMouseDown: event => event.preventDefault(),
                onClick: event => { event.stopPropagation(); this.toggleEmoji(); } },
                h('img', { src: window.OursBunnyEmoji.definitions.find(item => item.id === 'happy').url, alt: '', width: 28, height: 28 }), '兔兔表情') : null,
              h('span', null, 'At your cursor'),
              this.state?.insertError ? h('span', { role: 'alert' }, this.state.insertError) : null,
              this.state?.emojiOpen && !this.state?.reading && window.OursBunnyEmoji
                ? window.OursBunnyEmoji.picker(h, this.insertEmoji, () => this.setState({ emojiOpen: false }), this.rememberEmojiCursor, this.state.emojiCategory, emojiCategory => this.setState({ emojiCategory })) : null),
            window.OursWriting?.footer(this.props.value))
          : nativeControl;
      },
    });
    const previewComponent = !widgetPreview ? undefined : name === 'richtext' ? window.createClass({
      componentDidMount() { window.OursMedia?.restoreVideoPreviews(this.element); },
      componentDidUpdate() { window.OursMedia?.restoreVideoPreviews(this.element); },
      render() {
        return h('div', { ref: element => { this.element = element; } },
          h(widgetPreview, { ...this.props, getAsset: draftAsset(this.props.getAsset) }));
      },
    }) : props => h(widgetPreview, { ...props, getAsset: draftAsset(props.getAsset) });
    CMS.registerWidget({
      ...options, name, controlComponent,
      previewComponent,
    });
  }
  const preview = ({ entry, widgetFor, getAsset }) => {
    const photo = entry.getIn(['data', 'photo']);
    const crop = entry.getIn(['data', 'photo_crop']);
    const description = entry.getIn(['data', 'photo_alt']) || entry.getIn(['data', 'title']) || '';
    return h('main', { className: 'post-page' },
      h('article', null,
        photo && window.OursCrop?.valid(crop, photo)
          ? window.OursCrop.picture(draftAsset(getAsset)(photo).toString(), crop, description, 'post-photo')
          : photo ? h('img', {
          className: 'post-photo',
          src: draftAsset(getAsset)(photo).toString(),
          alt: description,
        }) : null,
        h('div', { className: 'post-copy' },
          h('span', { className: 'eyebrow' }, entry.getIn(['data', 'date']) || '', entry.getIn(['data', 'location']) ? ' · ' + entry.getIn(['data', 'location']) : ''),
          h('h1', null, entry.getIn(['data', 'title']) || 'Our next story'),
          h('div', { className: 'post-body' }, widgetFor('body')),
          h('p', { className: 'post-signature' }, 'with love, ', entry.getIn(['data', 'author']) || 'Ella & Blair'))));
  };
  CMS.registerPreviewStyle('../assets/style.css');
  CMS.registerPreviewStyle('../assets/bunny-emojis.css');
  CMS.registerPreviewTemplate('journal', preview);
  CMS.registerPreviewTemplate('moments', preview);
  notice.hidden = true;
  CMS.init({ config: { backend: { base_url: auth.origin } } });
});
