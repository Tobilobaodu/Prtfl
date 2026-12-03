'use client'

import * as React from "react"
import * as styles from "./PhoneHome.module.css"

/**
 * The phone's home screen for a Phone Demo set to show a mobile app
 * (DeviceDemo.js). Laid out like a phone's home screen: a weather and a
 * calendar widget, four rows of apps, the search pill and the dock. The
 * demo's app takes the last spot of the last row; only it opens. The other
 * icons are drawn here and are decoration: tapping one gives a small shake
 * and a message.
 *
 * Laid out at the phone's screen size, 402 x 874, like the demo itself.
 */

// Icon art, drawn on a 60 x 60 grid. Generic drawings, not any maker's icons.
const ART = {
  mail: '<rect x="11" y="17" width="38" height="26" rx="3" fill="#fff"/><path d="M12 19l18 13 18-13" fill="none" stroke="#2f8cf3" stroke-width="2.4" stroke-linejoin="round"/>',
  photos: [0, 45, 90, 135, 180, 225, 270, 315]
    .map((a, i) => `<ellipse cx="30" cy="19" rx="6.5" ry="11" fill="${["#f6c445", "#f59a3a", "#ec5a4f", "#d24f9a", "#8b6ad9", "#4d8ee8", "#4cc0d8", "#7ccf5a"][i]}" opacity=".82" transform="rotate(${a} 30 30)"/>`)
    .join(""),
  camera: '<rect x="10" y="20" width="40" height="26" rx="6" fill="#1d1d1f"/><path d="M22 20l3-5h10l3 5z" fill="#1d1d1f"/><circle cx="30" cy="33" r="8.5" fill="none" stroke="#8e8e93" stroke-width="2.6"/><circle cx="43" cy="25" r="1.6" fill="#f5c542"/>',
  weather: '<circle cx="36" cy="22" r="8" fill="#f8d64e"/><path d="M17 42h22a7.5 7.5 0 0 0 .6-15 10 10 0 0 0-19.2 3A6 6 0 0 0 17 42z" fill="#fff"/>',
  notes: '<rect width="60" height="15" fill="#f6c843"/><path d="M0 26h60M0 37h60M0 48h60" stroke="#d9d9de" stroke-width="1.3"/><path d="M6 19h48" stroke="#c9c9cf" stroke-width="1" stroke-dasharray="1.5 2.5"/>',
  reminders: ['#3b82f6', '#ef4444', '#f59e0b']
    .map((c, i) => `<circle cx="14" cy="${16 + i * 14}" r="4.2" fill="none" stroke="${c}" stroke-width="2"/><circle cx="14" cy="${16 + i * 14}" r="2" fill="${c}"/><path d="M23 ${16 + i * 14}h27" stroke="#d4d4d8" stroke-width="1.4"/>`)
    .join(""),
  sketch: '<rect x="27" y="10" width="24" height="22" rx="3" fill="#2ec5e8"/><circle cx="23" cy="36" r="12" fill="#f8794a"/><path d="M11 38c4-14 9-14 9-4s4 8 8-2 7-8 7 0 5 2 11-6" fill="none" stroke="#163b6b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
  books: '<path d="M10 17c7-2 14-1 19 3v24c-5-4-12-5-19-3zM50 17c-7-2-14-1-19 3v24c5-4 12-5 19-3z" fill="#fff"/>',
  store: '<g stroke="#fff" stroke-width="3.6" stroke-linecap="round"><path d="M25 14l12 21M35 14L21 39M15 33h30M40 39l3 6M20 45l-3-3"/></g>',
  podcasts: '<circle cx="30" cy="26" r="15" fill="none" stroke="#fff" stroke-width="3"/><circle cx="30" cy="26" r="8.5" fill="none" stroke="#fff" stroke-width="3"/><circle cx="30" cy="26" r="4" fill="#fff"/><rect x="26.5" y="31" width="7" height="17" rx="3.5" fill="#fff"/>',
  fitness: '<circle cx="30" cy="30" r="19" fill="none" stroke="#fa3a5c" stroke-width="6"/><circle cx="30" cy="30" r="12" fill="none" stroke="#a6f53b" stroke-width="6"/><circle cx="30" cy="30" r="5.5" fill="none" stroke="#34e3d8" stroke-width="5"/>',
  news: '<path d="M14 15h10l22 27v3H36L14 18z" fill="#f43f5e"/><path d="M14 22l14 17v6H14zM46 15v23L32 21v-6z" fill="#f43f5e" opacity=".85"/>',
  settings: '<circle cx="30" cy="30" r="17" fill="#3a3a3c"/>' +
    Array.from({ length: 12 }, (_, i) => `<rect x="28.3" y="9.5" width="3.4" height="6" fill="#3a3a3c" transform="rotate(${i * 30} 30 30)"/>`).join("") +
    '<circle cx="30" cy="30" r="11" fill="#c7c7cc"/><circle cx="30" cy="30" r="4" fill="#3a3a3c"/><path d="M30 30v-11M30 30l9.5 5.5M30 30l-9.5 5.5" stroke="#3a3a3c" stroke-width="2.4"/>',
  phone: '<path d="M19 14h6l3 9-4 3a20 20 0 0 0 10 10l3-4 9 3v6a3 3 0 0 1-3 3C29 44 16 31 16 17a3 3 0 0 1 3-3z" fill="#fff"/>',
  browser: '<circle cx="30" cy="30" r="21" fill="#2a8cf0"/><circle cx="30" cy="30" r="18" fill="none" stroke="#fff" stroke-width=".9" stroke-dasharray="1 2.2"/><path d="M41 19L33 33 27 27z" fill="#f04438"/><path d="M19 41l8-14 6 6z" fill="#fff"/>',
  messages: '<path d="M30 14c-11 0-19 6.6-19 15 0 4.6 2.5 8.7 6.4 11.4L15 47l8.3-3.6c2.1.6 4.4.9 6.7.9 11 0 19-6.6 19-15S41 14 30 14z" fill="#fff"/>',
  music: '<path d="M24 41V19l17-4v21" fill="none" stroke="#fff" stroke-width="3.6" stroke-linejoin="round"/><ellipse cx="20" cy="41" rx="5" ry="4.3" fill="#fff"/><ellipse cx="37" cy="37" rx="5" ry="4.3" fill="#fff"/>',
}
const BG = {
  mail: "linear-gradient(#5bb5ff,#1d73ee)",
  photos: "#fff",
  camera: "linear-gradient(#d8d8dc,#9c9ca1)",
  weather: "linear-gradient(#3d8fe6,#1f5dc0)",
  notes: "#fff",
  reminders: "#fff",
  sketch: "#fff",
  books: "linear-gradient(#ffa23a,#f2701c)",
  store: "linear-gradient(#22b8f8,#1a6ff0)",
  podcasts: "linear-gradient(#c26cf2,#8a37d6)",
  fitness: "#111",
  news: "#fff",
  settings: "linear-gradient(#e3e3e6,#9e9ea3)",
  phone: "linear-gradient(#64e27a,#22b545)",
  browser: "#fff",
  messages: "linear-gradient(#64e27a,#22b545)",
  music: "linear-gradient(#ff5d73,#ee2a45)",
}
const NAMES = { store: "App Store", sketch: "Freeform" }
// Four rows of four; the demo's app ("APP") takes the open spot at the end.
const GRID = [
  "calendar", "mail", "photos", "camera",
  "weather", "notes", "reminders", "sketch",
  "books", "store", "podcasts", "folder",
  "fitness", "news", "settings", "APP",
]
const DOCK = ["phone", "browser", "messages", "music"]
const FOLDER = ["#3d8fe6", "#22b8f8", "#ff5d73", "#4cc0d8", "#f8b13a", "#64e27a", "#fff", "#e3e3e6", "#1d1d1f"]
const label = (k) => NAMES[k] || k[0].toUpperCase() + k.slice(1)

/** Today's month as weeks of day numbers, blanks before the 1st. */
function monthOf(d) {
  const first = new Date(d.getFullYear(), d.getMonth(), 1).getDay()
  const days = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
  const cells = [...Array(first).fill(0), ...Array.from({ length: days }, (_, i) => i + 1)]
  while (cells.length % 7) cells.push(0)
  return cells
}

const PhoneHome = React.forwardRef(function PhoneHome({ appName, appIcon, appColor, hint, hidden, onOpen }, iconRef) {
  const [toast, setToast] = React.useState("")
  const [today, setToday] = React.useState(null)
  const timer = React.useRef(0)

  // The calendars show today's date; set after mounting so the server and
  // browser render the same thing.
  React.useEffect(() => {
    const d = new Date()
    setToday({
      day: d.toLocaleDateString("en", { weekday: "short" }).toUpperCase(),
      date: d.getDate(),
      month: d.toLocaleDateString("en", { month: "long" }).toUpperCase(),
      cells: monthOf(d),
    })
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

  const icon = (k) => {
    if (k === "calendar") {
      return (
        <span className={`${styles.icon} ${styles.cal}`}>
          <b>{today?.day}</b>
          <span>{today?.date}</span>
        </span>
      )
    }
    if (k === "folder") {
      return (
        <span className={`${styles.icon} ${styles.folder}`}>
          {FOLDER.map((c, i) => <i key={i} style={{ background: c }} />)}
        </span>
      )
    }
    return (
      <span className={styles.icon} style={{ background: BG[k] }}>
        <svg viewBox="0 0 60 60" dangerouslySetInnerHTML={{ __html: ART[k] }} />
      </span>
    )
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
        {icon(k)}
        {!inDock && <span className={styles.label}>{k === "folder" ? "Productivity" : label(k)}</span>}
      </button>
    )
  }

  return (
    <div className={styles.home}>
      <div className={styles.wall} />
      <div className={styles.grid}>
        <button type="button" className={styles.widgetCell} onClick={decoy} aria-hidden="true" tabIndex={-1}>
          <span className={`${styles.widget} ${styles.weatherW}`}>
            <span className={styles.place}>San Francisco</span>
            <span className={styles.temp}>18°</span>
            <span className={styles.sky}>
              <svg viewBox="0 0 24 24"><circle cx="15" cy="8" r="3.4" fill="#f8d64e" /><path d="M6 17h9a3.2 3.2 0 0 0 .3-6.4 4.3 4.3 0 0 0-8.3 1.3A2.6 2.6 0 0 0 6 17z" fill="#fff" /></svg>
              Partly Cloudy
              <br />H:21° L:12°
            </span>
          </span>
          <span className={styles.label}>Weather</span>
        </button>
        <button type="button" className={styles.widgetCell} onClick={decoy} aria-hidden="true" tabIndex={-1}>
          <span className={`${styles.widget} ${styles.calW}`}>
            <b>{today?.month}</b>
            <span className={styles.month}>
              {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => <i key={`h${i}`} data-weekend={i === 0 || i === 6}>{d}</i>)}
              {today?.cells.map((n, i) => (
                <i key={i} data-weekend={i % 7 === 0 || i % 7 === 6} data-today={n === today.date}>{n || ""}</i>
              ))}
            </span>
          </span>
          <span className={styles.label}>Calendar</span>
        </button>
        {GRID.map((k) => app(k))}
      </div>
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
