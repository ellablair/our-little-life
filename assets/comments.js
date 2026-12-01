(() => {
  const section = document.getElementById('comments');
  if (!section) return;
  const form = section.querySelector('form');
  const signIn = section.querySelector('.comment-signin');
  const status = section.querySelector('.comments-status');
  const input = form.querySelector('textarea');
  const send = form.querySelector('button');
  const service = new URL(section.dataset.authUrl);
  let token;
  let pending;
  const formatTime = element => {
    const date = new Date(element.dateTime);
    if (!Number.isNaN(date.getTime())) element.textContent = date.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
  };
  section.querySelectorAll('time').forEach(formatTime);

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
        if (!event.data.startsWith(success) || typeof data.token !== 'string') throw new Error(data.message || 'Sign-in was not completed.');
        token = data.token;
        signIn.textContent = 'Sign in again';
        signIn.classList.add('secondary');
        form.hidden = false;
        status.textContent = 'Signed in. Your comments will be visible to everyone.';
        input.focus();
      } catch (error) { status.textContent = error.message || 'Sign in again to leave a comment.'; }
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
    if (!token) { status.textContent = 'Sign in with GitHub first.'; return; }
    const body = input.value.trim();
    if (!body) return;
    if (!pending || pending.body !== body) pending = { id: `${Date.now()}-${crypto.randomUUID()}`, body };
    send.disabled = true;
    status.textContent = 'Saving your note…';
    try {
      const result = await fetch(new URL('/comments', service), {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...pending, post_id: section.dataset.postId }), signal: AbortSignal.timeout(45000),
      });
      const data = await result.json();
      if (!result.ok) throw new Error(data.error || 'Your note could not be saved. Please try again.');
      const comment = data.comment;
      if (!['125933835', '362587048'].includes(comment?.author_id)) throw new Error('Your note could not be verified.');
      if (!Array.from(section.querySelectorAll('[data-comment-id]')).some(node => node.dataset.commentId === comment.id)) {
        const item = document.createElement('li');
        item.className = 'comment'; item.dataset.commentId = comment.id;
        const header = document.createElement('header');
        const author = document.createElement('strong'); author.textContent = comment.author;
        const time = document.createElement('time'); time.dateTime = comment.created_at; formatTime(time);
        const text = document.createElement('p'); text.textContent = comment.body;
        header.append(author, time); item.append(header, text);
        section.querySelector('.comment-list').append(item);
      }
      section.querySelector('.comments-empty').hidden = true;
      input.value = ''; pending = null;
      status.textContent = 'Comment saved. The shared website will update shortly.';
    } catch (error) {
      status.textContent = error.name === 'TimeoutError' ? 'Saving took too long. Your text is still here; try sending it again.' : error.message;
    } finally { send.disabled = false; }
  });
})();
