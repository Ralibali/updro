import { Link } from '@/lib/router-compat'

export default function CTASection() {
  return (
    <section className="studio-contact" aria-labelledby="slut-cta-rubrik">
      <div className="studio-section-inner">
        <div className="studio-contact-copy">
          <h2 id="slut-cta-rubrik" className="studio-section-title">Vad vill du bygga?</h2>
          <p>Berätta vad du har i åtanke. Det är gratis att skicka en förfrågan och du kan börja utan konto.</p>
          <Link to="/publicera" className="studio-section-button">Få offerter från digitala byråer</Link>
        </div>
      </div>
      <img src="/images/home/studio-team.webp" alt="" loading="lazy" width="720" height="880" className="studio-contact-photo" />
    </section>
  )
}
