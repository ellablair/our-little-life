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

  const midpoint = points => ({
    x: points.reduce((sum, point) => sum + point.x, 0) / points.length,
    y: points.reduce((sum, point) => sum + point.y, 0) / points.length,
  });
  const distance = points => points.length === 2 ? Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y) : 0;
  function photoPoint(crop, box, point) {
    const scale = Math.min(box.width / crop.width, box.height / crop.height);
    return {
      x: (point.x - box.left - (box.width - crop.width * scale) / 2) / scale,
      y: (point.y - box.top - (box.height - crop.height * scale) / 2) / scale,
    };
  }

  window.OursCrop = { rectangle, valid, picture };
  if (!window.CMS || !h) return;

  const Control = window.createClass({
    getInitialState() {
      this.pointers = new Map();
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
    close() {
      this.pointers.clear();
      this.drag = this.nativeGesture = null;
      this.dialog?.close();
      if (this.state.editing) this.setState({ editing: false });
    },
    bindSurface(element) {
      if (this.surface === element) return;
      // Native non-passive listeners keep trackpad pinch from zooming the whole page.
      for (const [name, handler] of [['wheel', this.wheelZoom], ['gesturestart', this.startGesture], ['gesturechange', this.changeGesture], ['gestureend', this.endGesture]]) {
        this.surface?.removeEventListener(name, handler);
        element?.addEventListener(name, handler, { passive: false });
      }
      this.surface = element;
    },
    componentWillUnmount() { this.bindSurface(null); },
    current() {
      const s = this.state;
      return rectangle(this.source(), s.width, s.height, s.shape, s.zoom, s.horizontal, s.vertical);
    },
    save() { this.props.onChange(this.current()); this.close(); },
    slider(label, key, min, max, step = 1) {
      return h('label', { className: 'crop-slider' }, h('span', null, label), h('input', {
        type: 'range', min, max, step, value: this.state[key],
        onChange: event => key === 'zoom' ? this.zoomTo(Number(event.target.value)) : this.setState({ [key]: Number(event.target.value) }),
      }));
    },
    reframe(crop, zoom, from, to, element) {
      zoom = clamp(zoom, 1, 4);
      const next = rectangle(this.source(), this.state.width, this.state.height, this.state.shape, zoom, 50, 50);
      const box = element.getBoundingClientRect();
      if (!crop || !next || !box.width || !box.height) return;
      const before = photoPoint(crop, box, from);
      const after = photoPoint(next, box, to);
      this.setState({
        zoom,
        horizontal: next.source_width > next.width ? clamp((crop.x + before.x - after.x) / (next.source_width - next.width) * 100, 0, 100) : 50,
        vertical: next.source_height > next.height ? clamp((crop.y + before.y - after.y) / (next.source_height - next.height) * 100, 0, 100) : 50,
      });
    },
    zoomTo(zoom, point) {
      if (!this.surface) return;
      const box = this.surface.getBoundingClientRect();
      point ||= { x: box.left + box.width / 2, y: box.top + box.height / 2 };
      this.reframe(this.current(), zoom, point, point, this.surface);
    },
    wheelZoom(event) {
      event.preventDefault();
      if (this.nativeGesture) return;
      const units = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? this.surface.getBoundingClientRect().height : 1;
      this.zoomTo(this.state.zoom * Math.exp(-event.deltaY * units * (event.ctrlKey ? 0.01 : 0.002)), { x: event.clientX, y: event.clientY });
    },
    startGesture(event) {
      event.preventDefault();
      if (this.pointers.size >= 2) return;
      const box = this.surface.getBoundingClientRect();
      this.nativeGesture = {
        crop: this.current(), zoom: this.state.zoom,
        point: { x: box.left + box.width / 2, y: box.top + box.height / 2 },
      };
    },
    changeGesture(event) {
      event.preventDefault();
      const gesture = this.nativeGesture;
      if (gesture && Number.isFinite(event.scale) && event.scale > 0) {
        this.reframe(gesture.crop, gesture.zoom * event.scale, gesture.point, gesture.point, this.surface);
      }
    },
    endGesture(event) { event.preventDefault(); this.nativeGesture = null; this.beginDrag(); },
    beginDrag() {
      const points = [...this.pointers.values()];
      this.drag = points.length ? { point: midpoint(points), distance: distance(points), crop: this.current(), zoom: this.state.zoom } : null;
    },
    startDrag(event) {
      if (event.button !== 0 || this.pointers.size >= 2) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      this.beginDrag();
    },
    moveDrag(event) {
      if (!this.pointers.has(event.pointerId) || !this.drag || this.nativeGesture) return;
      this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      const points = [...this.pointers.values()];
      const zoom = this.drag.distance > 0 ? this.drag.zoom * distance(points) / this.drag.distance : this.drag.zoom;
      this.reframe(this.drag.crop, zoom, this.drag.point, midpoint(points), event.currentTarget);
    },
    endDrag(event) { if (this.pointers.delete(event.pointerId)) this.beginDrag(); },
    moveKey(event) {
      if (['+', '=', '-', '_'].includes(event.key)) {
        event.preventDefault();
        this.zoomTo(this.state.zoom * (['+', '='].includes(event.key) ? 1.2 : 1 / 1.2));
        return;
      }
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
        h('p', null, 'Pinch or scroll over the photo to zoom. Drag to move it. You can also use the buttons, sliders, or arrow keys.'),
        picture(url, this.current(), 'Crop preview. Pinch to zoom, drag to move, or use arrow keys and plus or minus.', 'crop-surface', {
          ref: this.bindSurface, tabIndex: 0, onPointerDown: this.startDrag, onPointerMove: this.moveDrag,
          onPointerUp: this.endDrag, onPointerCancel: this.endDrag, onLostPointerCapture: this.endDrag, onKeyDown: this.moveKey,
          onDragStart: event => event.preventDefault(),
        }),
        h('div', { className: 'crop-zoom-buttons' },
          h('button', { type: 'button', 'aria-label': 'Zoom out', disabled: this.state.zoom <= 1, onClick: () => this.zoomTo(this.state.zoom / 1.2) }, '−'),
          h('output', { 'aria-label': 'Zoom level' }, `${Math.round(this.state.zoom * 100)}%`),
          h('button', { type: 'button', 'aria-label': 'Zoom in', disabled: this.state.zoom >= 4, onClick: () => this.zoomTo(this.state.zoom * 1.2) }, '+'),
        ),
        h('label', { className: 'crop-shape' }, 'Shape', h('select', { value: this.state.shape, onChange: event => this.setState({ shape: event.target.value, zoom: 1, horizontal: 50, vertical: 50 }) },
          h('option', { value: '1.5' }, 'Journal card · 3:2'), h('option', { value: '1' }, 'Square · 1:1'),
          h('option', { value: '1.7777777777777777' }, 'Wide · 16:9'), h('option', { value: '0.5625' }, 'Portrait · 9:16'), h('option', { value: 'original' }, 'Original shape'))),
        this.slider('Zoom', 'zoom', 1, 4, 0.05), this.slider('Horizontal position', 'horizontal', 0, 100), this.slider('Vertical position', 'vertical', 0, 100),
        h('div', { className: 'crop-actions' }, h('button', { type: 'button', onClick: this.close }, 'Cancel'), h('button', { type: 'button', onClick: this.save }, 'Apply crop')),
        ) : null,
      );
    },
  });
  window.OursCrop.Control = Control;
  window.CMS.registerWidget({ name: 'cover-crop', controlComponent: Control, allowMapValue: true });
})();
