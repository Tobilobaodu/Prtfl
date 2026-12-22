'use client'

import { useEffect, useRef } from 'react'
import { subscribe } from '../lib/ticker'

// How quickly the X closes on its target, per second: 1 - exp(-LAMBDA * dt)
// of the gap each frame. 7.7 matches the reference's 12%-a-frame at 60Hz but
// takes the same ~300ms on a 144Hz display. HoverReel's pill (10) is faster
// and its card (5.5) slower, so the X sits between the two.
const LAMBDA = 7.7
// A dropped frame or a backgrounded tab must not teleport the X.
const MAX_FRAME = 0.1
// Close enough to home to hand back to the logo's own X.
const HOME_EPSILON = 0.5

// The X is only ever dragged: it has no hover state. Over anything clickable,
// and over the project lists (which have their own follower, HoverReel's card
// and "View" pill), it steps aside instead.
const HIDE = 'a, button, [role="button"], label, summary, select, input, textarea, .projects-list, [data-cursor="hide"]'

const X_PATHS = (
  <>
    <path d="M20.5423 5.08242L24.7244 1L40 15.9116L35.8179 19.994L20.5423 5.08242Z" />
    <path d="M35.2756 1.00598L39.4577 5.0884L24.1821 20L20 15.9176L35.2756 1.00598Z" />
  </>
)

/**
 * The X from the logo, following the pointer.
 *
 * It lifts out of the logo (which shows a dashed outline in its place, see
 * Layout and .logo-x-ghost) and trails the cursor. When the pointer is over the
 * logo, inside an iframe, or off the window, it flies back and the logo's own
 * X takes over again.
 *
 * Fine pointers only: on touch there is no cursor to follow, so it never
 * mounts its listeners and the CSS keeps it hidden.
 *
 * Under prefers-reduced-motion it follows 1:1 with no lag, per the motion
 * policy in globals.css (motion locked to the pointer stays).
 */
export default function CrossCursor() {
  const ref = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el || !window.matchMedia('(pointer: fine)').matches) return
    const homeX = document.querySelector('.logo .logo-x')
    if (!homeX) return

    const root = document.documentElement
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')

    const homePoint = () => {
      const r = homeX.getBoundingClientRect()
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
    }

    let out = false
    let target = homePoint()
    const pos = { ...target }
    let last = null

    const goHome = () => { out = false }

    const onMove = (e) => {
      if (e.target.closest?.('.logo')) { goHome(); return }
      out = true
      root.classList.add('x-out')
      target = { x: e.clientX, y: e.clientY }
    }

    const onOver = (e) => {
      el.classList.toggle('is-hidden', !!e.target.closest?.(HIDE))
    }

    // relatedTarget is null when the pointer leaves the window or moves into
    // an iframe (the sandbox demos), where this document stops getting events.
    const onOut = (e) => { if (!e.relatedTarget) goHome() }

    window.addEventListener('mousemove', onMove, { passive: true })
    document.addEventListener('mouseover', onOver, { passive: true })
    document.addEventListener('mouseout', onOut, { passive: true })

    const unsubscribe = subscribe((time) => {
      const dt = last === null ? 0 : Math.min(MAX_FRAME, (time - last) / 1000)
      last = time

      const goal = out ? target : homePoint()
      if (reduce.matches) {
        pos.x = goal.x
        pos.y = goal.y
      } else {
        const k = 1 - Math.exp(-LAMBDA * dt)
        pos.x += (goal.x - pos.x) * k
        pos.y += (goal.y - pos.y) * k
      }
      el.style.transform = `translate(${pos.x.toFixed(2)}px, ${pos.y.toFixed(2)}px) translate(-50%, -50%)`

      if (!out && Math.hypot(goal.x - pos.x, goal.y - pos.y) < HOME_EPSILON) {
        root.classList.remove('x-out')
      }
    })

    return () => {
      unsubscribe()
      window.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseover', onOver)
      document.removeEventListener('mouseout', onOut)
      root.classList.remove('x-out')
    }
  }, [])

  return (
    <div ref={ref} className="cross-cursor" aria-hidden="true">
      <svg viewBox="20 0.5 20 20" fill="#EE550E" xmlns="http://www.w3.org/2000/svg">
        {X_PATHS}
      </svg>
    </div>
  )
}
