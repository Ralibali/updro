import { useId, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

const fields = [
  { key: 'included', label: 'Det här ingår', hint: 'Vilka leveranser får beställaren?', required: true },
  { key: 'excluded', label: 'Det här ingår inte', hint: 'Finns tillval eller kostnader utanför priset?', required: false },
  { key: 'needed', label: 'Det här behöver vi från er', hint: 'Vilket underlag behöver ni för att komma igång?', required: false },
] as const

const initial = { included: '', excluded: '', needed: '' }

export default function OfferScopeTemplate({ description, maxLength, onApply }: {
  description: string
  maxLength: number
  onApply: (description: string) => void
}) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [answers, setAnswers] = useState(initial)
  const sections = fields.flatMap(({ key, label }) => answers[key].trim() ? [label + '\n' + answers[key].trim()] : [])
  const combined = [description.trimEnd(), ...sections].filter(Boolean).join('\n\n')
  const tooLong = combined.length > maxLength

  return <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger asChild>
      <Button type="button" variant="outline" size="sm" className="workspace-pill min-h-11">Använd offertmall</Button>
    </DialogTrigger>
    <DialogContent className="max-h-[90dvh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>Beskriv vad som ingår</DialogTitle>
        <DialogDescription>Dina svar läggs till i offertens beskrivning. Du kan redigera texten före utskick.</DialogDescription>
      </DialogHeader>
      <form className="space-y-4" onSubmit={event => {
        event.preventDefault()
        if (!answers.included.trim() || tooLong) return
        onApply(combined)
        setAnswers(initial)
        setOpen(false)
      }}>
        {fields.map(({ key, label, hint, required }) => <div key={key}>
          <Label htmlFor={id + key}>{label}{required ? '' : ' (valfritt)'}</Label>
          <Textarea id={id + key} required={required} value={answers[key]} onChange={event => setAnswers({ ...answers, [key]: event.target.value })}
            placeholder={hint} maxLength={maxLength} className="mt-1 min-h-[4.5rem]" />
        </div>)}
        {tooLong && <p role="alert" className="text-sm text-destructive">Korta texten med {combined.length - maxLength} tecken så att den ryms i offerten.</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>Tillbaka till offerten</Button>
          <Button type="submit" disabled={!answers.included.trim() || tooLong}>Lägg till i beskrivningen</Button>
        </div>
      </form>
    </DialogContent>
  </Dialog>
}
