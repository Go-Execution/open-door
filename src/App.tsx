import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion'
import { ArrowDown, ArrowDownRight, ArrowUp, ArrowUpRight, Mail, Menu, Minus, Phone, Plus } from 'lucide-react'
import { ContactForm, DonationForm, Modal, VolunteerForm } from './forms'
import { email, featuredLeader, journey, leadershipGroups, navigation, organization, phone, phoneLink, programs, type Profile } from './content'

const easing = [0.22, 1, 0.36, 1] as const
type ModalName = 'donate' | 'volunteer' | 'privacy'
type ContactReason = 'Housing Inquiry' | 'Program Information' | 'Partnership'

function DoorMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 45" fill="none" aria-hidden="true" className={className}>
      <path d="M5 39.5v-34h25v34M5 39.5l17-6V11.4L5 5.5m17 28 14 6H5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M30 39.5h8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="18.5" cy="23" r="1" fill="currentColor" />
    </svg>
  )
}

function Brand({ onClick }: { onClick?: () => void }) {
  return (
    <a className="brand" href="#home" aria-label={organization} onClick={onClick}>
      <img className="brand-mark" src="/images/open-door-logo.webp" alt="" width="192" height="192" />
      <span><span className="brand-name">The Open Door</span><span className="brand-subtitle">Re-entry &amp; Workforce Academy</span></span>
    </a>
  )
}

function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="eyebrow"><span aria-hidden="true" />{children}</p>
}

function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const reduced = useReducedMotion()
  return (
    <motion.div className={className} initial={reduced ? false : { opacity: 0.72, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.18 }}
      transition={{ duration: 0.85, ease: easing, delay: reduced ? 0 : delay }}>
      {children}
    </motion.div>
  )
}

function Photo({ name, alt, className, parallax = false }: { name: string; alt: string; className?: string; parallax?: boolean }) {
  return <img className={className} data-parallax={parallax ? '' : undefined} src={`/images/${name}.webp`} alt={alt} loading="lazy" decoding="async" />
}

function Header({ onDonate }: { onDonate: () => void }) {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const reduced = useReducedMotion()
  const progress = useRef<HTMLDivElement>(null)
  const menuButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 40)
      const distance = document.documentElement.scrollHeight - window.innerHeight
      if (progress.current) progress.current.style.transform = `scaleX(${distance > 0 ? window.scrollY / distance : 0})`
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    const desktop = window.matchMedia('(min-width: 981px)')
    function closeOnDesktop() { if (desktop.matches) setMenuOpen(false) }
    desktop.addEventListener('change', closeOnDesktop)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      desktop.removeEventListener('change', closeOnDesktop)
    }
  }, [])

  function navigateFromMenu(target: string) {
    setMenuOpen(false)
    requestAnimationFrame(() => {
      document.getElementById(target)?.focus({ preventScroll: true })
      document.getElementById(target)?.scrollIntoView()
    })
  }

  return (
    <>
      <header className={`site-header${scrolled ? ' scrolled' : ''}`}>
        <div className="nav-inner">
          <Brand />
          <nav className="desktop-nav" aria-label="Main navigation">
            {navigation.map(([label, target]) => <a key={target} href={`#${target}`}>{label}</a>)}
          </nav>
          <button className="button button-gold nav-donate" onClick={onDonate}>Donate <ArrowUpRight size={15} /></button>
          <button ref={menuButton} className="menu-toggle" onClick={() => setMenuOpen(true)} aria-label="Open menu" aria-expanded={menuOpen} aria-haspopup="dialog">
            <Menu size={26} strokeWidth={1.5} />
          </button>
        </div>
        <div className="scroll-progress" ref={progress} aria-hidden="true" />
      </header>
      {menuOpen && <Modal title="Navigation" className="mobile-menu" onClose={() => setMenuOpen(false)}>
        <div className="mobile-menu-top"><Brand onClick={() => navigateFromMenu('home')} /></div>
        <nav aria-label="Mobile navigation">
          {navigation.map(([label, target], index) => (
            <motion.a key={target} href={`#${target}`} onClick={() => navigateFromMenu(target)}
              initial={reduced ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduced ? 0 : 0.45, delay: reduced ? 0 : index * 0.045, ease: easing }}>
              {label}<ArrowUpRight size={22} />
            </motion.a>
          ))}
        </nav>
        <button className="button button-gold" onClick={() => {
          setMenuOpen(false)
          requestAnimationFrame(() => { menuButton.current?.focus(); onDonate() })
        }}>Donate <ArrowUpRight size={17} /></button>
      </Modal>}
    </>
  )
}

function Hero({ onSupport }: { onSupport: () => void }) {
  return (
    <section className="hero" id="home" tabIndex={-1} aria-labelledby="hero-heading">
      <div className="hero-media" aria-hidden="true">
        <div className="hero-parallax" data-hero-parallax>
          <img src="/images/hero.webp" srcSet="/images/hero-small.webp 960w, /images/hero.webp 1920w" sizes="100vw" alt="" fetchPriority="high" />
        </div>
      </div>
      <div className="hero-overlay" />
      <div className="wrap hero-inner">
        <div className="hero-content">
          <div className="hero-enter" style={{ animationDelay: '100ms' }}><Eyebrow>Transitional Housing &amp; Workforce Development</Eyebrow></div>
          <h1 id="hero-heading"><span className="hero-line"><span>Every Man Deserves</span></span>{' '}<span className="hero-line"><em>a Second Chance.</em></span></h1>
          <p className="hero-summary hero-enter">We provide transitional housing, vocational training, and the support men need to rebuild their lives and return to their communities with confidence.</p>
          <div className="hero-actions">
            <a href="#contact" onClick={onSupport} className="button button-gold hero-enter">Get Support <ArrowUpRight size={19} /></a>
            <a href="#get-involved" className="button button-outline hero-enter">Support Our Mission <ArrowUpRight size={17} /></a>
          </div>
        </div>
        <div className="hero-bottom">
          <a href="#about" className="scroll-link"><ArrowDown size={15} /> Scroll to explore</a>
          <span className="hero-bottom-line" aria-hidden="true" />
        </div>
      </div>
    </section>
  )
}

function Mission() {
  const reduced = useReducedMotion()
  return (
    <section className="section mission" id="about" tabIndex={-1} aria-labelledby="mission-heading">
      <div className="wrap mission-grid">
        <Reveal className="mission-copy">
          <Eyebrow>Our Mission</Eyebrow>
          <h2 id="mission-heading">A fresh start begins<br /> with an <em>open door.</em></h2>
          <p className="section-copy">At The Open Door Re-entry and Workforce Academy, we believe that a person's past should never define their future. We help men returning from incarceration find stability, develop practical skills, and build a meaningful path toward independence.</p>
          <a className="text-link" href="#programs">Discover Our Programs <ArrowUpRight size={17} /></a>
        </Reveal>
        <motion.figure className="mission-figure" initial={reduced ? false : 'initial'} whileInView="in" viewport={{ once: true, amount: 0.2 }}>
          <motion.div className="mission-frame" aria-hidden="true" variants={{ initial: { scaleY: 0 }, in: { scaleY: 1 } }} transition={{ duration: 0.95, ease: easing }} />
          <motion.div className="photo-crop mission-image" variants={{ initial: { clipPath: 'inset(0 4% 4% 0)' }, in: { clipPath: 'inset(0 0 0 0)' } }} transition={{ duration: 1.1, ease: easing }}>
            <Photo name="mission" alt="Two men in conversation across a table in a sunlit room" parallax />
          </motion.div>
        </motion.figure>
      </div>
    </section>
  )
}

function Programs({ onInquire }: { onInquire: () => void }) {
  const [selection, setSelection] = useState<number | null>(0)
  const [imageIndex, setImageIndex] = useState(0)
  const reduced = useReducedMotion()
  useEffect(() => {
    function selectProgram(hash: string) {
      const index = programs.findIndex(({ photo }) => hash === `#program-${photo}`)
      if (index >= 0) { setSelection(index); setImageIndex(index) }
    }
    const selectFromHash = () => selectProgram(location.hash)
    function selectFromLink(event: MouseEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.defaultPrevented) return
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href^="#program-"]') : null
      if (link) selectProgram(link.hash)
    }
    selectFromHash()
    window.addEventListener('hashchange', selectFromHash)
    document.addEventListener('click', selectFromLink)
    return () => {
      window.removeEventListener('hashchange', selectFromHash)
      document.removeEventListener('click', selectFromLink)
    }
  }, [])
  const active = programs[imageIndex]

  return (
    <section className="section programs" id="programs" tabIndex={-1} aria-labelledby="programs-heading">
      <div className="wrap program-grid">
        <div>
          <Reveal>
            <Eyebrow>What We Do</Eyebrow>
            <h2 id="programs-heading">Practical Support.<br /><em>Lasting Change.</em></h2>
          </Reveal>
          <Reveal className="program-list" delay={0.08}>
            {programs.map((program, index) => {
              const open = selection === index
              return (
                <div className="program-item" key={program.photo} id={`program-${program.photo}`}>
                  <h3><button type="button" id={`program-button-${index}`} aria-controls={`program-panel-${index}`} aria-expanded={open} onClick={() => { setSelection(open ? null : index); setImageIndex(index) }}>
                    <span className="item-number">0{index + 1}</span><span>{program.title}</span><span className="expand-icon"><Plus size={18} /><Minus size={18} /></span>
                  </button></h3>
                  <div id={`program-panel-${index}`} className="collapse" data-open={open} aria-hidden={!open} inert={!open}>
                    <div><p>{program.description}</p><div className="photo-crop mobile-program-photo"><Photo name={program.photo} alt={program.alt} /></div></div>
                  </div>
                </div>
              )
            })}
          </Reveal>
          <a className="text-link program-cta" href="#contact" onClick={onInquire}>Inquire About Our Programs <ArrowUpRight size={17} /></a>
        </div>
        <Reveal className="desktop-program-photo" delay={0.12}>
          <div className="photo-crop program-image">
            <AnimatePresence initial={false}>
              <motion.div className="program-slide" key={active.photo} initial={{ opacity: 0, scale: reduced ? 1 : 1.035 }} animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : 0.52, ease: easing }}>
                <Photo name={active.photo} alt={active.alt} />
              </motion.div>
            </AnimatePresence>
          </div>
          <div className="program-image-caption"><span>{active.title}</span><span>0{imageIndex + 1} / 04</span></div>
        </Reveal>
      </div>
    </section>
  )
}

function JourneyIcon({ index }: { index: number }) {
  const paths = [
    'M5 6h24v16H17l-6 5v-5H5z M12 14h10',
    'M5 15 17 5l12 10 M8 13v15h18V13 M14 28V18h6v10',
    'M6 11h22v16H6z M12 11V7h10v4 M6 18h22 M15 18v3h4v-3',
    'M7 25 26 6 M13 6h13v13 M7 16v9h9',
  ]
  return <svg viewBox="0 0 34 34" width="32" height="32" aria-hidden="true"><path d={paths[index]} fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" /></svg>
}

function Journey() {
  const [step, setStep] = useState(0)
  return (
    <section className="section journey" aria-labelledby="journey-heading">
      <div className="wrap">
        <Reveal className="journey-heading"><Eyebrow>The Path Forward</Eyebrow><h2 id="journey-heading">From Transition<br /> to <em>Independence.</em></h2></Reveal>
        <div className="timeline">
          <div className="timeline-line" aria-hidden="true"><span /></div>
          <ol>
            {journey.map((item, index) => (
              <li key={item.title} data-active={index === step}>
                <button type="button" className="journey-step" aria-pressed={index === step} onClick={() => setStep(index)}>
                  <span className="step-top"><span className="step-index">0{index + 1}</span><JourneyIcon index={index} /></span>
                  <span className="step-title">{item.title}</span><span className="step-description">{item.description}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
        <div className="journey-action" aria-live="polite"><a className="text-link" href={journey[step].href}>{journey[step].action} <ArrowUpRight size={17} /></a></div>
      </div>
    </section>
  )
}

function Story() {
  return (
    <section className="story photo-crop" aria-label="A message from The Open Door">
      <Photo name="story" alt="" parallax />
      <div className="story-overlay" />
      <Reveal className="wrap story-content">
        <DoorMark className="story-mark" />
        <blockquote>“Your past is a chapter.<br /><em>It is not your entire story.”</em></blockquote>
      </Reveal>
    </section>
  )
}

function PersonProfile({ profile, featured = false }: { profile: Profile; featured?: boolean }) {
  return (
    <article className={featured ? 'featured-profile' : 'person-profile'}>
      {profile.photo ? <img src={profile.photo} alt={profile.name} loading="lazy" /> : featured && (
        <div className="portrait-placeholder"><DoorMark /><span>Portrait forthcoming</span></div>
      )}
      <div className="profile-copy">
        <h3>{profile.name}</h3>
        {profile.position && <p className="profile-position">{profile.position}</p>}
        {profile.biography && <p>{profile.biography}</p>}
      </div>
    </article>
  )
}

function Leadership() {
  return (
    <section className="section leadership" id="leadership" tabIndex={-1} aria-labelledby="leadership-heading">
      <div className="wrap leadership-grid">
        <Reveal className="leadership-portrait"><PersonProfile profile={featuredLeader} featured /></Reveal>
        <Reveal className="leadership-copy" delay={0.08}>
          <Eyebrow>Our Leadership</Eyebrow>
          <h2 id="leadership-heading">The People Behind<br /><em>the Mission.</em></h2>
          <p className="section-copy">Our commitment is to help men returning from incarceration find a place to live, build skills for work, and take their next steps with dignity.</p>
          <div className="leadership-groups">
            {leadershipGroups.map(({ title, profiles }) => {
              const populated = profiles.filter((profile) => profile.name.trim())
              return <details key={title}>
                <summary>{title}<span className="expand-icon"><Plus size={18} /><Minus size={18} /></span></summary>
                <div className="group-content">{populated.length ? populated.map((profile) => <PersonProfile key={profile.name} profile={profile} />) : <p><a className="text-link" href="#contact">Contact us about the {title} <ArrowUpRight size={15} /></a></p>}</div>
              </details>
            })}
          </div>
        </Reveal>
      </div>
    </section>
  )
}

function Involvement({ open, onPartner }: { open: (name: ModalName) => void; onPartner: () => void }) {
  return (
    <section className="section involvement" id="get-involved" tabIndex={-1} aria-labelledby="involvement-heading">
      <div className="wrap">
        <Reveal className="involve-heading"><Eyebrow>Make a Difference</Eyebrow><h2 id="involvement-heading">Help Us Open<br /><em>More Doors.</em></h2><ArrowDownRight className="involve-direction" aria-hidden="true" /></Reveal>
        <div className="involve-grid">
          <Reveal className="giving-feature">
            <div className="photo-crop giving-photo"><Photo name="community" alt="Community volunteers working together to move boxes of supplies" /></div>
            <div className="giving-copy">
              <span className="item-number">01</span>
              <h3>Donate</h3>
              <p>Your contribution can help provide housing, training, and essential resources for men rebuilding their lives.</p>
              <button className="button button-gold" onClick={() => open('donate')}>Make a Donation <ArrowUpRight size={17} /></button>
            </div>
          </Reveal>
          <Reveal className="involve-options" delay={0.1}>
            <article>
              <span className="item-number">02</span><h3>Volunteer</h3>
              <p>Share your time, experience, and skills to support individuals working toward a fresh start.</p>
              <button className="text-link" onClick={() => open('volunteer')}>Become a Volunteer <ArrowUpRight size={17} /></button>
            </article>
            <article>
              <span className="item-number">03</span><h3>Partner With Us</h3>
              <p>We welcome conversations with employers, community organizations, and individuals who want to create meaningful opportunities.</p>
              <a className="text-link" href="#contact" onClick={onPartner}>Become a Partner <ArrowUpRight size={17} /></a>
            </article>
          </Reveal>
        </div>
      </div>
    </section>
  )
}

function Contact({ reason, onReason }: { reason: string; onReason: (value: string) => void }) {
  return (
    <section className="section contact" id="contact" tabIndex={-1} aria-labelledby="contact-heading">
      <div className="wrap contact-grid">
        <Reveal>
          <Eyebrow>Get in Touch</Eyebrow>
          <h2 id="contact-heading">Let's Start a<br /><em>Conversation.</em></h2>
          <p className="section-copy">Whether you're looking for support, referring someone to our programs, or interested in getting involved, we're here to listen.</p>
          <address className="contact-details">
            <strong>Rev. Huey Jones, Jr.</strong>
            <a href={phoneLink}><Phone size={17} />{phone}</a>
            <a href={`mailto:${email}`}><Mail size={17} />{email}</a>
          </address>
          <a href={phoneLink} className="button button-dark">Call Us Now <ArrowUpRight size={17} /></a>
        </Reveal>
        <Reveal className="contact-form-wrap" delay={0.08}><ContactForm reason={reason} onReason={onReason} /></Reveal>
      </div>
    </section>
  )
}

function Footer({ open }: { open: (name: ModalName) => void }) {
  return (
    <footer className="footer">
      <DoorMark className="footer-door" />
      <div className="wrap">
        <div className="footer-top">
          <p>Opening Doors.<br /><em>Building Futures.</em></p>
          <a className="back-top" href="#home">Back to top <ArrowUp size={18} /></a>
        </div>
        <div className="footer-grid">
          <div className="footer-brand"><Brand /><p>Transitional housing, practical training, and support for men building a new beginning.</p></div>
          <nav aria-label="Footer navigation"><h2>Explore</h2>{navigation.slice(1).map(([label, target]) => <a href={`#${target}`} key={target}>{label}</a>)}</nav>
          <nav aria-label="Program links"><h2>Programs</h2>{programs.map(({ title, photo }) => <a key={photo} href={`#program-${photo}`}>{title}</a>)}</nav>
          <div className="footer-contact"><h2>Contact</h2><a href={phoneLink}>{phone}</a><a href={`mailto:${email}`}>{email}</a><button className="footer-volunteer" onClick={() => open('volunteer')}>Volunteer <ArrowUpRight size={14} /></button><button className="button button-gold" onClick={() => open('donate')}>Donate <ArrowUpRight size={15} /></button></div>
        </div>
        <div className="footer-bottom"><small>© {new Date().getFullYear()} {organization}. All Rights Reserved.</small><button onClick={() => open('privacy')}>Privacy Policy</button></div>
      </div>
    </footer>
  )
}

function usePageMotion() {
  useEffect(() => {
    let cancelled = false
    let cleanup: (() => void) | undefined
    const preference = window.matchMedia('(prefers-reduced-motion: no-preference)')
    function enableMotion() {
      if (preference.matches) void import('./page-motion').then(({ startPageMotion }) => {
        if (!cancelled && !cleanup) cleanup = startPageMotion()
      }).catch(() => {})
    }
    enableMotion()
    preference.addEventListener('change', enableMotion)
    return () => { cancelled = true; preference.removeEventListener('change', enableMotion); cleanup?.() }
  }, [])
}

export function App() {
  usePageMotion()
  const [modal, setModal] = useState<ModalName | null>(null)
  const [reason, setReason] = useState('')
  const choose = (value: ContactReason) => () => setReason(value)
  const close = () => setModal(null)

  return (
    <MotionConfig reducedMotion="user">
      <a className="skip-link" href="#main">Skip to content</a>
      <Header onDonate={() => setModal('donate')} />
      <main id="main" tabIndex={-1}>
        <Hero onSupport={choose('Housing Inquiry')} />
        <Mission />
        <Programs onInquire={choose('Program Information')} />
        <Journey />
        <Story />
        <Leadership />
        <Involvement open={setModal} onPartner={choose('Partnership')} />
        <Contact reason={reason} onReason={setReason} />
      </main>
      <Footer open={setModal} />
      <AnimatePresence>
        {modal === 'donate' && <Modal key="donate" title="Help Open More Doors" onClose={close}><DonationForm /></Modal>}
        {modal === 'volunteer' && <Modal key="volunteer" title="Become a Volunteer" onClose={close}><VolunteerForm /></Modal>}
        {modal === 'privacy' && <Modal key="privacy" title="Privacy Policy" onClose={close}>
          <div className="privacy-copy">
            <h3>Information you choose to share</h3>
            <p>When you submit an inquiry or volunteer application, we use your contact details and message to respond and follow up. Please leave criminal history, legal records, and other sensitive personal information out of public forms.</p>
            <h3>Service providers</h3>
            <p>When online forms are enabled, Supabase stores submissions. Spam protection may use Cloudflare Turnstile. When online donations are enabled, Stripe handles payment details on its hosted checkout page.</p>
            <h3>Questions and requests</h3>
            <p>Contact <a href={`mailto:${email}`}>{email}</a> to ask about your information or request a correction or deletion.</p>
            <h3>Photography</h3>
            <p>The imagery illustrates the kinds of settings and activities described on the site. It depicts fictional subjects.</p>
          </div>
        </Modal>}
      </AnimatePresence>
    </MotionConfig>
  )
}
