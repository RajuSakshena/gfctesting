import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (file) => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
const models = readJson('src/data/vehicleModels.json');
const locations = readJson('src/data/serviceLocations.json');
const site = readJson('src/data/siteRoutes.json');
const blogSource = fs.readFileSync(path.join(root, 'src/data/blogPosts.ts'), 'utf8');
const blogSlugs = [...blogSource.matchAll(/slug:\s*'([^']+)'/g)].map((match) => match[1]);
const slugify = (value) => value.toLowerCase().trim().replace(/&/g, 'and').replace(/\+/g, ' plus ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const rows = [];
const seen = new Set();
function add(family, route, detail = {}) {
  if (!route.startsWith('/')) throw new Error(`Route must be root-relative: ${route}`);
  if (seen.has(route)) throw new Error(`Duplicate planned route: ${route}`);
  seen.add(route);
  rows.push({ family, path: route, vehicle: detail.vehicle ?? '', brand: detail.brand ?? '', model: detail.model ?? '', location: detail.location ?? '', component: detail.component ?? '', protected: Boolean(detail.protected) });
}
for (const item of site.staticRoutes) add('existing-static', item.path, { component: item.component, protected: item.protected });
for (const slug of blogSlugs) add('blog-detail', `/blog/${slug}`, { model: slug, component: 'BlogPost' });
const brandPairs = new Set();
for (const model of models) brandPairs.add(`${model.kind}|${model.brand}`);
for (const pair of brandPairs) {
  const [kind, brand] = pair.split('|');
  add('vehicle-brand', `/${kind}-service/${slugify(brand)}`, { vehicle: kind, brand, component: 'BrandServiceLandingPage' });
}
for (const model of models) {
  const brandSlug = slugify(model.brand);
  const modelSlug = slugify(model.model);
  const base = `/${model.kind}-service/${brandSlug}/${modelSlug}`;
  add('vehicle-model', base, { vehicle: model.kind, brand: model.brand, model: model.model, component: 'ModelServiceLandingPage' });
  for (const location of locations) {
    add('vehicle-location', `${base}/${location.slug}`, { vehicle: model.kind, brand: model.brand, model: model.model, location: location.name, component: 'ModelLocationLandingPage' });
  }
}
const protectedPaths = new Set(site.protectedPaths);
for (const route of protectedPaths) if (!seen.has(route)) throw new Error(`Protected route missing from inventory: ${route}`);
const counts = Object.fromEntries([...new Set(rows.map((row) => row.family))].map((family) => [family, rows.filter((row) => row.family === family).length]));
const expected = site.staticRoutes.length + blogSlugs.length + brandPairs.size + models.length + models.length * locations.length;
if (rows.length !== expected) throw new Error(`Inventory count mismatch: ${rows.length} vs ${expected}`);
const loc = (route) => `${site.siteOrigin}${route}`;
const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.map((row) => `  <url><loc>${loc(row.path)}</loc></url>`).join('\n')}\n</urlset>\n`;
fs.writeFileSync(path.join(root, 'public/sitemap.xml'), xml, 'utf8');
function csvCell(value) { return `"${String(value ?? '').replaceAll('"', '""')}"`; }
const reports = path.join(root, 'reports');
fs.mkdirSync(reports, { recursive: true });
const header = ['family', 'path', 'vehicle', 'brand', 'model', 'location', 'component', 'protected'];
const csv = [header, ...rows.map((row) => header.map((key) => row[key]))].map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
fs.writeFileSync(path.join(reports, 'route-inventory.csv'), csv, 'utf8');
console.log(`Generated ${rows.length} unique routes: ${JSON.stringify(counts)}; ${models.length} models × ${locations.length} locations.`);