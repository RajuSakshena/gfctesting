import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcRoot = path.join(root, 'src');
const mediaExt = /\.(?:png|jpe?g|webp|avif|gif|svg|ico|mp4|webm|mov)(?:\?.*)?$/i;
const sourceFiles = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (/\.(?:tsx?|jsx?|css|html)$/.test(entry.name)) sourceFiles.push(full);
  }
}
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
const activelyUsed = new Set();
const unusedImports = new Set();

for (const file of sourceFiles) {
  const text = fs.readFileSync(file, 'utf8');
  for (const match of text.matchAll(/\bimport\s+([A-Za-z_$][A-Za-z0-9_$]*)\s+from\s*["']([^"']+)["']/g)) {
    const ident = match[1];
    const ref = match[2];
    if (!mediaExt.test(ref) || !ref.startsWith('.')) continue;
    const target = path.resolve(path.dirname(file), ref.split('?')[0]);
    imported.add(target);
    if (!exactPath(target)) {
      missing.push(`${path.relative(root, file)} -> ${ref}`);
      continue;
    }
    const usages = text.match(new RegExp(`\\b${ident}\\b`, 'g')) || [];
    if (usages.length > 1) activelyUsed.add(target);
    else unusedImports.add(`${path.relative(root, file)} -> ${ref} (${ident})`);
  }
  for (const match of text.matchAll(/\b(?:src|poster)=["'](\/[A-Za-z0-9_./ -]+\.(?:png|jpe?g|webp|avif|gif|svg|ico|mp4|webm|mov))["']/g)) {
    const ref = match[1];
    const target = path.join(root, 'public', ref.replace(/^\//, ''));
    imported.add(target);
    activelyUsed.add(target);
    if (!exactPath(target)) missing.push(`${path.relative(root, file)} -> public:${ref}`);
  }
}

if (missing.length) {
  console.error(`Missing or case-mismatched assets (${missing.length}):\n- ${missing.join('\n- ')}`);
  process.exit(1);
}

const requiredPublic = ['favicon.ico', 'og-banner.png', 'robots.txt', 'sitemap.xml', 'googleaf95a5882b3e6b14.html'];
for (const file of requiredPublic) {
  if (!fs.existsSync(path.join(root, 'public', file))) missing.push(`public/${file}`);
}

const distRoot = path.join(root, 'dist');
const distAssets = path.join(distRoot, 'assets');
const manifestPath = path.join(distRoot, '.vite', 'manifest.json');
let checkedPrerenderedRefs = 0;

if (!fs.existsSync(distAssets)) {
  missing.push('dist/assets');
} else {
  const built = fs.readdirSync(distAssets);
  const builtSet = new Set(built);
  if (!built.some((name) => /\.mp4$/i.test(name))) missing.push('built video assets (.mp4)');
  for (const file of requiredPublic) {
    if (!fs.existsSync(path.join(distRoot, file))) missing.push(`dist/${file}`);
  }

  // Verify every actively used src/images/* import exists in manifest.json and dist/assets/
  if (fs.existsSync(manifestPath)) {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    for (const target of activelyUsed) {
      const rel = path.relative(root, target).replace(/\\/g, '/');
      if (!rel.startsWith('src/images/')) continue;
      if (!manifest[rel]) {
        missing.push(`manifest entry missing for used asset ${rel}`);
      } else {
        const outName = path.basename(manifest[rel].file);
        if (!builtSet.has(outName)) missing.push(`dist/assets/${outName} (from ${rel})`);
      }
    }
  } else {
    missing.push('dist/.vite/manifest.json');
  }

  // Verify representative prerendered HTML files have zero /src/ references and valid local /assets/ URLs
  const representativePages = [
    'index.html',
    'car/index.html',
    'blog/index.html',
    'services/index.html',
    'pricing/index.html',
    'contact/index.html',
    'book/index.html',
    'best-bike-service-noida/index.html',
    'best-bike-service-delhi/index.html',
    'best-bike-service-gurgaon/index.html',
    'bike-service/index.html',
    'scooty-service/index.html',
    'bike-service/royal-enfield/classic-350/index.html',
    'bike-service/royal-enfield/classic-350/noida/index.html',
  ];

  const baseRaw = (process.env.VITE_BASE_PATH ?? '/').trim();
  const basePrefix = !baseRaw || baseRaw === '/' ? '/' : `/${baseRaw.replace(/^\/+|\/+$/g, '')}/`;
  const expectedPrefix = `${basePrefix}assets/`;

  const checkAssetRef = (relPage, ref) => {
    if (!ref.includes('/assets/')) return;
    if (ref.startsWith('http://') || ref.startsWith('https://')) return;
    checkedPrerenderedRefs++;
    if (!ref.startsWith(expectedPrefix)) {
      missing.push(`unexpected asset prefix in dist/${relPage}: ${ref} (expected ${expectedPrefix})`);
      return;
    }
    const filename = ref.slice(expectedPrefix.length).split(/[?#]/)[0];
    let decoded = filename;
    try { decoded = decodeURIComponent(filename); } catch {}
    if (!builtSet.has(filename) && !builtSet.has(decoded)) {
      missing.push(`missing built asset referenced in dist/${relPage}: ${ref}`);
    }
  };

  for (const relPage of representativePages) {
    const fullPage = path.join(distRoot, relPage);
    if (!fs.existsSync(fullPage)) {
      missing.push(`representative page missing: dist/${relPage}`);
      continue;
    }
    const html = fs.readFileSync(fullPage, 'utf8');
    const leftoverSrc = html.match(/\/src\/[^"' >)]+/g);
    if (leftoverSrc) {
      for (const ref of new Set(leftoverSrc)) {
        missing.push(`unresolved /src/ ref in dist/${relPage}: ${ref}`);
      }
    }
    for (const m of html.matchAll(/(?:src|href|poster)=["']([^"']+)["']/gi)) {
      checkAssetRef(relPage, m[1]);
    }
    for (const m of html.matchAll(/url\(\s*(?:&quot;|&#x27;|&#39;|"|')?([^"'&)]*\/assets\/[^"'&)]*)(?:&quot;|&#x27;|&#39;|"|')?\s*\)/gi)) {
      checkAssetRef(relPage, m[1].trim());
    }
  }
}

if (missing.length) {
  console.error(`Production asset check failed (${missing.length}):\n- ${missing.join('\n- ')}`);
  process.exit(1);
}

const unusedNote = unusedImports.size
  ? `\n- Unused tree-shaken imports (not rendered, no runtime impact): **${unusedImports.size}**\n${[...unusedImports].map((u) => `  - \`${u}\``).join('\n')}`
  : '';

const report = `# Asset Verification Report

- Local media references checked: **${imported.size}** unique paths (**${activelyUsed.size}** actively used in rendered code).
- Missing or case-mismatched references: **0**.
- Unresolved \`/src/\` references in representative prerendered HTML: **0**.
- Representative prerendered local asset URLs verified against \`dist/assets\`: **${checkedPrerenderedRefs}**.
- Production public assets present: favicon, OG image, robots, sitemap and Google verification HTML.
- Built video assets: present.${unusedNote}
`;
fs.writeFileSync(path.join(root, 'reports/asset-verification.md'), report, 'utf8');
console.log(`Asset validation passed: ${imported.size} local media paths (${activelyUsed.size} active, ${unusedImports.size} unused tree-shaken), ${checkedPrerenderedRefs} prerendered asset refs verified.`);
