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
  const draftAsset = getAsset => (path, field) => getAsset(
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
      getWrappedInstance() { return this.control || this; },
      getValidateValue() {
        return this.control?.getValidateValue ? this.control.getValidateValue() : this.props.value;
      },
      render() {
        const nativeControl = h(control, {
          ...this.props,
          ref: instance => { this.control = instance; },
          getAsset: draftAsset(this.props.getAsset),
        });
        return name === 'richtext'
          ? h('div', { onPointerDownCapture: isolateMediaForm, onFocusCapture: isolateMediaForm }, nativeControl, window.OursWriting?.footer(this.props.value))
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
  CMS.registerPreviewTemplate('journal', preview);
  CMS.registerPreviewTemplate('moments', preview);
  notice.hidden = true;
  CMS.init({ config: { backend: { base_url: auth.origin } } });
});
