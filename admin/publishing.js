(() => {
  const fingerprint = entry => JSON.stringify(entry?.data);
  const sameEntry = (before, after) => !!after && before.collection === after.collection &&
    (before.path ? before.path === after.path : before.slug ? before.slug === after.slug : before.data.title === after.data.title);
  const missingRequired = entry => entry.fields.some(field => field.required !== false && field.widget !== 'hidden' &&
    (entry.data[field.name] == null || String(entry.data[field.name]).trim() === ''));

  function createPublisher(actions) {
    let saving, publishing;
    async function save() {
      const before = actions.current();
      if (!before?.hasChanged) return;
      if (!actions.online()) throw new Error('Offline. Keep this tab open and choose Save draft when reconnected.');
      actions.notify('Saving draft…');
      let newer;
      const stop = actions.watch(entry => {
        if (entry?.hasChanged && (sameEntry(before, entry) || (before.newRecord && entry.newRecord && !before.path && !entry.path && entry.collection === before.collection)) && fingerprint(entry) !== fingerprint(before)) newer = entry;
      });
      try { await actions.save(); } finally { stop(); }
      const after = actions.current();
      if (!sameEntry(before, after) && !(newer && sameEntry(newer, after))) throw new Error('The open entry changed. Check its saved draft before publishing.');
      // Decap clears its dirty flag when a save completes, even if typing continued during that save.
      if (newer) actions.restore(newer, before);
      actions.notify(newer ? 'New edits — save again to sync to GitHub.' : 'Draft saved to GitHub.');
    }
    return {
      get busy() { return !!(saving || publishing); },
      saveDraft() {
        if (saving || publishing || !actions.current()?.hasChanged) return saving;
        if (missingRequired(actions.current())) { actions.notify('Complete required fields to save the draft.'); return; }
        saving = save().catch(error => actions.notify(error.message, true)).finally(() => { saving = null; });
        return saving;
      },
      publish() {
        if (publishing) return publishing;
        const before = actions.current();
        if (!before) { actions.notify('The editor is still loading. Please try again.', true); return Promise.resolve(); }
        if (!before?.hasChanged && actions.published()) { actions.notify('Already published.'); return Promise.resolve(); }
        publishing = (async () => {
          actions.lock(true);
          await saving;
          if (!sameEntry(before, actions.current())) throw new Error('The open entry changed. Please try publishing it again.');
          if (!actions.online()) throw new Error('Reconnect before publishing. Your draft has not been published.');
          await save();
          if (actions.current()?.hasChanged) throw new Error('There are newer edits. Please choose Publish again.');
          const target = actions.current();
          actions.notify('Publishing…');
          await actions.ready();
          if (!sameEntry(target, actions.current())) throw new Error('The open entry changed. Nothing else was published.');
          await actions.publish();
          actions.notify('Published. The website will update shortly.');
        })().catch(error => actions.notify(error.message, true)).finally(() => { actions.lock(false); publishing = null; });
        return publishing;
      },
    };
  }
  window.OursPublishing = { createPublisher, missingRequired, sameEntry };

  document.addEventListener('DOMContentLoaded', () => {
    const editor = window.CMS?.editor;
    if (!editor) return;
    const supported = () => ['journal', 'moments', 'projects'].includes(editor.getCurrentEntry()?.collection);
    const onEditorRoute = () => /^#\/collections\/(journal|moments|projects)\/(entries\/|new(?:\/|$))/.test(location.hash);
    const toolbar = () => document.querySelector('[class*="-EditorContainer "] > [class*="-ToolbarContainer "]');
    const native = name => toolbar()?.querySelector(`[class*="-${name}"]`);
    const words = CMS.getLocale('en').editor;
    let tools, message = 'No unsaved changes.', error = false, locked = false, savingDraft = false, composing = false;
    const notify = (text, failed = false) => { if (message === text && error === failed) return; message = text; error = failed; refresh(); };
    const wait = (done, failed) => new Promise((resolve, reject) => {
      const started = Date.now();
      let warned = false;
      const check = () => {
        if (done()) return resolve();
        if (!onEditorRoute() || (editor.getCurrentEntry() && !supported())) return reject(new Error('The editor closed before this action finished.'));
        if (Date.now() - started > 500 && failed?.()) return reject(new Error('Could not finish. Your edits remain here; check the message above and try again.'));
        if (!warned && Date.now() - started > 60000) { warned = true; notify('GitHub is taking longer than usual. Keep this tab open while it finishes.', true); }
        setTimeout(check, 100);
      };
      check();
    });
    const menuItem = label => Array.from(document.querySelectorAll('[role="menuitem"]')).find(node => node.textContent.trim() === label);
    const choose = async (button, label) => {
      if (!button) throw new Error('The editor is still loading. Please try again.');
      if (!menuItem(label)) {
        button.click();
        await wait(() => menuItem(label));
      }
      menuItem(label).click();
    };
    const actions = {
      current: () => editor.getCurrentEntry(), online: () => navigator.onLine,
      watch: listener => editor.onEditorChange(listener),
      published: () => !!native('PublishedToolbarButton') && !native('StatusButton'),
      notify,
      restore: (entry, before) => editor.applyFieldPatch(entry.fields.filter(field => field.widget !== 'hidden' &&
        field.name in entry.data && JSON.stringify(entry.data[field.name]) !== JSON.stringify(before.data[field.name]))
        .map(field => ({ path: field.name, value: entry.data[field.name] }))),
      lock(value) {
        const changed = locked !== value;
        locked = value;
        const header = toolbar();
        const container = header?.parentElement;
        for (const node of container?.querySelectorAll(':scope > [class*="-Editor "], [class*="-ToolbarSectionBackLink-"], [class*="-ToolbarSectionMeta-"]') || []) node.inert = value;
        if (changed) refresh();
      },
      async save() {
        const entry = editor.getCurrentEntry();
        window.OursMedia?.validateEntry({ entry: { getIn: path => path.reduce((value, key) => value?.[key], { data: entry.data }) } });
        const button = native('SaveButton');
        if (!button || button.disabled) throw new Error('Finish the required post details before publishing.');
        if (button.textContent.trim() === words.editorToolbar.saving) throw new Error('A draft is still saving. Please wait before publishing.');
        button.click();
        await wait(() => editor.getCurrentEntry() && !editor.getCurrentEntry().hasChanged && !editor.getCurrentEntry().newRecord && native('StatusButton'),
          () => editor.getCurrentEntry()?.hasChanged && native('SaveButton')?.textContent.trim() !== words.editorToolbar.saving);
      },
      async ready() {
        await wait(() => native('StatusButton'));
        if (native('StatusButton').textContent.includes(words.editorToolbar.ready)) return;
        await choose(native('StatusButton'), words.editorToolbar.ready);
        await wait(() => native('StatusButton')?.textContent.includes(words.editorToolbar.ready),
          () => !native('StatusButton')?.textContent.includes(words.editorToolbar.updating));
      },
      async publish() {
        await choose(native('PublishButton'), words.editorToolbar.publishNow);
        await wait(() => native('PublishedToolbarButton'),
          () => native('PublishButton')?.textContent.trim() !== words.editorToolbar.publishing);
      },
    };
    const publisher = createPublisher(actions);
    // Publish already confirms the user's intent.
    const confirm = window.confirm.bind(window);
    window.confirm = text => {
      if (locked && supported() && text === words.editor.onPublishing) return true;
      // Decap redirects a newly committed draft before its old route's leave guard rerenders.
      const entry = editor.getCurrentEntry();
      if (publisher.busy && text === words.editor.onLeavePage && /\/new\/?$/.test(location.hash) && entry?.path && !entry.hasChanged) return true;
      return confirm(text);
    };

    function refresh() {
      if (!tools?.isConnected) return;
      const status = tools.querySelector('[role="status"]');
      if (status.textContent !== message) status.textContent = message;
      tools.dataset.error = String(error);
      const entry = editor.getCurrentEntry();
      const save = tools.querySelector('.publishing-save');
      const button = tools.querySelector('.publishing-publish');
      save.disabled = locked || publisher.busy || composing || !navigator.onLine || !entry?.hasChanged;
      button.disabled = locked || publisher.busy || composing || !navigator.onLine || !entry;
      const saveLabel = savingDraft ? 'Saving…' : 'Save draft';
      const label = locked && !savingDraft ? 'Publishing…' : 'Publish';
      if (save.textContent !== saveLabel) save.textContent = saveLabel;
      if (button.textContent !== label) button.textContent = label;
      save.setAttribute('aria-busy', String(savingDraft));
      button.setAttribute('aria-busy', String(locked && !savingDraft));
    }
    function mount() {
      const header = toolbar();
      if (!header || !onEditorRoute() || (editor.getCurrentEntry() && !supported())) {
        document.querySelectorAll('.ours-publishing').forEach(node => node.classList.remove('ours-publishing'));
        tools?.remove(); tools = null;
        return;
      }
      if (!editor.getCurrentEntry()) { refresh(); return; }
      if (!native('SaveButton')) return;
      header.classList.add('ours-publishing');
      if (locked) actions.lock(true);
      if (tools?.isConnected && header.contains(tools)) { refresh(); return; }
      tools?.remove();
      if (!publisher.busy && !locked) { message = editor.getCurrentEntry().hasChanged ? 'Local recovery enabled · Save draft to sync' : 'No unsaved changes.'; error = false; }
      tools = document.createElement('div');
      tools.className = 'publishing-tools';
      const status = document.createElement('span');
      status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
      const save = document.createElement('button');
      save.type = 'button'; save.className = 'publishing-save';
      save.addEventListener('click', async event => {
        event.stopPropagation();
        if (locked || publisher.busy || composing || !editor.getCurrentEntry()?.hasChanged) return;
        savingDraft = true;
        actions.lock(true);
        try { await publisher.saveDraft(); }
        finally { savingDraft = false; actions.lock(false); refresh(); }
      });
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'publishing-publish';
      button.addEventListener('click', event => { event.stopPropagation(); if (!locked && !publisher.busy && !composing) publisher.publish(); });
      tools.append(status, save, button);
      header.querySelector('[class*="-ToolbarSectionMain-"]').append(tools);
      refresh();
    }
    // shortcut: Decap 3.18 has no public publication API; retest its native control selectors when upgrading.
    let frame;
    new MutationObserver(() => { if (!frame) frame = requestAnimationFrame(() => { frame = null; mount(); }); })
      .observe(document.getElementById('nc-root') || document.body, { childList: true, subtree: true });
    // Decap 3.18 already debounces local draft backups (including media)
    // by two seconds. Never invoke its remote persist action from timers,
    // tab switches, editor-change callbacks or network-reconnect events.
    // Remote persistence can remount the editor or redirect the entry route.
    let lastDirty;
    editor.onEditorChange(entry => {
      if (onEditorRoute() && supported() && !publisher.busy && !locked && lastDirty !== entry?.hasChanged) {
        notify(entry?.hasChanged ? 'Local recovery enabled · Save draft to sync' : 'No unsaved changes.');
      }
      lastDirty = entry?.hasChanged;
      refresh();
    });
    document.addEventListener('compositionstart', () => { composing = true; refresh(); });
    document.addEventListener('compositionend', () => { composing = false; refresh(); });
    window.addEventListener('online', () => { if (onEditorRoute() && supported() && !publisher.busy && !locked) notify(editor.getCurrentEntry()?.hasChanged ? 'Online · Save draft to sync' : 'Online · No unsaved changes.'); });
    window.addEventListener('offline', () => { if (onEditorRoute() && supported()) notify('Offline · Local recovery enabled. Save draft when online.', true); });
    mount();
  });
})();
