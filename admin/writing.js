(() => {
  const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'word' }) : null;
  function statistics(value) {
    const text = String(value || '')
      .replace(/```[\s\S]*?```|~~~[\s\S]*?~~~/g, '')
      .replace(/!\[[\s\S]*?\]\([^\n]*?\)/g, '')
      .replace(/\[([^\]]+)\]\([^\n]*?\)/g, '$1')
      .replace(/<[^>]*>/g, ' ')
      .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, entity) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' })[entity]);
    const words = segmenter
      ? Array.from(segmenter.segment(text)).filter(part => part.isWordLike).length
      : (text.match(/\p{Script=Han}|[\p{L}\p{N}]+/gu) || []).length;
    return { words, minutes: words ? Math.max(1, Math.ceil(words / 220)) : 0 };
  }
  function footer(value) {
    const h = window.h;
    const { words, minutes } = statistics(value);
    return h('div', { className: 'writing-tools' },
      h('p', { className: 'writing-count' }, `${words} ${words === 1 ? 'word' : 'words'}${minutes ? ` · About ${minutes} min read` : ''}`),
      h('details', null, h('summary', null, 'Writing & publishing help'),
        h('p', null, 'Place the cursor in your story, then choose + Photo, + Video, or 兔兔表情. Bunny emojis stay inline with the words. The media splits the paragraph at that position and stays there while you choose a file. New photos open the media picker automatically. Use Replace photo or Crop & edit to update a photo; Remove photo hides it from the story without leaving an Undo card. The uploaded file stays in your media library. Use Edit video for video details. Post details holds the date, author, place and cover.'),
        h('p', null, 'The editor keeps local recovery backups while you write. Choose Save draft to sync your changes to GitHub, or Publish to save and publish in one step. Automatic recovery backups do not publish or reload the page. Local backups are browser-specific; save to GitHub before leaving or switching devices. If offline, keep this tab open and save after reconnecting.'),
        h('p', null, 'Undo: ⌘Z on Mac or Ctrl+Z on Windows. Redo: ⌘⇧Z or Ctrl+Shift+Z. Saved drafts and uploaded files are publicly readable on GitHub.'),
      ));
  }
  window.OursWriting = { statistics, footer };
  document.addEventListener('DOMContentLoaded', () => {
    const notice = document.getElementById('editor-offline');
    const update = () => { notice.hidden = navigator.onLine; };
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    update();
  });
})();
