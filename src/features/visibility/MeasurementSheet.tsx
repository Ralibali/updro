import { useId, useState, type FormEvent } from 'react';
import { Link } from '@/lib/router-compat';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { lastCompletePeriod, measuredValues, metrics, precedingPeriod, type MetricInputs } from './measurement';

const emptyInputs: MetricInputs = { impressions: '', clicks: '', citations: '' };
const display = new Intl.NumberFormat('sv-SE', { maximumFractionDigits: 2 });
const reportRows = [...metrics, { key: 'ctr', label: 'Google AI-CTR' } as const];

type Period = { start: string; end: string };
type Report = {
  page: string; country: string; previous: Period; current: Period;
  before: ReturnType<typeof measuredValues>; after: ReturnType<typeof measuredValues>;
};

function Counts({ title, values, onChange }: { title: string; values: MetricInputs; onChange: (values: MetricInputs) => void }) {
  const id = useId();
  return <fieldset className="min-w-0 space-y-2">
    <legend className="font-semibold">{title}</legend>
    {metrics.map(({ key, label }) => <div key={key}>
      <Label htmlFor={id + key}>{label}</Label>
      <Input id={id + key} type="text" inputMode="numeric" pattern="[0-9]+" value={values[key]}
        onChange={e => onChange({ ...values, [key]: e.target.value })} />
    </div>)}
  </fieldset>;
}

function projectBrief(report: Report) {
  const lines = reportRows.filter(({ key }) => report.before[key] !== null || report.after[key] !== null)
    .map(({ key, label }) => {
      const value = (n: number | null) => n === null ? 'saknas' : display.format(n) + (key === 'ctr' ? ' %' : '');
      return label + ': ' + value(report.before[key]) + ' → ' + value(report.after[key]);
    });
  return [
    'Vi vill förbättra synligheten i AI-sök för ' + report.page,
    'Perioder: ' + report.previous.start + ' till ' + report.previous.end + ' jämfört med ' + report.current.start + ' till ' + report.current.end + '.',
    'Google landsfilter: ' + report.country + '. Bing gäller alla länder.',
    ...lines,
  ].join('\n');
}

function download(report: Report) {
  const rows: (string | number | null)[][] = [['Sida', 'Källa', 'Land', 'Startdatum', 'Slutdatum', 'Mått', 'Värde']];
  for (const [period, values] of [[report.previous, report.before], [report.current, report.after]] as const) {
    for (const { key, label } of reportRows) {
      const bing = key === 'citations';
      rows.push([report.page, bing ? 'Bing AI Performance' : 'Google Search Console', bing ? 'Alla' : report.country, period.start, period.end, label, values[key]]);
    }
  }
  const csv = rows.map(row => row.map(cell => '"' + String(cell ?? '').replace(/"/g, '""') + '"').join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'updro-ai-synlighet-' + report.current.end + '.csv';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function MeasurementSheet() {
  const [current, setCurrent] = useState(lastCompletePeriod);
  const [page, setPage] = useState('');
  const [country, setCountry] = useState('');
  const [before, setBefore] = useState(emptyInputs);
  const [after, setAfter] = useState(emptyInputs);
  const [error, setError] = useState('');
  const [report, setReport] = useState<Report | null>(null);
  let previous: Period | null = null;
  try { previous = precedingPeriod(current.start, current.end); } catch { /* Incomplete date fields are valid while editing. */ }

  function compare(event: FormEvent) {
    event.preventDefault();
    try {
      const prior = precedingPeriod(current.start, current.end);
      const address = new URL(page.trim());
      if (!['https:', 'http:'].includes(address.protocol) || address.username || address.password) {
        throw new Error('Ange en fullständig publik webbadress.');
      }
      const oldValues = measuredValues(before);
      const newValues = measuredValues(after);
      if (!metrics.some(({ key }) => oldValues[key] !== null || newValues[key] !== null)) {
        throw new Error('Ange minst ett mätvärde från någon av rapporterna.');
      }
      setError('');
      setReport({ page: address.href, country: country.trim().toUpperCase() || 'Alla', previous: prior, current, before: oldValues, after: newValues });
    } catch (e) {
      setError(e instanceof TypeError ? 'Ange en fullständig webbadress med https:// eller http://.' : (e as Error).message);
    }
  }

  return <section id="mat-ai-synlighet" aria-labelledby="measurement-heading" className="space-y-4 border-t pt-8">
    <h2 id="measurement-heading" className="font-display text-2xl font-semibold">Jämför sidans synlighet i AI-svar</h2>
    <p>Hämta klick och exponeringar från rapporten för generativ AI i <a className="underline" href="https://search.google.com/search-console">Google Search Console</a> och sidans citeringar från AI Performance i <a className="underline" href="https://www.bing.com/webmasters/">Bing Webmaster Tools</a>. Använd samma sidadress för båda perioderna. Ett tomt fält betyder att mätvärdet saknas.</p>
    <form className="space-y-5 rounded-xl border p-5" onSubmit={compare} onChange={() => { setReport(null); setError(''); }}>
      <div><Label htmlFor="measure-page">Sidans fullständiga webbadress</Label>
        <Input type="url" id="measure-page" required value={page} placeholder="https://foretag.se/tjanst" onChange={e => setPage(e.target.value)} /></div>
      <div><Label htmlFor="measure-country">Googles landsfilter (valfritt)</Label>
        <Input id="measure-country" value={country} maxLength={2} pattern="[A-Za-z]{2}" placeholder="SE" aria-describedby="country-help" onChange={e => setCountry(e.target.value)} />
        <p id="country-help" className="mt-1 text-sm text-muted-foreground">Ange landskod med två bokstäver, eller lämna tomt för alla länder. Bing-värdena avser alla länder.</p></div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><Label htmlFor="measure-start">Periodens startdatum</Label><Input type="date" required id="measure-start" value={current.start} onChange={e => setCurrent({ ...current, start: e.target.value })} /></div>
        <div><Label htmlFor="measure-end">Periodens slutdatum</Label><Input type="date" required id="measure-end" min={current.start} max={lastCompletePeriod().end} value={current.end} onChange={e => setCurrent({ ...current, end: e.target.value })} /></div>
      </div>
      {previous && <p className="text-sm">Föregående period med lika många dagar: {previous.start} – {previous.end}.</p>}
      <div className="grid gap-5 sm:grid-cols-2"><Counts title="Föregående period" values={before} onChange={setBefore} /><Counts title="Vald period" values={after} onChange={setAfter} /></div>
      <Button type="submit">Jämför perioderna</Button>
      {error && <p role="alert">{error}</p>}
    </form>
    {report && <section className="space-y-3" aria-live="polite">
      <h3 className="text-xl font-semibold">Förändring mellan perioderna</h3>
      <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b text-left">
        {['Mått', 'Föregående', 'Vald', 'Förändring'].map(heading => <th key={heading} scope="col" className="p-2">{heading}</th>)}</tr></thead>
        <tbody>{reportRows.map(({ key, label }) => {
          const a = report.before[key], b = report.after[key];
          const difference = a !== null && b !== null ? b - a : null;
          const value = (n: number | null) => n === null ? 'Saknas' : display.format(n) + (key === 'ctr' ? ' %' : '');
          return <tr key={key} className="border-b"><th scope="row" className="p-2 text-left">{label}</th>
            <td className="p-2">{value(a)}</td><td className="p-2">{value(b)}</td>
            <td className="p-2">{difference === null ? '—' : (difference > 0 ? '+' : '') + display.format(difference) + (key === 'ctr' ? ' procentenheter' : '')}</td></tr>;
        })}</tbody></table></div>
      <p className="text-sm">En Bing-citering räknas när sidan anges som källa. Spara jämförelsen innan du lämnar sidan.</p>
      <div className="flex flex-wrap gap-3"><Button type="button" variant="outline" onClick={() => download(report)}>Ladda ner CSV</Button>
        <Button asChild><Link to="/publicera/seo" state={{ projectBrief: projectBrief(report) }}>Ta med jämförelsen till en SEO-brief</Link></Button></div>
    </section>}
  </section>;
}
