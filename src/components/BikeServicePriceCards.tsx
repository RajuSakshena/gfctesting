import React from 'react';
import {
  Armchair,
  ArrowRight,
  BatteryCharging,
  Bike,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Disc,
  Droplets,
  Gauge,
  Lightbulb,
  Link2,
  MessageCircle,
  Settings,
  ShieldCheck,
  Sparkles,
  WashingMachine,
  Wind,
  Wrench,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { openWhatsAppBooking } from '../utils/whatsapp';

export interface BikeServicePackage {
  title: string;
  cc: string;
  price: string;
  priceValue: number;
  min: number;
  max: number;
  detail: string;
}

export const BIKE_SERVICE_PACKAGES: readonly BikeServicePackage[] = [
  { title: 'At-Home City Service', cc: '100 CC \u2013 125 CC', price: '\u20B9299', priceValue: 299, min: 100, max: 125, detail: 'For everyday commuter motorcycles and scooters' },
  { title: 'At-Home Standard Service', cc: '135 CC \u2013 200 CC', price: '\u20B9399', priceValue: 399, min: 135, max: 200, detail: 'For 135 CC, 160 CC, 200 CC and nearby-class two-wheelers' },
  { title: 'At-Home Premium Service', cc: '220 CC \u2013 300 CC', price: '\u20B9450', priceValue: 450, min: 220, max: 300, detail: 'For everyday and entry-level performance motorcycles' },
  { title: 'At-Home Royal Service', cc: '350 CC \u2013 450 CC', price: '\u20B9499', priceValue: 499, min: 350, max: 450, detail: 'For mid-capacity roadsters and touring motorcycles' },
  { title: 'At-Home Sports Service', cc: '500 CC \u2013 650 CC', price: '\u20B9599', priceValue: 599, min: 500, max: 650, detail: 'For higher-capacity street and sport motorcycles' },
  { title: 'At-Home Superbike Service', cc: '650 CC \u2013 900 CC', price: '\u20B9750', priceValue: 750, min: 650, max: 900, detail: 'For premium performance and touring motorcycles' },
  { title: 'At-Home Elite Superbike Service', cc: 'Above 900 CC', price: '\u20B9899', priceValue: 899, min: 901, max: Number.POSITIVE_INFINITY, detail: 'For large-capacity premium motorcycles' },
];

export const getBikeServicePackagesSummary = () =>
  BIKE_SERVICE_PACKAGES.map((pkg) => `${pkg.cc} ${pkg.price}`).join(', ');

export const parseEngineCc = (engine: string | null | undefined): number | null => {
  const raw = String(engine ?? '').trim();
  if (!raw) return null;
  if (/^electric$/i.test(raw)) return 0;
  const match = raw.match(/(\d+(?:\.\d+)?)\s*cc/i);
  if (!match) return null;
  const parsed = Number.parseFloat(match[1]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

const included = [
  'Complete vehicle condition and safety inspection',
  'Engine oil level check and leak inspection',
  'Air filter cleaning (replacement if required, extra)',
  'Spark plug cleaning and ignition check (where applicable)',
  'Battery health, charging and electrical check',
  'Headlight, tail-light, indicators and horn check',
  'Front and rear brake inspection and adjustment',
  'Clutch, throttle and control cable inspection',
  'Chain cleaning, adjustment and lubrication (where applicable)',
  'Tyre pressure, tread and visible damage check',
  'Basic exterior wash and body-panel cleaning',
  'Mudguard, wheel and accessible area cleaning',
  'Seat, mirrors and handlebar wipe-down',
  'General nut-and-bolt and fastener check',
  'Final start-up check and service feedback',
];

const inclusionIcons: LucideIcon[] = [
  ShieldCheck, Droplets, Wind, Settings, BatteryCharging, Lightbulb, Disc, Wrench,
  Link2, Gauge, Sparkles, WashingMachine, Armchair, ClipboardCheck, CheckCircle2,
];

interface OrbitLayout { radius: number; stage: number; }
interface MobileOrbitLayout { radiusX: number; radiusY: number; stageHeight: number; stageWidth: number; cardWidth: number; }
interface OrbitLayouts { desktop: OrbitLayout; medium: OrbitLayout; tablet: OrbitLayout; mobile: MobileOrbitLayout; }

const orbitLayoutFor = (count: number, cardWidth: number, cardHeight: number, gap: number): OrbitLayout => {
  if (count <= 1) return { radius: 0, stage: cardWidth + 24 };
  const chord = (Math.hypot(cardWidth, cardHeight) + gap) / (2 * Math.sin(Math.PI / count));
  const radius = Math.max(cardWidth + 90, Math.ceil(chord));
  return { radius, stage: Math.ceil((radius + cardWidth / 2 + 10) * 2) };
};

const mobileOrbitLayoutFor = (count: number, stageWidth: number, cardWidth: number, cardHeight: number, gap: number): MobileOrbitLayout => {
  const radiusX = Math.max(34, (stageWidth - cardWidth) / 2 - 8);
  const targetPerimeter = count * (Math.hypot(cardWidth, cardHeight) + gap);
  const ellipsePerimeter = (x: number, y: number) => Math.PI * (3 * (x + y) - Math.sqrt((3 * x + y) * (x + 3 * y)));
  let radiusY = Math.max(radiusX, 120);
  while (ellipsePerimeter(radiusX, radiusY) < targetPerimeter) radiusY += 8;
  return { radiusX, radiusY, stageHeight: Math.ceil(radiusY * 2 + cardHeight + 24), stageWidth, cardWidth };
};

const getOrbitLayouts = (count: number, viewportWidth = 390): OrbitLayouts => {
  const mobileStageWidth = Math.max(260, Math.min(430, viewportWidth - 32));
  const mobileCardWidth = Math.min(104, Math.max(82, viewportWidth * 0.265));
  return {
    desktop: orbitLayoutFor(count, 220, 100, 20),
    medium: orbitLayoutFor(count, 112, 90, 18),
    tablet: orbitLayoutFor(count, 86, 80, 12),
    mobile: mobileOrbitLayoutFor(count, mobileStageWidth, mobileCardWidth, 132, 14),
  };
};

// The path moves each node using offset-distance; offset-rotate stays at zero so card contents remain upright.
export const getIncludedServiceLabels = () => included;

export const getBikeServicePackageForCc = (engineCc: number | null | undefined): BikeServicePackage | null => {
  if (engineCc == null || Number.isNaN(engineCc) || engineCc <= 0) return null;
  if (engineCc < 100) return BIKE_SERVICE_PACKAGES[0];
  const exact = BIKE_SERVICE_PACKAGES.find((item) => engineCc >= item.min && engineCc <= item.max);
  if (exact) return exact;
  return [...BIKE_SERVICE_PACKAGES]
    .map((item) => ({
      item,
      distance: engineCc < item.min ? item.min - engineCc : engineCc - item.max,
    }))
    .sort((a, b) => a.distance - b.distance || a.item.min - b.item.min)[0]?.item ?? null;
};

interface Props {
  vehicleName?: string;
  compact?: boolean;
  title?: string;
  description?: string;
  engineCc?: number | null;
}

const IncludedServiceOrbit: React.FC<{ layout: OrbitLayouts }> = ({ layout }) => (
  <section className="gfc-included-orbit" aria-labelledby="gfc-included-title">
    <div className="gfc-included-orbit-intro">
      <p className="gfc-price-eyebrow">THE INSPECTION CHECKLIST</p>
      <p>Existing inspection and service items are shown below. Replacement parts and additional work remain separate where noted.</p>
    </div>
    <div
      className="gfc-included-orbit-stage"
      role="list"
      aria-label="What's included in the listed service checklist"
      style={{
        '--orbit-radius-desktop': `${layout.desktop.radius}px`,
        '--orbit-stage-desktop': `${layout.desktop.stage}px`,
        '--orbit-radius-medium': `${layout.medium.radius}px`,
        '--orbit-stage-medium': `${layout.medium.stage}px`,
        '--orbit-radius-tablet': `${layout.tablet.radius}px`,
        '--orbit-stage-tablet': `${layout.tablet.stage}px`,
        '--orbit-radius-x-mobile': `${layout.mobile.radiusX}px`,
        '--orbit-radius-y-mobile': `${layout.mobile.radiusY}px`,
        '--orbit-stage-height-mobile': `${layout.mobile.stageHeight}px`,
        '--orbit-stage-width-mobile': `${layout.mobile.stageWidth}px`,
        '--orbit-card-width-mobile': `${layout.mobile.cardWidth}px`,
      } as React.CSSProperties}
    >
      <span className="gfc-included-orbit-ring" aria-hidden="true" />
      <div className="gfc-included-center"><span>What's<br />Included</span></div>
      {included.map((label, index) => {
        const phase = (index / included.length) * 100;
        const Icon = inclusionIcons[index];
        return (
          <div
            className="gfc-included-orbit-node"
            key={label}
            role="listitem"
            style={{ '--orbit-start': `${phase}%`, offsetDistance: `${phase}%` } as React.CSSProperties}
          >
            <div className="gfc-included-orbit-node-card">
              <span className="gfc-included-orbit-icon"><Icon size={20} strokeWidth={1.8} aria-hidden="true" /></span>
              <span>{label}</span>
            </div>
          </div>
        );
      })}
    </div>
  </section>
);

const BikeServicePriceCards: React.FC<Props> = ({
  vehicleName = 'Your bike',
  compact = false,
  title = 'Transparent Doorstep Bike Service Pricing',
  description = 'Choose the published labour-charge tier by engine capacity. Oil, replacement parts and additional repair work are quoted separately after inspection.',
  engineCc = null,
}) => {
  const matchingPackage = getBikeServicePackageForCc(engineCc);
  const modelPackages = engineCc == null
    ? BIKE_SERVICE_PACKAGES
    : matchingPackage
      ? [matchingPackage]
      : [{
          title: `${engineCc === 0 ? vehicleName : `${engineCc} CC`} Model-Specific Estimate`,
          cc: engineCc === 0 ? 'ELECTRIC' : `${engineCc} CC`,
          price: 'Price on Enquiry',
          detail: 'This vehicle does not map to a published engine-capacity tier. Confirm the price for this exact model on WhatsApp.',
        }];
  const modelSpecific = engineCc != null;
  const [viewportWidth, setViewportWidth] = React.useState(390);
  React.useEffect(() => {
    const updateViewport = () => setViewportWidth(window.innerWidth);
    updateViewport();
    window.addEventListener('resize', updateViewport);
    return () => window.removeEventListener('resize', updateViewport);
  }, []);
  const orbitLayouts = getOrbitLayouts(included.length, viewportWidth);

  const renderGenericTier = (item: typeof modelPackages[number], index: number) => (
    <article key={item.cc} className={`gfc-tier-card ${index === 0 ? 'gfc-tier-card-featured' : ''}`}>
      {index === 0 && <span className="gfc-tier-badge">Popular starting tier</span>}
      <div className="gfc-tier-card-head">
        <div className="gfc-tier-card-kicker"><span className="gfc-tier-index">TIER 0{index + 1}</span><Bike size={25} strokeWidth={1.6} aria-hidden="true" /></div>
        <p className="text-[10px] font-bold tracking-[0.18em] uppercase opacity-75">{item.cc}</p>
        <h3 className="text-lg font-bold leading-tight mt-2">{item.title}</h3>
      </div>
      <div className="gfc-tier-card-body">
        <p className="gfc-tier-price">{item.price}<span>/ labour</span></p>
        <p className="gfc-tier-detail">{item.detail}</p>
        <details className="gfc-tier-details">
          <summary className="gfc-tier-expand">What's included <ChevronDown size={15} aria-hidden="true" /></summary>
          <ul className="gfc-tier-includes">{included.map((feature) => <li key={feature}><CheckCircle2 size={14} aria-hidden="true" />{feature}</li>)}</ul>
        </details>
        <button type="button" className="gfc-tier-book" onClick={() => openWhatsAppBooking({ serviceType: item.title, vehicle: `${vehicleName} \u00B7 ${item.cc}`, price: item.price, location: 'Noida / Gurugram / Delhi NCR' })}>
          <MessageCircle size={16} aria-hidden="true" />Book on WhatsApp <ArrowRight size={15} aria-hidden="true" />
        </button>
      </div>
    </article>
  );

  return (
    <section className={`gfc-price-section ${compact ? 'gfc-price-section-compact' : ''} ${modelSpecific ? 'gfc-price-section-model' : ''} py-14 sm:py-20`}>
      <div className="gfc-price-section-inner mx-auto px-4 sm:px-6 lg:px-8">
        {modelSpecific ? (
          <>
            <div className="gfc-model-price-summary-row">
              {modelPackages.map((item) => (
                <article className="gfc-model-price-summary" key={item.cc} aria-label={`${vehicleName} model labour price`}>
                  <p className="gfc-model-price-kicker">MODEL PRICE</p>
                  <p className="gfc-model-price-cc">{item.cc}</p>
                  <h2>{item.title}</h2>
                  <p className="gfc-model-price-amount">{item.price}{item.price !== 'Price on Enquiry' && <span> / labour</span>}</p>
                  <p className="gfc-model-price-detail">{item.detail}</p>
                  <p className="gfc-model-price-context">{description}</p>
                  <button type="button" className="gfc-model-price-book" onClick={() => openWhatsAppBooking({ serviceType: item.title, vehicle: `${vehicleName} \u00B7 ${item.cc}`, price: item.price === 'Price on Enquiry' ? 'Please share a vehicle-specific estimate' : item.price, location: 'Noida / Gurugram / Delhi NCR' })}>
                    <MessageCircle size={17} aria-hidden="true" />Book on WhatsApp <ArrowRight size={16} aria-hidden="true" />
                  </button>
                </article>
              ))}
            </div>
            <IncludedServiceOrbit layout={orbitLayouts} />
          </>
        ) : (
          <>
            <div className="max-w-3xl mx-auto text-center mb-9 sm:mb-12">
              <p className="text-xs font-bold uppercase tracking-[0.22em] gfc-price-eyebrow mb-3">Clear charges &middot; No surprises</p>
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold gfc-price-title">{title}</h2>
              <p className="mt-3 text-sm sm:text-base gfc-price-description leading-relaxed">{description}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 lg:gap-5 items-stretch">
              {modelPackages.map(renderGenericTier)}
            </div>
          </>
        )}
        <p className="text-center text-xs sm:text-sm gfc-price-footnote mt-6">{engineCc == null ? 'Published labour tiers apply to the listed engine-capacity ranges. Engine oil and parts are extra.' : matchingPackage ? `Showing the applicable published labour tier for ${engineCc} CC. If the model falls between listed ranges, the nearest CC band is used. Engine oil and replacement parts are extra.` : 'Electric vehicles require a vehicle-specific estimate. Engine oil and parts are extra.'}</p>
      </div>
    </section>
  );
};

export default BikeServicePriceCards;

