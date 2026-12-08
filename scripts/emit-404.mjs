/**
 * Vercel serves dist/404.html for any URL that doesn't match a page.
 * The site generator writes the branded "not found" page to
 * dist/404/index.html, so move it to where Vercel looks for it.
 *
 * Runs automatically at the end of `npm run build`.
 */
import { existsSync, renameSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const from = join(dist, '404', 'index.html');
const to = join(dist, '404.html');

if (!existsSync(from)) {
  console.error('emit-404: dist/404/index.html was not generated — is the /404 route still in src/App.tsx?');
  process.exit(1);
}

renameSync(from, to);
rmSync(join(dist, '404'), { recursive: true, force: true });
console.log('404 page written to dist/404.html');
