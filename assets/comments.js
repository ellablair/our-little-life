(() => {
  const section = document.getElementById('comments');
  if (!section) return;
  const form = section.querySelector('form');
  const signIn = section.querySelector('.comment-signin');
  const status = section.querySelector('.comments-status');
  const input = form.querySelector('textarea');
  const send = form.querySelector('.comment-submit');
  const cancel = form.querySelector('.comment-cancel');
  const label = form.querySelector('label');
  const service = new URL(section.dataset.authUrl);
  const editors = ['125933835', '362587048'];
  let token, userId, pending, editing;
  let draft = '', busy = false;
  const items = () => Array.from(section.querySelectorAll('[data-comment-id]'));
  const formatTime = element => {
    const date = new Date(element.dateTime);
    if (!Number.isNaN(date.getTime())) element.textContent = date.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
  };
  section.querySelectorAll('time').forEach(formatTime);

  // Older deployed sign-in services support stories only. Do not offer a
  // sign-in flow on new page types until the server supports their IDs.
  if (section.dataset.extendedThread === 'true') {
    signIn.disabled = true;
    fetch(new URL('/health', service), { signal: AbortSignal.timeout(8000), cache: 'no-store' })
      .then(result => result.ok ? result.json() : null)
      .then(data => {
        if (data?.ready && data.extended_comments === true) { signIn.disabled = false; return; }
        status.textContent = 'Comments on this page will be available after the sign-in service is updated.';
      })
      .catch(() => { status.textContent = 'Comment sign-in is temporarily unavailable. Refresh to try again.'; });
  }

  function setBusy(value) {
    busy = value;
    input.disabled = cancel.disabled = signIn.disabled = busy;
    send.disabled = busy || !token;
    section.querySelectorAll('.comment-actions button').forEach(button => { button.disabled = busy || Boolean(editing); });
  }

  function finishEdit() {
    editing = null;
    input.value = draft; draft = '';
    label.textContent = 'Your comment';
    send.textContent = 'Post comment';
    cancel.hidden = true;
    setBusy(busy);
  }

  function refreshActions() {
    section.querySelectorAll('.comment-actions').forEach(node => node.remove());
    for (const item of items()) {
      if (!token || item.dataset.authorId !== userId) continue;
      const actions = document.createElement('div'); actions.className = 'comment-actions';
      const edit = document.createElement('button'); edit.type = 'button'; edit.textContent = 'Edit';
      edit.addEventListener('click', () => {
        if (busy || editing) return;
        draft = input.value;
        editing = { id: item.dataset.commentId, revision: item.dataset.revision };
        input.value = item.querySelector('.comment-body').textContent;
        label.textContent = 'Edit your comment'; send.textContent = 'Save changes'; cancel.hidden = false;
        status.textContent = 'Update your comment, then save your changes.';
        setBusy(false); input.focus();
      });
      const remove = document.createElement('button'); remove.type = 'button'; remove.textContent = 'Delete';
      remove.addEventListener('click', async () => {
        if (busy || editing || !window.confirm('Delete this comment?')) return;
        setBusy(true); status.textContent = 'Deleting your comment…';
        try {
          const data = await request({ action: 'delete', id: item.dataset.commentId, revision: item.dataset.revision });
          if (data.deleted !== item.dataset.commentId) throw new Error('The deletion could not be verified. Please try again.');
          item.remove();
          section.querySelector('.comments-empty').hidden = items().length > 0;
          status.textContent = 'Comment deleted. The shared website will update shortly.';
        } catch (error) { showError(error); }
        finally { setBusy(false); }
      });
      actions.append(edit, remove); item.append(actions);
    }
    setBusy(busy);
  }

  async function request(payload) {
    const result = await fetch(new URL('/comments', service), {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ ...payload, post_id: section.dataset.postId }), signal: AbortSignal.timeout(45000),
    });
    const data = await result.json().catch(() => ({}));
    if (result.status === 401) {
      token = userId = null; signIn.hidden = false; refreshActions();
    }
    if (!result.ok) throw new Error(data.error || 'Your comment could not be saved. Please try again.');
    return data;
  }

  function showError(error) {
    status.textContent = error.name === 'TimeoutError'
      ? 'That took too long. Your text is still here; please try again.' : error.message;
  }

  function renderComment(comment, id) {
    if (comment?.id !== id || comment.author_id !== userId || typeof comment.body !== 'string') throw new Error('Your comment could not be verified.');
    let item = items().find(node => node.dataset.commentId === id);
    if (!item) { item = document.createElement('li'); section.querySelector('.comment-list').append(item); }
    item.className = 'comment'; item.dataset.commentId = id;
    item.dataset.authorId = comment.author_id; item.dataset.revision = comment.updated_at || comment.created_at;
    const header = document.createElement('header');
    const author = document.createElement('strong'); author.textContent = comment.author;
    const time = document.createElement('time'); time.dateTime = comment.created_at; formatTime(time);
    const text = document.createElement('p'); text.className = 'comment-body'; text.textContent = comment.body;
    header.append(author, time); item.replaceChildren(header, text);
    section.querySelector('.comments-empty').hidden = true;
    refreshActions();
  }

  cancel.addEventListener('click', () => { if (!busy) { finishEdit(); status.textContent = 'Edit cancelled.'; input.focus(); } });
  signIn.addEventListener('click', () => {
    const url = new URL('/auth', service);
    url.search = new URLSearchParams({ provider: 'github', site_id: window.location.hostname });
    const popup = window.open(url, 'ours-comments-sign-in', 'popup,width=640,height=740');
    if (!popup) { status.textContent = 'Allow the GitHub sign-in popup, then try again.'; return; }
    signIn.disabled = true;
    status.textContent = 'Complete GitHub sign-in in the popup.';
    let timer;
    const finish = () => { clearInterval(timer); window.removeEventListener('message', receive); signIn.disabled = false; };
    const receive = event => {
      if (event.origin !== service.origin || event.source !== popup || typeof event.data !== 'string') return;
      if (event.data === 'authorizing:github') { popup.postMessage('authorizing:github', service.origin); return; }
      const success = 'authorization:github:success:';
      const failure = 'authorization:github:error:';
      if (!event.data.startsWith(success) && !event.data.startsWith(failure)) return;
      try {
        const data = JSON.parse(event.data.slice(event.data.startsWith(success) ? success.length : failure.length));
        if (!event.data.startsWith(success) || typeof data.token !== 'string' || !editors.includes(data.user_id)) throw new Error(data.message || 'Sign-in was not completed. Refresh the page and try again.');
        token = data.token; userId = data.user_id;
        signIn.hidden = true;
        form.hidden = false;
        refreshActions();
        status.textContent = 'Signed in. You can post, edit or delete your own comments.';
        input.focus();
      } catch (error) { status.textContent = error.message || 'Sign in to comment.'; }
      finish();
    };
    window.addEventListener('message', receive);
    const started = Date.now();
    timer = setInterval(() => {
      if (popup.closed || Date.now() - started > 300000) {
        finish();
        status.textContent = 'Sign-in closed. You can try again when ready.';
      }
    }, 1000);
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy) return;
    if (!token) { status.textContent = 'Sign in with GitHub first.'; return; }
    const body = input.value.trim();
    if (!body) return;
    if (!editing && (!pending || pending.body !== body)) pending = { id: `${Date.now()}-${crypto.randomUUID()}`, body };
    const payload = editing ? { ...editing, action: 'update', body } : pending;
    const wasEditing = Boolean(editing);
    setBusy(true);
    status.textContent = wasEditing ? 'Saving your changes…' : 'Saving your comment…';
    try {
      const data = await request(payload);
      renderComment(data.comment, payload.id);
      if (wasEditing) finishEdit();
      else { input.value = ''; pending = null; }
      status.textContent = `Comment ${wasEditing ? 'updated' : 'saved'}. The shared website will update shortly.`;
    } catch (error) { showError(error); }
    finally { setBusy(false); }
  });
})();
