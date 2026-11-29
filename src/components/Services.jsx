import { useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { services, LINKS } from '../content'
import media from '/assets/hosted-media.json'
import { siteUrl } from '../lib/siteAssets'
import { useIsMobile } from '../lib/heroAssets'
import '../../src/section.css'

gsap.registerPlugin(useGSAP, ScrollTrigger)

const href = (k) => (LINKS && LINKS[k]) || '#'

// The hosted clip, asked from Cloudinary with no audio and a keyframe every 0.05s so that seeking to any
// frame is instant. If that rendition is refused we fall back to the original file.
const ORIGINAL = media.services.video
const SCRUB = ORIGINAL.replace('/upload/', '/upload/ac_none,ki_0.05/')

// Services: the video behind the cards is scrubbed by scroll (the neck-rotation clip, 34 frames).
export default function Services() {
  const root = useRef(null)
  const video = useRef(null)
  const mobile = useIsMobile()

  useGSAP(
    () => {
      const v = video.current
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

      if (!reduce) {
        gsap.utils.toArray('.services .card').forEach((card) =>
          gsap.from(card, {
            y: 56,
            autoAlpha: 0,
            duration: 0.9,
            ease: 'power3.out',
            scrollTrigger: { trigger: card, start: 'top 90%', once: true },
          }),
        )
      }

      // --- scroll-scrubbed video ---
      let dur = 0
      let want = 0 // target time (s) from scroll
      let cur = 0 // smoothed time (s)
      const onMeta = () => (dur = v.duration || 1.42)
      v.addEventListener('loadedmetadata', onMeta)
      if (v.readyState >= 1) onMeta()
      const onError = () => {
        if (v.src !== ORIGINAL) {
          v.src = ORIGINAL
          v.load()
        }
      }
      v.addEventListener('error', onError)

      const st = ScrollTrigger.create({
        trigger: root.current,
        start: 'top bottom',
        end: 'bottom bottom',
        onUpdate: (self) => (want = self.progress * dur * 0.999),
      })
      const tick = () => {
        if (!dur || reduce) return
        cur += (want - cur) * 0.18
        if (Math.abs(cur - v.currentTime) > 0.004 && !v.seeking) v.currentTime = cur
      }
      gsap.ticker.add(tick)

      return () => {
        gsap.ticker.remove(tick)
        st.kill()
        v.removeEventListener('loadedmetadata', onMeta)
        v.removeEventListener('error', onError)
      }
    },
    { scope: root },
  )

  const { rescue, builds } = services
  return (
    <section id="services" ref={root} className="services" aria-label="Services">
      <div className="services__bg" aria-hidden="true">
        <video ref={video} src={SCRUB} muted playsInline preload="auto" tabIndex={-1} />
        <div className="services__shade" />
      </div>

      <div className="services__inner">
        <article className="card card--rescue">
          <img
            src={siteUrl(`services/card-tall-${mobile ? 'mobile' : 'desktop'}`)}
            alt=""
            loading="lazy"
            decoding="async"
          />
          <div className="card__text card__text--right">
            <h3 className="card__title">{rescue.title}</h3>
            <p>{rescue.text}</p>
            <a className="btn" href={href('rescue')}>{rescue.button}</a>
          </div>
        </article>

        <article className="card card--builds">
          <img src={siteUrl('services/card-short')} alt="" loading="lazy" decoding="async" />
          <div className="card__text card__text--left">
            <span className="eyebrow">{builds.eyebrow}</span>
            <h3 className="card__title">
              {builds.title[0]}
              <br />
              {builds.title[1]}
            </h3>
            <p>{builds.text}</p>
            <a className="btn" href={href('builds')}>{builds.button}</a>
          </div>
        </article>
      </div>
    </section>
  )
}