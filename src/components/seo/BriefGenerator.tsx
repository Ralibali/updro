import { useId, useMemo, useState } from 'react'
import { Link } from '@/lib/router-compat'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  BRIEF_CONTENT_OPTIONS, BRIEF_FEATURES, BRIEF_PAGE_OPTIONS, BRIEF_UPKEEP_OPTIONS,
  buildBrief, emptyBrief, missingFields, type BriefInput,
} from '@/lib/briefTemplate'

type TextKey = Exclude<keyof BriefInput, 'features'>

const textFields: { key: TextKey; label: string; long?: boolean }[] = [
  { key: 'company', label: 'Företag och verksamhet', long: true },
  { key: 'goal', label: 'Vad ska webbplatsen leda till?', long: true },
  { key: 'audience', label: 'Vem ska använda den?', long: true },
  { key: 'currentSite', label: 'Nuvarande webbplats (adress eller "ingen")' },
  { key: 'budget', label: 'Budget' },
  { key: 'deadline', label: 'Klart senast' },
]

const choiceFields: { key: TextKey; label: string; options: readonly string[] }[] = [
  { key: 'pages', label: 'Antal sidor', options: BRIEF_PAGE_OPTIONS },
  { key: 'content', label: 'Texter och bilder', options: BRIEF_CONTENT_OPTIONS },
  { key: 'upkeep', label: 'Drift efter lansering', options: BRIEF_UPKEEP_OPTIONS },
]

const selectClass = 'mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm'

export default function BriefGenerator() {
  const id = useId()
  const [input, setInput] = useState<BriefInput>(emptyBrief)
  const [copied, setCopied] = useState<'' | 'ok' | 'fail'>('')
  const brief = useMemo(() => buildBrief(input), [input])
  const missing = missingFields(input)

  const set = (key: TextKey, value: string) => { setInput(cur => ({ ...cur, [key]: value })); setCopied('') }
  const toggle = (feature: string) => {
    setInput(cur => ({
      ...cur,
      features: cur.features.includes(feature) ? cur.features.filter(f => f !== feature) : [...cur.features, feature],
    }))
    setCopied('')
  }

  async function copy() {
    try { await navigator.clipboard.writeText(brief); setCopied('ok') } catch { setCopied('fail') }
  }

  return (
    <div className="grid max-w-6xl gap-6 lg:grid-cols-2">
      <form className="rounded-2xl border bg-card p-5 sm:p-8" onSubmit={e => e.preventDefault()}>
        <h2 className="font-display text-2xl font-bold">Beskriv projektet</h2>
        <div className="mt-5 space-y-4">
          {textFields.map(({ key, label, long }) => (
            <div key={key}>
              <label htmlFor={`${id}-${key}`} className="text-sm font-medium">{label}</label>
              {long
                ? <Textarea id={`${id}-${key}`} rows={3} className="mt-1" value={input[key]} onChange={e => set(key, e.target.value)} />
                : <Input id={`${id}-${key}`} className="mt-1" value={input[key]} onChange={e => set(key, e.target.value)} />}
            </div>
          ))}
          {choiceFields.map(({ key, label, options }) => (
            <div key={key}>
              <label htmlFor={`${id}-${key}`} className="text-sm font-medium">{label}</label>
              <select id={`${id}-${key}`} className={selectClass} value={input[key]} onChange={e => set(key, e.target.value)}>
                <option value="">Välj</option>
                {options.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
          ))}
          <fieldset>
            <legend className="text-sm font-medium">Funktioner</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {BRIEF_FEATURES.map(feature => (
                <label key={feature} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" className="h-4 w-4" checked={input.features.includes(feature)} onChange={() => toggle(feature)} />
                  {feature}
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor={`${id}-other`} className="text-sm font-medium">Övrigt</label>
            <Textarea id={`${id}-other`} rows={3} className="mt-1" value={input.other} onChange={e => set('other', e.target.value)} />
          </div>
        </div>
      </form>

      <div className="rounded-2xl border bg-card p-5 sm:p-8 lg:sticky lg:top-6 lg:self-start">
        <h2 className="font-display text-2xl font-bold">Din kravspecifikation</h2>
        <label htmlFor={`${id}-out`} className="sr-only">Kravspecifikation att kopiera</label>
        <Textarea id={`${id}-out`} readOnly rows={22} value={brief} className="mt-4 font-mono text-xs" />
        <p role="status" className="mt-3 text-sm text-muted-foreground">
          {copied === 'ok' ? 'Kopierad.' : copied === 'fail' ? 'Kunde inte kopiera. Markera texten och kopiera den själv.'
            : missing ? `${missing} fält saknas. De står som [Fyll i].` : 'Alla fält är ifyllda.'}
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button type="button" onClick={copy}>Kopiera</Button>
          <Button type="button" variant="outline" asChild><Link to="/publicera/webbutveckling">Skicka till byråer via Updro</Link></Button>
        </div>
      </div>
    </div>
  )
}
