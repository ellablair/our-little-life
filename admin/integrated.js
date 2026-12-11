(() => {
  const h = window.h;
  const dateLabel = value => {
    let day;
    try { day = (typeof value?.toISOString === 'function' ? value.toISOString() : String(value || '')).slice(0, 10); } catch { return ''; }
    const date = new Date(day + 'T12:00:00');
    return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  };
  const byline = data => [data?.author, dateLabel(data?.date), data?.location].filter(Boolean).join(' · ');
  const focusable = element => Array.from(element.querySelectorAll('button, input, textarea, select, a[href], [tabindex="0"]'))
    .filter(node => !node.disabled && node.getClientRects().length);

  const Title = window.createClass({
    getInitialState() { return { view: 'write' }; },
    shouldComponentUpdate() { return true; },
    getValidateValue() { return this.props.value; },
    focus() { this.input?.focus(); },
    componentDidMount() {
      this.pane = this.element.closest('[class*="-ControlPaneContainer "]');
      this.header = this.pane.closest('[class*="-EditorContainer "]')?.firstElementChild;
      this.pane.classList.add('integrated-fields');
      this.backdrop = document.createElement('div');
      this.backdrop.className = 'integrated-dialog-backdrop';
      this.backdrop.hidden = true;
      this.backdrop.onclick = () => this.setView('write');
      document.body.appendChild(this.backdrop);
      this.unsubscribe = CMS.editor?.onEditorChange(entry => {
        if (!entry || !['journal', 'moments'].includes(entry.collection)) return;
        const value = byline(entry.data);
        if (value !== this.state.byline) this.setState({ byline: value });
      });
      this.observer = new MutationObserver(() => {
        const errors = Array.from(this.pane.querySelectorAll(':scope > div:not(:has(.integrated-title)):not([aria-label="richtext field"]) [class*="ControlErrorsList"]'));
        const message = errors.map(element => element.textContent.trim()).filter(Boolean).join('\n');
        const changed = message !== this.lastErrors;
        this.lastErrors = message;
        if (changed && message && this.state.view !== 'details') this.setView('details');
      });
      this.observer.observe(this.pane, { childList: true, subtree: true });
      this.pane.addEventListener('keydown', this.dialogKeys);
      window.addEventListener('resize', this.syncView);
      this.syncView();
    },
    componentDidUpdate() { this.syncView(); },
    componentWillUnmount() {
      this.observer?.disconnect();
      this.unsubscribe?.();
      if (this.header) this.header.inert = false;
      this.backdrop?.remove();
      this.pane?.removeEventListener('keydown', this.dialogKeys);
      window.removeEventListener('resize', this.syncView);
      this.pane?.classList.remove('integrated-fields');
      for (const name of ['data-view', 'role', 'aria-modal', 'aria-label']) this.pane?.removeAttribute(name);
    },
    setView(view) {
      const previous = this.state.view;
      this.setState({ view }, () => {
        if (view === 'details') this.closeButton?.focus();
        else if (previous === 'details') this.detailsButton?.focus();
      });
    },
    syncView() {
      if (!this.pane) return;
      const view = this.state.view;
      const changed = this.pane.dataset.view !== view;
      this.pane.dataset.view = view;
      this.backdrop.hidden = view !== 'details';
      if (this.header) this.header.inert = view === 'details';
      if (view === 'details') {
        this.pane.setAttribute('role', 'dialog');
        this.pane.setAttribute('aria-modal', 'true');
        this.pane.setAttribute('aria-label', 'Post details');
      } else for (const name of ['role', 'aria-modal', 'aria-label']) this.pane.removeAttribute(name);
      if (changed) this.pane.dispatchEvent(new CustomEvent('ours-editor-view', { bubbles: true, detail: { view, pane: this.pane } }));
      // Do not collapse and re-expand the title on unrelated draft changes.
      // Its natural height only needs recalculation when text or width changes.
      if (this.input && (this.measuredTitle !== this.input.value || this.measuredWidth !== this.input.clientWidth)) {
        this.measuredTitle = this.input.value; this.measuredWidth = this.input.clientWidth;
        this.input.style.height = '0px';
        this.input.style.height = this.input.scrollHeight + 'px';
      }
    },
    dialogKeys(event) {
      if (this.state.view !== 'details') return;
      if (event.key === 'Escape' && !document.querySelector('dialog[open], [role="dialog"]:not(.integrated-fields)')) {
        event.preventDefault(); this.setView('write');
      }
      if (event.key !== 'Tab' || document.querySelector('dialog[open], [role="dialog"]:not(.integrated-fields)')) return;
      const controls = focusable(this.pane), first = controls[0], last = controls.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    },
    render() {
      const data = this.props.entry;
      const line = this.state.byline ?? byline({ author: data.getIn(['data', 'author']), date: data.getIn(['data', 'date']), location: data.getIn(['data', 'location']) });
      return h('div', { className: 'integrated-title', ref: element => { this.element = element; } },
        h('div', { className: 'integrated-page-tools' },
          h('div', { className: 'integrated-editor-brand' },
            h('img', { className: 'integrated-writing-logo', src: '/our-little-life/assets/ella-blair-letter-logo.webp', alt: 'Ella & Blair', width: 1100, height: 314 }),
            h('span', { className: 'integrated-editor-subtitle' }, 'Our little writing room')),
          h('div', null,
            h('button', { type: 'button', className: 'integrated-read-toggle', 'aria-pressed': this.state.view === 'read', onClick: () => this.setView(this.state.view === 'read' ? 'write' : 'read') }, this.state.view === 'read' ? 'Back to writing' : 'Read view'),
            h('button', { type: 'button', className: 'integrated-settings-toggle', ref: element => { this.detailsButton = element; }, onClick: () => this.setView('details') }, 'Post details'))),
        h('div', { className: 'integrated-details-heading' }, h('h2', null, 'Post details'),
          h('button', { type: 'button', ref: element => { this.closeButton = element; }, onClick: () => this.setView('write'), 'aria-label': 'Close post details' }, 'Done')),
        h('div', { className: 'integrated-title-copy' },
          h('p', { className: 'integrated-eyebrow' }, 'Words we want to keep'),
          h('textarea', { id: this.props.forID, rows: 1, className: 'integrated-title-input', 'aria-label': 'Title',
            ref: element => { this.input = element; }, value: this.props.value || '', placeholder: 'Give this memory a title…',
            readOnly: this.state.view === 'read', disabled: this.props.isDisabled,
            onFocus: this.props.setActiveStyle, onBlur: this.props.setInactiveStyle,
            onChange: event => this.props.onChange(event.target.value.replace(/[\r\n]+/g, ' ')) }),
          h('p', { className: 'integrated-byline' }, line)));
    },
  });
  CMS.registerWidget({ name: 'journal-title', controlComponent: Title, schema: CMS.getWidget('string').schema });

  // This is the actual Decap author field, not a second UI-only author value.
  const authors = ['Ella', 'Blair', 'Ella & Blair'];
  const Author = window.createClass({
    getValidateValue() { return this.props.value; },
    focus() { this.input?.focus(); },
    render() {
      const value = this.props.value || '';
      const tone = value === 'Ella' ? 'ella' : value === 'Blair' ? 'blair' : 'together';
      const options = value && !authors.includes(value) ? [...authors, value] : authors;
      return h('div', { className: 'integrated-author', 'data-author-tone': tone },
        h('span', { className: 'integrated-author-avatars', 'aria-hidden': 'true' },
          ...(tone === 'blair' ? ['blair-bunny-glasses-v2.webp'] : tone === 'ella' ? ['ella-bunny-bow.webp'] : ['ella-bunny-bow.webp','blair-bunny-glasses-v2.webp']).map(asset =>
            h('img', { key: asset, src: '/our-little-life/assets/' + asset, alt: '', width: 28, height: 30 }))),
        h('div', { className: 'integrated-author-copy' },
          h('label', { htmlFor: this.props.forID }, 'Written by'),
          h('select', { id: this.props.forID, ref: element => { this.input = element; }, value,
            disabled: this.props.isDisabled, required: this.props.field?.get('required') !== false,
            onFocus: this.props.setActiveStyle, onBlur: this.props.setInactiveStyle,
            onChange: event => { if (authors.includes(event.target.value)) this.props.onChange(event.target.value); } },
            !value ? h('option', { value: '', disabled: true }, 'Choose an author') : null,
            ...options.map(name => h('option', { key: name, value: name }, name)))),
        h('span', { className: 'integrated-author-heart', 'aria-hidden': 'true' }, '♡'));
    },
  });
  CMS.registerWidget({ name: 'story-author', controlComponent: Author, schema: CMS.getWidget('string').schema });

  const objectControl = CMS.getWidget('object').control;
  const Media = window.createClass({
    getInitialState() { return { editing: false }; },
    componentDidMount() {
      // A new photo opens the real Decap media picker once, after its
      // embedded file control has mounted. Existing photos never auto-open.
      const data = this.props.value?.toJS?.() || this.props.value || {};
      if (this.props.isNewEditorComponent && !this.props.isDisabled && !data.removed
          && !data.image && this.props.field.get('fields').some(field => field.get('name') === 'image')) {
        this.openFrame = requestAnimationFrame(() => {
          if (this.element?.isConnected) this.choosePhoto(false);
        });
      }
    },
    componentWillUnmount() { if (this.openFrame !== undefined) cancelAnimationFrame(this.openFrame); },
    choosePhoto(replace) {
      if (this.props.isDisabled) return false;
      const label = replace ? 'chooseDifferent' : 'choose';
      const expected = this.props.t?.('editor.editorWidgets.image.' + label) || (replace ? 'Choose different image' : 'Choose an image');
      const button = Array.from(this.element?.querySelectorAll('.integrated-media-fields button') || [])
        .find(item => !item.disabled && item.textContent.trim() === expected);
      if (!button) return false;
      button.click();
      return true;
    },
    shouldComponentUpdate() { return true; },
    getWrappedInstance() { return this.control || this; },
    getValidateValue() { return this.props.value; },
    render() {
      const id = this.props.field.get('id') || (this.props.field.get('fields').some(field => field.get('name') === 'image') ? 'image' : 'video');
      const data = this.props.value?.toJS?.() || this.props.value || {};
      const definition = window.OursMedia?.definitions[id];
      const available = !!data[id];
      const removed = !!data.removed;
      const editing = this.state.editing || !available;
      const getAsset = (path, field) => this.props.getAsset(typeof path === 'string' ? path.replace(/^\/(?:our-little-life\/)?assets\/photos\//, '') : path, field);
      return h('div', { className: 'integrated-media' + (removed ? ' is-removed' : ''), 'data-media-type': id,
        ref: element => { this.element = element; }, hidden: removed },
        !removed && available && definition ? h('div', { className: 'integrated-media-preview', onClick: id === 'image' ? () => this.setState({ editing: !editing }) : undefined },
          definition.toPreview(data, getAsset, this.props.field.get('fields').toArray())) : null,
        !removed ? h('div', { className: 'integrated-media-actions' },
          id === 'image' && available && !editing ? h('button', { type: 'button', className: 'integrated-media-edit integrated-photo-replace',
            disabled: this.props.isDisabled, onClick: () => { if (!this.choosePhoto(true)) this.setState({ editing: true }); } }, 'Replace photo') : null,
          available ? h('button', { type: 'button', className: 'integrated-media-edit', disabled: this.props.isDisabled, onClick: () => this.setState({ editing: !editing }) }, editing ? 'Done editing' : id === 'image' ? 'Crop & edit' : 'Edit video') : null,
          h('button', { type: 'button', className: 'integrated-media-remove', disabled: this.props.isDisabled, onClick: () => this.props.onChange(this.props.value.set('removed', true)) }, available ? (id === 'image' ? 'Remove photo' : 'Remove video') : 'Cancel insertion')) : null,
        h('div', { className: 'integrated-media-fields', hidden: !editing || removed },
          h(objectControl, { ...this.props, ref: control => { this.control = control; } }),
          id === 'image' && available && window.OursCrop?.Control ? h(window.OursCrop.Control, {
            entry: { getIn: () => data.image }, getAsset, value: data.crop, isDisabled: this.props.isDisabled,
            onChange: crop => this.props.onChange(this.props.value.set('crop', crop)),
          }) : null,
          h('p', { className: 'integrated-media-hint' }, 'Changes appear directly in your story. The uploaded file stays in your media library.')));
    },
  });
  CMS.registerWidget({ name: 'story-media', controlComponent: Media, allowMapValue: true });
})();
