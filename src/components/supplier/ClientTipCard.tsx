import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/useAuth'
import { buildClientTipLink, parseClientTipCode } from '@/lib/clientTip'

/** Lets an agency send a client it cannot help to Updro and get a free lead in return. */
const ClientTipCard = () => {
  const { supplierProfile } = useAuth()
  const [copied, setCopied] = useState<'link' | 'message' | ''>('')
  const code = parseClientTipCode(supplierProfile?.referral_code)
  if (!code) return null

  const link = buildClientTipLink(code)
  const message = `Hej! Vi kan tyvärr inte ta ert projekt just nu. Beskriv det gärna på Updro, så kan upp till tre andra svenska byråer lämna offert. Det är gratis för er: ${link}\n\nVi får ett gratis lead av Updro om ert uppdrag godkänns.`

  const copy = async (kind: 'link' | 'message') => {
    try {
      await navigator.clipboard.writeText(kind === 'link' ? link : message)
      setCopied(kind)
      setTimeout(() => setCopied(''), 2000)
    } catch {
      toast.error('Kunde inte kopiera. Markera länken och kopiera den själv.')
    }
  }

  return (
    <section aria-labelledby="client-tip-title" className="workspace-card workspace-card--white">
      <h2 id="client-tip-title" className="workspace-subheading">Tackar ni nej till en kund?</h2>
      <p className="text-sm text-muted-foreground">Skicka kunden till Updro med er länk. Ni får ett gratis lead när vi har godkänt kundens uppdrag.</p>
      <input
        readOnly
        value={link}
        onFocus={event => event.target.select()}
        aria-label="Er länk för kundtips"
        className="mt-4 w-full min-w-0 rounded-lg border bg-background px-3 py-2 text-base sm:text-sm"
      />
      <div className="mt-3 flex flex-wrap gap-2">
        <Button type="button" size="sm" className="min-h-11" onClick={() => void copy('message')}>
          {copied === 'message' ? <Check aria-hidden="true" className="mr-2 h-4 w-4" /> : <Copy aria-hidden="true" className="mr-2 h-4 w-4" />}
          {copied === 'message' ? 'Kopierat' : 'Kopiera färdigt svar'}
        </Button>
        <Button type="button" size="sm" variant="outline" className="min-h-11" onClick={() => void copy('link')}>
          {copied === 'link' ? 'Kopierad' : 'Kopiera länk'}
        </Button>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">Kunden ser att en byrå har tipsat och fyller i förfrågan själv.</p>
    </section>
  )
}

export default ClientTipCard
