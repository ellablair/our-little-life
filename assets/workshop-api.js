export const EDITORS = new Set(['125933835', '362587048']);
const REPO = 'https://api.github.com/repos/ellablair/our-little-life';
export const MAX_HTML_BYTES = 5 * 1024 * 1024;

export async function readProject(file, title, description, completedOn = '') {
  title = title.trim(); description = description.trim();
  if (!title || title.length > 80 || description.length > 240) throw new Error('Add a title up to 80 characters and a description up to 240 characters.');
  if (completedOn && (!/^\d{4}-\d{2}-\d{2}$/.test(completedOn) || !Number.isFinite(Date.parse(completedOn)) || new Date(completedOn).toISOString().slice(0, 10) !== completedOn)) throw new Error('Choose a valid completion date, or leave it blank.');
  if (!file || !/^[^._#~].*\.html?$/iu.test(file.name) || file.size < 1 || file.size > MAX_HTML_BYTES) throw new Error('Choose a named HTML file up to 5 MB.');
  const html = await file.text();
  if (!/^\s*(?:<!doctype\s+html[^>]*>\s*)?<html[\s>]/iu.test(html) || !/<\/html\s*>\s*$/iu.test(html)) throw new Error('Choose a complete HTML document with an <html> opening and closing tag.');
  return { title, description, html, download_name: file.name, completed_on: completedOn };
}

export async function publishProject(token, project, id, fetcher = fetch) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) throw new Error('Please select your file again.');
  const api = async (url, method = 'GET', body) => {
    const result = await fetcher(url, {
      method, headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(45000),
    });
    if (!result.ok) {
      const error = new Error([409, 422].includes(result.status) ? 'Another change arrived while publishing. Your file is still selected; try publishing again.' : result.status === 401 ? 'Your sign-in expired. Sign in again; your file is still here.' : 'GitHub could not save this project. Your file is still selected; please try again.');
      error.status = result.status; throw error;
    }
    return result.json();
  };
  const user = await api('https://api.github.com/user');
  if (!EDITORS.has(String(user.id))) throw new Error('Only Ella and Blair can upload projects.');
  const repo = await api(REPO);
  if (repo.permissions?.push !== true) throw new Error('Your GitHub account needs writing permission for Ours.');
  const head = await api(REPO + '/git/ref/heads/main');
  const parent = await api(REPO + '/git/commits/' + head.object.sha);
  const name = 'project-' + id;
  const source = `/workshop/files/${name}.html.txt`;
  const author = String(user.id) === '362587048' ? 'Ella' : 'Blair';
  const frontmatter = '---\n' + Object.entries({ layout: 'project', title: project.title, description: project.description, source, download_name: project.download_name, author, ...(project.completed_on ? { completed_on: project.completed_on } : {}) }).map(([key, value]) => `${key}: ${JSON.stringify(value)}`).join('\n') + '\n---\n';
  const tree = await api(REPO + '/git/trees', 'POST', { base_tree: parent.tree.sha, tree: [
    { path: source.slice(1), mode: '100644', type: 'blob', content: project.html },
    { path: `_projects/${name}.md`, mode: '100644', type: 'blob', content: frontmatter },
  ] });
  const commit = await api(REPO + '/git/commits', 'POST', { message: `Add Workshop project: ${project.title}`, tree: tree.sha, parents: [head.object.sha] });
  // A fast-forward update keeps simultaneous journal posts and projects intact.
  await api(REPO + '/git/refs/heads/main', 'PATCH', { sha: commit.sha, force: false });
  return { name, title: project.title };
}
