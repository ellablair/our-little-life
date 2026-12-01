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
  const preview = ({ entry, widgetFor, getAsset }) => {
    const photo = entry.getIn(['data', 'photo']);
    return h('main', { className: 'post-page' },
      h('article', null,
        photo ? h('img', {
          className: 'post-photo',
          src: getAsset(photo).toString(),
          alt: entry.getIn(['data', 'photo_alt']) || entry.getIn(['data', 'title']) || '',
        }) : null,
        h('div', { className: 'post-copy' },
          h('span', { className: 'eyebrow' }, entry.getIn(['data', 'date']) || ''),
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
