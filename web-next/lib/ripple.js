/**
 * The way from a card into its website and back.
 *
 * The turned card swells until it fills the screen, its picture and edges
 * swaying together like something seen through moving water, and comes to rest
 * exactly where the real website, already loaded in a frame underneath, takes
 * over. Going back runs the same thing in reverse.
 *
 * The websites are the demos in public/<name>-demo, on this same origin, so
 * the frame can be read and adjusted from here. Two of them hold their opening
 * animation until the card has landed: they look for `data-wait` on the frame
 * and start on its "collection:play" event (see their script.js).
 */

// Seconds: card to full screen, when the page's layout starts to form, until
// all is still. SWELL is the size of the sway as a share of the width.
const RUN = 1.2
const HOLD = 1
const SETTLE = 2
const SWELL = 0.05

// While one of these is open in a website, Escape belongs to it.
const BUSY =
  '.menu-btn[aria-expanded=true], .menu-toggle[aria-expanded=true], .services-toggle[aria-expanded=true], .products-toggle[aria-expanded=true], dialog[open], .overlay:not([hidden])'

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const mix = (a, b, t) => a + (b - a) * t
const ease = (v) => { const x = clamp(v, 0, 1); return x * x * (3 - 2 * x) }
const glide = (v) => { const x = clamp(v, 0, 1); return 1 - (1 - x) ** 3 * (1 + 3 * x) } // leaves gently, arrives very gently
const rgb = (hex) => [1, 3, 5].map((n) => parseInt(hex.slice(n, n + 2), 16) / 255)

const VERTEX = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }'
const FRAGMENT = `precision highp float;
uniform vec2 res, o, pic; uniform float t, amp, px, rad, zoom, ink, bar, band, slope, py;
uniform vec4 box, img, clip, tint; uniform vec3 ground, after, barc; uniform sampler2D pg, cardMap;
// Slow crossing waves, measured in the sheet's own size so they grow with it,
// and a faint ring spreading from the click.
vec2 sway(vec2 p) {
  vec2 c = box.xy + box.zw * .5, q = (p - c) / max(box.z, box.w) * 6.; float d = length(p - o);
  vec2 w = vec2(sin(q.y * 1.1 + t * 2.2) + .45 * sin(q.y * 2.1 + q.x * .8 - t * 1.7), sin(q.x * 1.2 - t * 2.) + .45 * sin(q.x * 2.2 + q.y * .7 + t * 1.5));
  return w * amp + (p - o) / max(d, 1.) * sin(d / max(box.z, 300.) * 13. - t * 5.) * amp * .28 * smoothstep(0., 120., d);
}
float on(float v) { return smoothstep(-.5, .5, v); }
// The website's first moment: demo bar, picture inside its clip, the page's own
// colours around it. Past its edge the picture mirrors, so waves never streak it.
vec3 first(vec2 q) {
  vec2 s = pic * max(img.z / pic.x, img.w / pic.y), m = img.xy + img.zw * .5;
  vec2 uv = ((q - m) / zoom + m - img.xy - (img.zw - s) * vec2(.5, py)) / s;
  vec3 c = mix(texture2D(pg, 1. - abs(1. - mod(uv, 2.))).rgb, tint.rgb, tint.a);
  c = mix(ground, c, on(q.x - clip.x) * on(clip.z - q.x) * on(q.y - clip.y) * on(clip.w - slope * (1. - q.x / res.x) - q.y));
  return mix(barc, mix(c, after, on(q.y - band)), on(q.y - bar));
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, res.y * px - gl_FragCoord.y) / px, P = p + sway(p);
  vec2 h = box.zw * .5, k = abs(P - box.xy - h) - h + rad;
  float d = length(max(k, 0.)) + min(max(k.x, k.y), 0.) - rad, a = 1. - smoothstep(-.75, .75, d);
  vec3 c = first(P);
  if (ink < 1.) c = mix(texture2D(cardMap, clamp((P - box.xy) / box.zw, 0., 1.)).rgb, c, ink);
  gl_FragColor = vec4(c * a, a);
}`
const UNIFORMS = ['res', 'o', 'pic', 't', 'amp', 'px', 'rad', 'zoom', 'ink', 'box', 'img', 'clip', 'tint', 'ground', 'after', 'barc', 'bar', 'band', 'slope', 'py', 'pg', 'cardMap']

/** Sets up the canvas. Null without WebGL; the website then simply appears. */
function createSheet(canvas, pictures) {
  const g = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false })
  if (!g) return null
  const program = g.createProgram()
  for (const [kind, source] of [[g.VERTEX_SHADER, VERTEX], [g.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = g.createShader(kind)
    g.shaderSource(shader, source)
    g.compileShader(shader)
    g.attachShader(program, shader)
  }
  g.linkProgram(program)
  if (!g.getProgramParameter(program, g.LINK_STATUS)) return null
  g.useProgram(program)
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer())
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW)
  const p = g.getAttribLocation(program, 'p')
  g.enableVertexAttribArray(p)
  g.vertexAttribPointer(p, 2, g.FLOAT, false, 0, 0)
  const U = Object.fromEntries(UNIFORMS.map((n) => [n, g.getUniformLocation(program, n)]))
  g.uniform1i(U.pg, 0)
  g.uniform1i(U.cardMap, 1)

  const texture = () => {
    const t = g.createTexture()
    g.bindTexture(g.TEXTURE_2D, t)
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE)
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE)
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR)
    return t
  }
  const upload = (unit, t, source) => {
    g.activeTexture(g.TEXTURE0 + unit)
    g.bindTexture(g.TEXTURE_2D, t)
    g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, source)
  }
  const card = texture()
  const textures = pictures.map((m) => {
    const t = texture()
    m.decode().then(() => { if (!g.isContextLost()) upload(0, t, m) }).catch(() => {})
    return t
  })
  return { g, U, card, textures, upload }
}

export function createRipple(el, { sites, round, pictures, cardFace, onClosed }) {
  const { stage, head, pour, frames, back, say } = el
  const sheet = createSheet(pour, pictures)
  const nav = document.querySelector('.navigation')
  let W = 1
  let H = 1
  let frame = null // the iframe
  let shown = -1 // website in it
  let plan = null // where its picture sits, once it has loaded
  let dir = 0 // 1 opening, -1 closing
  let s = 0 // seconds along the way
  let clock = 0
  let waited = 0
  let from = { x: 0, y: 0 }
  let box = null // the card's box on screen
  const timers = new Set()
  const later = (fn, ms) => {
    const id = setTimeout(() => { timers.delete(id); fn() }, ms)
    timers.add(id)
  }

  const api = {
    busy: false, // from the click until the ring is back
    covers: false, // the website or sheet hides the ring
    card: -1, // card whose website is open
    hasCard: false, // the sheet has taken the card's place
    preload,
    open,
    frame: tick,
    resize(w, h) {
      W = w
      H = h
      if (dir) fit()
    },
    destroy() {
      timers.forEach(clearTimeout)
      dropFrame()
      rest(false)
      back.hidden = true
      pour.hidden = true
      back.removeEventListener('click', close)
      window.removeEventListener('keydown', onKey)
      // No loseContext: React's Strict Mode mounts twice on this same canvas.
    },
  }

  const rest = (v) => { for (const x of [stage, head, nav]) if (x) x.inert = v }
  const onKey = (e) => { if (e.key === 'Escape') close() }
  back.addEventListener('click', close)
  window.addEventListener('keydown', onKey)

  function dropFrame() {
    frame?.remove()
    frame = null
    shown = -1
    plan = null
  }

  /** Starts loading a website out of sight, as soon as its card turns over. */
  function preload(n) {
    if (shown === n) return
    dropFrame()
    shown = n
    const f = document.createElement('iframe')
    frame = f
    f.title = `${sites[n].name} website`
    f.src = sites[n].src
    f.tabIndex = -1
    f.dataset.wait = ''
    f.addEventListener('load', () => { if (f === frame) settleIn(f, n) })
    frames.append(f)
  }

  /** Runs for every page opened inside the frame. */
  function settleIn(f, n) {
    const doc = f.contentDocument
    if (!doc) return
    const home = doc.querySelector('.demo-bar a[href="/"]')
    if (home) {
      home.textContent = 'Back to the archive'
      home.addEventListener('click', (e) => { e.preventDefault(); close() })
    }
    for (const a of doc.querySelectorAll('a[href^="http"]')) {
      a.target = '_blank'
      a.rel = 'noopener noreferrer'
    }
    // Capture runs before the website's own Escape, which should only close its menu.
    f.contentWindow.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !doc.querySelector(BUSY)) close()
    }, true)
    if (plan) return
    let at = null
    try { at = sites[n].land(doc, f.contentWindow) } catch { /* the picture just fades in */ }
    plan = { bar: doc.querySelector('.demo-bar')?.getBoundingClientRect().height ?? 0, ...at }
  }

  function open(card, n, cardBox, x, y) {
    if (api.busy) return
    preload(n)
    Object.assign(api, { busy: true, card, hasCard: false })
    box = cardBox && { ...cardBox }
    from = { x, y }
    s = clock = waited = 0
    rest(true)
    say.textContent = `Opening the ${sites[n].name} website`
    if (!sheet || !box) { reveal(); return }
    dir = 1
    fit()
    skin()
    pour.style.transition = 'none'
    pour.style.opacity = 1
  }

  function reveal() {
    dir = 0
    api.covers = true
    frame.dataset.on = ''
    frame.tabIndex = 0
    delete frame.dataset.wait
    frame.contentWindow.dispatchEvent(new Event('collection:play'))
    frame.focus()
    back.hidden = false
    say.textContent = `${sites[shown].name} website is open`
    pour.style.transition = ''
    pour.style.opacity = 0
    later(() => { if (dir === 0) pour.hidden = true }, 380)
  }

  function close() {
    if (!api.covers || dir) return
    back.hidden = true
    if (!sheet || !box) { finish(); return }
    // The opening picture fades in over the website, then draws back into the card.
    fit()
    skin()
    from = { x: box.x, y: box.y }
    s = SETTLE
    draw()
    pour.hidden = false
    void pour.offsetWidth
    pour.style.opacity = 1
    dir = -1
    s = SETTLE + 0.3
    later(() => { delete frame?.dataset.on }, 360)
  }

  function finish() {
    dir = 0
    Object.assign(api, { busy: false, covers: false, card: -1, hasCard: false })
    pour.hidden = true
    dropFrame()
    rest(false)
    stage.focus({ preventScroll: true })
    say.textContent = 'Back at the archive'
    onClosed()
  }

  function fit() {
    if (!sheet) return
    const px = Math.min(devicePixelRatio, 1.5)
    pour.width = Math.round(W * px)
    pour.height = Math.round(H * px)
    sheet.g.viewport(0, 0, pour.width, pour.height)
  }

  /** The back of the card, as it looks now. */
  const skin = () => sheet.upload(1, sheet.card, cardFace(shown))

  function draw() {
    const { g, U, textures } = sheet
    const site = sites[shown]
    const m = pictures[shown]
    const x = clamp(s / RUN, 0, 1)
    const p = dir < 0 ? 1 - glide(1 - x) : glide(x) // card to full screen
    const k = ease((s - HOLD) / (SETTLE - HOLD - 0.05)) // full screen to the page's layout
    const L = box.x - box.w / 2
    const top = box.y - box.h / 2
    const over = 0.08 * W
    const tall = H * 1.06
    const q = plan?.pic ? plan : { bar: plan ? plan.bar : 36, pic: [0, 0, W, tall], clip: [0, 0, W, 1e5], band: 1e5 }
    const w = mix(box.w, W + 2 * over, p)
    const amp = SWELL * Math.min(w, 1500) * 0.5 * ease(s / 0.45) * (1 - ease((s - 0.6) / (SETTLE - 0.6)))
    const at = [mix(L, 0, p), mix(top, 0, p), mix(box.w, W, p), mix(box.h, tall, p)].map((v, n) => mix(v, q.pic[n], k))
    const X = 0.15 * W
    const Z = 0.15 * H
    const far = (v) => mix(Math.max(H + Z, v), v, k)
    g.activeTexture(g.TEXTURE0)
    g.bindTexture(g.TEXTURE_2D, textures[shown])
    g.uniform2f(U.res, W, H)
    g.uniform2f(U.o, from.x, from.y)
    g.uniform2f(U.pic, m.naturalWidth || 3, m.naturalHeight || 2)
    g.uniform1f(U.t, clock)
    g.uniform1f(U.amp, amp)
    g.uniform1f(U.px, pour.width / W)
    g.uniform1f(U.rad, mix(box.h * round, 40, p))
    g.uniform1f(U.zoom, mix(1.16, 1, k))
    g.uniform1f(U.ink, ease((s - 0.03) / 0.4)) // the card's text melts into the picture
    g.uniform4f(U.box, mix(L, -over, p), mix(top, -over, p), w, mix(box.h, H + 2 * over, p))
    g.uniform4f(U.img, ...at)
    g.uniform4f(U.clip, mix(-X, q.clip[0], k), mix(-Z, q.clip[1], k), mix(W + X, q.clip[2], k), far(q.clip[3]))
    g.uniform1f(U.slope, (q.slope ?? 0) * k)
    g.uniform1f(U.bar, mix(-Z, q.bar, k))
    g.uniform1f(U.band, far(q.band))
    g.uniform3f(U.ground, ...rgb(site.ground))
    g.uniform3f(U.after, ...rgb(site.after))
    g.uniform3f(U.barc, ...rgb(site.bar))
    g.uniform4f(U.tint, ...rgb(site.tint[0]), site.tint[1])
    g.uniform1f(U.py, site.py)
    g.drawArrays(g.TRIANGLES, 0, 3)
  }

  function tick(dt, card) {
    if (!dir) {
      if (card?.box) box = { ...card.box } // the window may be resized while the website is open
      return
    }
    if (!api.hasCard) { // clicked mid-turn: let the card finish turning first
      waited += dt
      if (card && card.flip.x < 0.97 && waited < 1) return
      api.hasCard = true
      waited = 0
      if (card?.box) box = { ...card.box }
      pour.hidden = false
    }
    clock += dt
    s += dt * (dir < 0 ? -1.15 : 1)
    if (dir > 0) {
      if (!plan && waited < 8 && s > HOLD) { s = HOLD; waited += dt } // still loading: the surface keeps moving
      if (s >= SETTLE) {
        s = SETTLE
        draw()
        reveal()
        return
      }
    } else {
      if (s < RUN) api.covers = false
      if (s <= 0) { finish(); return }
    }
    draw()
  }

  pour.hidden = true
  back.hidden = true
  return api
}
