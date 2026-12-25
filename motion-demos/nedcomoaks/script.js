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
    const h = box('.hero'), end = box('.intro').bottom
    return { pic: [0, h.top, h.width, h.height], clip: [0, h.top, h.width, h.bottom], band: end, hero: h.height, intro: end - h.bottom }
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

/* Nedcomoaks design demo: interactions and motion. */

const reduced = { matches: location.hash === '#still' }
const phone = window.matchMedia('(max-width: 767px)')

/* ── Menu overlay: grows out of the menu button ── */

const menu = document.getElementById('menu')
const menuBtn = document.querySelector('.menu-btn')

if (menu && menuBtn) {
  // The menu button stays above the overlay and turns into its close button (see styles.css).
  let closeTimer
  let isOpen = false

  // Circle centre on the button, radius exactly to the farthest corner of the screen.
  const placeCircle = () => {
    const r = menuBtn.getBoundingClientRect()
    const x = r.left + r.width / 2
    const y = r.top + r.height / 2
    const w = window.innerWidth
    const h = window.innerHeight
    const radius = Math.hypot(Math.max(x, w - x), Math.max(y, h - y))
    menu.style.setProperty('--btn-x', `${x}px`)
    menu.style.setProperty('--btn-y', `${y}px`)
    menu.style.setProperty('--r', `${Math.ceil(radius) + 2}px`)
  }

  const open = () => {
    clearTimeout(closeTimer)
    isOpen = true
    placeCircle()
    document.body.classList.add('menu-active', 'menu-open')
    menu.hidden = false
    void menu.offsetWidth
    menu.classList.add('is-open')
    menuBtn.setAttribute('aria-expanded', 'true')
    menuBtn.setAttribute('aria-label', 'Close menu')
  }

  const close = () => {
    isOpen = false
    menu.classList.remove('is-open')
    document.body.classList.remove('menu-open')
    menuBtn.setAttribute('aria-expanded', 'false')
    menuBtn.setAttribute('aria-label', 'Open menu')
    menuBtn.focus({ preventScroll: true })
    // Keep the button above the overlay until the circle has shrunk back into it.
    closeTimer = setTimeout(() => {
      menu.hidden = true
      document.body.classList.remove('menu-active')
    }, reduced.matches ? 0 : 750)
  }

  menuBtn.addEventListener('click', () => (isOpen ? close() : open()))
  window.addEventListener('resize', () => { if (isOpen) placeCircle() })
  document.addEventListener('keydown', (e) => {
    if (!isOpen) return
    if (e.key === 'Escape') { close(); return }
    if (e.key !== 'Tab') return
    // Keep focus on the close button and the menu's links.
    const items = [menuBtn, ...menu.querySelectorAll('a[href]')]
    const first = items[0]
    const last = items[items.length - 1]
    if (!items.includes(document.activeElement)) { e.preventDefault(); first.focus() }
    else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
  })
}

/* ── Headlines rise in word by word ── */

document.querySelectorAll('.split').forEach((el) => {
  let i = 0
  const walk = (node) => {
    ;[...node.childNodes].forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) {
        const frag = document.createDocumentFragment()
        child.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return
          if (/^\s+$/.test(part)) { frag.append(part); return }
          const w = document.createElement('span')
          w.className = 'w'
          const inner = document.createElement('span')
          inner.textContent = part
          inner.style.setProperty('--wi', i++)
          w.append(inner)
          frag.append(w)
        })
        child.replaceWith(frag)
      } else if (child.nodeType === Node.ELEMENT_NODE && child.tagName !== 'BR') {
        walk(child)
      }
    })
  }
  walk(el)
})

/* ── Reveal on scroll ── */

const revealables = document.querySelectorAll('[data-reveal], .split, .disc--pop, .hero__title--ink')
if ('IntersectionObserver' in window && !reduced.matches) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return
      entry.target.classList.add('is-in')
      io.unobserve(entry.target)
    })
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 })
  started.then(() => revealables.forEach((el) => io.observe(el)))
} else {
  revealables.forEach((el) => el.classList.add('is-in'))
}

/* ── Hero: slides, thumbnails and dots ── */

const hero = document.querySelector('.hero')
if (hero) {
  const slides = [...hero.querySelectorAll('.hero__slide')]
  const thumbs = [...hero.querySelectorAll('.hero__thumbs button')]
  const dots = [...hero.querySelectorAll('.hero__dots button')]
  let current = 0
  let timer

  const show = (n) => {
    current = (n + slides.length) % slides.length
    slides.forEach((s, i) => s.classList.toggle('is-active', i === current))
    thumbs.forEach((b) => b.setAttribute('aria-current', String(+b.dataset.slide === current)))
    dots.forEach((b) => b.setAttribute('aria-current', String(+b.dataset.slide === current)))
  }
  const auto = () => {
    clearInterval(timer)
    if (!reduced.matches) timer = setInterval(() => show(current + 1), 7000)
  }
  ;[...thumbs, ...dots].forEach((b) => b.addEventListener('click', () => {
    // A second click on the showing home goes back to the opening view.
    const n = +b.dataset.slide
    show(n === current && thumbs.includes(b) ? 0 : n)
    auto()
  }))
  show(0)
  started.then(auto)

  /* The green disc drifts towards the pointer; the dark copy of the headline is
     clipped to the disc, so the letters it covers turn dark. */
  const stack = hero.querySelector('.hero__stack')
  const disc = hero.querySelector('.disc')
  let tx = 0, ty = 0, x = 0, y = 0, raf
  const tick = () => {
    x += (tx - x) * 0.08
    y += (ty - y) * 0.08
    stack.style.setProperty('--dx', `${x.toFixed(2)}px`)
    stack.style.setProperty('--dy', `${y.toFixed(2)}px`)
    raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.1 ? requestAnimationFrame(tick) : null
  }
  if (!reduced.matches && window.matchMedia('(hover: hover)').matches) {
    hero.addEventListener('pointermove', (e) => {
      if (!disc.classList.contains('is-in')) return
      disc.classList.add('is-settled')
      const r = hero.getBoundingClientRect()
      tx = ((e.clientX - r.left) / r.width - 0.5) * 36
      ty = ((e.clientY - r.top) / r.height - 0.5) * 28
      if (!raf) raf = requestAnimationFrame(tick)
    })
    hero.addEventListener('pointerleave', () => { tx = 0; ty = 0; if (!raf) raf = requestAnimationFrame(tick) })
  }
}

/* ── Highlighted projects carousel ── */

document.querySelectorAll('[data-carousel]').forEach((carousel) => {
  const track = carousel.querySelector('.carousel__track')
  const cards = [...track.children]
  const prev = carousel.querySelector('.carousel__btn--prev')
  const next = carousel.querySelector('.carousel__btn--next')
  let index = 0

  const perView = () => (phone.matches ? 1 : 3)
  const update = () => {
    const max = Math.max(0, cards.length - perView())
    index = Math.min(Math.max(index, 0), max)
    if (!phone.matches) track.style.transform = `translateX(${-index * cards[0].offsetWidth}px)`
    prev.disabled = index === 0
    next.disabled = index === max
    cards.forEach((c, i) => {
      const visible = phone.matches || (i >= index && i < index + perView())
      c.tabIndex = visible ? 0 : -1
    })
  }
  prev.addEventListener('click', () => { index--; update() })
  next.addEventListener('click', () => { index++; update() })
  window.addEventListener('resize', update)
  update()

  // Touch screens: the first tap shows the details, the second follows the link.
  if (!window.matchMedia('(hover: hover)').matches) {
    cards.forEach((card) => card.addEventListener('click', (e) => {
      if (card.classList.contains('is-open')) return
      e.preventDefault()
      cards.forEach((c) => c.classList.toggle('is-open', c === card))
    }))
  }
})

/* ── Ongoing projects: drag sideways with the mouse ── */

document.querySelectorAll('.ongoing__track').forEach((track) => {
  let startX = 0, startScroll = 0, dragging = false, moved = false
  track.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse') return
    dragging = true
    moved = false
    startX = e.clientX
    startScroll = track.scrollLeft
  })
  window.addEventListener('pointermove', (e) => {
    if (!dragging) return
    const dx = e.clientX - startX
    if (Math.abs(dx) > 5 && !moved) { moved = true; track.classList.add('is-dragging') }
    if (moved) track.scrollLeft = startScroll - dx
  })
  window.addEventListener('pointerup', () => {
    if (!dragging) return
    dragging = false
    if (!moved) return
    // Let it settle on the nearest card once the drag ends.
    const cards = [...track.children]
    const pad = parseFloat(getComputedStyle(track).paddingLeft)
    const nearest = cards.reduce((best, c) => (Math.abs(c.offsetLeft - pad - track.scrollLeft) < Math.abs(best.offsetLeft - pad - track.scrollLeft) ? c : best))
    track.scrollTo({ left: nearest.offsetLeft - pad, behavior: reduced.matches ? 'auto' : 'smooth' })
    setTimeout(() => track.classList.remove('is-dragging'), 400)
  })
  track.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    const step = track.children[0].offsetWidth + parseFloat(getComputedStyle(track).columnGap || 0)
    track.scrollBy({ left: e.key === 'ArrowRight' ? step : -step, behavior: reduced.matches ? 'auto' : 'smooth' })
  })
})

/* ── Past projects: load more ── */

const loadMore = document.querySelector('.load-more')
if (loadMore) {
  loadMore.addEventListener('click', () => {
    const more = [...document.querySelectorAll('[data-more][hidden]')]
    more.forEach((card) => { card.hidden = false; card.classList.add('is-new') })
    if (more[0]) more[0].focus({ preventScroll: true })
    loadMore.hidden = true
    document.querySelector('.past__end').hidden = false
  })
}

/* ── Back to top ── */

document.querySelectorAll('.to-top').forEach((b) => b.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: reduced.matches ? 'auto' : 'smooth' })
}))

/* ── Contact form: checks fields as you go; nothing is sent ── */

const form = document.querySelector('.form')
if (form) {
  const rules = {
    'first-name': (v) => (v ? '' : 'Please enter your first name.'),
    'last-name': (v) => (v ? '' : 'Please enter your last name.'),
    phone: (v) => (!v ? 'Please enter a phone number.' : /^[+\d][\d\s()-]{6,}$/.test(v) ? '' : 'That doesn’t look like a phone number.'),
    email: (v) => (!v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'That doesn’t look like an email address.'),
  }
  const check = (input) => {
    const rule = rules[input.name]
    if (!rule) return true
    const msg = rule(input.value.trim())
    const wrap = input.closest('.field')
    wrap.classList.toggle('has-error', !!msg)
    wrap.querySelector('.field__error').textContent = msg
    if (msg) input.setAttribute('aria-describedby', `${input.id}-error`)
    else input.removeAttribute('aria-describedby')
    input.setAttribute('aria-invalid', String(!!msg))
    return !msg
  }
  form.querySelectorAll('input').forEach((input) => {
    input.addEventListener('blur', () => { if (input.value) check(input) })
    input.addEventListener('input', () => { if (input.closest('.has-error')) check(input) })
  })
  form.addEventListener('submit', (e) => {
    e.preventDefault()
    const inputs = [...form.querySelectorAll('input')]
    const bad = inputs.filter((i) => !check(i))
    if (bad.length) { bad[0].focus(); return }
    const name = form.elements['first-name'].value.trim()
    form.innerHTML = `<div class="form-done" role="status" tabindex="-1"><h2 class="h-md">Thanks, ${name.replace(/[<>&"]/g, '')}</h2><p>We’ll be in touch within one working day to answer your question or set up a showing.</p><p>This is a design demo, so nothing was actually sent.</p><button class="btn-send" type="button">Send another</button></div>`
    const done = form.querySelector('.form-done')
    done.focus()
    done.querySelector('button').addEventListener('click', () => { window.location.reload() })
  })
}
