'use client'

import * as React from "react"
import * as styles from "./DeviceDemo.module.css"
import { DemoLink } from "./LiveDemoLink"
import PhoneHome, { launchFrames } from "./PhoneHome"

/**
 * The engine behind the Phone Demo and Browser Demo blocks (PhoneDemo.js,
 * BrowserDemo.js): a live HTML demo inside a device frame, with notes that
 * follow the screen. Two frames (public/device/), picked with `device`:
 *
 * - phone: an iPhone, laid out at its native 450 x 920. Its screen, 402 x 874
 *   at (24, 23), holds the demo; the status bar and bezel sit on top and never
 *   take taps.
 * - browser: a desktop browser window, laid out at its native 1500 x 860. Its
 *   page area, 1440 x 703 at (30, 123), holds the demo at desktop width; the
 *   window art sits underneath.
 *
 * Either way the frame is scaled as one piece and the demo scrolls inside it.
 *
 * Notes: each one names a part of the demo marked data-annotate="name". On
 * every frame the block finds that part inside the iframe and shows the note
 * only while the part can be seen: on the current screen, not scrolled away,
 * not under the status bar, tab bar or a sheet. That is checked by asking the
 * demo what sits at the part's anchor point, so it works for any demo without
 * knowing how it builds its screens. A screen with no notes shows none.
 *
 * Wide column: notes in the margins with a line to their part. Narrow column:
 * numbered pins on the screen and the notes listed under the phone.
 *
 * Reading inside the iframe needs the demo to be served from this site; a demo
 * elsewhere still shows and works, just without notes.
 *
 * The phone can show its demo three ways, picked with `shows`:
 * - "app": the phone's home screen (PhoneHome.js) with the demo's app icon
 *   among others. Tapping it opens the app from the icon, as a phone does;
 *   the bar at the bottom (swipe up or click) goes back home, and opening it
 *   again picks up where it was. Needs appName and appIcon.
 * - "website": the page in a phone browser, with its address at the bottom.
 * - unset: the demo fills the screen, as blocks did before this option.
 */

const DEVICES = {
  // top: the strip at the top of the screen a part can hide under (status bar).
  phone: { w: 450, h: 920, screen: { x: 24, y: 23, w: 402, h: 874 }, top: 54 },
  browser: { w: 1500, h: 860, screen: { x: 30, y: 123, w: 1440, h: 703 }, top: 0 },
}
const EASE = "cubic-bezier(.2,.9,.25,1)" // app opening and closing
const NOTE_W = 220
const GAP = 32 // between the phone and a note column
const WIDE_PHONE_W = 360

const DeviceDemo = ({
  demo, linkUrl, linkLabel, caption, statusBar = "dark", device = "phone", notes = [],
  shows, appName, appIcon, appColor,
}) => {
  const kind = device === "browser" ? "browser" : "phone"
  const dev = DEVICES[kind]
  const src = demo || linkUrl
  const list = (notes || []).filter((n) => n && n.target && n.title)
  const hasNotes = list.length > 0
  const iconUrl = typeof appIcon === "string" ? appIcon : appIcon?.asset?.url
  const mode = kind !== "phone" ? "plain"
    : shows === "app" && appName && iconUrl ? "app"
    : shows === "website" ? "website"
    : "plain"
  const appBg = appColor || "#ffffff"
  // Parts under the status bar can't be seen; a website starts below it.
  const top = mode === "website" ? 0 : dev.top

  const [showNotes, setShowNotes] = React.useState(true)
  const [frameKey, setFrameKey] = React.useState(0)
  const [started, setStarted] = React.useState(false) // app: has it been launched?
  const [open, setOpen] = React.useState(false) // app: is it on screen?
  const [hint, setHint] = React.useState(true) // app: ring round the icon until first opened
  const [address, setAddress] = React.useState("")

  const stageRef = React.useRef(null)
  const sizerRef = React.useRef(null)
  const deviceRef = React.useRef(null)
  const frameRef = React.useRef(null)
  const linesRef = React.useRef(null)
  const hlRef = React.useRef(null)
  const emptyRef = React.useRef(null)
  const noteRefs = React.useRef([])
  const pinRefs = React.useRef([])
  const itemRefs = React.useRef([])
  const hover = React.useRef(-1)
  const statusRef = React.useRef(null)
  const screenRef = React.useRef(null)
  const homeRef = React.useRef(null)
  const iconRef = React.useRef(null)
  const viewRef = React.useRef(null)
  const innerRef = React.useRef(null)
  const splashRef = React.useRef(null)
  const coverRef = React.useRef(null)
  const openRef = React.useRef(false)
  const demoTone = React.useRef(null)

  // Status bar colour (the home bar at the bottom is drawn with it): light over the home screen, dark over a
  // phone browser, otherwise the demo's own choice or the block's setting.
  const paintTone = React.useCallback(() => {
    const splash = splashRef.current && splashRef.current.style.opacity !== "0"
    const t = mode === "website" ? "dark"
      : mode === "app" && !openRef.current ? "light"
      : mode === "app" && splash ? (isDark(appBg) ? "light" : "dark")
      : demoTone.current || statusBar
    const light = t === "light"
    if (statusRef.current) statusRef.current.dataset.tone = light ? "light" : "dark"
  }, [mode, statusBar, appBg])
  React.useEffect(paintTone, [paintTone])

  // The address shown in the phone browser: this site's host and the page.
  React.useEffect(() => {
    if (mode !== "website" || !src) return
    try {
      const u = new URL(src, window.location.href)
      setAddress((u.host + u.pathname).replace(/\/$/, ""))
    } catch { setAddress(src) }
  }, [mode, src])

  // Tapping a part that has a note flashes the note.
  const onFrameLoad = React.useCallback(() => {
    // An app's frame has no page until it is first opened.
    if (mode === "app" && !frameRef.current?.getAttribute("src")) return
    // The app has loaded behind its launch screen: let it show.
    if (splashRef.current) setTimeout(() => { if (splashRef.current) splashRef.current.style.opacity = 0; paintTone() }, 120)
    let doc
    try { doc = frameRef.current.contentDocument } catch { return }
    if (!doc) return
    // A demo can set the status bar per screen with
    // <html data-status-bar="light|dark">; otherwise the block's setting is used.
    const root = doc.documentElement
    const tone = () => {
      demoTone.current = root.dataset.statusBar || null
      paintTone()
    }
    tone()
    new MutationObserver(tone).observe(root, { attributes: true, attributeFilter: ["data-status-bar"] })
    // Phone browsers float their scrollbar over the page; hide the desktop one.
    if (mode === "website" && doc.head) {
      const css = doc.createElement("style")
      css.textContent = "html{scrollbar-width:none}html::-webkit-scrollbar{display:none}"
      doc.head.append(css)
    }
    doc.addEventListener("click", (e) => {
      const part = e.target.closest?.("[data-annotate]")
      if (!part) return
      list.forEach((n, i) => {
        if (n.target !== part.dataset.annotate) return
        for (const el of [noteRefs.current[i], itemRefs.current[i]]) {
          if (!el) continue
          el.classList.add(styles.flash)
          setTimeout(() => el.classList.remove(styles.flash), 900)
        }
      })
    }, true)
  }, [list.map((n) => n.target).join(), paintTone, mode]) // eslint-disable-line react-hooks/exhaustive-deps

  /* ---- App: open from the icon, back to the home screen ---- */
  const iconBox = () => {
    const s = screenRef.current.getBoundingClientRect()
    const r = iconRef.current.getBoundingClientRect()
    const k = s.width / dev.screen.w
    return { x: (r.left - s.left) / k, y: (r.top - s.top) / k, w: r.width / k, h: r.height / k }
  }
  const showCover = (b, from, to, duration, delay) => {
    const c = coverRef.current
    Object.assign(c.style, { left: `${b.x}px`, top: `${b.y}px`, width: `${b.w}px`, height: `${b.h}px` })
    c.animate([{ opacity: from }, { opacity: to }], { duration: Math.max(1, duration), delay, fill: "both" })
  }
  const launch = () => {
    if (openRef.current) return
    openRef.current = true
    setOpen(true)
    setHint(false)
    if (!started) {
      splashRef.current.style.opacity = 1
      setStarted(true)
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const d = reduce ? 1 : 460
    const b = iconBox()
    const f = launchFrames(b, dev.screen)
    viewRef.current.style.visibility = "visible"
    viewRef.current.animate(f.clip, { duration: d, easing: EASE })
    innerRef.current.animate(f.move, { duration: d, easing: EASE })
    homeRef.current.animate(f.home, { duration: d, easing: EASE, fill: "forwards" })
    showCover(b, 1, 0, d * 0.35, 0)
    setTimeout(paintTone, d / 2)
  }
  const goHome = () => {
    if (!openRef.current) return
    openRef.current = false
    setOpen(false)
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const d = reduce ? 1 : 380
    const b = iconBox()
    const f = launchFrames(b, dev.screen)
    viewRef.current.animate([...f.clip].reverse(), { duration: d, easing: EASE })
    innerRef.current.animate([...f.move].reverse(), { duration: d, easing: EASE })
    const h = homeRef.current.animate([...f.home].reverse(), { duration: d, easing: EASE, fill: "forwards" })
    showCover(b, 0, 1, d * 0.4, d * 0.6)
    h.onfinish = () => { if (!openRef.current && viewRef.current) viewRef.current.style.visibility = "hidden" }
    paintTone()
  }
  // The home bar: a swipe up, or a click.
  const swipe = React.useRef(null)
  const onBarDown = (e) => { swipe.current = e.clientY; e.currentTarget.setPointerCapture?.(e.pointerId) }
  const onBarUp = (e) => { if (swipe.current !== null && swipe.current - e.clientY >= -4) goHome(); swipe.current = null }

  const reset = () => {
    if (mode === "app") {
      openRef.current = false
      setOpen(false)
      setStarted(false)
      demoTone.current = null
      homeRef.current?.getAnimations().forEach((a) => a.cancel())
      if (viewRef.current) viewRef.current.style.visibility = "hidden"
      paintTone()
    }
    setFrameKey((k) => k + 1)
  }

  React.useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    let raf = 0
    let onScreen = false

    const tick = () => {
      raf = 0
      if (!onScreen) return
      raf = requestAnimationFrame(tick)
      update()
    }

    const update = () => {
      // The browser is too wide for notes in the margins: it always uses pins.
      const wide = kind === "phone" && stage.clientWidth >= WIDE_PHONE_W + 2 * (NOTE_W + GAP)
      stage.dataset.layout = hasNotes && wide ? "wide" : "compact"

      const sizer = sizerRef.current
      const s = sizer.clientWidth / dev.w
      deviceRef.current.style.setProperty("--s", s)
      sizer.style.height = `${dev.h * s}px`
      if (!hasNotes) return

      let doc, win
      try { doc = frameRef.current.contentDocument; win = frameRef.current.contentWindow } catch { /* another site */ }
      if (mode === "app" && !openRef.current) doc = null // on the home screen

      const S = stage.getBoundingClientRect()
      const F = frameRef.current.getBoundingClientRect()
      const P = sizer.getBoundingClientRect()
      const k = F.width / dev.screen.w
      const ox = F.left - S.left
      const oy = F.top - S.top
      const placed = { left: [], right: [] }
      let shown = 0
      let lit = null

      list.forEach((n, i) => {
        const loc = doc && win ? locate(doc, win, n.target, top) : null
        const parts = [noteRefs.current[i], pinRefs.current[i], ...linePair(linesRef.current, i)]
        for (const el of parts) if (el) el.style.opacity = loc ? 1 : 0
        const note = noteRefs.current[i]
        if (note) { note.style.pointerEvents = loc ? "auto" : "none"; note.setAttribute("aria-hidden", loc ? "false" : "true") }
        itemRefs.current[i]?.classList.toggle(styles.off, !loc)
        if (!loc) return
        shown++

        const box = { x: ox + loc.r.left * k, y: oy + loc.r.top * k, w: loc.r.width * k, h: loc.r.height * k }
        const side = n.side === "left" ? "left" : "right"
        const ax = clamp(side === "left" ? box.x : box.x + box.w, ox + 4, ox + F.width - 4)
        const ay = oy + loc.y * k
        placed[side].push({ i, ax, ay })
        const pin = pinRefs.current[i]
        if (pin) { pin.style.left = `${ax}px`; pin.style.top = `${ay}px` }
        if (hover.current === i) lit = box
      })

      // Stack each side's notes beside their parts without overlapping.
      const H = stage.clientHeight
      for (const side of ["left", "right"]) {
        let floor = 0
        placed[side].sort((a, b) => a.ay - b.ay).forEach(({ i, ax, ay }) => {
          const note = noteRefs.current[i]
          if (!note) return
          const h = note.offsetHeight
          const top = Math.min(Math.max(ay - h / 2, floor), H - h)
          floor = top + h + 12
          const x = side === "left" ? P.left - S.left - GAP - NOTE_W : P.right - S.left + GAP
          note.style.left = `${x}px`
          note.style.top = `${top}px`
          const sx = side === "left" ? x + NOTE_W : x
          const sy = top + h / 2
          const bend = side === "left" ? sx + 14 : sx - 14
          // Dashed and square-cornered: out from the note, up or down to the
          // part's height, then across to it, with a dot at each end.
          const [path, dot, end] = linePair(linesRef.current, i)
          path?.setAttribute("d", `M${sx} ${sy}H${bend}V${ay}H${ax}`)
          dot?.setAttribute("cx", ax)
          dot?.setAttribute("cy", ay)
          end?.setAttribute("cx", sx)
          end?.setAttribute("cy", sy)
        })
      }

      const hl = hlRef.current
      if (hl) {
        hl.style.opacity = lit ? 1 : 0
        if (lit) Object.assign(hl.style, { left: `${lit.x - 4}px`, top: `${lit.y - 4}px`, width: `${lit.w + 8}px`, height: `${lit.h + 8}px` })
      }
      if (emptyRef.current) emptyRef.current.style.opacity = shown ? 0 : 1
    }

    // Only track the demo while the block is on screen.
    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting
      if (onScreen && !raf) raf = requestAnimationFrame(tick)
    })
    io.observe(stage)
    update()
    return () => { io.disconnect(); if (raf) cancelAnimationFrame(raf) }
  }, [hasNotes, list.length, kind, mode]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!src) return null

  return (
    <figure className={styles.block} data-device={kind} data-notes={showNotes ? "on" : "off"}>
      {hasNotes && (
        <div className={styles.toolbar}>
          <label>
            <input type="checkbox" checked={showNotes} onChange={(e) => setShowNotes(e.target.checked)} /> Show notes
          </label>
          <button type="button" onClick={reset}>Reset demo</button>
        </div>
      )}

      <div className={styles.stage} ref={stageRef} data-layout="compact">
        {hasNotes && (
          <svg className={styles.lines} ref={linesRef} aria-hidden="true">
            {list.map((n, i) => (
              <g key={i}><path /><circle r="2.5" /><circle r="2.5" /></g>
            ))}
          </svg>
        )}

        <div className={styles.phone}>
          <div className={styles.sizer} ref={sizerRef} style={{ aspectRatio: `${dev.w} / ${dev.h}` }}>
            <div className={styles.device} ref={deviceRef} style={{ width: dev.w, height: dev.h }}>
              {kind === "browser" && (
                <img className={styles.window} src="/device/browser-window.svg" alt="" draggable="false" />
              )}
              <div
                className={styles.screen}
                ref={screenRef}
                data-mode={mode}
                style={{ left: dev.screen.x, top: dev.screen.y, width: dev.screen.w, height: dev.screen.h }}
              >
                {mode === "app" ? (
                  <>
                    <div className={styles.homeLayer} ref={homeRef}>
                      <PhoneHome
                        ref={iconRef}
                        appName={appName}
                        appIcon={iconUrl}
                        appColor={appBg}
                        hint={hint}
                        hidden={open}
                        onOpen={launch}
                      />
                    </div>
                    <div className={styles.appView} ref={viewRef} aria-hidden={!open}>
                      <div className={styles.appInner} ref={innerRef}>
                        <iframe
                          key={frameKey}
                          ref={frameRef}
                          src={started ? src : undefined}
                          title={caption || `${appName} app demo`}
                          tabIndex={open ? undefined : -1}
                          onLoad={onFrameLoad}
                        />
                        <div className={styles.splash} ref={splashRef} style={{ background: appBg }}>
                          <img src={iconUrl} alt="" draggable="false" />
                        </div>
                      </div>
                      <div className={styles.iconCover} ref={coverRef} style={{ background: appBg }}>
                        <img src={iconUrl} alt="" draggable="false" />
                      </div>
                    </div>
                    {open && (
                      <button
                        type="button"
                        className={styles.homeButton}
                        onPointerDown={onBarDown}
                        onPointerUp={onBarUp}
                        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && goHome()}
                        aria-label="Go to the home screen"
                        title="Swipe up or click to go home"
                      />
                    )}
                  </>
                ) : (
                  <iframe
                    key={frameKey}
                    ref={frameRef}
                    src={src}
                    title={caption || "Interactive app demo"}
                    loading="lazy"
                    onLoad={onFrameLoad}
                  />
                )}
                {mode === "website" && (
                  <div className={styles.browserBar}>
                    <div className={styles.address}>
                      <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
                      <span>{address}</span>
                    </div>
                    <button type="button" className={styles.reload} onClick={() => setFrameKey((k) => k + 1)} aria-label="Reload the page">
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5" /></svg>
                    </button>
                  </div>
                )}
              </div>
              {kind === "phone" && (
                <>
                  <div className={styles.status} ref={statusRef} data-tone={statusBar === "light" ? "light" : "dark"} aria-hidden="true" />
                  <img className={styles.bezel} src="/device/iphone-bezel.png" alt="" draggable="false" />
                </>
              )}
            </div>
          </div>
        </div>

        {list.map((n, i) => (
          <React.Fragment key={i}>
            <div
              className={styles.note}
              ref={(el) => (noteRefs.current[i] = el)}
              onMouseEnter={() => (hover.current = i)}
              onMouseLeave={() => (hover.current = -1)}
              aria-hidden="true"
            >
              <strong><span className={styles.num}>{i + 1}</span>{n.title}</strong>
              {n.text && <p>{n.text}</p>}
            </div>
            <span className={styles.pin} ref={(el) => (pinRefs.current[i] = el)} aria-hidden="true">{i + 1}</span>
          </React.Fragment>
        ))}

        {hasNotes && <div className={styles.highlight} ref={hlRef} aria-hidden="true" />}
      </div>

      {hasNotes && (
        <>
          <p className={styles.empty} ref={emptyRef} aria-hidden="true">No notes on this screen</p>
          <ol className={styles.list}>
            {list.map((n, i) => (
              <li
                key={i}
                ref={(el) => (itemRefs.current[i] = el)}
                onMouseEnter={() => (hover.current = i)}
                onMouseLeave={() => (hover.current = -1)}
              >
                <strong><span className={styles.num}>{i + 1}</span>{n.title}</strong>
                {n.text && <p>{n.text}</p>}
              </li>
            ))}
          </ol>
        </>
      )}

      <figcaption className={styles.footer}>
        {caption && <span>{caption}</span>}
        <DemoLink demo={demo} linkUrl={linkUrl} linkLabel={linkLabel || "Open demo in a new tab"} />
      </figcaption>
    </figure>
  )
}

/** Where a named part sits in the demo, or null if a visitor can't see it. */
function locate(doc, win, name, top) {
  const el = doc.querySelector(`[data-annotate="${name}"]`)
  if (!el) return null
  const r = el.getBoundingClientRect()
  if (!r.width && !r.height) return null // display: none, e.g. another screen
  const y = r.top + Math.min(r.height / 2, 28)
  if (y < top || y > win.innerHeight - 1) return null
  const x = clamp(r.left + r.width / 2, 1, win.innerWidth - 1)
  const hit = doc.elementFromPoint(x, y) // covered by a sheet, tab bar or status bar?
  if (!hit || !(hit === el || el.contains(hit))) return null
  return { r, y }
}

function linePair(svg, i) {
  const g = svg?.children[i]
  return g ? [...g.children] : []
}

const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi)

/** Whether a #rgb or #rrggbb colour is dark enough to need light text on it. */
function isDark(hex) {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex || "")
  if (!m) return false
  const h = m[1].length === 3 ? m[1].replace(/./g, "$&$&") : m[1]
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
  return 0.299 * r + 0.587 * g + 0.114 * b < 150
}

export default DeviceDemo
