/**
 * Vercel Edge Middleware — password-protects the whole dashboard (editor, renders, assets).
 *
 * Set DASHBOARD_PASSWORD (and optionally DASHBOARD_USER, default "zythex") in the Vercel
 * project's Environment Variables. If no password is configured the site stays locked
 * (fails closed) rather than becoming public.
 */
export const config = { matcher: '/:path*' };

const enc = new TextEncoder();

/** Constant-time comparison of two strings (via SHA-256 digests). */
async function safeEqual(a: string, b: string) {
  const [x, y] = await Promise.all([crypto.subtle.digest('SHA-256', enc.encode(a)), crypto.subtle.digest('SHA-256', enc.encode(b))]);
  const u = new Uint8Array(x);
  const v = new Uint8Array(y);
  let diff = 0;
  for (let i = 0; i < u.length; i++) diff |= u[i] ^ v[i];
  return diff === 0;
}

export default async function middleware(request: Request): Promise<Response> {
  const password = process.env.DASHBOARD_PASSWORD;
  const user = process.env.DASHBOARD_USER || 'zythex';
  if (!password) {
    return new Response('Dashboard locked: set DASHBOARD_PASSWORD in the Vercel project settings, then redeploy.', { status: 503, headers: { 'content-type': 'text/plain' } });
  }
  const header = request.headers.get('authorization') ?? '';
  if (header.startsWith('Basic ')) {
    try {
      const [u, ...rest] = atob(header.slice(6)).split(':');
      const okUser = await safeEqual(u, user);
      const okPass = await safeEqual(rest.join(':'), password);
      if (okUser && okPass) return new Response(null, { headers: { 'x-middleware-next': '1' } });
    } catch {
      /* fall through */
    }
  }
  return new Response('Authentication required.', {
    status: 401,
    headers: { 'www-authenticate': 'Basic realm="Zythex Motion Studio", charset="UTF-8"', 'content-type': 'text/plain', 'cache-control': 'no-store' },
  });
}
