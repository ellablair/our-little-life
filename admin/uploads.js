document.addEventListener('DOMContentLoaded', () => {
  const warning = document.getElementById('upload-warning');
  const message = document.getElementById('upload-warning-message');
  document.getElementById('upload-warning-close').addEventListener('click', () => warning.close());

  const checkUpload = event => {
    const picker = event.type === 'change' && event.target?.type === 'file' ? event.target : null;
    const files = Array.from(picker?.files || event.dataTransfer?.files || event.clipboardData?.files || []);
    const unnamed = files.filter(file => {
      const name = file.name.trim();
      const extension = name.lastIndexOf('.');
      return extension >= 0 && !name.slice(0, extension).replaceAll('.', '').trim();
    });
    if (!unnamed.length) return;
    // Stop the native uploader before it saves a hidden file such as .jpg.
    event.preventDefault();
    event.stopImmediatePropagation();
    if (picker) picker.value = '';
    const names = unnamed.map(file => `“${file.name}”`).join(', ');
    message.textContent = `${names} ${unnamed.length === 1 ? 'has' : 'have'} no name before the extension. Rename the file—for example, our-memory.jpg—then upload again. No files from this selection were uploaded.`;
    if (!warning.open) warning.showModal();
  };
  for (const event of ['change', 'drop', 'paste']) document.addEventListener(event, checkUpload, true);
});
