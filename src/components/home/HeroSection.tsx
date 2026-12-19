import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { Link } from '@/lib/router-compat'
import { trackClick } from '@/hooks/usePageTracking'
import { trackLeadStarted, trackOnceInSession } from '@/lib/analytics'
import { HOME_H1 } from '@/lib/homeSeo'
import ProjectBriefForm from './ProjectBriefForm'
import './juiceHero.css'

export default function HeroSection() {
  function startProject() {
    trackOnceInSession('lead_started', () => trackLeadStarted('homepage_hero'))
    trackClick('lead_started', 'Starta en förfrågan', {
      source: 'homepage_hero',
      has_description: false,
      category: 'none',
    })
  }

  return (
    <section className="studio-hero" aria-labelledby="hero-title">
      <div className="studio-hero-inner">
        <header className="studio-hero-intro">
          <h1 id="hero-title" className="studio-hero-title">{HOME_H1}</h1>
          <p className="studio-hero-copy">
            Beskriv vad du behöver. Vi granskar ditt projekt och upp till tre svenska
            byråer kan lämna offert. Du jämför och väljer själv, helt gratis.
          </p>
          <div className="studio-hero-links">
            <a href="#homepage-project-form" onClick={startProject} className="studio-hero-start">
              Starta en förfrågan <ArrowRight aria-hidden="true" />
            </a>
            <Link to="/byraer" className="studio-hero-browse">
              Utforska byråer <ArrowUpRight aria-hidden="true" />
            </Link>
          </div>
        </header>
        <div className="studio-hero-media">
          <img
            className="studio-hero-photo"
            src="/images/home/studio-hero.webp"
            srcSet="/images/home/studio-hero-small.webp 720w, /images/home/studio-hero.webp 1450w"
            sizes="(min-width: 1264px) 1200px, (max-width: 767px) calc(100vw - 32px), calc(100vw - 64px)"
            width="1450"
            height="641"
            alt=""
            {...{ fetchpriority: 'high' }}
          />
          <ProjectBriefForm />
        </div>
      </div>
    </section>
  )
}
