/**
 * Vercel Edge Middleware — password-protects the whole dashboard (editor, renders, assets).
 *
 * Set DASHBOARD_PASSWORD (and optionally DASHBOARD_USER, default "zythex") in the Vercel
 * project's Environment Variables. If no password is configured the site stays locked
 * (fails closed) rather than becoming public.
 */
export const config = { matcher: '/:path*' };

const enc = new TextEncoder();

const page = (title: string, body: string) =>
  `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head>` +
  `<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#03191c;color:#eaf7f5;font:16px/1.5 -apple-system,system-ui,sans-serif;text-align:center;padding:24px">` +
  `<div><h1 style="font-size:20px;margin:0 0 8px">${title}</h1><p style="margin:0;opacity:.7">${body}</p></div></body></html>`;
const HTML = { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' };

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
    return new Response(page('Dashboard locked', 'Set DASHBOARD_PASSWORD in the Vercel project settings (Settings → Environment Variables), then redeploy.'), { status: 503, headers: HTML });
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
  return new Response(page('Sign in required', 'Reload the page and enter the dashboard username and password.'), {
    status: 401,
    headers: { ...HTML, 'www-authenticate': 'Basic realm="Zythex Motion Studio", charset="UTF-8"' },
  });
}
