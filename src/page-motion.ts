import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export function startPageMotion() {
  const media = gsap.matchMedia()
  media.add('(prefers-reduced-motion: no-preference)', () => {
    const lenis = new Lenis({ smoothWheel: true, stopInertiaOnNavigate: true, prevent: (node) => node instanceof Element && !!node.closest('dialog') })
    const update = (time: number) => lenis.raf(time * 1000)
    lenis.on('scroll', ScrollTrigger.update)
    gsap.ticker.add(update)
    gsap.to('.timeline-line span', { scale: 1, ease: 'none', scrollTrigger: {
      trigger: '.timeline', start: 'top 92%', end: 'bottom 63%', scrub: 0.5,
    } })
    return () => { gsap.ticker.remove(update); lenis.destroy() }
  })
  media.add('(prefers-reduced-motion: no-preference) and (min-width: 801px)', () => {
    gsap.to('[data-hero-parallax]', { yPercent: 13, ease: 'none', scrollTrigger: {
      trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true,
    } })
    gsap.utils.toArray<HTMLElement>('[data-parallax]').forEach((image) => {
      gsap.fromTo(image, { yPercent: -4 }, { yPercent: 4, ease: 'none', scrollTrigger: {
        trigger: image.parentElement, scrub: true,
      } })
    })
  })
  return () => media.revert()
}
