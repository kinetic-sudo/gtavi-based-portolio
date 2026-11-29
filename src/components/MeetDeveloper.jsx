import { useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { meet, LINKS } from '../content'
import { siteUrl } from '../lib/siteAssets'
import { useIsMobile } from '../lib/heroAssets'
import '../../src/section.css'

gsap.registerPlugin(useGSAP, ScrollTrigger)

const href = (k) => (LINKS && LINKS[k]) || '#'

// Meet the Developer. It sits behind the hero: as the hero shrinks and fades, this scene is what shows
// through. The scene is pinned (CSS sticky) and the cards scroll up over it while it darkens.
export default function MeetDeveloper() {
  const root = useRef(null)
  const mobile = useIsMobile()

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      // the scene darkens as the cards come up over it
      gsap.fromTo(
        '.meet__scene-dim',
        { opacity: 0 },
        {
          opacity: 0.8,
          ease: 'none',
          scrollTrigger: { trigger: '.meet__cards', start: 'top bottom', end: 'top 15%', scrub: true },
        },
      )
      // the scene's own text drifts up and fades as it is covered
      gsap.to('.meet__scene-text, .meet__play', {
        y: -40,
        opacity: 0,
        ease: 'none',
        scrollTrigger: { trigger: '.meet__cards', start: 'top 90%', end: 'top 40%', scrub: true },
      })
      // cards rise in as they enter
      gsap.utils.toArray('.meet .card').forEach((card) =>
        gsap.from(card, {
          y: 56,
          autoAlpha: 0,
          duration: 0.9,
          ease: 'power3.out',
          scrollTrigger: { trigger: card, start: 'top 90%', once: true },
        }),
      )
    },
    { scope: root },
  )

  return (
    <section id="meet" ref={root} className="meet" aria-labelledby="meet-title">
      <div className="meet__scene">
        <img className="meet__scene-img" src={siteUrl('meet-the-developer/scene')} alt="" />
        <div className="meet__scene-dim" />
        <div className="meet__scene-text">
          <span className="eyebrow">{meet.scene.eyebrow}</span>
          <h2 id="meet-title">{meet.scene.title}</h2>
        </div>
        <button type="button" className="meet__play" aria-label={`${meet.scene.eyebrow}: ${meet.scene.title}`}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" /></svg>
        </button>
      </div>

      <div className="meet__cards">
        <article className="card card--featured">
          <img
            src={siteUrl(`meet-the-developer/featured-${mobile ? 'mobile' : 'desktop'}`)}
            alt=""
            loading="lazy"
            decoding="async"
          />
          <div className="card__text">
            <span className="eyebrow">{meet.featured.eyebrow}</span>
            <h3 className="card__title">{meet.featured.title}</h3>
            <a className="btn" href={href('featured')}>{meet.featured.button}</a>
          </div>
        </article>

        <div className="meet__grid">
          {meet.projects.map((p, i) => (
            <article key={p.title} className="card card--project">
              <img src={siteUrl(`meet-the-developer/card-${i + 1}`)} alt="" loading="lazy" decoding="async" />
              <div className="card__text">
                <span className="eyebrow">{p.eyebrow}</span>
                <h3 className={`card__title${p.title.length > 20 ? ' card__title--small' : ''}`}>{p.title}</h3>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}