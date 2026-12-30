import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const json = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const site = json('src/data/siteRoutes.json');
const models = json('src/data/vehicleModels.json');
const locations = json('src/data/serviceLocations.json');
const sitemap = fs.readFileSync(path.join(root, 'public/sitemap.xml'), 'utf8');
const app = fs.readFileSync(path.join(root, 'src/App.tsx'), 'utf8');
const routes = [...sitemap.matchAll(/<loc>\s*https:\/\/www\.garagefixcare\.in(\/[^<]*)?\s*<\/loc>/gi)].map((m) => m[1] || '/');
const unique = new Set(routes);
const routePatterns = [...app.matchAll(/<Route\s+path=["']([^"']+)["']/g)].map((m) => {
  const escaped = m[1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/:[^/]+/g, '[^/]+');
  return new RegExp(`^${escaped}/?$`);
});
const errors = [];
if (routes.length !== 7709) errors.push(`Expected 7709 sitemap routes, found ${routes.length}`);
if (unique.size !== routes.length) errors.push(`Duplicate sitemap entries: ${routes.length - unique.size}`);
for (const protectedPath of site.protectedPaths) {
  if (!routes.includes(protectedPath)) errors.push(`Protected path missing: ${protectedPath}`);
  if (!routePatterns.some((pattern) => pattern.test(protectedPath))) errors.push(`Protected path has no App route: ${protectedPath}`);
}
for (const route of routes) if (!routePatterns.some((pattern) => pattern.test(route))) errors.push(`No registered route matches ${route}`);
if (site.protectedPaths.length !== 31) errors.push(`Expected 31 protected paths, found ${site.protectedPaths.length}`);
if (models.length !== 181) errors.push(`Expected 181 vehicle models, found ${models.length}`);
if (locations.length !== 41) errors.push(`Expected 41 covered bike locations, found ${locations.length}`);
const byKind = Object.groupBy(models, (item) => item.kind);
if (byKind.bike?.length !== 120 || byKind.scooty?.length !== 61) errors.push(`Unexpected vehicle category split: ${JSON.stringify({ bike: byKind.bike?.length, scooty: byKind.scooty?.length })}`);
const inventory = fs.readFileSync(path.join(root, 'reports/route-inventory.csv'), 'utf8');
if ((inventory.match(/\r?\n/g) || []).length !== 7710) errors.push(`Route inventory CSV should have 7709 rows plus header.`);
if (errors.length) { console.error(`Route validation failed (${errors.length}):\n- ${errors.join('\n- ')}`); process.exit(1); }
const report = `# Route Verification Report\n\n- Branch-local implementation route count: **${routes.length}** unique sitemap URLs.\n- Protected live paths: **${site.protectedPaths.length}/31 preserved exactly**.\n- Model pages: **${models.length}** (${byKind.bike.length} bikes, ${byKind.scooty.length} scooties).\n- Model/location pages: **${models.length * locations.length}** (${byKind.bike.length * locations.length} bike, ${byKind.scooty.length * locations.length} scooty).\n- Covered bike service locations: **${locations.length}**.\n- Every sitemap URL matches a registered React route.\n\n## Protected paths\n\n${site.protectedPaths.map((p) => `- \`${p}\` — preserved`).join('\n')}\n`;
fs.writeFileSync(path.join(root, 'reports/route-verification.md'), report, 'utf8');
console.log(`Route validation passed: ${routes.length} routes, 31 protected paths, all route patterns matched.`);