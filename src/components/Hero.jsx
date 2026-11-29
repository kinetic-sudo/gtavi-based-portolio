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
const GAP = 0 // dark empty beat after the loader is gone
// where each tile comes from, as % of the canvas (shard-01 .. shard-10): outward from the middle
const FROM = [[-35, -24], [-14, -19], [13, -26], [35, -21], [-36, 19], [-17, 24], [1, 28], [18, 17], [35, 22], [2, 1]]
// centre of each tile in the canvas (%), measured from the shard images: used as its scale origin
const CENTER = [[11, 23], [35, 29], [64, 21], [89, 27], [10, 71], [31, 77], [51, 81], [70, 69], [89, 75], [52, 51]]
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
        gsap.set('.hero__shard, .hero__vi, .hero__gta', { autoAlpha: 1, clipPath: 'none', scale: 1, filter: 'none', xPercent: 0, yPercent: 0 })
        layers.forEach((el) => (el.style.willChange = 'auto')) // release GPU layers
      }
      if (reduce) {
        html.classList.add('ui-in')
        gsap.set('.hero__ui', { autoAlpha: 1 })
        return showFinal()
      }

      const shards = root.current.querySelectorAll('.hero__shard')
      const tl = gsap.timeline({ delay: GAP, onComplete: showFinal })

      // Timings from a 60fps slow-motion read of the target (t=0 is the first frame of the collage):
      //  - the whole collage is there almost at once: ~2 frames dim, then full brightness, already close
      //    to its final size (about 1.12x), then a fast settle with a long slow tail (expo-out);
      //  - the VI mark + "grand theft" appear ~0.17s later, "developer" ~0.4s;
      //  - the page UI follows once the logo is complete.
      // The dark backing for "developer" lives in the VI layer, so it is wiped in together with its text.
      // Visible assembly: every tile slides in from its own direction, fading up, one after another
      // (about 1.6s in total), while the whole collage slowly pulls back from 1.14x.
      tl.fromTo(
        '.hero__tiles',
        { scale: 1.06 },
        { scale: 1, duration: 2.4, ease: EXPO, force3D: true },
        0,
      )
      shards.forEach((el, i) =>
        tl.fromTo(
          el,
          { autoAlpha: 0, xPercent: FROM[i][0], yPercent: FROM[i][1], scale: 0.82, transformOrigin: CENTER[i][0] + '% ' + CENTER[i][1] + '%' },
          { autoAlpha: 1, xPercent: 0, yPercent: 0, scale: 1, duration: 1.1, ease: EXPO },
          TILE_START[i] * 2.2,
        ),
      )

      const L = 1.25 // logo starts once the tiles have mostly landed
      tl.fromTo(
        '.hero__vi',
        { autoAlpha: 0, scale: 1.05, clipPath: 'inset(0% 0% 61% 0%)' },
        { autoAlpha: 1, scale: 1, duration: 0.2, ease: 'power2.out' },
        L,
      )
      tl.to('.hero__vi', { clipPath: 'inset(0% 0% 48% 0%)', duration: 0.12, ease: 'none' }, L)
      tl.to('.hero__vi', { clipPath: 'inset(0% 0% 39% 0%)', duration: 0.12, ease: 'none' }, L + 0.12)
      tl.to('.hero__vi', { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.14, ease: 'none' }, L + 0.25)

      tl.set('.hero__gta', { autoAlpha: 1, clipPath: 'inset(0% 0% 100% 0%)' }, L)
      tl.fromTo('.hero__gta', { scale: 1.03 }, { scale: 1, duration: 0.5, ease: EXPO }, L)
      tl.to('.hero__gta', { clipPath: 'inset(0% 0% 48% 0%)', duration: 0.12, ease: 'none' }, L) // grand
      tl.to('.hero__gta', { clipPath: 'inset(0% 0% 39% 0%)', duration: 0.12, ease: 'none' }, L + 0.12) // theft
      tl.to('.hero__gta', { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.14, ease: 'none' }, L + 0.25) // developer

      // page UI rises in last, piece by piece
      const UI_AT = L + 0.45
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