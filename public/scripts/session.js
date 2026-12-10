import { api } from './shared.js';

let session;

export async function getSession() {
  session ||= await api('/auth/session');
  return session;
}

export async function mutate(path, method, body) {
  const current = await getSession();
  const result = await api(path, {
    method,
    headers: { 'X-CSRF-Token': current.csrfToken },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (result?.csrfToken) session = result;
  return result;
}

export function posterPath(url) {
  if (!url || !/^https:\/\/image\.tmdb\.org\/t\/p\//.test(url)) return null;
  const filename = new URL(url).pathname.split('/').at(-1);
  return filename ? '/' + filename : null;
}

export function posterUrl(path) {
  return /^\/[\w.-]+$/.test(path || '') ? 'https://image.tmdb.org/t/p/w342' + path : null;
}
