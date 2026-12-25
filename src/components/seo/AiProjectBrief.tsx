import { useState } from 'react'
import { useRouter, type AnyRouter } from '@tanstack/react-router'
import InlineBriefForm from '@/components/shared/InlineBriefForm'
import { useLocation } from '@/lib/router-compat'

const examples = [
  {
    id: 'ehandel', label: 'E-handel · Produkttexter',
    brief: 'Vi vill ha svenska produkttexter för 25 artiklar utifrån vår produktfil. Markera saknade mått och material. Vi granskar ett prov före resten av leveransen.',
  },
  {
    id: 'bygg', label: 'Bygg · Offertuppföljning',
    brief: 'Vår byggfirma vill prova offertuppföljning på tio exempel. Visa vilka offerter som saknar svar och föreslå en påminnelse. Säljaren avgör vad som skickas.',
  },
  {
    id: 'fastighet', label: 'Fastigheter · Felanmälningar',
    brief: 'Vi vill sortera 20 avidentifierade felanmälningar efter område och typ av fel. Flagga oklara ärenden så att vår förvaltare kan granska dem före fördelning.',
  },
  {
    id: 'industri', label: 'Industri · Sök i manualer',
    brief: 'Vi vill hitta reservdelsnummer i fem produktmanualer. Varje svar ska visa manual, version och sida. Om stöd saknas ska teknikern få veta det.',
  },
  {
    id: 'transport', label: 'Transport · Leveransavvikelser',
    brief: 'Vi vill jämföra en veckas leveransrapporter med körplanen. Visa avvikelser och markera saknade tider. Trafikledaren kontrollerar listan före uppföljning.',
  },
  {
    id: 'hotell', label: 'Hotell · Gästfrågor',
    brief: 'Vi vill ha svarsutkast till 15 vanliga gästfrågor utifrån våra bokningsvillkor. Receptionen granskar svaren och tar själv hand om undantag.',
  },
]

type Brief = { selected: string; drafts: Record<string, string> }

// Keep only the last edited entry per router. A new visit or reload starts blank.
const lastEdit = new WeakMap<AnyRouter, { entryKey: string; brief: Brief }>()

export default function AiProjectBrief() {
  const { key } = useLocation()
  return <BriefEditor key={key} entryKey={key} />
}

function BriefEditor({ entryKey }: { entryKey: string }) {
  const router = useRouter()
  const [{ selected, drafts }, setBrief] = useState<Brief>(() => {
    const saved = lastEdit.get(router)
    return saved?.entryKey === entryKey ? saved.brief : { selected: '', drafts: {} }
  })

  function edit(brief: Brief) {
    lastEdit.set(router, { entryKey, brief })
    setBrief(brief)
  }

  const example = examples.find(item => item.id === selected)

  return (
    <div className="mt-6" id="ai-uppdrag">
      <label className="block font-semibold" htmlFor="ai-example">Välj ett branschexempel</label>
      <select
        id="ai-example"
        className="updro-select mt-2 h-12 w-full rounded-xl border border-input bg-card pl-4 pr-9"
        value={selected}
        onChange={event => edit({ selected: event.target.value, drafts })}
      >
        <option value="">Skriv en egen beskrivning</option>
        {examples.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
      </select>
      <p className="mt-4 mb-2 text-sm text-muted-foreground">
        Anpassa texten till ert uppdrag. Utelämna personuppgifter och företagshemligheter.
      </p>
      <InlineBriefForm
        category="AI-utveckling"
        source="sub_hero:ai-utveckling/foretag"
        description={drafts[selected] ?? example?.brief ?? ''}
        onDescriptionChange={text => edit({ selected, drafts: { ...drafts, [selected]: text } })}
        placeholder="Vad gör ni i dag, hur ofta och vem ska granska resultatet?"
        rows={6}
        submitLabel="Fortsätt till uppdraget"
      />
      <p className="mt-3 text-sm text-muted-foreground">
        Ni granskar uppdraget innan ni skickar det till Updro. Ingen byrå är förvald.
      </p>
    </div>
  )
}
