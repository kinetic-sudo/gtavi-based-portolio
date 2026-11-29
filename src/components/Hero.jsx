import { useRef } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { hero, LINKS } from '../content'
import { SHARDS, heroUrl, useIsMobile } from '../lib/heroAssets'

gsap.registerPlugin(useGSAP)

// Intro order, as the user described the target: the full logo comes first, then everything flies in.
//   Loader leaves fast, the page sits dark for a beat, then:
//   1. the VI mark + its dark backing snap in at the centre, and the wordmark follows line by line
//      (grand, theft, developer), so the whole logo stands alone on the dark page;
//   2. the collage then flies in around it: the tiles fade in one by one (tank-top man first, right
//      column last), dim, and zoom together about the centre (1.7x -> 1.0x, ease-out, 0.75s), with
//      no per-tile rotation. The logo layers sit above the tiles, so tiles land behind it;
//   3. the page UI fades in last.
// Timings reuse what was measured from the target (line length ~0.17s, tile stagger, zoom curve);
// the logo-first ORDER comes from the user (frame data of slow.mov shows tiles and logo within 0.05s).
const TILE_START = [0.1, 0.07, 0.2, 0.3, 0.22, 0.15, 0.17, 0.03, 0.33, 0.2] // shard-01 .. shard-10
const TILES_AT = 0.12 // when the collage starts to come in (the logo is complete at ~0.65)
const GAP = 0.04 // dark empty beat after the loader is gone
const EXPO = 'expo.out' // same curve family as cubic-bezier(.16,1,.3,1)

export default function Hero({ play }) {
  const root = useRef(null)
  const set = useIsMobile() ? 'mobile' : 'desktop'

  useGSAP(
    () => {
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

      const layers = root.current.querySelectorAll('.hero__layer')
      const showFinal = () => {
        gsap.set('.hero__tiles', { scale: 1 })
        gsap.set('.hero__shard, .hero__vi, .hero__gta', { autoAlpha: 1, clipPath: 'none', scale: 1, filter: 'none' })
        layers.forEach((el) => (el.style.willChange = 'auto')) // release GPU layers
      }
      if (reduce) {
        html.classList.add('ui-in')
        gsap.set('.hero__ui', { autoAlpha: 1 })
        return showFinal()
      }

      const shards = root.current.querySelectorAll('.hero__shard')
      const tl = gsap.timeline({ delay: GAP, onComplete: showFinal })

      // 1. Logo first. The VI mark pushes in out of a soft blur (expo-out), then the wordmark
      //    is wiped in line by line (line breaks measured from the artwork: 51.4% / 60.6% / 72.3%)
      //    while it settles from a slight scale and blur.
      tl.fromTo(
        '.hero__vi',
        { autoAlpha: 0, scale: 1.06 },
        { autoAlpha: 1, scale: 1, duration: 0.2, ease: 'power2.out' },
        0,
      )
      // The VI layer carries the dark backing for the wordmark; clip it with the same line wipes so the
      // backing never shows before its text (only the VI mark above the wordmark is visible at first).
      tl.set('.hero__vi', { clipPath: 'inset(0% 0% 61% 0%)' }, 0)
      tl.to('.hero__vi', { clipPath: 'inset(0% 0% 48% 0%)', duration: 0.14, ease: 'none' }, 0.06)
      tl.to('.hero__vi', { clipPath: 'inset(0% 0% 39% 0%)', duration: 0.13, ease: 'none' }, 0.18)
      tl.to('.hero__vi', { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.14, ease: 'none' }, 0.29)
      tl.set('.hero__gta', { autoAlpha: 1, clipPath: 'inset(0% 0% 100% 0%)' }, 0.06)
      tl.fromTo(
        '.hero__gta',
        { scale: 1.04, filter: 'blur(4px)' },
        { scale: 1, filter: 'blur(0px)', duration: 0.45, ease: EXPO },
        0.06,
      )
      tl.to('.hero__gta', { clipPath: 'inset(0% 0% 48% 0%)', duration: 0.14, ease: 'none' }, 0.06) // grand
      tl.to('.hero__gta', { clipPath: 'inset(0% 0% 39% 0%)', duration: 0.13, ease: 'none' }, 0.18) // theft
      tl.to('.hero__gta', { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.14, ease: 'none' }, 0.29) // developer

      // 2. Then the collage flies in: one camera pull-back for every tile (fast start, long soft
      //    landing), while the tiles fade up one by one.
      tl.fromTo(
        '.hero__tiles',
        { scale: 1.7 },
        { scale: 1, duration: 1.0, ease: EXPO, force3D: true },
        TILES_AT,
      )
      shards.forEach((el, i) =>
        tl.fromTo(
          el,
          { autoAlpha: 0 },
          { autoAlpha: 1, duration: 0.4, ease: 'power1.out' },
          TILES_AT + TILE_START[i] * 0.6,
        ),
      )

      // 3. Page UI rises in last, piece by piece, as the collage settles
      const UI_AT = TILES_AT + 0.65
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
        <img
          className="hero__layer hero__gta"
          style={{ willChange: 'clip-path, opacity' }}
          src={heroUrl(set, 'logo-gta')}
          alt=""
        />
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