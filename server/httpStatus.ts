/** A server response must carry its own status, even when JavaScript never starts. */
export function publicStatusResponse(status: 404 | 405 | 503, method = 'GET'): Response {
  const [title, description] = status === 404
    ? ['Sidan hittades inte', 'Sidan du letar efter finns inte eller har flyttats.']
    : status === 405
      ? ['Metoden stöds inte', 'Öppna sidan med en vanlig sidförfrågan.']
      : ['Sidan kunde inte hämtas', 'Ett tillfälligt fel uppstod. Försök igen om en stund.']
  const headers: Record<string, string> = {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  }
  if (status === 503) headers['Retry-After'] = '60'
  else headers['X-Robots-Tag'] = 'noindex'
  if (status === 405) headers.Allow = 'GET, HEAD'
  const html = `<!doctype html><html lang="sv"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title} (${status}) | Updro</title>${status === 503 ? '' : '<meta name="robots" content="noindex,follow">'}<style>body{margin:0;color:#171717;background:#fff;font:1rem/1.6 system-ui,sans-serif}header,main,footer{max-width:72rem;margin:auto;padding:2rem}nav{display:flex;flex-wrap:wrap;gap:1.5rem}a{color:inherit}main{min-height:45vh}h1{font-size:clamp(2rem,5vw,3rem);line-height:1.2}footer{border-top:1px solid #e5e5e5}</style></head><body><header><nav aria-label="Huvudnavigation"><a href="/">Updro</a><a href="/byraer">Hitta byrå</a><a href="/publicera">Beskriv ditt projekt</a></nav></header><main><h1>${title}</h1><p>${description}</p><p><a href="/">Till startsidan</a> · <a href="/artiklar">Artiklar och guider</a></p></main><footer><a href="/support">Kontakta Updro</a></footer></body></html>`
  return new Response(method === 'HEAD' ? null : html, { status, headers })
}
