import { getStore } from '@netlify/blobs';

export const config = { path: '/s/:id' };

export default async (req, ctx) => {
  const { id } = ctx.params;
  const store = getStore('shares');
  const payload = await store.get(id);
  if (!payload) return new Response('Share link not found or expired.', { status: 404 });
  const url = new URL(req.url);
  return Response.redirect(`${url.origin}/#d=${payload}`, 302);
};
