import { Link } from '@/lib/router-compat'
import { ChevronRight } from 'lucide-react'

const services = [
  { slug: 'webbutveckling', title: 'Webbutveckling', description: 'Hemsidor, kundportaler och integrationer.' },
  { slug: 'ehandel', title: 'E-handel', description: 'Webbutiker, produktkataloger och betalningar.' },
  { slug: 'seo', title: 'Sökmotoroptimering (SEO)', description: 'Teknisk SEO, sökordsanalys och innehåll som kunder söker efter.' },
  { slug: 'digital-marknadsforing', title: 'Digital marknadsföring', description: 'Annonsering i sök och sociala medier, kampanjer och uppföljning.' },
  { slug: 'grafisk-design', title: 'Design & identitet', description: 'Logotyper, grafiska profiler och användarupplevelser.' },
]

export default function CategoriesSection() {
  return (
    <section id="utforska" className="studio-categories" aria-labelledby="services-title">
      <div className="studio-section-inner">
        <h2 id="services-title" className="studio-section-title">Utforska byråer</h2>
        <ul className="studio-category-list" role="list">
          {services.map(service => (
            <li key={service.slug}>
              <Link to={'/byraer/kategori/' + service.slug} className="studio-category">
                <div>
                  <h3>{service.title}</h3>
                  <p>{service.description}</p>
                </div>
                <ChevronRight aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
        <Link to="/byraer" className="studio-section-button">Se alla byråer</Link>
      </div>
    </section>
  )
}
