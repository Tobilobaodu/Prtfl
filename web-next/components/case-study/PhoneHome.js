'use client'

import * as React from "react"
import * as styles from "./PhoneHome.module.css"

/**
 * The phone's home screen for a Phone Demo set to show a mobile app
 * (DeviceDemo.js). The demo's app sits among a few generic apps; only it
 * opens. The other icons are drawn here and are decoration: tapping one
 * gives a small shake and a message.
 *
 * Laid out at the phone's screen size, 402 x 874, like the demo itself.
 */

// Generic glyphs, drawn on a 24 x 24 grid in white.
const GLYPHS = {
  photos: '<path d="M3 18l5-6 4 4 3-3 6 5"/><circle cx="16" cy="8" r="2"/>',
  camera: '<rect x="3" y="7" width="18" height="13" rx="3"/><circle cx="12" cy="13.5" r="3.5"/><path d="M8.5 7l1.5-2.5h4L15.5 7"/>',
  weather: '<circle cx="9" cy="8.5" r="3.2"/><path d="M9 2.5v1M3 8.5h1M4.8 4.3l.7.7M13.2 4.3l-.7.7"/><path d="M8 19.5h9a3.5 3.5 0 0 0 .3-7 5 5 0 0 0-9.6 1.4A2.8 2.8 0 0 0 8 19.5z" fill="#fff" stroke="none"/>',
  notes: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4.5"/>',
  maps: '<path d="M12 21s-6-5.6-6-10.5a6 6 0 0 1 12 0C18 15.4 12 21 12 21z"/><circle cx="12" cy="10.5" r="2.2"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
  music: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
  files: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  calculator: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8 7.5h8M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/>',
  phone: '<path d="M5 4h3l2 5-2.5 1.5a11 11 0 0 0 6 6L15 14l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  messages: '<path d="M4 11.5C4 7.4 7.6 4.5 12 4.5s8 2.9 8 7-3.6 7-8 7c-1 0-2-.1-2.9-.4L5 20l1.2-3.3C4.8 15.4 4 13.5 4 11.5z" fill="#fff" stroke="none"/>',
  mail: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/>',
  browser: '<circle cx="12" cy="12" r="8.5"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
}
const BACKGROUNDS = {
  photos: "linear-gradient(135deg,#f6b26b,#e06c9f 55%,#7b6fe0)",
  camera: "linear-gradient(#8e8e93,#5b5b60)",
  weather: "linear-gradient(#4aa3f0,#2364c6)",
  notes: "linear-gradient(#f7c948,#e9a21f)",
  maps: "linear-gradient(#5fd38d,#2a9d63)",
  clock: "#1c1c1e",
  music: "linear-gradient(#ff6b81,#e0284f)",
  files: "linear-gradient(#4f9df7,#1f6fe0)",
  calculator: "linear-gradient(#ff9f43,#f07b14)",
  settings: "linear-gradient(#a2a2a8,#6c6c72)",
  phone: "linear-gradient(#5fe07c,#29b84a)",
  messages: "linear-gradient(#6ae58b,#2fc457)",
  mail: "linear-gradient(#5ab0ff,#1a7cf0)",
  browser: "linear-gradient(#5ac8fa,#1e7ce0)",
}
// The demo's app takes the first spot of the second row.
const GRID = ["calendar", "photos", "camera", "weather", "APP", "notes", "maps", "clock", "music", "files", "calculator", "settings"]
const DOCK = ["phone", "messages", "mail", "browser"]
const label = (k) => k[0].toUpperCase() + k.slice(1)

const PhoneHome = React.forwardRef(function PhoneHome({ appName, appIcon, appColor, hint, hidden, onOpen }, iconRef) {
  const [toast, setToast] = React.useState("")
  const [today, setToday] = React.useState(null)
  const timer = React.useRef(0)

  // The calendar shows today's date; set after mounting so the server and
  // browser render the same thing.
  React.useEffect(() => {
    const d = new Date()
    setToday({ day: d.toLocaleDateString("en", { weekday: "short" }).toUpperCase(), date: d.getDate() })
  }, [])
  React.useEffect(() => () => clearTimeout(timer.current), [])

  const decoy = (e) => {
    e.currentTarget.animate?.(
      [{ transform: "translateX(0)" }, { transform: "translateX(-4px)" }, { transform: "translateX(4px)" }, { transform: "translateX(0)" }],
      { duration: 260 }
    )
    setToast(`Only ${appName} opens in this demo`)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setToast(""), 1600)
  }

  const app = (k, inDock) => {
    if (k === "APP") {
      return (
        <button key={k} type="button" className={styles.app} onClick={onOpen} aria-label={`Open ${appName}`} tabIndex={hidden ? -1 : 0}>
          <span className={styles.ring} data-on={hint ? "true" : "false"}>
            <span className={styles.icon} ref={iconRef} style={{ background: appColor }}>
              {appIcon && <img src={appIcon} alt="" draggable="false" />}
            </span>
          </span>
          <span className={styles.label}>{appName}</span>
        </button>
      )
    }
    return (
      <button key={k} type="button" className={styles.app} onClick={decoy} aria-hidden="true" tabIndex={-1}>
        {k === "calendar" ? (
          <span className={`${styles.icon} ${styles.cal}`}>
            <b>{today?.day}</b>
            <span>{today?.date}</span>
          </span>
        ) : (
          <span className={styles.icon} style={{ background: BACKGROUNDS[k] }}>
            <svg viewBox="0 0 24 24" dangerouslySetInnerHTML={{ __html: GLYPHS[k] }} />
          </span>
        )}
        {!inDock && <span className={styles.label}>{label(k)}</span>}
      </button>
    )
  }

  return (
    <div className={styles.home}>
      <div className={styles.wall} />
      <div className={styles.grid}>{GRID.map((k) => app(k))}</div>
      <div className={styles.search} aria-hidden="true">
        <svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M20 20l-4.8-4.8" /></svg>
        Search
      </div>
      <div className={styles.dock}>{DOCK.map((k) => app(k, true))}</div>
      <div className={styles.toast} data-on={toast ? "true" : "false"} role="status">{toast}</div>
    </div>
  )
})

/** Keyframes for opening the app from its icon box b (reverse them to close). */
export function launchFrames(b, screen = { w: 402, h: 874 }) {
  const k = b.w / screen.w
  return {
    // the app's visible area: from the icon's square to the whole screen
    clip: [
      { clipPath: `inset(${b.y}px ${screen.w - b.x - b.w}px ${screen.h - b.y - b.h}px ${b.x}px round 14px)` },
      { clipPath: "inset(0px 0px 0px 0px round 44px)" },
    ],
    // the app itself: shrunk to the icon's width, centred on it
    move: [
      { transform: `translate(${b.x + b.w / 2 - (screen.w / 2) * k}px, ${b.y + b.h / 2 - (screen.h / 2) * k}px) scale(${k})` },
      { transform: "none" },
    ],
    // the home screen zooms past as the app opens
    home: [{ transform: "scale(1)", opacity: 1 }, { transform: "scale(1.12)", opacity: 0.35 }],
  }
}

export default PhoneHome
