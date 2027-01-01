import { ArrowRight, CarFront, CheckCircle2, MapPin, MessageCircle, Wrench } from 'lucide-react';
import { Link } from 'react-router-dom';
import SEOHelmet from '../components/SEOHelmet';
import { openWhatsAppBooking } from '../utils/whatsapp';

const title = 'Car Service in Faridabad | Garage Fix Care';
const description = 'Enquire about car servicing in Faridabad with Garage Fix Care. Share your car model, service need and address to discuss inspection, availability and an estimate.';
const canonical = 'https://www.garagefixcare.in/best-car-service-faridabad';

const BestCarServiceFaridabad = () => <>
  <SEOHelmet title={title} description={description} canonical={canonical} robots="index, follow"
    og={{ title, description, url: canonical, image: 'https://www.garagefixcare.in/og-banner.png', imageAlt: 'Garage Fix Care car service enquiry in Faridabad', type: 'website' }}
    twitter={{ title, description, image: 'https://www.garagefixcare.in/og-banner.png', card: 'summary_large_image' }}
    structuredData={[{ '@context': 'https://schema.org', '@type': 'Service', name: 'Car service enquiry in Faridabad', serviceType: ['Car servicing enquiry', 'Car inspection enquiry', 'Car repair enquiry'], provider: { '@type': 'LocalBusiness', name: 'Garage Fix Care', url: 'https://www.garagefixcare.in' }, areaServed: { '@type': 'City', name: 'Faridabad' }, description, url: canonical }, { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.garagefixcare.in/' }, { '@type': 'ListItem', position: 2, name: 'Car service in Faridabad', item: canonical }] }]}
  />
  <main className="gfc-location-landing pt-[56px]">
    <section className="gfc-model-hero"><div className="max-w-7xl mx-auto px-4 grid lg:grid-cols-2 gap-8 items-center"><div><p className="gfc-eyebrow"><MapPin size={14}/> Faridabad car service enquiry</p><h1>Car service enquiries in <span>Faridabad</span></h1><p className="gfc-model-lead">Share your car make and model, the service or repair concern, and your address in Faridabad. Garage Fix Care can discuss the request, inspection details and estimate before any work is approved.</p><div className="flex flex-wrap gap-3 mt-7"><button className="gfc-primary-cta" onClick={() => openWhatsAppBooking({ serviceType: 'Car service enquiry', vehicle: 'Please share your car make and model', location: 'Faridabad' })}><MessageCircle size={17}/> Ask on WhatsApp</button><Link to="/book" className="gfc-secondary-cta">Booking options <ArrowRight size={16}/></Link></div></div><div className="gfc-model-hero-card"><CarFront size={32}/><h2>What to share</h2><ul><li><CheckCircle2 size={16}/>Car make, model and year</li><li><CheckCircle2 size={16}/>Service request or symptoms</li><li><CheckCircle2 size={16}/>Your address in Faridabad</li><li><CheckCircle2 size={16}/>Preferred contact and timing</li></ul><p>Ask for the inspection scope and estimate before approving repair work.</p></div></div></section>
    <section className="py-14"><div className="max-w-7xl mx-auto px-4"><p className="gfc-eyebrow">Request details</p><h2>Start with the car and the concern</h2><div className="grid md:grid-cols-3 gap-4 mt-6">{[['Routine service','Share the car details and last known service information.'],['Repair concern','Describe warning lights, sounds, changes in handling or starting.'],['Estimate discussion','Ask what inspection is needed and what parts or labour may be involved.']].map(([heading,copy])=><article className="gfc-model-check-card" key={heading}><Wrench size={20}/><h3>{heading}</h3><p>{copy}</p></article>)}</div></div></section>
    <section className="gfc-model-bottom-cta"><div className="max-w-7xl mx-auto px-4"><div><p className="gfc-eyebrow">Garage Fix Care</p><h2>Discuss a Faridabad car service request</h2><p>Share accurate vehicle and location details so the team can respond to your enquiry.</p></div><Link className="gfc-primary-cta" to="/contact">Contact Garage Fix Care</Link></div></section>
  </main>
</>;
export default BestCarServiceFaridabad;