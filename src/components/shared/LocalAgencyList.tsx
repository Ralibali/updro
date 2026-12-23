import { Link } from '@/lib/router-compat'
import type { LocalAgency } from '@/lib/localAgencies'
import { swedishDate } from '@/lib/localDirectoryText'
import { EDITORIAL_AGENCY_DISCLOSURE, UPDRO_OPERATOR_DISCLOSURE } from '@/lib/agencyPublicTrust'

export default function LocalAgencyList({ agencies, heading, updated }: { agencies: LocalAgency[]; heading: string; updated?: string | undefined }) {
  return <section className="container pb-10">
    <h2 className="font-display text-2xl font-bold mb-4">{heading}</h2>
    {agencies.some(agency => !agency.profile) && <p className="mb-4 text-sm leading-relaxed text-muted-foreground">{EDITORIAL_AGENCY_DISCLOSURE}{updated && ' Listan uppdaterades ' + swedishDate(updated) + '.'}</p>}
    {agencies.length ? <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {agencies.map(agency => <li key={agency.href} className="rounded-xl border bg-card p-5">
        <h3 className="font-display text-lg font-semibold">{agency.name}</h3>
        <p className="mt-1 text-xs font-medium text-muted-foreground">{agency.profile ? 'Profil på Updro' : 'Redaktionell listning'}</p>
        {agency.operatorOwned && <p className="mt-2 text-sm text-muted-foreground">{UPDRO_OPERATOR_DISCLOSURE}</p>}
        <p className="my-3 text-sm leading-relaxed text-muted-foreground">{agency.description}</p>
        {agency.profile
          ? <Link className="text-primary underline underline-offset-4" to={agency.href} aria-label={agency.name + ', Updro-profil'}>Updro-profil</Link>
          : <a className="text-primary underline underline-offset-4" href={agency.href} aria-label={agency.name + ', byråns webbplats'}>Byråns webbplats</a>}
        {agency.profile && Number(agency.rating) > 0 && <span className="ml-3 text-sm">Betyg {agency.rating}</span>}
      </li>)}
    </ul> : <p className="text-muted-foreground">Vi har ännu ingen lokal byrå att visa här.</p>}
  </section>
}
