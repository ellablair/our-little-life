(() => {
  const h = window.h;
  const prefix = '/our-little-life/assets/photos/';
  const escape = value => String(value || '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
  const unescape = value => String(value || '').replace(/&(amp|lt|gt|quot|#39);/g, entity => ({ '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" })[entity]);

  function mediaPath(value, extension) {
    if (typeof value !== 'string') return '';
    const path = value.startsWith('/assets/photos/') ? '/our-little-life' + value : value;
    if (!path.startsWith(prefix)) return '';
    let name;
    try { name = decodeURIComponent(path.slice(prefix.length)); } catch { return ''; }
    return /^(?![._#~])[^/\\?#\u0000-\u001f]+$/.test(name) && extension.test(name) ? path : '';
  }
  const videoPath = value => mediaPath(value, /\.(mp4|webm)$/i);
  const imagePath = value => mediaPath(value, /\.(jpe?g|png|webp|gif|avif|svg)$/i);
  const markdownText = value => String(value || '').replace(/\\([\\\[\]()"])/g, '$1');
  const parseCrop = value => { try { return JSON.parse(unescape(value)); } catch { return null; } };

  const image = {
    id: 'image', label: 'Image', widget: 'story-media',
    fields: [
      { name: 'image', label: 'Photograph', widget: 'image', choose_url: false,
        media_library: { allow_multiple: false } },
      { name: 'alt', label: 'Description (alt text)', widget: 'string', required: false,
        hint: 'Describe what is in the photograph for people using screen readers.' },
      { name: 'caption', label: 'Caption', widget: 'string', required: false,
        hint: 'Shown underneath the photograph in your story.' },
      { name: 'title', label: 'Title (tooltip)', widget: 'string', required: false,
        hint: 'Optional text shown when a mouse rests on the photograph.' },
    ],
    pattern: /^<figure class="story-image">\s*<img src="([^"]*)" alt="([^"]*)"(?: title="([^"]*)")? loading="lazy">\s*(?:<figcaption>([\s\S]*?)<\/figcaption>)?\s*<\/figure>$|^(?![^\n]*\]\((?:https:\/\/ellablair\.github\.io)?\/our-little-life\/assets\/bunny-emojis\/(?:love|kiss|shy|hug|miss|cuddle|blush|goodmorning|sleep|date|sweetheart|promise|happy|sad|angry|excited|confused|cheer|wink|laugh|cry|sulk|surprised|proud|snack|coffee|work|study|tired|sorry|thanks|ok|wait|bored|sick|goodjob)\.svg(?:[\s)]))!\[((?:\\.|[^\]\\])*)\]\((.+?)(?:\s+"((?:\\.|[^"\\])*)")?\)\s*$|^<figure class="story-image-crop" data-photo="([^"]*)" data-alt="([^"]*)" data-title="([^"]*)" data-crop="([^"]*)">[\s\S]*?(?:<figcaption>([\s\S]*?)<\/figcaption>)?<\/figure>$/,
    fromBlock: match => match[8] !== undefined
      ? { image: unescape(match[8]), alt: unescape(match[9]), title: unescape(match[10]), crop: parseCrop(match[11]), caption: unescape(match[12]) }
      : match[1] !== undefined
      ? { image: unescape(match[1]), alt: unescape(match[2]), title: unescape(match[3]), caption: unescape(match[4]) }
      : { image: markdownText(match[6]), alt: markdownText(match[5]), title: markdownText(match[7]), caption: '' },
    toBlock: data => {
      // Keep removal reversible in the native editor without persisting a deleted block.
      if (data.removed) return '';
      const path = imagePath(data.image);
      const caption = data.caption ? `<figcaption>${escape(data.caption)}</figcaption>` : '';
      if (path && window.OursCrop?.valid(data.crop, data.image)) {
        const crop = { ...data.crop, source: path };
        return `<figure class="story-image-crop" data-photo="${escape(path)}" data-alt="${escape(data.alt)}" data-title="${escape(data.title)}" data-crop="${escape(JSON.stringify(crop))}"><svg viewBox="${crop.x} ${crop.y} ${crop.width} ${crop.height}" role="img" aria-label="${escape(data.alt)}"><image href="${escape(path)}" width="${crop.source_width}" height="${crop.source_height}" /></svg>${caption}</figure>`;
      }
      return `<figure class="story-image"><img src="${escape(path)}" alt="${escape(data.alt)}"${data.title ? ` title="${escape(data.title)}"` : ''} loading="lazy">${caption}</figure>`;
    },
    toPreview: (data, getAsset, fields) => {
      const path = imagePath(data.image);
      if (!path) return h('p', null, 'Choose a photograph to add it to your story.');
      const field = fields?.find(field => field.get('widget') === 'image');
      const source = getAsset(path, field).toString();
      return h('figure', { className: 'story-image' },
        window.OursCrop?.valid(data.crop, data.image)
          ? window.OursCrop.picture(source, data.crop, data.alt || '')
          : h('img', { src: source, alt: data.alt || '', title: data.title || '' }),
        data.caption ? h('figcaption', null, data.caption) : null);
    },
  };
  window.CMS.registerEditorComponent(image);

  function restoreVideoPreviews(element) {
    for (const video of element?.querySelectorAll('video[data-ours-video-src]') || []) {
      const source = video.getAttribute('data-ours-video-src');
      // Decap sanitizes video blob URLs; restore only blobs created by this editor.
      if (source?.startsWith(`blob:${window.location.origin}/`) && video.getAttribute('src') !== source) video.setAttribute('src', source);
    }
  }

  const component = {
    id: 'video', label: 'Video', widget: 'story-media',
    fields: [
      { name: 'video', label: 'Video file', widget: 'file', required: true, choose_url: false,
        hint: 'Upload an MP4 or WebM video, up to 25 MB.',
        pattern: ['\\.([mM][pP]4|[wW][eE][bB][mM])$', 'Choose an MP4 or WebM video.'],
        media_library: { allow_multiple: false, config: { max_file_size: 26214400 } } },
      { name: 'caption', label: 'Caption', widget: 'string', required: false },
    ],
    pattern: /^<figure class="story-video">\s*<video controls playsinline preload="metadata" src="([^"]*)"(?: aria-label="[^"]*")?><\/video>(?:\s*<figcaption>([\s\S]*?)<\/figcaption>)?\s*<\/figure>$/,
    fromBlock: match => ({ video: unescape(match[1]), caption: unescape(match[2]) }),
    toBlock: data => {
      if (data.removed) return '';
      const caption = String(data.caption || '').replace(/[\r\n]+/g, ' ');
      return `<figure class="story-video"><video controls playsinline preload="metadata" src="${escape(videoPath(data.video))}" aria-label="${escape(caption || 'Video from our story')}"></video>${caption ? `<figcaption>${escape(caption)}</figcaption>` : ''}</figure>`;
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
  function validateEntry({ entry }) {
    const body = String(entry.getIn(['data', 'body']) || '').replace(/^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1\s*$/gm, '');
    for (const [block, path, label] of [[image, imagePath, 'Image'], [component, videoPath, 'Video']]) {
      for (const match of body.matchAll(new RegExp(block.pattern.source, 'gm'))) {
        const data = block.fromBlock(match);
        if (!path(data[block.id])) throw new Error(`${label}: choose an uploaded ${block.id === 'image' ? 'photograph' : 'MP4 or WebM video'}, or remove the empty block before saving.`);
      }
    }
  }
  window.OursMedia = { restoreVideoPreviews, validateEntry, definitions: { image, video: component } };
  window.CMS.registerEditorComponent(component);
  for (const name of ['preSave', 'prePublish']) window.CMS.registerEventListener({ name, handler: validateEntry });
})();
