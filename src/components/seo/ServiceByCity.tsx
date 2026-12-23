import { Link } from '@/lib/router-compat'
import { serviceByCity } from '@/lib/serviceByCity'

/** The agencies behind a "best agency" question, by city. The list is in alphabetical order, never a ranking. */
export default function ServiceByCity({ service, heading }: { service: string; heading: string }) {
  const rows = serviceByCity(service)
  if (!rows.length) return null
  return <section>
    <h2 className="font-display text-2xl font-bold mb-4">{heading}</h2>
    <p className="mb-4 text-muted-foreground leading-relaxed">
      Vi rangordnar inte byråerna. Listan visar byråer som har kontor i staden enligt sin egen webbplats, eller som har en profil på Updro.
    </p>
    <ul className="divide-y rounded-xl border bg-card">
      {rows.map(row => <li key={row.href} className="px-5 py-4">
        <Link to={row.href} className="font-semibold text-primary underline underline-offset-4">{row.label}</Link>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{row.names}</p>
      </li>)}
    </ul>
  </section>
}
