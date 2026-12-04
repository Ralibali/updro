const DAY_MS = 86_400_000;
const isoDate = (time: number) => new Date(time).toISOString().slice(0, 10);

function dateValue(value: string) {
  const time = Date.parse(value + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(time) || isoDate(time) !== value) {
    throw new Error('Välj ett giltigt start- och slutdatum.');
  }
  return time;
}

export function precedingPeriod(start: string, end: string) {
  const first = dateValue(start);
  const last = dateValue(end);
  if (last < first) throw new Error('Slutdatum behöver vara samma dag som startdatum eller senare.');
  return { start: isoDate(first - (last - first + DAY_MS)), end: isoDate(first - DAY_MS) };
}

export function lastCompletePeriod(now = new Date()) {
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return { start: isoDate(today - 28 * DAY_MS), end: isoDate(today - DAY_MS) };
}

export const metrics = [
  { key: 'impressions', label: 'Google AI-exponeringar' },
  { key: 'clicks', label: 'Google AI-klick' },
  { key: 'citations', label: 'Bing-citeringar' },
] as const;

export type MetricKey = typeof metrics[number]['key'];
export type MetricInputs = Record<MetricKey, string>;

function count(raw: string) {
  if (raw.trim() === '') return null;
  const parsed = Number(raw);
  if (!/^\d+$/.test(raw) || !Number.isSafeInteger(parsed)) {
    throw new Error('Skriv ett heltal från noll och uppåt för varje mätvärde.');
  }
  return parsed;
}

export function measuredValues(input: MetricInputs) {
  const impressions = count(input.impressions);
  const clicks = count(input.clicks);
  const citations = count(input.citations);
  if (impressions !== null && clicks !== null && clicks > impressions) {
    throw new Error('Kontrollera Google-värdena. Antalet klick överstiger antalet exponeringar.');
  }
  const ctr = clicks !== null && impressions !== null && impressions > 0 ? clicks / impressions * 100 : null;
  return { impressions, clicks, citations, ctr };
}
