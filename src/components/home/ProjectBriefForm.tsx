import { useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { useNavigate } from '@/lib/router-compat'
import { ArrowRight } from 'lucide-react'
import { trackClick } from '@/hooks/usePageTracking'
import { trackLeadStarted, trackOnceInSession } from '@/lib/analytics'

const QUICK_STARTS = [
  { label: 'Ny hemsida', category: 'Webbutveckling', seed: 'Vi behöver en ny hemsida för vårt företag. ' },
  { label: 'Webbshop', category: 'E-handel', seed: 'Vi vill starta eller bygga om vår webbshop. ' },
  { label: 'Synas på Google', category: 'SEO', seed: 'Vi vill synas bättre på Google och få fler kunder via sök. ' },
  { label: 'Logga & varumärke', category: 'Grafisk design/UX', seed: 'Vi behöver en ny logga och grafisk profil. ' },
  { label: 'App', category: 'App-utveckling', seed: 'Vi vill ta fram en app för ' },
  { label: 'AI-lösning', category: 'AI-utveckling', seed: 'Vi vill använda AI för att ' },
] as const

export default function ProjectBriefForm() {
  const navigate = useNavigate()
  const textarea = useRef<HTMLTextAreaElement>(null)
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('')
  const [edited, setEdited] = useState(false)

  function pickQuickStart(item: (typeof QUICK_STARTS)[number]) {
    setCategory(item.category)
    if (!edited || !description.trim()) {
      setDescription(item.seed)
      setEdited(false)
    }
    trackClick('hero_quick_start', item.label, { category: item.category })
    textarea.current?.focus()
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = description.trim()
    const search = category ? '?' + new URLSearchParams({ kategori: category }) : ''
    trackOnceInSession('lead_started', () => trackLeadStarted('homepage_hero'))
    trackClick('lead_started', 'Få offerter', {
      source: 'homepage_hero',
      has_description: Boolean(text),
      category: category || 'none',
    })
    navigate('/publicera' + search, { state: text ? { projectBrief: text } : null })
  }

  function handleShortcut(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault()
      event.currentTarget.form?.requestSubmit()
    }
  }

  return (
    <form className="updro-brief" id="homepage-project-form" tabIndex={-1} onSubmit={submit} aria-label="Starta din förfrågan">
      <div className="updro-brief-heading">
        <img className="updro-brief-thumb" src="/images/home/studio-detail.webp" width="51" height="51" alt="" />
        <div>
          <h2 className="updro-brief-title">
            <label htmlFor="hero-brief">Beskriv ditt projekt</label>
          </h2>
          <p className="updro-brief-note">Du kan börja utan konto.</p>
        </div>
      </div>
      <div className="updro-brief-choices" role="group" aria-label="Snabbval">
        {QUICK_STARTS.map(item => (
          <button
            key={item.category}
            className="updro-brief-choice"
            type="button"
            aria-pressed={category === item.category}
            onClick={() => pickQuickStart(item)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <textarea
        ref={textarea}
        id="hero-brief"
        className="updro-brief-input"
        rows={3}
        maxLength={5000}
        value={description}
        placeholder="T.ex. Vi är en byggfirma i Göteborg och behöver en ny hemsida som ger fler offertförfrågningar…"
        onChange={event => {
          setDescription(event.target.value)
          setEdited(true)
        }}
        onKeyDown={handleShortcut}
      />
      <button type="submit" className="updro-brief-submit">
        Fortsätt till projektet <ArrowRight aria-hidden="true" />
      </button>
    </form>
  )
}
