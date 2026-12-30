import { ArrowRight, MapPin, MessageCircle } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import SEOHelmet from '../components/SEOHelmet';
import { brandPath, findBrandModels, modelPath, type VehicleKind } from '../data/vehicleCatalog';
import { openWhatsAppBooking } from '../utils/whatsapp';

const BrandServiceLandingPage = () => {
  const { brand: brandSlug = '' } = useParams();
  const pathname = useLocation().pathname;
  const routeKind: VehicleKind | undefined = pathname.startsWith('/scooty-service/') ? 'scooty' : pathname.startsWith('/bike-service/') ? 'bike' : undefined;
  const models = findBrandModels(brandSlug, routeKind);
  const brand = models[0]?.brand || brandSlug.split('-').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ');
  const kind = routeKind ?? models[0]?.kind ?? 'bike';
  const vehicleLabel = kind === 'scooty' ? 'Scooty and scooter' : 'Bike and motorcycle';
  const canonical = `https://www.garagefixcare.in${brandPath(brand, kind)}`;
  const faq = [
    { q: `Which ${brand} models are listed?`, a: `This page lists ${models.length} ${kind === 'scooty' ? 'scooty and scooter' : 'bike and motorcycle'} models from the Garage Fix Care vehicle catalogue. Open a model page for relevant service guidance.` },
    { q: `Can I enquire about ${brand} service at my location?`, a: 'Share the exact model, issue and covered service location. The service team can confirm the appointment details and discuss an estimate before work begins.' },
  ];
  const description = `Browse ${brand} ${kind === 'scooty' ? 'scooty and scooter' : 'bike and motorcycle'} models for Garage Fix Care service enquiries. Find model details, inspection guidance and covered-location booking links.`;
  if (!models.length) return <main className="gfc-directory-hero pt-[56px]"><div className="max-w-4xl mx-auto px-4"><h1>Brand page not found</h1><Link to="/bike-service" className="gfc-text-link">Browse all models <ArrowRight size={16}/></Link></div></main>;

  return <>
    <SEOHelmet title={`${brand} ${kind === 'scooty' ? 'Scooty' : 'Bike'} Service | Garage Fix Care`} description={description} canonical={canonical} robots="index, follow"
      og={{ title: `${brand} ${kind === 'scooty' ? 'Scooty' : 'Bike'} Models | Garage Fix Care`, description, url: canonical, image: 'https://www.garagefixcare.in/og-banner.png', imageAlt: `${brand} model service directory`, type: 'website' }}
      twitter={{ title: `${brand} models | Garage Fix Care`, description, image: 'https://www.garagefixcare.in/og-banner.png', card: 'summary_large_image' }}
      structuredData={[
        { '@context': 'https://schema.org', '@type': 'CollectionPage', name: `${brand} ${vehicleLabel} service`, url: canonical, description, mainEntity: { '@type': 'ItemList', itemListElement: models.map((item, index) => ({ '@type': 'ListItem', position: index + 1, name: `${brand} ${item.model}`, url: `https://www.garagefixcare.in${modelPath(item)}` })) } },
        { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map((item) => ({ '@type': 'Question', name: item.q, acceptedAnswer: { '@type': 'Answer', text: item.a } })) },
        { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.garagefixcare.in/' }, { '@type': 'ListItem', position: 2, name: vehicleLabel, item: `https://www.garagefixcare.in/${kind}-service` }, { '@type': 'ListItem', position: 3, name: `${brand} service`, item: canonical }] },
      ]}
    />
    <main className="gfc-brand-page pt-[56px]">
      <section className="gfc-directory-hero"><div className="max-w-7xl mx-auto px-4"><p className="gfc-eyebrow"><MapPin size={14}/> Model directory · {brand}</p><h1>{brand} {vehicleLabel} service</h1><p>Explore the {models.length} {brand} models in this {kind === 'scooty' ? 'scooty' : 'bike'} directory. Each model page uses its listed engine or electric type and segment to explain useful inspection topics and service questions.</p><button className="gfc-primary-cta mt-6" onClick={() => openWhatsAppBooking({ serviceType: `${brand} ${kind} service enquiry`, vehicle: `Please ask for my exact ${brand} model` })}><MessageCircle size={16}/> Ask about service</button></div></section>
      <section className="py-14 sm:py-18"><div className="max-w-7xl mx-auto px-4"><div className="flex items-end justify-between gap-4 mb-7"><div><p className="gfc-eyebrow">Choose an exact model</p><h2>{brand} {kind === 'scooty' ? 'scooties and scooters' : 'bikes and motorcycles'}</h2><p>{models.length} catalogue models · model-specific service pages</p></div></div><div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">{models.map((item) => <Link to={modelPath(item)} key={`${item.kind}-${item.slug}`} className="gfc-model-directory-card"><span><b>{brand} {item.model}</b><small>{item.engine} · {item.segment}</small></span><ArrowRight size={16}/></Link>)}</div></div></section>
      <section className="gfc-city-faq py-14"><div className="max-w-4xl mx-auto px-4"><p className="gfc-eyebrow">Brand service questions</p><h2>{brand} service FAQs</h2>{faq.map((item) => <details className="gfc-faq-item mt-3" key={item.q}><summary>{item.q}</summary><p>{item.a}</p></details>)}</div></section>
      <section className="gfc-model-bottom-cta"><div className="max-w-7xl mx-auto px-4"><div><p className="gfc-eyebrow">{brand} model support</p><h2>Find your model before booking</h2><p>Share your exact model and service location to request an inspection or repair estimate.</p></div><Link className="gfc-primary-cta" to={kind === 'scooty' ? '/scooty-service' : '/bike-service'}>Browse all {kind === 'scooty' ? 'scooty' : 'bike'} models</Link></div></section>
    </main>
  </>;
};

export default BrandServiceLandingPage;