import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';

const origin = new URL(process.argv[2]);
if (origin.protocol !== 'https:' || !['.vercel.app', '.github.io'].some(suffix => origin.hostname.endsWith(suffix))) throw new Error('Informe o endereço HTTPS da Vercel ou do GitHub Pages.');
if (!origin.pathname.endsWith('/')) origin.pathname += '/';
const dist = path.resolve('dist');
const sha1 = bytes => createHash('sha1').update(bytes).digest('hex');
async function walk(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await walk(absolute));
    else if (entry.isFile()) files.push(absolute);
  }
  return files;
}
const results = [];
for (const file of await walk(dist)) {
  const relative = path.relative(dist, file).split(path.sep).join('/');
  const url = new URL(relative === 'index.html' ? './' : relative, origin);
  const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(30000) });
  if (response.status !== 200) throw new Error(`${relative}: HTTP ${response.status}, ${response.headers.get('location') || ''}`);
  const content = new Uint8Array(await response.arrayBuffer());
  if (sha1(content) !== sha1(await readFile(file))) throw new Error(`${relative}: conteúdo diferente do build local.`);
  results.push({ file: relative, status: response.status, contentType: response.headers.get('content-type'), matchesLocalBuild: true });
}
console.log(JSON.stringify({ url: origin.href, files: results, anonymousAccess: true }, null, 2));
