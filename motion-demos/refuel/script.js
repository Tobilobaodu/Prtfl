/* Inside the card demo: say when the page is ready and where its opening picture sits, and start its motion when told to. */
const framed = window.parent !== window
const waits = framed && location.hash === '#wait'
document.documentElement.classList.toggle('still', location.hash === '#still')
document.documentElement.classList.toggle('wait', waits)
const started = waits
  ? new Promise((go) => window.addEventListener('message', (e) => { if (e.source === window.parent && e.data === 'play') go() }))
  : Promise.resolve()
started.then(() => document.documentElement.classList.remove('wait'))
if (framed) {
  const tell = (data) => window.parent.postMessage(data, '*')
  const box = (s) => document.querySelector(s).getBoundingClientRect()
  const measure = () => {
    const i = box('.mosaic--hero .cut:nth-last-child(2)'), z = i.width / 684
    if (!i.width || i.left + 171 * z > innerWidth - 60) return null
    return { pic: [i.left, i.top, i.width, i.height], clip: [i.left + 171 * z, i.top + 9 * z, i.left + 471 * z, i.top + 308 * z], band: box('.band--home').top }
  }
  window.addEventListener('load', () => {
    let at = null
    try { at = measure() } catch {}
    tell({ site: 'ready', w: document.documentElement.clientWidth, bar: box('.demo-bar').height, ...at })
  })
  // Capture runs before the site's own Escape, which should only close its menu or pop-up.
  const busy = '.menu-btn[aria-expanded=true], .menu-toggle[aria-expanded=true], .services-toggle[aria-expanded=true], .products-toggle[aria-expanded=true], dialog[open], .overlay:not([hidden])'
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !document.querySelector(busy)) tell({ site: 'close' }) }, true)
  document.querySelector('[data-back]').addEventListener('click', (e) => { e.preventDefault(); tell({ site: 'close' }) })
}

// Refuel demo interactions, shared by all four pages. Each part only runs when
// its markup is on the page.

/* ── Mobile menu ── */

const header = document.querySelector('.site-header')
const toggle = document.querySelector('.menu-toggle')
if (header && toggle) {
  toggle.addEventListener('click', () => {
    const open = header.classList.toggle('menu-open')
    toggle.setAttribute('aria-expanded', String(open))
  })
}

/* ── Contact form ──
   A demo, so nothing is sent: check the fields and say so. */

const form = document.querySelector('.message-form')
if (form) {
  const note = form.querySelector('.form-note')
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    const missing = [...form.elements].find(el => el.required && !el.value.trim())
    const badEmail = !form.email.validity.valid
    if (missing || badEmail) {
      note.textContent = missing
        ? `Please fill in your ${missing.name}.`
        : 'Please check your email address.'
      ;(missing || form.email).focus()
      return
    }
    note.textContent = 'Thanks. This is a design demo, so your message was not sent.'
    form.reset()
  })
}
