import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcRoot = path.join(root, 'src');
const mediaExt = /\.(?:png|jpe?g|webp|avif|gif|svg|ico|mp4|webm|mov)(?:\?.*)?$/i;
const sourceFiles = [];
function walk(dir) { for (const entry of fs.readdirSync(dir, { withFileTypes: true })) { const full = path.join(dir, entry.name); if (entry.isDirectory()) walk(full); else if (/\.(?:tsx?|jsx?|css|html)$/.test(entry.name)) sourceFiles.push(full); } }
walk(srcRoot);
function exactPath(candidate) {
  const resolved = path.resolve(candidate);
  const rel = path.relative(root, resolved);
  if (rel.startsWith('..') || path.isAbsolute(rel)) return false;
  let current = root;
  for (const part of rel.split(path.sep)) {
    if (!part) continue;
    if (!fs.existsSync(current) || !fs.readdirSync(current).includes(part)) return false;
    current = path.join(current, part);
  }
  return fs.existsSync(current);
}
const missing = [];
const imported = new Set();
for (const file of sourceFiles) {
  const text = fs.readFileSync(file, 'utf8');
  for (const match of text.matchAll(/\bfrom\s*["']([^"']+)["']/g)) {
    const ref = match[1];
    if (!mediaExt.test(ref) || !ref.startsWith('.')) continue;
    const target = path.resolve(path.dirname(file), ref.split('?')[0]);
    imported.add(target);
    if (!exactPath(target)) missing.push(`${path.relative(root, file)} -> ${ref}`);
  }
  for (const match of text.matchAll(/\b(?:src|poster)=["'](\/[A-Za-z0-9_./ -]+\.(?:png|jpe?g|webp|avif|gif|svg|ico|mp4|webm|mov))["']/g)) {
    const ref = match[1];
    const target = path.join(root, 'public', ref.replace(/^\//, ''));
    imported.add(target);
    if (!exactPath(target)) missing.push(`${path.relative(root, file)} -> public:${ref}`);
  }
}
if (missing.length) { console.error(`Missing or case-mismatched assets (${missing.length}):\n- ${missing.join('\n- ')}`); process.exit(1); }
const requiredPublic = ['favicon.ico', 'og-banner.png', 'robots.txt', 'sitemap.xml', 'googleaf95a5882b3e6b14.html'];
for (const file of requiredPublic) if (!fs.existsSync(path.join(root, 'public', file))) missing.push(`public/${file}`);
const distAssets = path.join(root, 'dist/assets');
if (!fs.existsSync(distAssets)) missing.push('dist/assets');
else {
  const built = fs.readdirSync(distAssets);
  if (!built.some((name) => /\.mp4$/i.test(name))) missing.push('built video assets (.mp4)');
  for (const file of ['favicon.ico', 'og-banner.png', 'robots.txt', 'sitemap.xml', 'googleaf95a5882b3e6b14.html']) if (!fs.existsSync(path.join(root, 'dist', file))) missing.push(`dist/${file}`);
}
if (missing.length) { console.error(`Production asset check failed:\n- ${missing.join('\n- ')}`); process.exit(1); }
const report = `# Asset Verification Report\n\n- Local media references checked: **${imported.size}** unique paths.\n- Missing or case-mismatched references: **0**.\n- Production public assets present: favicon, OG image, robots, sitemap and Google verification HTML.\n- Built video assets: present.\n`;
fs.writeFileSync(path.join(root, 'reports/asset-verification.md'), report, 'utf8');
console.log(`Asset validation passed: ${imported.size} local media paths and required production assets verified.`);