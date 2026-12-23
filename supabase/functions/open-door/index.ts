const contactReasons = new Set(['Housing Inquiry', 'Program Information', 'Referral', 'Volunteering', 'Donations', 'Partnership', 'General Inquiry'])
const volunteerInterests = new Set(['Mentorship', 'Vocational Training', 'Employment Readiness', 'Life Skills', 'General Support', 'Other'])
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const env = (name: string) => Deno.env.get(name)?.trim() || ''
const publicSite = env('PUBLIC_SITE_URL').replace(/\/$/, '')
const allowedOrigins = new Set([publicSite, ...env('ALLOWED_ORIGINS').split(',')]
  .map((value) => value.trim())
  .filter(Boolean)
  .map((value) => new URL(value).origin))
const databaseUrl = env('SUPABASE_URL')
const databaseKey = env('SUPABASE_SERVICE_ROLE_KEY')
const abuseSecret = env('ABUSE_HASH_SECRET')
const stripeKey = env('STRIPE_SECRET_KEY')
const turnstileKey = env('TURNSTILE_SECRET_KEY')
const resendKey = env('RESEND_API_KEY')
const sender = env('NOTIFICATION_FROM')

type Fields = Record<string, unknown>
type Kind = 'contact' | 'volunteer' | 'donation'
class RequestError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function readBody(request: Request): Promise<Fields> {
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json') || !request.body) {
    throw new RequestError(415, 'Send a JSON request.')
  }
  const reader = request.body.getReader()
  const decoder = new TextDecoder()
  let total = 0
  let input = ''
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    total += value.length
    if (total > 24_000) {
      await reader.cancel()
      throw new RequestError(413, 'This request is too large.')
    }
    input += decoder.decode(value, { stream: true })
  }
  let data: unknown
  try { data = JSON.parse(input + decoder.decode()) } catch { throw new RequestError(400, 'This request is invalid.') }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new RequestError(400, 'This request is invalid.')
  return data as Fields
}

function field(data: Fields, key: string, max: number, label: string, required = true) {
  const value = typeof data[key] === 'string' ? data[key].trim() : ''
  if (value.length > max || (required && !value) || value.includes('\0')) {
    throw new RequestError(422, `Please enter a valid ${label}.`)
  }
  return value
}

async function database(path: string, options: RequestInit) {
  const headers = new Headers(options.headers)
  headers.set('apikey', databaseKey)
  headers.set('Authorization', `Bearer ${databaseKey}`)
  headers.set('Content-Type', 'application/json')
  const response = await fetch(`${databaseUrl}/rest/v1/${path}`, { ...options, headers, signal: AbortSignal.timeout(8000) })
  if (!response.ok) throw new Error(`Database request failed with status ${response.status}`)
  return response
}

async function verifyChallenge(token: string, origin: string) {
  if (!turnstileKey) return
  if (!token) throw new RequestError(422, 'Complete the spam verification and try again.')
  const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: new URLSearchParams({ secret: turnstileKey, response: token }),
    signal: AbortSignal.timeout(6000),
  })
  const verification: { success?: boolean; hostname?: string } = await response.json()
  if (!response.ok || !verification.success || verification.hostname !== new URL(origin).hostname) {
    throw new RequestError(422, 'Spam verification could not be confirmed. Please try again.')
  }
}

async function applyLimit(scope: string, identity: string, maxAttempts: number) {
  const encoding = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', encoding.encode(abuseSecret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const signature = await crypto.subtle.sign('HMAC', key, encoding.encode(`${scope}:${identity}`))
  const digest = Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, '0')).join('')
  const response = await database('rpc/open_door_consume_limit', {
    method: 'POST',
    body: JSON.stringify({ bucket_key: digest, max_attempts: maxAttempts }),
  })
  if (await response.json() !== true) throw new RequestError(429, 'Too many attempts. Please wait and try again, or contact us directly.')
}

async function notify(kind: 'contact' | 'volunteer', id: string) {
  let notificationStatus = 'failed'
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json', 'Idempotency-Key': id },
      body: JSON.stringify({
        from: sender,
        to: ['Hueyjones108@gmail.com'],
        subject: kind === 'contact' ? 'New Open Door inquiry' : 'New Open Door volunteer application',
        text: `Open Door received a new ${kind === 'contact' ? 'inquiry' : 'volunteer application'}. Review record ${id} in your Supabase dashboard.`,
      }),
      signal: AbortSignal.timeout(5000),
    })
    if (response.ok) notificationStatus = 'sent'
  } catch {
    console.error('Open Door notification delivery failed')
  }
  await database(`open_door_inquiries?id=eq.${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ notification_status: notificationStatus }),
  }).catch(() => console.error('Could not update notification status'))
}

async function storeSubmission(data: Fields, kind: 'contact' | 'volunteer', id: string, name: string, email: string) {
  const phone = field(data, 'phone', 40, 'phone number', kind === 'volunteer')
  if (phone && !/\d/.test(phone)) throw new RequestError(422, 'Please enter a valid phone number.')
  const message = field(data, 'message', 3000, 'message', kind === 'contact')
  const reason = kind === 'contact' ? field(data, 'reason', 50, 'reason for contact') : null
  const interest = kind === 'volunteer' ? field(data, 'interest', 50, 'area of interest') : null
  const availability = kind === 'volunteer' ? field(data, 'availability', 300, 'availability') : null
  if ((reason && !contactReasons.has(reason)) || (interest && !volunteerInterests.has(interest))) {
    throw new RequestError(422, 'Please choose an available option.')
  }
  const notifyConfigured = Boolean(resendKey && sender)
  const record = { id, kind, name, email, phone: phone || null, message, reason, interest, availability }
  const response = await database('open_door_inquiries?on_conflict=id&select=id', {
    method: 'POST',
    headers: { Prefer: 'resolution=ignore-duplicates,return=representation' },
    body: JSON.stringify({ ...record, notification_status: notifyConfigured ? 'pending' : 'unconfigured' }),
  })
  const inserted: { id: string }[] = await response.json()
  if (inserted.length) {
    if (notifyConfigured) await notify(kind, id)
    return
  }
  const existing = await database(`open_door_inquiries?id=eq.${id}&select=id,kind,name,email,phone,message,reason,interest,availability`, { method: 'GET' })
  const rows: Record<string, unknown>[] = await existing.json()
  if (!rows[0] || Object.entries(record).some(([key, value]) => rows[0][key] !== value)) {
    throw new RequestError(409, 'This request changed. Please review your details and submit it again.')
  }
}

async function openCheckout(data: Fields, id: string, name: string, email: string) {
  if (!stripeKey || !publicSite) throw new RequestError(503, 'Online giving is currently unavailable. Please contact us about donating.')
  const amount = data.amountCents
  const frequency = data.frequency
  if (typeof amount !== 'number' || !Number.isInteger(amount) || amount < 100 || amount > 10_000_000) {
    throw new RequestError(422, 'Choose a donation amount from $1 to $100,000.')
  }
  if (frequency !== 'monthly' && frequency !== 'one-time') throw new RequestError(422, 'Please choose a donation frequency.')
  const params = new URLSearchParams({
    mode: frequency === 'monthly' ? 'subscription' : 'payment',
    customer_email: email,
    'metadata[donor_name]': name,
    'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': 'usd',
    'line_items[0][price_data][unit_amount]': String(amount),
    'line_items[0][price_data][product_data][name]': 'Donation to The Open Door',
    success_url: `${publicSite}/#get-involved`,
    cancel_url: `${publicSite}/#get-involved`,
  })
  if (frequency === 'monthly') params.set('line_items[0][price_data][recurring][interval]', 'month')
  const response = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${stripeKey}`, 'Idempotency-Key': id },
    body: params,
    signal: AbortSignal.timeout(9000),
  })
  const session: { url?: string } = await response.json()
  if (!response.ok || !session.url || new URL(session.url).origin !== 'https://checkout.stripe.com') {
    throw new RequestError(502, 'Checkout could not start. Please contact us about donating.')
  }
  return session.url
}

Deno.serve(async (request) => {
  const origin = request.headers.get('origin') || ''
  const allowed = allowedOrigins.has(origin)
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Vary': 'Origin',
  })
  if (allowed) {
    headers.set('Access-Control-Allow-Origin', origin)
    headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS')
    headers.set('Access-Control-Allow-Headers', 'content-type')
  }
  const reply = (status: number, data: object) => new Response(JSON.stringify(data), { status, headers })
  if (!allowed) return reply(403, { error: 'This origin is not authorized.' })
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers })
  if (request.method !== 'POST') return reply(405, { error: 'Use POST to submit this request.' })

  try {
    if (!databaseUrl || !databaseKey || abuseSecret.length < 32) {
      throw new RequestError(503, 'Online submissions are unavailable. Please contact us directly.')
    }
    const data = await readBody(request)
    const kind = data.kind as Kind
    if (kind !== 'contact' && kind !== 'volunteer' && kind !== 'donation') throw new RequestError(400, 'Unknown request type.')
    if (data.website) throw new RequestError(422, 'We could not verify this submission.')
    const id = field(data, 'requestId', 36, 'request identifier')
    if (!uuidPattern.test(id)) throw new RequestError(422, 'Please reload the form and try again.')
    const name = field(data, 'name', 120, 'name')
    const email = field(data, 'email', 254, 'email address').toLowerCase()
    if (!emailPattern.test(email)) throw new RequestError(422, 'Please enter a valid email address.')
    const address = request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for')?.split(',').pop()?.trim()
    if (address) await applyLimit('network', address, 40)
    await verifyChallenge(field(data, 'token', 2048, 'verification token', false), origin)
    await applyLimit(kind, email, 8)
    await applyLimit('site', 'global', 240)
    if (kind === 'donation') return reply(200, { ok: true, url: await openCheckout(data, id, name, email) })
    await storeSubmission(data, kind, id, name, email)
    return reply(201, { ok: true })
  } catch (error) {
    if (error instanceof RequestError) return reply(error.status, { error: error.message })
    console.error('Open Door request failed', error instanceof Error ? error.name : 'Unknown error')
    return reply(503, { error: 'We could not complete your request. Please try again or contact us directly.' })
  }
})
