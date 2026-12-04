import { EDITORS, readProject, publishProject } from './workshop-api.js';

const root = document.querySelector('.workshop-upload');
const form = document.getElementById('workshop-form');
const signIn = document.getElementById('workshop-signin');
const signOut = document.getElementById('workshop-signout');
const status = document.getElementById('workshop-status');
const identity = document.getElementById('workshop-identity');
const submit = document.getElementById('workshop-publish');
const file = document.getElementById('project-file');
let token, pendingId, busy = false;
const service = new URL(root.dataset.authUrl);
const message = (text, state = '') => { status.textContent = text; status.dataset.state = state; };
function signedOut() {
  token = null; signIn.hidden = false; signOut.hidden = true; form.hidden = true;
  identity.textContent = 'Only Ella and Blair can upload. Sign in with your GitHub account.';
}
signOut.addEventListener('click', () => { if (!busy) { signedOut(); message('Signed out.'); } });
file.addEventListener('change', () => { pendingId = crypto.randomUUID(); });
signIn.addEventListener('click', () => {
  const url = new URL('/auth', service);
  url.search = new URLSearchParams({ provider: 'github', site_id: location.hostname });
  const popup = window.open(url, 'ours-workshop-signin', 'popup,width=640,height=740');
  if (!popup) { message('Allow the GitHub sign-in popup, then try again.', 'error'); return; }
  signIn.disabled = true; message('Complete GitHub sign-in in the popup.');
  let timer;
  const finish = () => { clearInterval(timer); window.removeEventListener('message', receive); signIn.disabled = false; };
  const receive = async event => {
    if (event.origin !== service.origin || event.source !== popup || typeof event.data !== 'string') return;
    if (event.data === 'authorizing:github') { popup.postMessage('authorizing:github', service.origin); return; }
    const success = 'authorization:github:success:', failure = 'authorization:github:error:';
    if (!event.data.startsWith(success) && !event.data.startsWith(failure)) return;
    try {
      const data = JSON.parse(event.data.slice(event.data.startsWith(success) ? success.length : failure.length));
      if (!event.data.startsWith(success) || typeof data.token !== 'string' || !EDITORS.has(data.user_id)) throw new Error(data.message || 'Only Ella and Blair can upload projects.');
      token = data.token; signIn.hidden = true; signOut.hidden = false; form.hidden = false;
      identity.textContent = `Signed in as ${data.user_id === '362587048' ? 'Ella' : 'Blair'}.`;
      message('Ready for your next creation.'); document.getElementById('project-title').focus();
    } catch (error) { message(error.message || 'Sign-in could not be completed. Try again.', 'error'); }
    finish();
  };
  window.addEventListener('message', receive);
  const started = Date.now();
  timer = setInterval(() => { if (popup.closed || Date.now() - started > 300000) { finish(); message('Sign-in closed. You can try again.'); } }, 1000);
});
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (busy || !token) return;
  busy = true; submit.disabled = signOut.disabled = true; submit.setAttribute('aria-busy', 'true');
  form.querySelectorAll('input, textarea').forEach(field => { field.disabled = true; });
  message('Checking and publishing your project…');
  try {
    const project = await readProject(file.files[0], form.elements.title.value, form.elements.description.value, form.elements.completed_on.value);
    pendingId ||= crypto.randomUUID();
    const saved = await publishProject(token, project, pendingId);
    const link = document.createElement('a'); link.className = 'text-link'; link.textContent = 'Open your project';
    link.href = new URL(`../${saved.name}/`, location.href).href;
    message(`${saved.title} was published. It will be playable after the website rebuilds. `, 'success'); status.append(link);
    form.reset(); pendingId = null;
  } catch (error) {
    if (error.status === 401) signedOut();
    message(error.name === 'TimeoutError' ? 'Publishing could not be confirmed. Your file is still here; try again to check and save it.' : error.message, 'error');
  } finally {
    busy = false; submit.disabled = signOut.disabled = false; submit.removeAttribute('aria-busy');
    form.querySelectorAll('input, textarea').forEach(field => { field.disabled = false; });
  }
});
