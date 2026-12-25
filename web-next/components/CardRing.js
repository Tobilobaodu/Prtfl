'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { HEADING, INTRO, toCards } from '../lib/collection'
import styles from './CardRing.module.css'

/**
 * A ring of website cards under a heading. Scroll, drag or use the arrow keys
 * to turn it; a card turns over on hover and opens its website on click.
 *
 *   <CardRing ring="archive" />   a true circle of cards
 *   <CardRing ring="fluid" />     loose cards that sway as they pass
 *
 * `heading` (a list of lines), `intro` and `cards` come from the Studio; what is
 * missing is filled in by lib/collection.js. How it moves is lib/cardRing.js. That
 * code and three.js load only here, after the page has appeared.
 */
export default function CardRing({ ring = 'archive', heading, intro, cards }) {
  const sites = useMemo(() => toCards(cards), [cards])
  const root = useRef(null)
  const stage = useRef(null)
  const head = useRef(null)
  const pour = useRef(null)
  const frames = useRef(null)
  const back = useRef(null)
  const say = useRef(null)
  const [plain, setPlain] = useState(false)

  useEffect(() => {
    let stop = null
    let gone = false
    import('../lib/cardRing')
      .then(({ createCardRing }) => {
        if (gone) return
        const el = Object.fromEntries(
          Object.entries({ root, stage, head, pour, frames, back, say }).map(([k, r]) => [k, r.current])
        )
        stop = createCardRing(el, ring, sites)
      })
      // No WebGL, or the code never arrived: plain links instead.
      .catch((e) => {
        console.warn(e)
        if (!gone) setPlain(true)
      })
    return () => {
      gone = true
      stop?.()
    }
  }, [ring, sites])

  return (
    <section ref={root} className={styles.root} data-ring={ring}>
      <div
        ref={stage}
        className={styles.stage}
        data-card-ring=""
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- worked with the arrow keys
        tabIndex={0}
        role="application"
        aria-label="Website cards in a ring. Use the left and right arrow keys to turn it. Press Enter to turn the front card over, and Enter again to open its website."
      />
      <div ref={head} className={styles.head}>
        <h1 className={styles.heading}>
          {(heading?.length ? heading : HEADING).map((line, i) => <span key={i}>{line} </span>)}
        </h1>
        <p className={styles.intro}>{intro || INTRO}</p>
      </div>
      {plain && (
        <ul className={styles.plain}>
          {sites.map((site, i) => (
            <li key={i}><a href={site.src}>{site.name}</a></li>
          ))}
        </ul>
      )}
      <div ref={frames} className={styles.frames} />
      <canvas ref={pour} className={styles.pour} aria-hidden="true" hidden />
      <button ref={back} type="button" className={styles.back} hidden>← Back to the archive</button>
      <div ref={say} className="sr-only" aria-live="polite" />
    </section>
  )
}
