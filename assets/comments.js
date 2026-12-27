function mountComments() {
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
  let draft = '', busy = false, available = section.dataset.extendedThread !== 'true', restoring = false, sessionCapable = false;
  const rememberLabel = section.querySelector('.comment-remember');
  const remember = section.querySelector('.comment-remember-check');
  const identity = section.querySelector('.comment-identity');
  const account = section.querySelector('.comment-session');
  const signOut = section.querySelector('.comment-signout');
  const key = 'ours:comments:session:v1';
  const storage = (name, action, value) => {
    try {
      const store = window[name];
      if (action === 'get') return JSON.parse(store?.getItem(key) || 'null');
      if (action === 'set') store?.setItem(key, JSON.stringify(value));
      if (action === 'clear') store?.removeItem(key);
    } catch { return null; }
  };
  const clearStored = () => { storage('sessionStorage', 'clear'); storage('localStorage', 'clear'); };
  const valid = data => data && data.origin === service.origin && editors.includes(data.user_id)
    && typeof data.credential === 'string' && data.credential && Number.isFinite(data.expires_at)
    && data.expires_at > Date.now();
  const name = () => userId === '362587048' ? 'Ella' : 'Blair';
  function showAccount() {
    signIn.hidden = Boolean(token);
    form.hidden = !token;
    if (account) account.hidden = !token;
    if (identity) identity.textContent = token ? 'Signed in as ' + name() : '';
    if (rememberLabel) rememberLabel.hidden = Boolean(token) || !sessionCapable || !available;
    refreshActions();
  }
  function forget() {
    clearStored(); token = userId = null;
    if (editing) {
      // Keep the unsent text, but do not let a different identity inherit an edit.
      editing = null; draft = ''; label.textContent = 'Your comment';
      send.textContent = 'Post comment'; cancel.hidden = true;
    }
    pending = null;
    showAccount();
  }
  function accept(data, persist) {
    token = data.credential; userId = data.user_id;
    if (persist) {
      clearStored();
      storage(data.credential.startsWith('cs1.') && remember?.checked ? 'localStorage' : 'sessionStorage', 'set', data);
    }
    showAccount();
    status.textContent = 'Signed in as ' + name() + '.';
  }
  const items = () => Array.from(section.querySelectorAll('[data-comment-id]'));
  const formatTime = element => {
    const date = new Date(element.dateTime);
    if (!Number.isNaN(date.getTime())) element.textContent = date.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
  };
  section.querySelectorAll('time').forEach(formatTime);

  async function initialize() {
    restoring = true; setBusy(false);
    let saved = storage('localStorage', 'get');
    if (!valid(saved) || !saved?.credential.startsWith('cs1.')) {
      storage('localStorage', 'clear');
      saved = storage('sessionStorage', 'get');
    }
    try {
      if (valid(saved) && !saved.credential.startsWith('cs1.') && available) accept(saved, false);
      // The existing backend has /health. Older versions simply omit the capability.
      const result = await fetch(new URL('/health', service), { signal: AbortSignal.timeout(8000), cache: 'no-store' });
      const health = result.ok ? await result.json() : null;
      sessionCapable = health?.ready === true && health?.comment_sessions === true;
      if (section.dataset.extendedThread === 'true') available = health?.ready === true && health?.extended_comments === true;
      if (!available) status.textContent = 'Comments on this page will be available after the sign-in service is updated.';
      else if (valid(saved) && saved.credential.startsWith('cs1.') && sessionCapable) {
        const check = await fetch(new URL('/comment-session', service), { method: 'POST', headers: { Authorization: 'Bearer ' + saved.credential }, signal: AbortSignal.timeout(12000), cache: 'no-store' });
        if (check.ok) {
          const verified = await check.json();
          if (verified.user_id === saved.user_id && verified.expires_at === saved.expires_at && valid(saved)) accept(saved, false);
          else forget();
        } else if ([401, 403].includes(check.status)) forget();
        else status.textContent = 'Could not restore sign-in. You can sign in again.';
      } else if (available && valid(saved) && !saved.credential.startsWith('cs1.') && !token) accept(saved, false);
      else if (!valid(saved)) clearStored();
    } catch {
      if (!available) status.textContent = 'Comment sign-in is temporarily unavailable. Refresh to try again.';
      else if (!token && valid(saved)) status.textContent = 'Could not restore sign-in. You can sign in again.';
    } finally { restoring = false; showAccount(); }
  }

  function setBusy(value) {
    busy = value;
    input.disabled = cancel.disabled = busy;
    signIn.disabled = busy || restoring || !available;
    if (signOut) signOut.disabled = busy;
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
    if (result.status === 401 || result.status === 403) forget();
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
  signOut?.addEventListener('click', () => { if (!busy) { forget(); status.textContent = 'Signed out.'; } });
  const storageChanged = event => { if (event.key === key && !event.newValue && token?.startsWith('cs1.')) { forget(); status.textContent = 'Signed out.'; } };
  window.addEventListener('storage', storageChanged);
  window.addEventListener('ours:leave', () => window.removeEventListener('storage', storageChanged), { once: true });
  signIn.addEventListener('click', () => {
    const url = new URL('/auth', service);
    url.search = new URLSearchParams({ provider: 'github', site_id: window.location.hostname, purpose: 'comments', remember: sessionCapable && remember?.checked ? '1' : '0' });
    const popup = window.open(url, 'ours-comments-sign-in', 'popup,width=640,height=740');
    if (!popup) { status.textContent = 'Allow the GitHub sign-in popup, then try again.'; return; }
    signIn.disabled = true;
    status.textContent = 'Complete GitHub sign-in in the popup.';
    let timer;
    const finish = () => { window.removeEventListener('ours:leave', finish); clearInterval(timer); window.removeEventListener('message', receive); signIn.disabled = false; };
    const receive = event => {
      if (event.origin !== service.origin || event.source !== popup || typeof event.data !== 'string') return;
      if (event.data === 'authorizing:github') { popup.postMessage('authorizing:github', service.origin); return; }
      const success = 'authorization:github:success:';
      const failure = 'authorization:github:error:';
      if (!event.data.startsWith(success) && !event.data.startsWith(failure)) return;
      try {
        const data = JSON.parse(event.data.slice(event.data.startsWith(success) ? success.length : failure.length));
        const credential = typeof data.session === 'string' && data.session.startsWith('cs1.') ? data.session : data.token;
        const saved = { credential, user_id: data.user_id, origin: service.origin, expires_at: credential?.startsWith('cs1.') ? data.expires_at : Date.now() + 8 * 60 * 60 * 1000 };
        if (!event.data.startsWith(success) || !valid(saved)) throw new Error(data.message || 'Sign-in was not completed. Refresh the page and try again.');
        accept(saved, true);
        input.focus();
      } catch (error) { status.textContent = error.message || 'Sign in to comment.'; }
      finish();
    };
    window.addEventListener('message', receive);
    window.addEventListener('ours:leave', finish, { once: true });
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
  initialize();
}

window.addEventListener('ours:visit', mountComments);
mountComments();
