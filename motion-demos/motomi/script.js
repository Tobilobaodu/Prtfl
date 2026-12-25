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
    if (innerWidth < 761) return null // phones get a different picture
    const i = box('.home-hero__bg img'), b = box('.home-hero__bg')
    return { pic: [i.left, i.top, i.width, i.height], clip: [0, b.top, b.width, b.bottom], band: 1e5 }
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

/* Motomi design demo: interactions and motion. */

const reduced = { matches: location.hash === '#still' }

/* ── Header: sticks to the top on a dark glass once the hero scrolls away ── */

const header = document.querySelector('.site-header')
if (header) {
  const onScroll = () => header.classList.toggle('is-stuck', window.scrollY > 140)
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
}

/* ── Services menu (a dropdown on desktop, a sub-list in the phone menu) ── */

const servicesToggle = document.querySelector('.services-toggle')
const servicesMenu = document.getElementById('services-menu')

const setServices = (open) => {
  servicesToggle.setAttribute('aria-expanded', String(open))
  servicesMenu.classList.toggle('is-open', open)
}

if (servicesToggle && servicesMenu) {
  servicesToggle.addEventListener('click', (e) => {
    e.stopPropagation()
    setServices(servicesToggle.getAttribute('aria-expanded') !== 'true')
  })
  document.addEventListener('click', (e) => {
    if (!servicesMenu.contains(e.target)) setServices(false)
  })
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && servicesToggle.getAttribute('aria-expanded') === 'true') {
      setServices(false)
      servicesToggle.focus()
    }
  })
}

/* ── Phone menu ── */

const menuToggle = document.querySelector('.menu-toggle')
const nav = document.getElementById('site-nav')
if (menuToggle && nav) {
  const setMenu = (open) => {
    menuToggle.setAttribute('aria-expanded', String(open))
    nav.classList.toggle('is-open', open)
    document.body.style.overflow = open ? 'hidden' : ''
  }
  menuToggle.addEventListener('click', () => setMenu(menuToggle.getAttribute('aria-expanded') !== 'true'))
  nav.addEventListener('click', (e) => {
    if (e.target.closest('a')) setMenu(false)
  })
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) {
      setMenu(false)
      menuToggle.focus()
    }
  })
  window.matchMedia('(min-width: 761px)').addEventListener('change', () => setMenu(false))
}

/* ── Hero headline: split into words that rise in turn ── */

document.querySelectorAll('.split-words').forEach((el) => {
  const words = el.textContent.trim().split(/\s+/)
  el.setAttribute('aria-label', el.textContent.trim())
  el.innerHTML = words
    .map((w, i) => `<span class="w" aria-hidden="true" style="--w:${i}">${w.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span>`)
    .join(' ')
})

/* ── Scroll reveal ── */

const revealed = document.querySelectorAll('[data-reveal]')
if ('IntersectionObserver' in window && !reduced.matches) {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return
        entry.target.classList.add('is-in')
        io.unobserve(entry.target)
      })
    },
    { rootMargin: '0px 0px -12% 0px' }
  )
  started.then(() => revealed.forEach((el) => io.observe(el)))
} else {
  revealed.forEach((el) => el.classList.add('is-in'))
}

/* ── Parallax: a few layers drift slower than the page ── */

const layers = [...document.querySelectorAll('[data-parallax]')]
if (layers.length && !reduced.matches) {
  let ticking = false
  const update = () => {
    ticking = false
    const vh = window.innerHeight
    layers.forEach((el) => {
      const r = el.parentElement.getBoundingClientRect()
      if (r.bottom < -200 || r.top > vh + 200) return
      const speed = parseFloat(el.dataset.parallax)
      el.style.transform = `translate3d(0, ${(-r.top * speed).toFixed(1)}px, 0)`
    })
  }
  const request = () => {
    if (!ticking) {
      ticking = true
      requestAnimationFrame(update)
    }
  }
  update()
  window.addEventListener('scroll', request, { passive: true })
  window.addEventListener('resize', request)
}

/* ── About: the engine tilts towards the pointer ── */

const tilt = document.querySelector('[data-tilt]')
if (tilt && !reduced.matches && window.matchMedia('(pointer: fine)').matches) {
  const hero = tilt.parentElement
  hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    tilt.style.transform = `perspective(1200px) rotateY(${x * 10}deg) rotateX(${-y * 8}deg) translate(${x * 18}px, ${y * 12}px)`
  })
  hero.addEventListener('pointerleave', () => (tilt.style.transform = ''))
  tilt.style.transition = 'transform 0.6s cubic-bezier(0.2, 0.7, 0.2, 1)'
}

/* ── Forms: required fields, phone format, inline errors ── */

const MESSAGES = {
  name: 'Enter your name',
  phone: 'Enter a phone number we can call',
  date: 'Pick a date',
  subject: 'Tell us what it’s about',
  message: 'Write a message',
}

const checkField = (input) => {
  const field = input.closest('.field')
  const error = field?.querySelector('.field__error')
  let msg = ''
  if (input.validity.valueMissing) msg = MESSAGES[input.name] || 'Fill this in'
  else if (input.validity.patternMismatch) msg = 'Use digits only, at least 7'
  else if (input.type === 'date' && input.value && new Date(input.value) < new Date(new Date().toDateString())) msg = 'Pick a date from today'
  field?.classList.toggle('has-error', Boolean(msg))
  if (error) error.textContent = msg
  input.setAttribute('aria-invalid', String(Boolean(msg)))
  return !msg
}

const validate = (form) => {
  const inputs = [...form.querySelectorAll('input, textarea, select')].filter((i) => i.required || i.pattern)
  const results = inputs.map(checkField)
  const first = inputs[results.indexOf(false)]
  if (first) first.focus()
  return !first
}

document.querySelectorAll('.form').forEach((form) => {
  // Check a field once it has been left, then live while it is corrected.
  form.addEventListener('focusout', (e) => {
    if (e.target.matches('[required], [pattern]') && e.target.value) checkField(e.target)
  })
  form.addEventListener('input', (e) => {
    if (e.target.closest('.has-error')) checkField(e.target)
  })
})

const doneTick =
  '<svg viewBox="0 0 48 48" fill="none" stroke="#ec3d32" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="24" cy="24" r="21" stroke-opacity="0.35"/><path d="M14 25l7 7 13-15"/></svg>'

const escapeHtml = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

/* ── Contact form ── */

const contactForm = document.querySelector('[data-contact]')
if (contactForm) {
  contactForm.addEventListener('submit', (e) => {
    e.preventDefault()
    if (!validate(contactForm)) return
    const name = escapeHtml(contactForm.elements.name.value.trim().split(' ')[0])
    const done = document.createElement('div')
    done.className = 'form-done'
    done.setAttribute('role', 'status')
    done.innerHTML = `${doneTick}<p class="h-section">Thanks, ${name}</p><p>We’ll get back to you within a working day. This is a design demo, so nothing was actually sent.</p><button class="btn btn--white" type="button">Send another</button>`
    contactForm.hidden = true
    contactForm.after(done)
    done.querySelector('button').addEventListener('click', () => {
      contactForm.reset()
      contactForm.hidden = false
      done.remove()
      contactForm.elements.name.focus()
    })
  })
}

/* ── Booking dialog: every "book" button opens it, with its service picked ── */

const dialog = document.getElementById('book')
if (dialog) {
  const panel = dialog.querySelector('[data-book-form]')
  const form = dialog.querySelector('form')
  const original = panel.innerHTML
  let opener = null

  const bind = () => {
    const f = dialog.querySelector('form')
    if (!f) return
    const date = f.elements.date
    date.min = new Date().toISOString().slice(0, 10)
    f.addEventListener('focusout', (e) => {
      if (e.target.matches('[required], [pattern]') && e.target.value) checkField(e.target)
    })
    f.addEventListener('input', (e) => {
      if (e.target.closest('.has-error')) checkField(e.target)
    })
    f.addEventListener('submit', (e) => {
      e.preventDefault()
      if (!validate(f)) return
      const name = escapeHtml(f.elements.name.value.trim().split(' ')[0])
      const service = escapeHtml(f.elements.service.value)
      const when = new Date(f.elements.date.value).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
      panel.innerHTML = `<div class="form-done" role="status">${doneTick}<h2 class="thin" id="book-title">Request received</h2><p>Thanks, ${name}. We’ll call to confirm your ${service.toLowerCase()} on ${when}.</p><p class="modal__sub">This is a design demo, so nothing was actually sent.</p><button class="btn btn--white" type="button" data-close>Done</button></div>`
      panel.querySelector('[data-close]').focus()
    })
  }

  const open = (service, trigger) => {
    opener = trigger
    panel.innerHTML = original
    bind()
    const f = dialog.querySelector('form')
    if (service) {
      const opt = [...f.elements.service.options].find((o) => o.text === service)
      if (opt) f.elements.service.value = opt.value
    }
    dialog.showModal()
    f.elements.name.focus()
  }

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-book]')
    if (trigger) {
      e.preventDefault()
      open(trigger.dataset.book, trigger)
    }
    if (e.target.closest('#book [data-close]')) dialog.close()
  })

  // A click on the backdrop (the dialog itself, outside its inner box) closes it.
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close()
  })
  dialog.addEventListener('close', () => opener?.focus())
  form && bind()
}

/* ── Generators: the + on each card opens its panel ── */

document.querySelectorAll('.gen-card__toggle').forEach((btn) => {
  btn.addEventListener('click', () => {
    const card = btn.closest('.gen-card')
    const panel = document.getElementById(btn.getAttribute('aria-controls'))
    const open = !card.classList.contains('is-open')
    card.classList.toggle('is-open', open)
    btn.setAttribute('aria-expanded', String(open))
    panel.inert = !open
    if (open) panel.querySelector('button')?.focus({ preventScroll: true })
  })
})

/* ── Car care: markers, tooltip and schedule rows light each other up ── */

const car = document.querySelector('.care-map__car')
if (car) {
  const tip = car.querySelector('.tip')
  const rows = [...document.querySelectorAll('.schedule__row[data-part]')]
  const markers = [...car.querySelectorAll('.marker')]

  const show = (i) => {
    const marker = markers[i]
    const row = rows[i]
    markers.forEach((m, n) => m.classList.toggle('is-active', n === i))
    rows.forEach((r, n) => r.classList.toggle('is-active', n === i))
    tip.querySelector('strong').innerHTML = row.querySelector('b').innerHTML
    tip.querySelector('span').textContent = row.querySelector('span:last-child').textContent
    tip.style.left = marker.style.left
    tip.style.top = marker.style.top
    // Keep the tip inside the diagram near its edges.
    const pct = parseFloat(marker.style.left)
    tip.style.translate = pct < 12 ? '45% 0' : pct > 88 ? '-45% 0' : '0 0'
    tip.classList.add('is-shown')
  }

  const hide = () => {
    markers.forEach((m) => m.classList.remove('is-active'))
    rows.forEach((r) => r.classList.remove('is-active'))
    tip.classList.remove('is-shown')
  }

  markers.forEach((m) => {
    const i = Number(m.dataset.part)
    m.addEventListener('pointerenter', () => show(i))
    m.addEventListener('focus', () => show(i))
    m.addEventListener('click', () => show(i))
    m.addEventListener('pointerleave', hide)
    m.addEventListener('blur', hide)
  })

  rows.forEach((r) => {
    const i = Number(r.dataset.part)
    r.addEventListener('pointerenter', () => show(i))
    r.addEventListener('pointerleave', hide)
  })
}

/* ── FAQ: one answer open at a time, with the height animated ── */

const faqs = [...document.querySelectorAll('.faq details')]
faqs.forEach((d) => {
  const summary = d.querySelector('summary')
  summary.addEventListener('click', (e) => {
    e.preventDefault()
    const opening = !d.open
    faqs.forEach((other) => {
      if (other !== d && other.open) close(other)
    })
    if (opening) {
      d.open = true
      requestAnimationFrame(() => d.classList.add('is-open'))
    } else {
      close(d)
    }
  })
})

function close(d) {
  d.classList.remove('is-open')
  const answer = d.querySelector('.faq__answer')
  const done = () => {
    if (!d.classList.contains('is-open')) d.open = false
  }
  if (reduced.matches) done()
  else answer.addEventListener('transitionend', done, { once: true })
}
