import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, ArrowUpRight, Check, X } from 'lucide-react'
import { email, phoneLink } from './content'

const endpoint = import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/, '')
const checkoutEnabled = Boolean(endpoint && import.meta.env.VITE_STRIPE_CHECKOUT_ENABLED === 'true')
const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY
const contactReasons = ['Housing Inquiry', 'Program Information', 'Referral', 'Volunteering', 'Donations', 'Partnership', 'General Inquiry']
const volunteerInterests = ['Mentorship', 'Vocational Training', 'Employment Readiness', 'Life Skills', 'General Support', 'Other']

export function Modal({ title, children, onClose, className = '' }: { title: string; children: ReactNode; onClose: () => void; className?: string }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const reduced = useReducedMotion()
  useLayoutEffect(() => {
    const node = dialog.current!
    const previousFocus = document.activeElement
    node.showModal()
    node.querySelector<HTMLButtonElement>('.modal-close')?.focus()
    return () => {
      if (node.open) node.close()
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected && !document.activeElement?.closest('dialog')) {
        previousFocus.focus({ preventScroll: true })
      }
    }
  }, [])

  return (
    <motion.dialog
      ref={dialog} aria-label={title} className={`modal ${className}`} data-lenis-prevent
      initial={{ opacity: 0, y: reduced ? 0 : 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduced ? 0 : 8 }}
      transition={{ duration: reduced ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
      onCancel={(event) => { event.preventDefault(); onClose() }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <div className="modal-inner">
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close dialog"><X size={23} strokeWidth={1.5} /></button>
        {!className && <h2>{title}</h2>}
        {children}
      </div>
    </motion.dialog>
  )
}

type TurnstileAPI = {
  render: (element: HTMLElement, options: {
    sitekey: string
    callback: (token: string) => void
    'expired-callback': () => void
    'error-callback': () => void
  }) => string
  remove: (id: string) => void
}

declare global { interface Window { turnstile?: TurnstileAPI } }
let turnstileScript: Promise<TurnstileAPI> | undefined

function loadTurnstile() {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  turnstileScript ??= new Promise<TurnstileAPI>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    script.async = true
    function fail() {
      turnstileScript = undefined
      script.remove()
      reject(new Error('Verification could not load.'))
    }
    script.onload = () => window.turnstile ? resolve(window.turnstile) : fail()
    script.onerror = fail
    document.head.append(script)
  })
  return turnstileScript
}

function Challenge({ onToken }: { onToken: (token: string) => void }) {
  const host = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!siteKey || !endpoint) return
    let removed = false
    let dispose: (() => void) | undefined
    loadTurnstile().then((api) => {
      if (removed || !host.current) return
      const id = api.render(host.current, {
        sitekey: siteKey, callback: onToken, 'expired-callback': () => onToken(''),
        'error-callback': () => { onToken(''); setFailed(true) },
      })
      dispose = () => api.remove(id)
    }).catch(() => { if (!removed) setFailed(true) })
    return () => { removed = true; dispose?.() }
  }, [onToken])
  if (!siteKey || !endpoint) return null
  return <div className="challenge"><div ref={host} />{failed && <p role="status">Verification is unavailable. You can email us directly.</p>}</div>
}

type ResponseBody = { ok?: boolean; error?: string; url?: string }

async function submitToAcademy(payload: Record<string, FormDataEntryValue | number>) {
  if (!endpoint) throw new Error('Online submissions are unavailable. Please email or call us directly.')
  const response = await fetch(`${endpoint}/functions/v1/open-door`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15000),
  })
  const result: ResponseBody = await response.json().catch(() => ({}))
  if (!response.ok || result.ok !== true) throw new Error(result.error || 'We could not complete your request. Please try again or contact us directly.')
  return result
}

function useSubmission() {
  const [status, setStatus] = useState<'idle' | 'pending' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const [token, setToken] = useState('')
  const [challengeAttempt, setChallengeAttempt] = useState(0)
  const request = useRef<{ fingerprint: string; id: string } | null>(null)
  const pending = useRef(false)

  async function send(fields: Record<string, FormDataEntryValue | number>, onDone?: (result: ResponseBody) => void) {
    if (pending.current) return
    if (endpoint && siteKey && !token) {
      setMessage('Complete the verification before submitting.')
      setStatus('error')
      return
    }
    const fingerprint = JSON.stringify(fields)
    if (request.current?.fingerprint !== fingerprint) request.current = { fingerprint, id: crypto.randomUUID() }
    pending.current = true
    setStatus('pending')
    setMessage('')
    try {
      const result = await submitToAcademy({ ...fields, token, requestId: request.current.id })
      onDone?.(result)
      setStatus('success')
    } catch (error) {
      setMessage(error instanceof TypeError || (error instanceof DOMException && error.name === 'TimeoutError')
        ? 'We could not reach the service. Please try again or contact us directly.'
        : error instanceof Error ? error.message : 'Please try again or contact us directly.')
      setStatus('error')
    } finally {
      pending.current = false
      setToken('')
      setChallengeAttempt((attempt) => attempt + 1)
    }
  }

  return { status, message, send, challenge: <Challenge key={challengeAttempt} onToken={setToken} /> }
}

function FormFallback({ subject }: { subject: string }) {
  return <p className="form-fallback">{endpoint ? 'You can also ' : 'Online submissions are currently unavailable. Please '}<a href={`mailto:${email}?subject=${encodeURIComponent(subject)}`}>email us</a> or <a href={phoneLink}>call us</a>.</p>
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="field"><span>{label}</span>{children}</label>
}

function PersonalFields({ phoneRequired = false }: { phoneRequired?: boolean }) {
  return (
    <>
      <Field label="Full Name"><input name="name" autoComplete="name" placeholder="Your name" required maxLength={120} /></Field>
      <Field label="Email Address"><input name="email" type="email" autoComplete="email" placeholder="you@example.com" required maxLength={254} /></Field>
      <Field label={phoneRequired ? 'Phone Number' : 'Phone Number (optional)'}><input name="phone" type="tel" autoComplete="tel" placeholder="Your phone number" required={phoneRequired} maxLength={40} /></Field>
    </>
  )
}

function Trap() {
  return <div className="form-trap" aria-hidden="true" inert><label>Website<input name="website" autoComplete="off" tabIndex={-1} /></label></div>
}

function SubmissionSuccess({ children }: { children: ReactNode }) {
  return <p className="submission-success" role="status"><Check size={20} />{children}</p>
}

export function ContactForm({ reason, onReason }: { reason: string; onReason: (value: string) => void }) {
  const submission = useSubmission()
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    void submission.send({ kind: 'contact', ...Object.fromEntries(new FormData(form)) }, () => { form.reset(); onReason('') })
  }
  return (
    <form className="inquiry-form" onSubmit={submit} aria-label="Contact form" aria-busy={submission.status === 'pending'}>
      <div className="form-grid">
        <PersonalFields />
        <Field label="Reason for Contact"><select name="reason" required value={reason} onChange={(event) => onReason(event.target.value)}>
          <option value="" disabled>Select a reason</option>{contactReasons.map((option) => <option key={option}>{option}</option>)}
        </select></Field>
      </div>
      <Field label="Message"><textarea name="message" rows={5} required maxLength={3000} placeholder="How can we help?" aria-describedby="contact-message-help" /></Field>
      <p className="field-help" id="contact-message-help">Please leave out sensitive personal or legal information.</p>
      <Trap />
      {submission.challenge}
      {submission.status === 'error' && <p className="form-error" role="alert">{submission.message}</p>}
      {submission.status === 'success' && <SubmissionSuccess>Your message was received. Thank you for reaching out.</SubmissionSuccess>}
      <button className="button button-dark" type="submit" disabled={submission.status === 'pending'}>{submission.status === 'pending' ? 'Sending…' : 'Send Message'} <ArrowRight size={17} /></button>
      {!endpoint || submission.status === 'error' ? <FormFallback subject={reason || 'Open Door inquiry'} /> : null}
    </form>
  )
}

export function VolunteerForm() {
  const submission = useSubmission()
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    void submission.send({ kind: 'volunteer', ...Object.fromEntries(new FormData(form)) }, () => form.reset())
  }

  return (
    <>
      <p className="modal-intro">Tell us how you’d like to share your time and skills with The Open Door.</p>
      <form className="inquiry-form" onSubmit={submit} aria-label="Volunteer application" aria-busy={submission.status === 'pending'}>
        <div className="form-grid">
          <PersonalFields phoneRequired />
          <Field label="Area of Interest"><select name="interest" required defaultValue="">
            <option value="" disabled>Select an interest</option>{volunteerInterests.map((option) => <option key={option}>{option}</option>)}
          </select></Field>
        </div>
        <Field label="Availability"><input name="availability" placeholder="Days or times that work for you" required maxLength={300} /></Field>
        <Field label="Message (optional)"><textarea name="message" placeholder="Tell us a little about what you’d like to do" rows={3} maxLength={3000} /></Field>
        <Trap />
        {submission.challenge}
        {submission.status === 'error' && <p className="form-error" role="alert">{submission.message}</p>}
        {submission.status === 'success' && <SubmissionSuccess>Your application was received. Thank you for volunteering.</SubmissionSuccess>}
        <button className="button button-dark" type="submit" disabled={submission.status === 'pending'}>{submission.status === 'pending' ? 'Submitting…' : 'Submit Application'} <ArrowRight size={17} /></button>
        {!endpoint || submission.status === 'error' ? <FormFallback subject="Volunteer at The Open Door" /> : null}
      </form>
    </>
  )
}

export function DonationForm() {
  const [frequency, setFrequency] = useState('one-time')
  const [amount, setAmount] = useState<number | 'custom'>(50)
  const [custom, setCustom] = useState('')
  const submission = useSubmission()
  const selectedAmount = amount === 'custom' ? Number(custom) : amount

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!checkoutEnabled) return
    void submission.send({
      kind: 'donation', ...Object.fromEntries(new FormData(event.currentTarget)),
      frequency, amountCents: Math.round(selectedAmount * 100),
    }, (response) => {
      if (!response.url || new URL(response.url).origin !== 'https://checkout.stripe.com') throw new Error('Checkout could not start. Please contact us about donating.')
      window.location.assign(response.url)
    })
  }

  return (
    <>
      <p className="modal-intro">Your contribution can help provide housing, training, and essential resources.</p>
      <form className="inquiry-form donation-form" onSubmit={submit} aria-label="Donation preferences" aria-busy={submission.status === 'pending'}>
        <fieldset className="donation-options frequency">
          <legend>Frequency</legend>
          {[['one-time', 'One-time'], ['monthly', 'Monthly']].map(([value, label]) => (
            <label key={value}><input type="radio" name="frequency" value={value} checked={frequency === value} onChange={() => setFrequency(value)} /><span>{label}</span></label>
          ))}
        </fieldset>
        <fieldset className="donation-options amounts">
          <legend>Amount (USD)</legend>
          {([25, 50, 100, 250, 'custom'] as const).map((value) => (
            <label key={value}><input type="radio" name="suggestedAmount" value={value} checked={amount === value} onChange={() => setAmount(value)} /><span>{typeof value === 'number' ? `$${value}` : 'Custom'}</span></label>
          ))}
        </fieldset>
        {amount === 'custom' && <Field label="Custom Amount (USD)"><input type="number" inputMode="decimal" min={1} max={100000} step="0.01" value={custom} onChange={(event) => setCustom(event.target.value)} required /></Field>}
        <div className="form-grid">
          <Field label="Donor Name"><input name="name" autoComplete="name" required maxLength={120} /></Field>
          <Field label="Email Address"><input name="email" type="email" autoComplete="email" required maxLength={254} /></Field>
        </div>
        <Trap />
        {checkoutEnabled && submission.challenge}
        {submission.status === 'error' && <p className="form-error" role="alert">{submission.message}</p>}
        <button className="button button-dark" type="submit" disabled={!checkoutEnabled || submission.status === 'pending' || submission.status === 'success'}>{submission.status === 'pending' ? 'Opening checkout…' : 'Continue to Donation'} <ArrowRight size={17} /></button>
        {!checkoutEnabled && <p className="form-fallback">Online giving is currently unavailable. <a href={`mailto:${email}?subject=Donation%20inquiry`}>Contact us about donating <ArrowUpRight size={14} /></a></p>}
        {checkoutEnabled && submission.status === 'error' && <FormFallback subject="Donation inquiry" />}
      </form>
    </>
  )
}
