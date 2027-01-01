import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';

function normalizeBase(value) {
  const trimmed = (value ?? '/').trim();
  if (!trimmed || trimmed === '/') return '/';
  const withLeading = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}

function safeDecode(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function encodeAssetPath(urlPath) {
  return encodeURI(urlPath);
}

const projectRoot = process.cwd();
const base = normalizeBase(process.env.VITE_BASE_PATH);
const distDir = path.join(projectRoot, 'dist');
const sitemapPath = path.join(projectRoot, 'public', 'sitemap.xml');
const templatePath = path.join(distDir, 'index.html');
const manifestPath = path.join(distDir, '.vite', 'manifest.json');

if (!fs.existsSync(templatePath)) {
  throw new Error('dist/index.html not found.');
}

if (!fs.existsSync(sitemapPath)) {
  throw new Error('public/sitemap.xml not found.');
}

if (!fs.existsSync(manifestPath)) {
  throw new Error('Vite manifest missing. Check build.manifest in vite.config.ts.');
}

const sitemap = fs.readFileSync(sitemapPath, 'utf8');

const routes = [
  ...sitemap.matchAll(
    /<loc>\s*https:\/\/www\.garagefixcare\.in(\/[^<]*)?\s*<\/loc>/gi
  ),
].map((match) => match[1] || '/');

if (!routes.includes('/')) routes.unshift('/');

const uniqueRoutes = [...new Set(routes)];

const manifest = JSON.parse(
  fs.readFileSync(manifestPath, 'utf8')
);

const sourceToAsset = new Map();

for (const [key, value] of Object.entries(manifest)) {
  if (value.file) {
    const cleanKey = key.replace(/^\/+/, '');
    const outputFile = value.file.replace(/^\/+/, '');
    sourceToAsset.set(cleanKey, `${base}${outputFile}`);
  }
}

function stripBasePrefix(urlPath) {
  if (base !== '/' && urlPath.startsWith(base)) {
    return urlPath.slice(base.length);
  }
  return urlPath.replace(/^\/+/, '');
}

const unresolvedRefs = new Map();

function resolveSrcAsset(rawUrl) {
  const [pathPart, queryPart] = rawUrl.split(/(?=[?#])/);
  const withoutBase = stripBasePrefix(pathPart);
  const decoded = safeDecode(withoutBase);
  const mapped = sourceToAsset.get(decoded) || sourceToAsset.get(withoutBase);
  if (!mapped) return null;
  return `${encodeAssetPath(mapped)}${queryPart || ''}`;
}

function fixImagePaths(html, route) {
  // 1. Rewrite src="...", poster="...", href="..." attributes pointing at /src/
  let rewritten = html.replace(
    /(\b(?:src|poster|href)=["'])([^"']*)(["'])/gi,
    (match, prefix, attrValue, suffix) => {
      if (!attrValue.includes('/src/')) return match;
      const resolved = resolveSrcAsset(attrValue);
      if (!resolved) {
        if (!unresolvedRefs.has(attrValue)) {
          unresolvedRefs.set(attrValue, route);
        }
        return match;
      }
      return `${prefix}${resolved}${suffix}`;
    }
  );

  // 2. Rewrite CSS url(...) references (e.g. inline style="background-image:url(/src/images/Mechanic22.jpg)")
  rewritten = rewritten.replace(
    /(url\(\s*(?:&quot;|&#x27;|&#39;|"|')?)([^"'&)]*\/src\/[^"'&)]*)((?:&quot;|&#x27;|&#39;|"|')?\s*\))/gi,
    (match, prefix, rawUrl, suffix) => {
      const resolved = resolveSrcAsset(rawUrl.trim());
      if (!resolved) {
        if (!unresolvedRefs.has(rawUrl.trim())) {
          unresolvedRefs.set(rawUrl.trim(), route);
        }
        return match;
      }
      return `${prefix}${resolved}${suffix}`;
    }
  );

  // Guard against any other /src/ asset URL remaining in prerendered HTML (e.g. srcset or data attributes)
  const leftoverMatches = rewritten.match(/\/src\/[^"' >)]+/g);
  if (leftoverMatches) {
    for (const ref of leftoverMatches) {
      if (!unresolvedRefs.has(ref)) {
        unresolvedRefs.set(ref, route);
      }
    }
  }

  return rewritten;
}

const vite = await createServer({
  configFile: path.join(projectRoot, 'vite.config.ts'),
  base,
  server: { middlewareMode: true },
  appType: 'custom',
});

try {
  const originalError = console.error;
  const originalWarn = console.warn;
  const suppressLayoutEffectWarning = (original) => (...args) => {
    if (String(args[0] ?? '').includes('useLayoutEffect does nothing on the server')) return;
    original(...args);
  };
  console.error = suppressLayoutEffectWarning(originalError);
  console.warn = suppressLayoutEffectWarning(originalWarn);
  const serverEntry = await vite.ssrLoadModule('/src/entry-server.tsx');

  if (typeof serverEntry.render !== 'function') {
    throw new Error('render(url, base) is missing from entry-server.tsx');
  }

  const template = fs.readFileSync(templatePath, 'utf8');

  let completed = 0;

  for (const route of uniqueRoutes) {
    if (completed === 0 || (completed + 1) % 250 === 0) {
      console.log(`Prerendering ${completed + 1}/${uniqueRoutes.length}: ${route}`);
    }

    const result = serverEntry.render(route, base);

    if (!result || typeof result.html !== 'string') {
      throw new Error(`Rendering failed for ${route}`);
    }

    const helmet = result.helmet;

    if (!helmet) {
      throw new Error(`Helmet metadata missing for ${route}`);
    }

    const headMarkup = [
      helmet.title?.toString() || '',
      helmet.meta?.toString() || '',
      helmet.link?.toString() || '',
      helmet.script?.toString() || '',
      helmet.noscript?.toString() || '',
      helmet.style?.toString() || '',
    ].filter(Boolean).join('\n');

    if (!headMarkup.trim()) {
      throw new Error(`SEO head is empty for ${route}`);
    }

    const renderedApp = fixImagePaths(result.html, route);
    let html = template
      .replace(/<title\b[^>]*>[\s\S]*?<\/title>/i, '')
      .replace(
        /<meta\b(?=[^>]*\bname=["']description["'])[^>]*>/gi,
        ''
      );

    html = html.replace(
      '<div id="root"></div>',
      `<div id="root">${renderedApp}</div>`
    );

    html = html.replace(
      '</head>',
      `${headMarkup}\n</head>`
    );

    const outputPath = route === '/'
      ? templatePath
      : path.join(
          distDir,
          route.replace(/^\/+/, ''),
          'index.html'
        );

    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(outputPath, html, 'utf8');

    completed++;
  }

  if (unresolvedRefs.size > 0) {
    const details = [...unresolvedRefs.entries()]
      .map(([ref, route]) => `- ${ref} (first seen on ${route})`)
      .join('\n');
    throw new Error(
      `Prerender aborted: ${unresolvedRefs.size} unresolved /src/ asset reference(s) remain:\n${details}`
    );
  }

  // Ensure GitHub Pages serves static files directly without Jekyll processing.
  fs.writeFileSync(path.join(distDir, '.nojekyll'), '', 'utf8');

  // Emit 404.html:
  // - For subpath builds (e.g. GitHub Pages), emit the clean SPA shell so
  //   client-side navigation/unknown URLs boot the React app cleanly.
  // - For root builds (e.g. Vercel), prerender the branded NotFoundPage
  //   (noindex, follow) so unknown URLs return a genuine HTTP 404 instead of
  //   falling back to the homepage.
  if (base !== '/') {
    fs.writeFileSync(path.join(distDir, '404.html'), template, 'utf8');
  } else {
    const notFoundResult = serverEntry.render('/__not-found__', base);
    if (!notFoundResult || typeof notFoundResult.html !== 'string' || !notFoundResult.helmet) {
      throw new Error('Failed to prerender 404.html');
    }
    const notFoundHead = [
      notFoundResult.helmet.title?.toString() || '',
      notFoundResult.helmet.meta?.toString() || '',
      notFoundResult.helmet.link?.toString() || '',
      notFoundResult.helmet.script?.toString() || '',
      notFoundResult.helmet.noscript?.toString() || '',
      notFoundResult.helmet.style?.toString() || '',
    ].filter(Boolean).join('\n')
      .replace(/<link\b[^>]*\brel=["']canonical["'][^>]*>/gi, '')
      .replace(/<meta\b[^>]*\bproperty=["']og:url["'][^>]*>/gi, '');
    const notFoundApp = fixImagePaths(notFoundResult.html, '/__not-found__');
    const notFoundHtml = template
      .replace(/<title\b[^>]*>[\s\S]*?<\/title>/i, '')
      .replace(/<meta\b(?=[^>]*\bname=["']description["'])[^>]*>/gi, '')
      .replace('<div id="root"></div>', `<div id="root">${notFoundApp}</div>`)
      .replace('</head>', `${notFoundHead}\n</head>`);
    fs.writeFileSync(path.join(distDir, '404.html'), notFoundHtml, 'utf8');
  }

  console.log(`Successfully prerendered ${completed} routes + 404.html (base: ${base}, unresolved /src/ refs: 0).`);
} finally {
  await vite.close();
}
