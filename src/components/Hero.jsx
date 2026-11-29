import { useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { hero, LINKS } from '../content'
import { SHARDS, heroUrl, useIsMobile } from '../lib/heroAssets'

gsap.registerPlugin(useGSAP, ScrollTrigger)

// Intro: the ten collage tiles slide in from their own sides, one after another, while the whole collage
// pulls back; the logo fades in on top 0.4s in and the wordmark is wiped in line by line; the page UI
// comes last. All timings were checked by rendering the frames, not just by reading the code.
const GAP = 0 // dark beat after the loader is gone
const TILE_START = [0.1, 0.07, 0.2, 0.3, 0.22, 0.15, 0.17, 0.03, 0.33, 0.2] // shard-01 .. shard-10
// centre of each tile in the canvas (%), measured from the shard images (tiles fly in away from the middle)
const CENTER = [[11, 23], [35, 29], [64, 21], [89, 27], [10, 71], [31, 77], [51, 81], [70, 69], [89, 75], [52, 51]]
const EXPO = 'expo.out'
const LOGO_AT = 0.4 // the logo fades in while the tiles are still arriving

export default function Hero({ play }) {
  const root = useRef(null)
  const set = useIsMobile() ? 'mobile' : 'desktop'

  useGSAP(
    (_, contextSafe) => {
      if (!play) return
      const html = document.documentElement
      // Visitors with the OS "Reduce motion" setting get the final picture straight away.
      // In dev the full intro always plays; ?motion=1 forces it in a production build too.
      const osReduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const forced = import.meta.env.DEV || /[?&]motion=1/.test(window.location.search)
      const reduce = osReduce && !forced
      if (import.meta.env.DEV) {
        console.info('[hero] intro playing', { osReduceMotion: osReduce, reduce })
        if (osReduce) console.warn('[hero] OS "Reduce motion" is ON: production builds skip the intro.')
      }

      // Scroll: the hero stays pinned while it shrinks and fades out, and the Hire Me button flies into the
      // navbar pill (the element marked data-hire-target), which is shown once html has the class "hire-in".
      const initScroll = contextSafe(() => {
        const hire = root.current.querySelector('.hero__button')
        const target = document.querySelector('[data-hire-target]')
        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: root.current,
            start: 'top top',
            end: '+=90%',
            pin: true,
            pinSpacing: false, // the next section scrolls up behind the pinned hero
            scrub: 0.6,
            invalidateOnRefresh: true,
            onUpdate: (self) => html.classList.toggle('hire-in', self.progress > 0.88),
          },
        })
        // the collage shrinks and fades away
        tl.to('.hero__canvas', { scale: 0.8, autoAlpha: 0, transformOrigin: '50% 45%', duration: 1, ease: 'power1.in' }, 0)
        // the rest of the UI fades first
        // the hero's own backdrop fades too, so the Meet the Developer scene behind it shows through
        tl.to(root.current, { backgroundColor: 'rgba(10,12,26,0)', duration: 0.5 }, 0.45)
        tl.to('.hero__tagline, .hero__tags, .hero__disclaimer', { autoAlpha: 0, duration: 0.35 }, 0)
        if (hire && target) {
          const box = () => [hire.getBoundingClientRect(), target.getBoundingClientRect()]
          tl.to(
            hire,
            {
              x: () => { const [b, t] = box(); return t.left + t.width / 2 - (b.left + b.width / 2) },
              y: () => { const [b, t] = box(); return t.top + t.height / 2 - (b.top + b.height / 2) },
              scale: () => { const [b, t] = box(); return t.height / b.height },
              duration: 0.85,
              ease: 'power2.inOut',
            },
            0.05,
          )
          tl.to(hire, { autoAlpha: 0, duration: 0.08 }, 0.92) // hands over to the navbar pill
        } else {
          tl.to(hire, { autoAlpha: 0, duration: 0.35 }, 0)
        }
      })

      const layers = root.current.querySelectorAll('.hero__layer')
      const showFinal = () => {
        gsap.set('.hero__tiles', { scale: 1 })
        gsap.set('.hero__shard, .hero__vi, .hero__gta', { autoAlpha: 1, clipPath: 'none', scale: 1, filter: 'none', xPercent: 0, yPercent: 0 })
        layers.forEach((el) => (el.style.willChange = 'auto')) // release GPU layers
        if (!reduce) initScroll() // scroll effect starts once the intro has finished
      }
      if (reduce) {
        html.classList.add('ui-in')
        gsap.set('.hero__ui', { autoAlpha: 1 })
        return showFinal()
      }

      const shards = root.current.querySelectorAll('.hero__shard')
      const tl = gsap.timeline({ delay: GAP, onComplete: showFinal })

      // Background tiles: the whole collage pulls back from 1.16x while every tile slides in from its own
      // side (away from the middle), fading up, one after another over ~1.3s. No clipping, no rotation.
      tl.fromTo('.hero__tiles', { scale: 1.16 }, { scale: 1, duration: 2.2, ease: EXPO, force3D: true }, 0)
      shards.forEach((el, i) => {
        const at = TILE_START[i] * 1.4
        const dx = i === 9 ? 0 : (CENTER[i][0] - 50) * 0.22
        const dy = i === 9 ? 0 : (CENTER[i][1] - 50) * 0.22
        tl.fromTo(
          el,
          { autoAlpha: 0, xPercent: dx, yPercent: dy, scale: 1.06, transformOrigin: '50% 50%' },
          { xPercent: 0, yPercent: 0, scale: 1, duration: 1.3, ease: EXPO },
          at,
        )
        tl.to(el, { autoAlpha: 1, duration: 0.7, ease: 'power1.in' }, at)
      })

      // Logo: the VI mark fades up and settles, then the wordmark and its backing are wiped in line by line
      // (line breaks measured from the artwork: 51.4% / 60.6%). The backing lives in the VI layer, so it is
      // clipped together with the text and never shows on its own.
      const L = LOGO_AT
      tl.fromTo('.hero__vi', { autoAlpha: 0, scale: 1.06 }, { autoAlpha: 1, scale: 1, duration: 0.7, ease: EXPO }, L)
      tl.fromTo('.hero__gta', { autoAlpha: 0, scale: 1.03 }, { autoAlpha: 1, scale: 1, duration: 0.6, ease: EXPO }, L + 0.06)
      tl.set('.hero__vi, .hero__gta', { clipPath: 'inset(0% 0% 61% 0%)' }, 0)
      tl.to('.hero__vi, .hero__gta', { clipPath: 'inset(0% 0% 48.6% 0%)', duration: 0.14, ease: 'none' }, L) // grand
      tl.to('.hero__vi, .hero__gta', { clipPath: 'inset(0% 0% 39.4% 0%)', duration: 0.14, ease: 'none' }, L + 0.14) // theft
      tl.to('.hero__vi, .hero__gta', { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.14, ease: 'none' }, L + 0.28) // developer

      // page UI rises in last, piece by piece
      const UI_AT = 1.5
      tl.call(() => html.classList.add('ui-in'), null, UI_AT)
      tl.fromTo(
        '.hero__ui',
        { autoAlpha: 0, y: 16 },
        { autoAlpha: 1, y: 0, duration: 0.7, ease: EXPO, stagger: 0.1, clearProps: 'transform' },
        UI_AT,
      )
    },
    { scope: root, dependencies: [set, play] },
  )

  return (
    <section id="top" ref={root} className="hero">
      <div className="hero__canvas" role="img" aria-label="Grand Theft Developer">
        <div className="hero__tiles" style={{ position: 'absolute', inset: 0, transformOrigin: '50% 50%' }}>
          {SHARDS.map((s) => (
            <img
              key={s}
              className="hero__layer hero__shard"
              style={{ willChange: 'transform, opacity' }}
              src={heroUrl(set, s)}
              alt=""
            />
          ))}
        </div>
        <img className="hero__layer hero__vi" src={heroUrl(set, 'logo-vi')} alt="" />
        <img className="hero__layer hero__gta" src={heroUrl(set, 'logo-gta')} alt="" />
      </div>

      <div className="hero__bar">
        <p className="hero__ui hero__tagline" style={{ visibility: 'hidden' }}>
          {hero.tagline.map((l) => (
            <span key={l}>{l}</span>
          ))}
        </p>
        <a href={LINKS.hire} className="hero__ui hero__button" style={{ visibility: 'hidden' }}>
          {hero.button}
        </a>
        <ul className="hero__ui hero__tags" style={{ visibility: 'hidden' }}>
          {hero.tags.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </div>
      <p className="hero__ui hero__disclaimer" style={{ visibility: 'hidden' }}>{hero.disclaimer}</p>
    </section>
  )
}