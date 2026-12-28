/**
 * Owner portal lock. Runs on Vercel before anything under /portal is served.
 *
 * One shared password, kept in the Vercel environment variable PORTAL_PASSWORD
 * (never in this public repo). If it is missing or shorter than 10 characters,
 * the portal stays closed to everyone.
 *
 * This protects a demo that holds sample data only. Individual owner accounts and
 * a real database must replace it before any real resident information goes in.
 */
declare const process: { env: Record<string, string | undefined> };

// Every page request, so odd spellings such as /PORTAL or /%70ortal are caught too.
export const config = { matcher: '/((?!assets/).*)' };

const COOKIE = 'lakeside_portal';
const MAX_AGE = 60 * 60 * 24 * 7; // one week
const encoder = new TextEncoder();

function isPortalPath(pathname: string): boolean {
  let path = pathname;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    // Keep the raw path if it is not valid encoding.
  }
  return /^\/portal(?:$|[/.])/.test(path.toLowerCase().replace(/[\\/]+/g, '/'));
}

async function hmac(key: string, text: string): Promise<string> {
  const cryptoKey = await crypto.subtle.importKey(
    'raw', encoder.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'],
  );
  const signature = await crypto.subtle.sign('HMAC', cryptoKey, encoder.encode(text));
  return Array.from(new Uint8Array(signature), (b) => b.toString(16).padStart(2, '0')).join('');
}

function sameText(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function hasValidCookie(request: Request, password: string): Promise<boolean> {
  const cookies = (request.headers.get('cookie') ?? '').split(/;\s*/);
  const value = cookies.find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1) ?? '';
  const [expires, signature] = value.split('.');
  if (!/^\d+$/.test(expires) || !signature || Number(expires) < Date.now()) return false;
  return sameText(signature, await hmac(password, `portal:${expires}`));
}

function signInPage(state: 'ready' | 'wrong' | 'closed'): Response {
  const body =
    state === 'closed'
      ? '<p>The owner portal isn&rsquo;t open yet. Owners will receive access details from the board.</p>'
      : `<p>Enter the portal password to continue. Owners will receive it from the board when the portal opens.</p>
      <form method="post">
        <label for="password">Password</label>
        <input id="password" name="password" type="password" autocomplete="current-password" required autofocus${state === 'wrong' ? ' aria-invalid="true" aria-describedby="error"' : ''}>
        ${state === 'wrong' ? '<p id="error" class="error" role="alert">That password didn&rsquo;t work. Please try again.</p>' : ''}
        <button type="submit">Sign in</button>
      </form>`;
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Owner Sign In | Lakeside Tower</title>
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;1,500&family=DM+Sans:wght@400;600&display=swap">
<style>
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:48px 24px;background:#102932;color:#F7F5F0;font:17px/1.6 'DM Sans',system-ui,sans-serif}
main{width:100%;max-width:400px}
img{display:block;width:176px;height:auto;margin-bottom:48px;filter:brightness(0) invert(1)}
h1{margin:0 0 20px;font:500 48px/1.05 'Cormorant Garamond',Georgia,serif}
p{margin:0 0 28px;color:rgba(247,245,240,.78)}
label{display:block;margin-bottom:8px;font-size:15px;font-weight:600}
input{width:100%;padding:14px;border:1px solid rgba(247,245,240,.45);border-radius:2px;background:transparent;color:inherit;font:inherit}
input[aria-invalid]{border-color:#F0B7A4}
.error{margin:10px 0 0;color:#F0B7A4;font-size:15px}
button{width:100%;margin-top:20px;padding:15px;border:0;border-radius:2px;background:#B1935B;color:#102932;font:600 16px 'DM Sans',system-ui,sans-serif;cursor:pointer}
button:hover{filter:brightness(1.1)}
:focus-visible{outline:2px solid #F7F5F0;outline-offset:3px}
.back{display:inline-block;margin-top:32px;color:inherit;font-size:15px;text-underline-offset:4px}
</style></head>
<body><main>
<img src="/assets/images/logo-400.png" alt="The Lakeside Tower" width="200" height="50">
<h1>Owner sign in</h1>
${body}
<a class="back" href="/">Back to the website</a>
</main></body></html>`;
  return new Response(html, {
    status: state === 'closed' ? 503 : 401,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex, nofollow',
      'x-frame-options': 'DENY',
    },
  });
}

export default async function middleware(request: Request): Promise<Response | undefined> {
  if (!isPortalPath(new URL(request.url).pathname)) return undefined;

  const password = process.env.PORTAL_PASSWORD ?? '';
  if (password.length < 10) return signInPage('closed');

  if (request.method === 'POST') {
    let entered = '';
    try {
      entered = String((await request.formData()).get('password') ?? '');
    } catch {
      // Not a form: treat as a wrong password.
    }
    // Compare digests so the check takes the same time whatever was typed.
    if (!sameText(await hmac(password, entered), await hmac(password, password))) {
      await new Promise((resolve) => setTimeout(resolve, 800));
      return signInPage('wrong');
    }
    const expires = String(Date.now() + MAX_AGE * 1000);
    const token = `${expires}.${await hmac(password, `portal:${expires}`)}`;
    return new Response(null, {
      status: 303,
      headers: {
        location: '/portal',
        'cache-control': 'no-store',
        'set-cookie': `${COOKIE}=${token}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; Secure; SameSite=Lax`,
      },
    });
  }

  return (await hasValidCookie(request, password)) ? undefined : signInPage('ready');
}
