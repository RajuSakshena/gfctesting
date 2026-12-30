import modelData from './vehicleModels.json';
import locationData from './serviceLocations.json';

export type VehicleKind = 'bike' | 'scooty';
export interface VehicleModel { kind: VehicleKind; brand: string; model: string; slug: string; engine: string; segment: string; }
export interface ServiceLocation { slug: string; name: string; path: string; component: string; areas: string[]; }

export const slugify = (value: string) => value.toLowerCase().trim()
  .replace(/&/g, 'and').replace(/\+/g, ' plus ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const vehicleModels = (modelData as Omit<VehicleModel, 'slug'>[]).map((item) => ({ ...item, slug: slugify(item.model) }));
export const vehicleBrands = Array.from(new Set(vehicleModels.map((item) => item.brand)));
export const serviceLocations = locationData as ServiceLocation[];

export const modelPath = (item: VehicleModel) => `/${item.kind}-service/${slugify(item.brand)}/${slugify(item.model)}`;
export const modelLocationPath = (item: VehicleModel, locationSlug: string) => `${modelPath(item)}/${locationSlug}`;
const brandRouteAliases: Record<string, { brand: string; kind?: VehicleKind }> = {
  bmw: { brand: 'BMW Motorrad', kind: 'bike' },
  indian: { brand: 'Indian Motorcycle', kind: 'bike' },
  'bajaj-chetak': { brand: 'Bajaj', kind: 'scooty' },
};
export const brandPath = (brand: string, kind?: VehicleKind) => {
  const alias = brandRouteAliases[slugify(brand)];
  const resolvedBrand = alias?.brand ?? vehicleModels.find((item) => slugify(item.brand) === slugify(brand))?.brand ?? brand;
  const resolvedKind = kind ?? alias?.kind ?? vehicleModels.find((item) => item.brand === resolvedBrand)?.kind ?? 'bike';
  return `/${resolvedKind}-service/${slugify(resolvedBrand)}`;
};
export const findVehicleModel = (kind: VehicleKind, brandSlug: string, modelSlug: string) =>
  vehicleModels.find((item) => item.kind === kind && slugify(item.brand) === brandSlug && slugify(item.model) === modelSlug);
export const findBrandModels = (brandSlug: string, kind?: VehicleKind) =>
  vehicleModels.filter((item) => slugify(item.brand) === brandSlug && (!kind || item.kind === kind));
export const categoryPath = (kind: VehicleKind) => `/${kind}-service`;