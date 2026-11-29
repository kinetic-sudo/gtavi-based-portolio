import { useRef } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { hero, LINKS } from '../content'
import { SHARDS, heroUrl, useIsMobile } from '../lib/heroAssets'

gsap.registerPlugin(useGSAP)

// Intro, rebuilt from the target video (ezyZip.mp4): every tile was tracked frame by frame.
//   Loader leaves fast, the page sits empty and dark for a beat, then:
//   - the tiles fade in ONE BY ONE (tank-top man first, the right column last), dim, each
//     already at the same big scale. All tiles share ONE zoom about the collage centre
//     (about 1.7x -> 1.0x, ease-out, 0.75s) with no per-tile rotation or sliding;
//   - the VI mark + its dark backing snap in right after the tiles settle (+0.67, 0.16s: the empty
//     centre of the collage is filled almost at once, as in the target);
//   - the wordmark follows straight away, one line at a time, each ~0.17s: grand +0.85, theft +1.03,
//     developer +1.19 (measured from the white-pixel count per line in the target);
//   - the page UI fades in last, +1.33.
// Times below are seconds from the first tile (target 2.70s). Not yet diffed against the live site.
const TILE_START = [0.1, 0.07, 0.2, 0.3, 0.22, 0.15, 0.17, 0.03, 0.33, 0.2] // shard-01 .. shard-10
const GAP = 0.4 // dark empty beat after the loader is gone (target: ~0.5s)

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
        gsap.set('.hero__shard, .hero__vi, .hero__gta', { autoAlpha: 1, clipPath: 'none' })
        layers.forEach((el) => (el.style.willChange = 'auto')) // release GPU layers
      }
      if (reduce) {
        html.classList.add('ui-in')
        gsap.set('.hero__ui', { autoAlpha: 1 })
        return showFinal()
      }

      const shards = root.current.querySelectorAll('.hero__shard')
      const tl = gsap.timeline({ delay: GAP, onComplete: showFinal })

      // 1. One zoom for the whole collage
      tl.fromTo(
        '.hero__tiles',
        { scale: 1.7 },
        { scale: 1, duration: 0.75, ease: 'power2.out', force3D: true },
        0,
      )
      // 2. Tiles fade in one by one, dim at first
      shards.forEach((el, i) =>
        tl.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, ease: 'power1.out' }, TILE_START[i]),
      )

      // 3. VI mark with its dark backing. Before this the collage has an empty hole in the centre (the
      //    black stair-step shape you see while the tiles come in); the VI fills it.
      tl.fromTo('.hero__vi', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.16, ease: 'power1.out' }, 0.67)

      // 4. Wordmark, line by line. Line breaks measured from the artwork: 51.4% / 60.6% / 72.3%
      tl.set('.hero__gta', { autoAlpha: 1, clipPath: 'inset(0% 0% 100% 0%)' }, 0.85)
      tl.to('.hero__gta', { clipPath: 'inset(0% 0% 48% 0%)', duration: 0.18, ease: 'none' }, 0.85) // grand
      tl.to('.hero__gta', { clipPath: 'inset(0% 0% 39% 0%)', duration: 0.16, ease: 'none' }, 1.03) // theft
      tl.to('.hero__gta', { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.18, ease: 'none' }, 1.19) // developer

      // 5. Navbar + bottom row fade up last
      tl.call(() => html.classList.add('ui-in'), null, 1.33)
      tl.fromTo('.hero__ui', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.45, ease: 'power1.out' }, 1.33)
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