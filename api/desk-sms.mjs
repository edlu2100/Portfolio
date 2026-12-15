const destination = '+46730737735'
const prefix = 'Berget · '
const sendWindow = 60 * 60 * 1000
const hourlyLimit = 8
let pending = false
let lastSent = 0

async function readMessage(request) {
  if (request.body !== undefined) return request.body?.message
  const chunks = []
  let size = 0
  for await (const chunk of request) {
    size += chunk.length
    if (size > 4096) return null
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8')).message
}

export function createDeskSms(config) {
  const account = config.DESK_TWILIO_ACCOUNT_SID
  const token = config.DESK_TWILIO_AUTH_TOKEN
  const sender = config.DESK_TWILIO_FROM
  const available = /^AC[0-9a-f]{32}$/i.test(account ?? '') && Boolean(token) && /^\+[1-9]\d{6,14}$/.test(sender ?? '')
  const resource = `https://api.twilio.com/2010-04-01/Accounts/${account}/Messages.json`
  const authorization = `Basic ${Buffer.from(`${account}:${token}`).toString('base64')}`

  return async function deskSms(request, response) {
    function respond(code, result) {
      response.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      response.end(JSON.stringify(result))
    }

    if (request.method === 'GET') return respond(200, { available })
    if (request.method !== 'POST') return respond(405, { error: 'method' })
    let host
    try { host = new URL(request.headers.origin).host } catch { return respond(403, { error: 'origin' }) }
    if (host !== request.headers.host || request.headers['sec-fetch-site'] === 'cross-site') return respond(403, { error: 'origin' })
    if (!request.headers['content-type']?.startsWith('application/json')) return respond(415, { error: 'format' })
    if (!available) return respond(503, { error: 'unavailable' })

    let message
    try { message = await readMessage(request) } catch { return respond(400, { error: 'message' }) }
    if (typeof message !== 'string' || !message.trim() || message.length > 280) return respond(400, { error: 'message' })

    if (pending || Date.now() - lastSent < 30_000) return respond(429, { error: 'limit' })
    pending = true
    try {
      const query = new URLSearchParams({ From: sender, To: destination, PageSize: String(hourlyLimit) })
      const recent = await fetch(`${resource}?${query}`, { headers: { Authorization: authorization }, signal: AbortSignal.timeout(6000) })
      if (!recent.ok) return respond(502, { error: 'provider' })
      const { messages } = await recent.json()
      const since = Date.now() - sendWindow
      if (messages.filter(item => Date.parse(item.date_created) > since).length >= hourlyLimit) return respond(429, { error: 'limit' })

      const result = await fetch(resource, {
        method: 'POST',
        headers: { Authorization: authorization, 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ From: sender, To: destination, Body: prefix + message.trim() }),
        signal: AbortSignal.timeout(8000),
      })
      if (!result.ok) return respond(502, { error: 'provider' })
      lastSent = Date.now()
      const receipt = await result.json()
      if (typeof receipt.sid !== 'string' || ['failed', 'undelivered'].includes(receipt.status)) return respond(502, { error: 'provider' })
      respond(202, { id: receipt.sid })
    } catch { respond(502, { error: 'provider' }) }
    finally { pending = false }
  }
}

export default createDeskSms(process.env)
