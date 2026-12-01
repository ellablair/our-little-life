(() => {
  const h = window.h;
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const plain = value => value?.toJS ? value.toJS() : value;
  const ratio = (shape, width, height) => shape === 'original' ? width / height : Number(shape);

  function rectangle(source, width, height, shape, zoom, horizontal, vertical) {
    const aspect = ratio(shape, width, height);
    if (!(width > 0 && height > 0 && aspect > 0)) return null;
    const baseWidth = Math.min(width, height * aspect);
    const cropWidth = clamp(Math.round(baseWidth / clamp(zoom, 1, 4)), 1, width);
    const cropHeight = clamp(Math.round(baseWidth / aspect / clamp(zoom, 1, 4)), 1, height);
    return {
      source, source_width: width, source_height: height, shape,
      x: Math.round((width - cropWidth) * clamp(horizontal, 0, 100) / 100),
      y: Math.round((height - cropHeight) * clamp(vertical, 0, 100) / 100),
      width: cropWidth, height: cropHeight,
    };
  }

  function valid(value, source) {
    const crop = plain(value);
    return !!crop && crop.source === source
      && ['x', 'y', 'width', 'height', 'source_width', 'source_height'].every(key => Number.isFinite(crop[key]))
      && crop.x >= 0 && crop.y >= 0 && crop.width > 0 && crop.height > 0
      && crop.x + crop.width <= crop.source_width && crop.y + crop.height <= crop.source_height;
  }

  function picture(url, value, description = '', className = '', props = {}) {
    const crop = plain(value);
    return h('svg', {
      className: `cover-image cover-image-cropped ${className}`,
      viewBox: `${crop.x} ${crop.y} ${crop.width} ${crop.height}`,
      role: 'img', 'aria-label': description, ...props,
    }, h('image', { href: url, width: crop.source_width, height: crop.source_height }));
  }

  window.OursCrop = { rectangle, valid, picture };
  if (!window.CMS || !h) return;

  const Control = window.createClass({
    getInitialState() {
      return { editing: false, width: 0, height: 0, shape: '1.5', zoom: 1, horizontal: 50, vertical: 50 };
    },
    shouldComponentUpdate() { return true; },
    source() { return this.props.entry.getIn(['data', 'photo']) || ''; },
    asset() {
      const path = this.source().replace(/^\/(?:our-little-life\/)?assets\/photos\//, '');
      return this.props.getAsset(path).toString();
    },
    componentDidUpdate(previous) {
      if ((previous.entry.getIn(['data', 'photo']) || '') !== this.source()) {
        this.close();
        this.setState({ width: 0, height: 0 });
        if (this.props.value) this.props.onChange(null);
      }
    },
    open() {
      const crop = plain(this.props.value);
      const { width, height } = this.state;
      let settings = { shape: '1.5', zoom: 1, horizontal: 50, vertical: 50 };
      if (valid(crop, this.source()) && crop.source_width === width && crop.source_height === height) {
        const shape = ['1', '1.5', '1.7777777777777777', '0.5625', 'original'].includes(crop.shape) ? crop.shape : 'original';
        settings = {
          shape,
          zoom: clamp(Math.min(width, height * ratio(shape, width, height)) / crop.width, 1, 4),
          horizontal: width > crop.width ? crop.x / (width - crop.width) * 100 : 50,
          vertical: height > crop.height ? crop.y / (height - crop.height) * 100 : 50,
        };
      }
      this.setState({ ...settings, editing: true }, () => this.dialog?.showModal());
    },
    close() { this.dialog?.close(); if (this.state.editing) this.setState({ editing: false }); },
    current() {
      const s = this.state;
      return rectangle(this.source(), s.width, s.height, s.shape, s.zoom, s.horizontal, s.vertical);
    },
    save() { this.props.onChange(this.current()); this.close(); },
    slider(label, key, min, max, step = 1) {
      return h('label', { className: 'crop-slider' }, h('span', null, label), h('input', {
        type: 'range', min, max, step, value: this.state[key],
        onChange: event => this.setState({ [key]: Number(event.target.value) }),
      }));
    },
    startDrag(event) {
      event.currentTarget.setPointerCapture(event.pointerId);
      this.drag = { x: event.clientX, y: event.clientY, horizontal: this.state.horizontal, vertical: this.state.vertical };
    },
    moveDrag(event) {
      if (!this.drag) return;
      const box = event.currentTarget.getBoundingClientRect();
      const crop = this.current();
      this.setState({
        horizontal: clamp(this.drag.horizontal - (event.clientX - this.drag.x) / box.width * crop.width / Math.max(1, crop.source_width - crop.width) * 100, 0, 100),
        vertical: clamp(this.drag.vertical - (event.clientY - this.drag.y) / box.height * crop.height / Math.max(1, crop.source_height - crop.height) * 100, 0, 100),
      });
    },
    moveKey(event) {
      const movements = { ArrowLeft: ['horizontal', -2], ArrowRight: ['horizontal', 2], ArrowUp: ['vertical', -2], ArrowDown: ['vertical', 2] };
      const movement = movements[event.key];
      if (!movement) return;
      event.preventDefault();
      this.setState({ [movement[0]]: clamp(this.state[movement[0]] + movement[1], 0, 100) });
    },
    render() {
      if (!this.source()) return h('p', { className: 'crop-hint' }, 'Choose a photograph above to crop it.');
      const url = this.asset();
      const crop = plain(this.props.value);
      const applied = valid(crop, this.source());
      return h('div', { className: 'crop-control' },
        h('img', {
          className: 'crop-source', src: url, alt: 'Original photograph',
          onLoad: event => {
            const image = event.currentTarget;
            if (image.naturalWidth > 1 && image.naturalHeight > 1 && (image.naturalWidth !== this.state.width || image.naturalHeight !== this.state.height)) {
              this.setState({ width: image.naturalWidth, height: image.naturalHeight });
            }
          },
        }),
        h('button', { type: 'button', disabled: !this.state.width || this.props.isDisabled, onClick: this.open }, applied ? 'Adjust crop' : 'Crop photograph'),
        applied ? h('button', { type: 'button', disabled: this.props.isDisabled, onClick: () => this.props.onChange(null) }, 'Reset to original') : null,
        h('p', { className: 'crop-hint' }, 'Choose the frame that looks best. The original photograph stays unchanged.'),
        this.state.editing ? h('dialog', {
          className: 'crop-dialog', ref: element => { this.dialog = element; },
          'aria-label': 'Crop photograph', onCancel: event => { event.preventDefault(); this.close(); },
        },
        h('h2', null, 'A frame for this memory'),
        h('p', null, 'Drag to reposition, or use the sliders and arrow keys.'),
        picture(url, this.current(), 'Crop preview. Use arrow keys to move the frame.', 'crop-surface', {
          tabIndex: 0, onPointerDown: this.startDrag, onPointerMove: this.moveDrag,
          onPointerUp: () => { this.drag = null; }, onPointerCancel: () => { this.drag = null; }, onKeyDown: this.moveKey,
        }),
        h('label', { className: 'crop-shape' }, 'Shape', h('select', { value: this.state.shape, onChange: event => this.setState({ shape: event.target.value, zoom: 1, horizontal: 50, vertical: 50 }) },
          h('option', { value: '1.5' }, 'Journal card · 3:2'), h('option', { value: '1' }, 'Square · 1:1'),
          h('option', { value: '1.7777777777777777' }, 'Wide · 16:9'), h('option', { value: '0.5625' }, 'Portrait · 9:16'), h('option', { value: 'original' }, 'Original shape'))),
        this.slider('Zoom', 'zoom', 1, 4, 0.05), this.slider('Horizontal position', 'horizontal', 0, 100), this.slider('Vertical position', 'vertical', 0, 100),
        h('div', { className: 'crop-actions' }, h('button', { type: 'button', onClick: this.close }, 'Cancel'), h('button', { type: 'button', onClick: this.save }, 'Apply crop')),
        ) : null,
      );
    },
  });
  window.CMS.registerWidget({ name: 'cover-crop', controlComponent: Control, allowMapValue: true });
})();
