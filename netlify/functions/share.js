import { getStore } from '@netlify/blobs';

export const config = { path: '/api/share', method: 'POST' };

const ALPHABET = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
function makeId(n = 6) {
  const bytes = crypto.getRandomValues(new Uint8Array(n));
  let s = '';
  for (const b of bytes) s += ALPHABET[b % ALPHABET.length];
  return s;
}

export default async (req) => {
  const payload = await req.text();
  if (!payload || payload.length > 200_000) {
    return new Response('bad payload', { status: 400 });
  }
  const store = getStore('shares');
  let id;
  for (let i = 0; i < 5; i++) {
    id = makeId();
    if (!(await store.get(id))) break;
  }
  await store.set(id, payload);
  return Response.json({ id });
};
