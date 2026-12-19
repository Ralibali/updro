import { Link } from '@/lib/router-compat'
import './juiceSections.css'

const steps = [
  {
    title: 'Beskriv ditt projekt',
    text: 'Skriv vad du vill göra. Lägg gärna till budget och önskad start så att byråerna kan föreslå ett upplägg som passar.',
  },
  {
    title: 'Vi granskar din förfrågan',
    text: 'Updro går igenom underlaget. Sedan kan högst tre relevanta byråer välja att lämna offert.',
  },
  {
    title: 'Jämför och välj',
    text: 'Se vad som ingår i priset, när byrån kan börja och hur den vill arbeta. Du väljer själv om du vill gå vidare.',
  },
]

export default function HowItWorksSection() {
  return (
    <section id="hur-det-fungerar" className="studio-process" aria-labelledby="studio-process-title">
      <div className="studio-section-inner">
        <div className="studio-process-intro">
          <h2 id="studio-process-title" className="studio-section-title">Så går byråvalet till.</h2>
          <div>
            <p className="studio-process-lead">En projektbeskrivning räcker för att flera byråer ska kunna räkna på samma uppdrag.</p>
            <Link to="/metod" className="studio-method-link">Så granskar vi förfrågningar</Link>
          </div>
        </div>
        <ol className="studio-steps" role="list">
          {steps.map((step, index) => (
            <li key={step.title} className="studio-step">
              <span aria-hidden="true" className="studio-step-number">{index + 1}</span>
              <div>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
