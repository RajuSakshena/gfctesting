import { ArrowRight, CheckCircle2, MapPin, MessageCircle, Wrench } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import SEOHelmet from '../components/SEOHelmet';
import { getBikeServicePackageForCc, parseEngineCc } from '../components/BikeServicePriceCards';
import { brandPath, findVehicleModel, modelLocationPath, modelPath, serviceLocations, type VehicleKind } from '../data/vehicleCatalog';
import { openWhatsAppBooking } from '../utils/whatsapp';

const segmentChecks: Record<string, string[]> = {
  Commuter: ['Engine oil and filter condition, ignition, idle and starting symptoms', 'Clutch feel, chain slack and sprocket wear where fitted', 'Brake response, tyre pressure and tread condition'],
  Street: ['Throttle response, clutch operation and drivetrain condition', 'Brake pads, discs and lever feel', 'Tyres, suspension, battery and visible electrical symptoms'],
  Sport: ['Brake pad and disc condition, tyre wear and controls', 'Chain and sprocket condition, clutch feel and leaks', 'Cooling and electrical symptoms where fitted'],
  Adventure: ['Tyre and wheel condition, suspension and steering feel', 'Chain or final-drive condition and brake response', 'Cooling, battery and controls for the reported use'],
  Touring: ['Engine oil, visible leaks and cooling symptoms', 'Tyre, wheel, brake and drivetrain condition', 'Battery, charging and accessory electrical symptoms'],
  Cruiser: ['Clutch and drive-system condition', 'Brake response, tyre and wheel condition', 'Suspension, steering and electrical symptoms'],
  Classic: ['Engine oil, filter and ignition condition', 'Clutch, chain and sprocket condition where fitted', 'Brake response, tyres, battery and lighting'],
  Roadster: ['Engine and oil symptoms, clutch and drive system', 'Brake, tyre and suspension condition', 'Battery, charging and visible electrical symptoms'],
  Scrambler: ['Tyre and wheel condition for the reported use', 'Suspension, steering, brakes and drivetrain', 'Engine, cooling and electrical symptoms where fitted'],
  Enduro: ['Tyres, wheels, steering and suspension condition', 'Brake response and chain or drive-system condition', 'Engine, cooling and electrical symptoms where fitted'],
  Naked: ['Engine, clutch and drive-system symptoms', 'Brake, tyre, suspension and control condition', 'Battery, charging and visible electrical symptoms'],
};

function inspectionTopics(kind: VehicleKind, engine: string, segment: string): string[] {
  if (engine === 'Electric') return [
    'Battery and charging symptoms, connector condition and dashboard warnings',
    'Brake response, tyre condition, controls and lighting',
    'Drive motor or controller symptoms for inspection and estimate discussion',
  ];
  if (kind === 'scooty') return [
    'Engine oil, starting, idle and visible leak symptoms',
    'CVT or drive-belt area, rollers and clutch engagement symptoms where applicable',
    'Brakes, tyres, suspension, battery and lights',
  ];
  return segmentChecks[segment] ?? segmentChecks.Street;
}

const ModelLocationLandingPage = () => {
  const { brand = '', model = '', location: locationSlug = '' } = useParams();
  const pathname = useLocation().pathname;
  const kind: VehicleKind = pathname.startsWith('/scooty-service/') ? 'scooty' : 'bike';
  const vehicle = findVehicleModel(kind, brand, model);
  const location = serviceLocations.find((item) => item.slug === locationSlug);

  if (!vehicle || !location) {
    return <main className="gfc-directory-hero pt-[56px]"><div className="max-w-4xl mx-auto px-4"><h1>Service page not found</h1><p>Choose a listed bike or scooty model and one of our covered service locations.</p><Link to="/bike-service" className="gfc-text-link">Browse vehicle models <ArrowRight size={16}/></Link></div></main>;
  }

  const vehicleName = `${vehicle.brand} ${vehicle.model}`;
  const categoryName = kind === 'scooty' ? 'scooty' : 'bike';
  const canonical = `https://www.garagefixcare.in${modelLocationPath(vehicle, location.slug)}`;
  const topics = inspectionTopics(kind, vehicle.engine, vehicle.segment);
  const linkedModel = modelPath(vehicle);
  const linkedBrand = brandPath(vehicle.brand, vehicle.kind);
  const engineCc = parseEngineCc(vehicle.engine);
  const labourPackage = getBikeServicePackageForCc(engineCc);
  const labourPrice = labourPackage?.price ?? 'Price on Enquiry';
  const faq = [
    { q: `Can I enquire about ${vehicleName} service in ${location.name}?`, a: `Yes. ${location.name} is one of Garage Fix Care's covered two-wheeler service locations. Share your exact address, ${vehicleName} details and the issue so the team can confirm a suitable appointment and next steps.` },
    { q: `What information should I share for a ${vehicleName} check?`, a: `Share the model year or variant if known, the ${vehicle.engine} engine type, the symptom and when it occurs. For ${vehicle.segment.toLowerCase()} use, mention any recent change in sound, starting, braking or handling.` },
    { q: `What can be inspected on this ${categoryName}?`, a: `Relevant inspection topics include ${topics[0].toLowerCase()}, ${topics[1].toLowerCase()}, and ${topics[2].toLowerCase()}. The exact scope depends on the model variant and the concern you report.` },
    { q: `Can I get a price before work begins?`, a: labourPackage ? `The published labour tier for ${vehicleName} (${vehicle.engine}) is ${labourPackage.price} (${labourPackage.cc}). Engine oil, replacement parts and any additional work are quoted separately for approval before repair begins.` : `Electric models such as ${vehicleName} are Price on Enquiry. Share the issue and location for an estimate before repair work begins.` },
  ];
  const description = `Request ${vehicleName} ${categoryName} service in ${location.name}. Share the ${vehicle.engine} ${vehicle.segment.toLowerCase()} model, symptoms and address for an inspection and estimate.`;
  const fullLocationTitle = `${vehicleName} ${categoryName} service in ${location.name} | Garage Fix Care`;
  const compactLocationTitle = `${vehicleName} service in ${location.name} | Garage Fix Care`;
  const locationTitle = fullLocationTitle.length <= 75
    ? fullLocationTitle
    : compactLocationTitle.length <= 75
      ? compactLocationTitle
      : `${vehicleName} service in ${location.name}`;

  return <>
    <SEOHelmet
      title={locationTitle}
      description={description}
      canonical={canonical}
      robots="index, follow"
      og={{ title: `${vehicleName} Service in ${location.name} | Garage Fix Care`, description, url: canonical, image: 'https://www.garagefixcare.in/og-banner.png', imageAlt: `Garage Fix Care ${vehicleName} service in ${location.name}`, type: 'website' }}
      twitter={{ title: `${vehicleName} Service in ${location.name} | Garage Fix Care`, description, image: 'https://www.garagefixcare.in/og-banner.png', card: 'summary_large_image' }}
      structuredData={[
        { '@context': 'https://schema.org', '@type': 'Service', name: `${vehicleName} ${categoryName} service in ${location.name}`, serviceType: [`${vehicleName} inspection`, `${vehicleName} maintenance`, `${vehicleName} repair enquiry`], provider: { '@type': 'LocalBusiness', name: 'Garage Fix Care', url: 'https://www.garagefixcare.in' }, areaServed: { '@type': 'Place', name: location.name }, description, url: canonical, ...(labourPackage ? { offers: { '@type': 'Offer', name: `${labourPackage.title} (${labourPackage.cc})`, priceCurrency: 'INR', price: String(labourPackage.priceValue) } } : {}) },
        { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map((item) => ({ '@type': 'Question', name: item.q, acceptedAnswer: { '@type': 'Answer', text: item.a } })) },
        { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.garagefixcare.in/' },
          { '@type': 'ListItem', position: 2, name: kind === 'scooty' ? 'Scooty service' : 'Bike service', item: `https://www.garagefixcare.in/${kind}-service` },
          { '@type': 'ListItem', position: 3, name: vehicle.brand, item: `https://www.garagefixcare.in${linkedBrand}` },
          { '@type': 'ListItem', position: 4, name: vehicleName, item: `https://www.garagefixcare.in${linkedModel}` },
          { '@type': 'ListItem', position: 5, name: location.name, item: canonical },
        ] },
      ]}
    />
    <main className="gfc-model-location-page pt-[56px]">
      <section className="gfc-model-hero"><div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-[1.05fr_.95fr] gap-8 lg:gap-12 items-center">
        <div className="gfc-model-hero-copy"><p className="gfc-eyebrow"><MapPin size={14}/> Covered service location · {location.name}</p>
          <h1>{vehicleName} service in <span>{location.name}</span></h1>
          <p className="gfc-model-lead">Request a {vehicleName} inspection or service in {location.name}. This {vehicle.segment.toLowerCase()} {categoryName} is listed at {vehicle.engine}; share the variant and symptoms so the service team can understand the job before confirming an estimate.</p>
          <div className="gfc-model-proof-grid">{[
            `${vehicle.engine} · ${labourPrice}`, `${vehicle.segment} inspection focus`, `Bike and scooty coverage in ${location.name}`, 'Estimate discussion before repair approval',
          ].map((item) => <span key={item}><CheckCircle2 size={15}/>{item}</span>)}</div>
          <div className="flex flex-wrap gap-3 mt-7"><button className="gfc-primary-cta" onClick={() => openWhatsAppBooking({ serviceType: `${vehicleName} ${categoryName} service enquiry`, vehicle: `${vehicleName} (${vehicle.engine}, ${vehicle.segment})`, price: labourPrice, location: location.name })}><MessageCircle size={17}/> Ask about this service</button><Link to={linkedModel} className="gfc-secondary-cta">Model service guide <ArrowRight size={16}/></Link></div>
        </div>
        <div className="gfc-model-hero-card"><div className="gfc-model-hero-card-icon"><Wrench size={28}/></div><p className="gfc-eyebrow">Service request details</p><h2>Help us understand the job</h2><ul>{['Exact model year or variant, if known', 'What you noticed and when it happens', 'Your address or area in ' + location.name, 'Any recent repair or service information'].map((item) => <li key={item}><CheckCircle2 size={16}/>{item}</li>)}</ul><p>Share details first. The team can discuss inspection, availability and an estimate before repair work is approved.</p></div>
      </div></section>
      <section className="gfc-price-section gfc-price-section-compact gfc-price-section-model py-12 sm:py-16"><div className="gfc-price-section-inner mx-auto px-4 sm:px-6 lg:px-8"><div className="gfc-model-price-summary-row"><article className="gfc-model-price-summary" aria-label={`${vehicleName} labour price in ${location.name}`}><p className="gfc-model-price-kicker">MODEL LABOUR PRICE · {location.name.toUpperCase()}</p><p className="gfc-model-price-cc">{labourPackage ? labourPackage.cc : 'ELECTRIC'}</p><h2>{labourPackage ? labourPackage.title : `${vehicleName} Estimate`}</h2><p className="gfc-model-price-amount">{labourPrice}{labourPackage && <span> / labour</span>}</p><p className="gfc-model-price-detail">{labourPackage ? labourPackage.detail : 'Electric vehicle service pricing is confirmed on enquiry.'}</p><p className="gfc-model-price-context">Published labour tier for {vehicleName} ({vehicle.engine}) in {location.name}. Engine oil, replacement parts and additional work are extra.</p><button type="button" className="gfc-model-price-book" onClick={() => openWhatsAppBooking({ serviceType: `${vehicleName} service in ${location.name}`, vehicle: `${vehicleName} (${vehicle.engine})`, price: labourPrice, location: location.name })}><MessageCircle size={17} aria-hidden="true" />Book on WhatsApp <ArrowRight size={16} aria-hidden="true" /></button></article></div><p className="text-center text-xs sm:text-sm gfc-price-footnote mt-4"><Link to="/pricing" className="underline font-semibold">View all 7 CC-wise labour tiers and service inclusions</Link></p></div></section>
      <section className="gfc-model-checks py-14 sm:py-18"><div className="max-w-7xl mx-auto px-4"><p className="gfc-eyebrow">Model-aware service guidance</p><h2>Inspection topics for a {vehicleName}</h2><p className="gfc-section-lead">These are useful starting points for a {vehicle.segment.toLowerCase()} {categoryName}. The mechanic should confirm the relevant checks for the exact variant and reported issue.</p><div className="grid md:grid-cols-3 gap-4 mt-7">{topics.map((topic, index) => <article className="gfc-model-check-card" key={topic}><span>CHECK {String(index + 1).padStart(2, '0')}</span><h3>{index === 0 ? 'Engine and starting' : index === 1 ? 'Drive system and controls' : 'Safety and electrical'}</h3><p>{topic}</p></article>)}</div></div></section>
      <section className="gfc-location-context py-14"><div className="max-w-7xl mx-auto px-4 grid lg:grid-cols-[.8fr_1.2fr] gap-8 items-start"><div><p className="gfc-eyebrow">Local service details</p><h2>Book in {location.name}</h2><p>Garage Fix Care confirms bike and scooty service enquiries across its covered locations, including {location.name}. Share your exact address and the model issue so the team can coordinate the right next step.</p><Link to={location.path} className="gfc-text-link">View the {location.name} service page <ArrowRight size={16}/></Link></div><div className="gfc-location-chip-panel"><h3>Local areas mentioned on the service page</h3><p>Use these names to help describe your location. Confirm the exact address and slot with the service team.</p><div className="flex flex-wrap gap-2">{location.areas.map((area) => <span className="gfc-area-chip" key={area}>{area}</span>)}</div></div></div></section>
      <section className="gfc-model-process py-14"><div className="max-w-7xl mx-auto px-4"><p className="gfc-eyebrow">A clear service process</p><h2>From model details to an approved estimate</h2><div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-7">{[['01','Describe the issue','Share the model, variant and symptoms.'],['02','Confirm the location','Give the address in ' + location.name + ' and your preferred time.'],['03','Discuss the estimate','Ask about inspection scope, parts and labour.'],['04','Approve next steps','Repair work proceeds after the scope and estimate are agreed.']].map(([number, title, copy]) => <article className="gfc-model-step-card" key={number}><b>{number}</b><h3>{title}</h3><p>{copy}</p></article>)}</div></div></section>
      <section className="gfc-model-related py-14"><div className="max-w-7xl mx-auto px-4"><p className="gfc-eyebrow">Continue browsing</p><h2>More {vehicleName} service information</h2><div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-6"><Link to={linkedModel} className="gfc-model-directory-card"><span><b>{vehicleName} model guide</b><small>Model-specific service details and FAQs</small></span><ArrowRight size={16}/></Link><Link to={linkedBrand} className="gfc-model-directory-card"><span><b>{vehicle.brand} models</b><small>Browse other {vehicle.brand} {kind === 'scooty' ? 'scooties' : 'bikes'}</small></span><ArrowRight size={16}/></Link><Link to="/pricing" className="gfc-model-directory-card"><span><b>Service pricing</b><small>Review published labour pricing and request an estimate</small></span><ArrowRight size={16}/></Link></div></div></section>
      <section className="gfc-city-faq py-16"><div className="max-w-4xl mx-auto px-4"><p className="gfc-eyebrow">Questions about this model and location</p><h2>{vehicleName} service in {location.name}: FAQs</h2><div className="mt-7 space-y-3">{faq.map((item, index) => <details className="gfc-faq-item" key={item.q} open={index === 0}><summary>{item.q}</summary><p>{item.a}</p></details>)}</div></div></section>
      <section className="gfc-model-bottom-cta"><div className="max-w-7xl mx-auto px-4"><div><p className="gfc-eyebrow">Garage Fix Care · {location.name}</p><h2>Ask about {vehicleName} service</h2><p>Send the model, engine type, issue and location to request next steps and an estimate.</p></div><button className="gfc-primary-cta" onClick={() => openWhatsAppBooking({ serviceType: `${vehicleName} service`, vehicle: `${vehicleName} (${vehicle.engine})`, location: location.name })}><MessageCircle size={17}/> WhatsApp enquiry</button></div></section>
    </main>
  </>;
};

export default ModelLocationLandingPage;