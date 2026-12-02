document.addEventListener('DOMContentLoaded', () => {
  const warning = document.getElementById('upload-warning');
  const message = document.getElementById('upload-warning-message');
  const title = document.getElementById('upload-warning-title');
  for (const name of ['mousedown', 'touchstart', 'click']) warning.addEventListener(name, event => event.stopPropagation());
  document.getElementById('upload-warning-close').addEventListener('click', () => warning.close());

  const checkUpload = event => {
    const picker = event.type === 'change' && event.target?.type === 'file' ? event.target : null;
    const files = Array.from(picker?.files || event.dataTransfer?.files || event.clipboardData?.files || []);
    const unnamed = files.filter(file => {
      const name = file.name.trim();
      const extension = name.lastIndexOf('.');
      return extension >= 0 && !name.slice(0, extension).replaceAll('.', '').trim();
    });
    const hidden = files.filter(file => /^[._#~]/.test(file.name.trim()));
    const unsupported = files.filter(file => !/\.(jpe?g|png|webp|gif|avif|svg|mp4|webm)$/i.test(file.name.trim()));
    const oversized = files.filter(file => file.size > (/\.(mp4|webm)$/i.test(file.name.trim()) ? 25 : 10) * 1024 * 1024);
    if (!unnamed.length && !hidden.length && !unsupported.length && !oversized.length) return;
    // Stop invalid files before the native uploader can save an unusable asset.
    event.preventDefault();
    event.stopImmediatePropagation();
    if (picker) picker.value = '';
    let reason;
    if (unnamed.length) {
      title.textContent = 'File name needed';
      reason = `${unnamed.map(file => `“${file.name}”`).join(', ')} ${unnamed.length === 1 ? 'has' : 'have'} no name before the extension. Rename the file—for example, our-memory.jpg—then upload again.`;
    } else if (hidden.length) {
      title.textContent = 'Rename this file';
      reason = 'File names starting with a dot, underscore, # or ~ are hidden by the website publisher. Rename the file to start with a letter or number, then choose it again.';
    } else if (unsupported.length) {
      title.textContent = 'Choose a supported format';
      reason = 'Photos: JPG, PNG, WebP, GIF, AVIF or SVG. Videos: MP4 or WebM. Export HEIC photos as JPG and MOV videos as MP4, then choose the exported file.';
    } else {
      title.textContent = 'This file is too large';
      reason = 'Photos can be up to 10 MB and videos up to 25 MB. Resize the photograph or export a shorter, smaller video, then choose it again.';
    }
    message.textContent = `${reason} No files from this selection were uploaded.`;
    if (!warning.open) warning.showModal();
  };
  for (const event of ['change', 'drop', 'paste']) document.addEventListener(event, checkUpload, true);
});
