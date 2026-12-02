(() => {
  const h = window.h;
  const prefix = '/our-little-life/assets/photos/';
  const escape = value => String(value || '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
  const unescape = value => String(value || '').replace(/&(amp|lt|gt|quot|#39);/g, entity => ({ '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" })[entity]);

  function videoPath(value) {
    if (typeof value !== 'string') return '';
    const path = value.startsWith('/assets/photos/') ? '/our-little-life' + value : value;
    if (!path.startsWith(prefix)) return '';
    let name;
    try { name = decodeURIComponent(path.slice(prefix.length)); } catch { return ''; }
    return /^(?![._#~])[^/\\?#\u0000-\u001f]+\.(mp4|webm)$/i.test(name) ? path : '';
  }

  function restoreVideoPreviews(element) {
    for (const video of element?.querySelectorAll('video[data-ours-video-src]') || []) {
      const source = video.getAttribute('data-ours-video-src');
      // Decap sanitizes video blob URLs; restore only blobs created by this editor.
      if (source?.startsWith(`blob:${window.location.origin}/`) && video.getAttribute('src') !== source) video.setAttribute('src', source);
    }
  }

  const component = {
    id: 'video', label: 'Video',
    fields: [
      { name: 'video', label: 'Video file', widget: 'file', required: true, choose_url: false,
        hint: 'Upload an MP4 or WebM video, up to 25 MB.',
        pattern: ['\\.([mM][pP]4|[wW][eE][bB][mM])$', 'Choose an MP4 or WebM video.'],
        media_library: { allow_multiple: false, config: { max_file_size: 26214400 } } },
      { name: 'caption', label: 'Caption', widget: 'string', required: false },
    ],
    pattern: /^<figure class="story-video">\s*<video controls playsinline preload="metadata" src="([^"]*)"><\/video>(?:\s*<figcaption>([\s\S]*?)<\/figcaption>)?\s*<\/figure>$/m,
    fromBlock: match => ({ video: unescape(match[1]), caption: unescape(match[2]) }),
    toBlock: data => {
      const caption = String(data.caption || '').replace(/[\r\n]+/g, ' ');
      return `<figure class="story-video"><video controls playsinline preload="metadata" src="${escape(videoPath(data.video))}"></video>${caption ? `<figcaption>${escape(caption)}</figcaption>` : ''}</figure>`;
    },
    toPreview: (data, getAsset, fields) => {
      const path = videoPath(data.video);
      if (!path) return h('p', null, 'Choose a video file to add it to your story.');
      const field = fields?.find(field => field.get('widget') === 'file');
      const source = getAsset(path, field).toString();
      return h('figure', { className: 'story-video' },
        h('video', { controls: true, playsInline: true, preload: 'metadata', src: source,
          'aria-label': data.caption || 'Video from our story',
          'data-ours-video-src': source.startsWith(`blob:${window.location.origin}/`) ? source : undefined }),
        data.caption ? h('figcaption', null, data.caption) : null,
      );
    },
  };
  window.OursMedia = { restoreVideoPreviews };
  window.CMS.registerEditorComponent(component);
})();
