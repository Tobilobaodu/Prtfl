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

// Icon buttons opt in with data-cursor="snap-close", "snap-plus", "snap-prev" or
// "snap-next". The X jumps to the button's centre and springs open into a disc
// carrying that icon. The disc covers the button, so it draws the icon itself:
// the X is the close icon, turned 45 degrees it is the menu's plus, and the
// arrows are a chevron.
const SNAP = '[data-cursor^="snap-"]'
// Quicker than LAMBDA, so the X reads as caught rather than drifting in.
const SNAP_LAMBDA = 16
// How far the disc leans from the button's centre towards the pointer.
const SNAP_LEAN = 0.18
// The disc's opening spring. Low damping lets it overshoot once and settle.
const SPRING = 260
const DAMPING = 15
// Disc size: 44px buttons get 60px. 24px ones get 40px, which stays
// clear of the dots beside the slider arrows.
const discSize = (button) => Math.min(84, Math.max(40, Math.round(button * 1.36)))

// Over anything else clickable, and over the project lists (which have their
// own follower, HoverReel's card and "View" pill), the X steps aside instead.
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
 * Over an icon button marked with data-cursor="snap-*" it snaps to the button
 * and opens into a disc (see SNAP above).
 *
 * Fine pointers only: on touch there is no cursor to follow, so it never
 * mounts its listeners and the CSS keeps it hidden.
 *
 * Under prefers-reduced-motion it follows 1:1 with no lag, per the motion
 * policy in globals.css (motion locked to the pointer stays). The snap keeps its
 * easing and spring there, because both stay within the button.
 */
export default function CrossCursor() {
  const ref = useRef(null)
  const discRef = useRef(null)

  useEffect(() => {
    const el = ref.current
    const disc = discRef.current
    if (!el || !disc || !window.matchMedia('(pointer: fine)').matches) return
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
    let button = null
    let open = 0
    let openSpeed = 0

    const setButton = (next) => {
      if (next === button) return
      button = next
      root.classList.toggle('x-snapped', !!button)
      if (!button) delete el.dataset.snap
    }

    // The button can go away under a still pointer: a close button unmounts its
    // dialog, and the last slide disables its arrow.
    const canSnap = (b) => {
      if (!b.isConnected || b.disabled) return false
      const { visibility, pointerEvents } = getComputedStyle(b)
      return visibility === 'visible' && pointerEvents !== 'none'
    }

    // A modal <dialog> (the image lightbox) paints above every z-index, so the X
    // joins it in the top layer as a popover, and leaves again with the pointer.
    const setLayer = (inDialog) => {
      if (!el.showPopover || inDialog === el.hasAttribute('popover')) return
      if (inDialog) {
        el.setAttribute('popover', 'manual')
        el.showPopover()
      } else {
        el.removeAttribute('popover')
      }
    }

    const goHome = () => {
      out = false
      setButton(null)
    }

    const onMove = (e) => {
      if (e.target.closest?.('.logo')) { goHome(); return }
      out = true
      root.classList.add('x-out')
      target = { x: e.clientX, y: e.clientY }
    }

    const onOver = (e) => {
      const snap = e.target.closest?.(SNAP)
      setLayer(!!e.target.closest?.('dialog[open]'))
      setButton(snap && canSnap(snap) ? snap : null)
      el.classList.toggle('is-hidden', !button && !!e.target.closest?.(HIDE))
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

      if (button && !canSnap(button)) setButton(null)

      let goal = out ? target : homePoint()
      if (button) {
        const r = button.getBoundingClientRect()
        const x = r.left + r.width / 2
        const y = r.top + r.height / 2
        goal = { x: x + (target.x - x) * SNAP_LEAN, y: y + (target.y - y) * SNAP_LEAN }
        // Read every frame: the menu button turns from plus to close in place.
        const icon = button.dataset.cursor.slice('snap-'.length)
        if (el.dataset.snap !== icon) {
          el.dataset.snap = icon
          el.style.setProperty('--disc', `${discSize(button.offsetWidth)}px`)
        }
      }

      if (reduce.matches && !button) {
        pos.x = goal.x
        pos.y = goal.y
      } else {
        const k = 1 - Math.exp(-(button ? SNAP_LAMBDA : LAMBDA) * dt)
        pos.x += (goal.x - pos.x) * k
        pos.y += (goal.y - pos.y) * k
      }
      el.style.transform = `translate(${pos.x.toFixed(2)}px, ${pos.y.toFixed(2)}px) translate(-50%, -50%)`

      // Four steps a frame keep the spring steady when frames are slow.
      for (let i = 0; i < 4; i++) {
        openSpeed += (((button ? 1 : 0) - open) * SPRING - openSpeed * DAMPING) * (dt / 4)
        open += openSpeed * (dt / 4)
      }
      disc.style.transform = `translate(-50%, -50%) scale(${Math.max(0, open).toFixed(3)})`

      if (!out && Math.hypot(goal.x - pos.x, goal.y - pos.y) < HOME_EPSILON) {
        root.classList.remove('x-out')
      }
    })

    return () => {
      unsubscribe()
      window.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseover', onOver)
      document.removeEventListener('mouseout', onOut)
      root.classList.remove('x-out', 'x-snapped')
    }
  }, [])

  return (
    <div ref={ref} className="cross-cursor" aria-hidden="true">
      <span ref={discRef} className="cross-cursor-disc" />
      <svg className="cross-cursor-x" viewBox="20 0.5 20 20" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
        {X_PATHS}
      </svg>
      <svg className="cross-cursor-arrow" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" xmlns="http://www.w3.org/2000/svg">
        <path d="M8 4l7 7-7 7" />
      </svg>
    </div>
  )
}
