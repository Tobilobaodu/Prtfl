import * as T from 'three'
import { subscribe } from './ticker'
import { CARD_TEXT, CTA_LABEL } from './collection'
import { createRipple } from './ripple'

/**
 * The ring of cards on the Collection of websites page, drawn with three.js.
 * CardRing.js owns the markup; this owns everything that moves.
 *
 * Two rings share it:
 *   archive  a true circle, each card facing outwards, that deals out on load
 *   fluid    cards that face you, each swaying on its own spring
 *
 * Scroll, drag or the arrow keys turn it. A card turns over when the pointer
 * rests on it, and a click opens its website (ripple.js draws that change).
 * It keeps moving under prefers-reduced-motion; see the motion policy in
 * app/globals.css.
 */

const N = 10 // cards
const STEP = (2 * Math.PI) / N
const RAD = Math.PI / 180
const FOV = 30
const TILT = { archive: 4, fluid: 6 } // degrees

/* Real pixels, the same on both sides of a card. The gap is between cards in the
   archive ring. Windows wider than GROW.from enlarge the lot, evenly, up to
   GROW.most times at GROW.to. A window too short to fit the ring under the
   heading makes it smaller. */
const CARD = { w: 200, h: 252, gap: 40 }
const GROW = { from: 1440, to: 2560, most: 1.5 }

/* Archive ring: scroll feel. */
const PUSH = 0.18 // speed added per wheel pixel
const TOP = 180 // top speed
const KEEP = 0.92 // speed kept per 60Hz frame
const TURN = 0.00063 * 1.8 // radians per unit of travel
const BOW = 0.18 // how far a card bends at top speed, as a share of its height

/* Fluid ring. Speeds are in screen pixels a second. */
const WHEEL = 1.15
const GLIDE = 2.3
const DRAG_GLIDE = 11
const DRAG = 1.5
const THROW = 190 // ms
const FAST = 2400 // speed that gives the full turn and lean
const SWAY = 18 // resting lean, in degrees, on a wave three cards long
const SCATTER = [-0.053, 0.043, -0.024, 0.057, -0.048, 0.029, -0.038, 0.053] // up/down offset, share of card height
const STIFF = 70
const DAMP = 9
const INTRO = 1150 // ms

/* Turning a card over: spring, damping, how long the pointer must rest (ms),
   clear space beside an open card. */
const FLIP = { k: 62, d: 11.5, wait: 90, gap: 22 }
const ROUND = 5 / 252 // corner, as a share of the card's height

/* The back. All in real pixels on a 200 x 252 card. Spacing is in em: the design is set in the slightly
   wider text cut of the font, and this brings the lines to the same length. */
const BACK = {
  left: 12, top: 28.5, bottom: 15.8, column: 148,
  kind: { weight: 500, size: 9, spacing: 0.017 },
  name: { weight: 700, size: 20, spacing: -0.007 },
  about: { weight: 700, size: 12, spacing: 0.027, line: 14 },
  link: { weight: 500, size: 12, spacing: 0.018 },
}
const ORANGE = '#ee550e'

const FONT = '"Neue Haas Display", Inter, sans-serif'

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const mix = (a, b, t) => a + (b - a) * t
const wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI))
const mod = (a, n) => ((a % n) + n) % n
const near = (rate, dt) => 1 - Math.exp(-rate * dt)
const deep = (a) => mix(0.55, 1, (1 + Math.cos(a)) / 2)
const spring = () => ({ x: 0, v: 0 })
const pull = (s, to, k, d, dt) => {
  s.v += ((to - s.x) * k - s.v * d) * dt
  s.x += s.v * dt
}

const VERTEX = `uniform float bow; uniform vec2 size; varying vec2 u;
void main() {
  u = uv; vec3 p = vec3(position.xy * size, 0.);
  p.y += sin(uv.x * 3.14159) * bow * size.y; // bends with speed
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}`

// front, was: the card's website and the one it is changing from (swp runs 0 to
// 1). back shows once rev is up; until then the far side repeats the front, so
// text never reads mirrored.
const FRAGMENT = `uniform sampler2D front, back, was; uniform vec2 size; uniform vec3 bg;
uniform float rad, fade, swp, blur, shade, alpha, rev; varying vec2 u;
void main() {
  vec2 q = abs((u - .5) * size) - size * .5 + rad;
  float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - rad;
  float a = (1. - smoothstep(-fwidth(d) - 2. * blur, 0., d)) * alpha;
  if (a < .01) discard;
  vec2 w = u; if (!gl_FrontFacing) w.x = 1. - w.x;
  vec3 sum = vec3(0.); float n = 0., b = min(1., blur);
  for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) {
    vec2 o = vec2(float(i), float(j)); float g = exp(-dot(o, o) * .35);
    vec2 z = w + o * blur * .8 / size;
    vec3 t = texture2D(front, z, b).rgb;
    if (swp < 1.) t = mix(texture2D(was, z, b).rgb, t, swp);
    sum += g * t; n += g;
  }
  vec3 c = sum / n;
  if (!gl_FrontFacing && rev > 0.) c = mix(c, texture2D(back, w).rgb, rev);
  gl_FragColor = vec4(mix(c, bg, fade) * shade, a);
}`

/**
 * @param {object} el  root, stage, head, pour, frames, back and say elements
 * @param {'archive'|'fluid'} ring
 * @param {object[]} sites  the cards, from toCards() in collection.js
 * @returns {() => void} stops everything and gives the page back
 * @throws when WebGL is not available
 */
export function createCardRing(el, ring, sites) {
  const { stage, head } = el
  const fluid = ring === 'fluid'
  const ren = new T.WebGLRenderer({ antialias: true, alpha: true })
  const listeners = new AbortController()
  const on = (target, type, fn, options) => target.addEventListener(type, fn, { signal: listeners.signal, ...options })
  let dead = false

  const cam = new T.PerspectiveCamera(FOV, 1, 10, 20000)
  const scene = new T.Scene()
  const X = new T.Vector3(1, 0, 0)
  const Y = new T.Vector3(0, 1, 0)
  const Z = new T.Vector3(0, 0, 1)
  const q1 = new T.Quaternion()
  const v3 = new T.Vector3()
  ren.setPixelRatio(Math.min(devicePixelRatio, 2))
  stage.append(ren.domElement)

  /* ── The faces: one front and one back per website, drawn on canvases ── */

  const picture = (src) => {
    const m = new Image()
    m.src = src
    return m
  }
  const fronts = sites.map((s) => (s.front ? picture(s.front) : null))
  const logos = sites.map((s) => (s.front ? [] : s.logo.map((l) => picture(l.src))))
  const pictures = sites.map((s) => picture(s.picture ?? ''))
  const face = (w, h) => {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const texture = new T.CanvasTexture(canvas)
    texture.anisotropy = 8
    return { canvas, c: canvas.getContext('2d'), texture }
  }
  const faces = sites.map(() => ({ front: face(800, 1008), back: face(1000, 1260) }))
  const backs = sites.map(() => ({ w: CARD.w, h: CARD.h, hot: false, link: null })) // as last drawn, in screen pixels

  const inked = (image, ink) => {
    const v = document.createElement('canvas')
    v.width = image.naturalWidth
    v.height = image.naturalHeight
    const c = v.getContext('2d')
    c.drawImage(image, 0, 0)
    c.globalCompositeOperation = 'source-in'
    c.fillStyle = ink
    c.fillRect(0, 0, v.width, v.height)
    return v
  }

  function printFront(n) {
    const { c, texture } = faces[n].front
    const design = fronts[n]
    c.setTransform(4, 0, 0, 4, 0, 0)
    c.fillStyle = design ? '#161616' : '#ecf0f1'
    c.fillRect(0, 0, 200, 252)
    if (design?.naturalWidth) {
      // Fills the card, trimming whatever does not fit its shape.
      const k = Math.max(200 / design.naturalWidth, 252 / design.naturalHeight)
      const w = design.naturalWidth * k
      const h = design.naturalHeight * k
      c.imageSmoothingQuality = 'high'
      c.drawImage(design, (200 - w) / 2, (252 - h) / 2, w, h)
    } else if (!design) {
      sites[n].logo.forEach(({ x, y, w, ink }, i) => {
        const m = logos[n][i]
        if (!m.complete || !m.naturalWidth) return
        c.drawImage(ink ? inked(m, ink) : m, x, y, w, (w * m.naturalHeight) / m.naturalWidth)
      })
      c.fillStyle = '#1d1c1c'
      c.font = `700 13px ${FONT}`
      CARD_TEXT.forEach((line, i) => c.fillText(line, 16, 207.5 + i * 14))
    }
    texture.needsUpdate = true
  }

  /** Breaks text into lines that fit `width`; past `most` it ends in an ellipsis. */
  function wrapText(c, text, width, most) {
    const lines = []
    let line = ''
    for (const word of text.split(/\s+/).filter(Boolean)) {
      const longer = line ? `${line} ${word}` : word
      if (line && c.measureText(longer).width > width) {
        lines.push(line)
        line = word
      } else line = longer
    }
    if (line) lines.push(line)
    if (lines.length <= most) return lines
    let end = lines[most - 1]
    while (end.includes(' ') && c.measureText(`${end}…`).width > width) end = end.slice(0, end.lastIndexOf(' '))
    return [...lines.slice(0, most - 1), `${end}…`]
  }

  /**
   * The back, the same on every card: category, name, description, link. Drawn
   * for the size the card opens to, at twice the screen's own pixels.
   */
  function printBack(n, { w, h, hot } = backs[n]) {
    const { canvas, c, texture } = faces[n].back
    const { kind, name, about } = sites[n]
    const k = Math.min(2 * ren.getPixelRatio(), 1600 / w)
    const cw = Math.round(w * k)
    const ch = Math.round(h * k)
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw
      canvas.height = ch
      texture.dispose() // a texture cannot change size
    }
    const type = ({ weight, size, spacing }, colour) => {
      c.font = `${weight} ${size}px ${FONT}`
      c.letterSpacing = `${spacing * size}px`
      c.fillStyle = colour
    }
    const m = w / 200
    const x = BACK.left * m
    const top = BACK.top * m
    const foot = h - BACK.bottom * m // the bottom of the link's line
    const column = Math.min(BACK.column, w - 2 * x)
    c.setTransform(k, 0, 0, k, 0, 0)
    c.fillStyle = '#161616'
    c.fillRect(0, 0, w, h)

    type(BACK.kind, ORANGE)
    c.fillText(kind ?? '', x, top + 6.5)
    type(BACK.name, '#fff')
    c.fillText(wrapText(c, name, w - 2 * x, 1)[0] ?? '', x, top + 28.5)
    type(BACK.about, '#a3a3a3')
    const most = Math.max(1, Math.floor((foot - 30 - top - 47.5) / BACK.about.line) + 1)
    wrapText(c, about, column, most).forEach((line, i) => c.fillText(line, x, top + 47.5 + i * BACK.about.line))

    type(BACK.link, hot ? ORANGE : '#fff')
    c.fillText(CTA_LABEL, x, foot - 4.2)
    const long = c.measureText(CTA_LABEL).width
    c.fillRect(x, foot - 0.6, long, 0.6)
    backs[n] = { w, h, hot, link: { x: x - 6, y: foot - 20, w: long + 12, h: 28 } }
    texture.needsUpdate = true
  }

  const print = () => sites.forEach((_, n) => { printFront(n); printBack(n) })

  // Nothing moves until the fonts and logos are in, or 2.5s have passed.
  let born = null
  const show = () => {
    if (dead) return
    print()
    size()
    born ??= performance.now()
  }
  const fonts = [400, 500, 700].map((w) => document.fonts.load(`${w} 16px "Neue Haas Display"`))
  Promise.all([...fonts, ...[...fronts, ...logos.flat()].filter(Boolean).map((m) => m.decode().catch(() => {}))]).then(show, show)
  const showTimer = setTimeout(() => { if (born === null) show() }, 2500)

  /* ── The cards ── */

  const geometry = new T.PlaneGeometry(1, 1, 24, 24)
  // Raw values: the shader works in the screen's own colours.
  const bg = new T.Color().setRGB(249 / 255, 249 / 255, 248 / 255)
  const cards = Array.from({ length: N }, (_, i) => {
    const site = i % sites.length
    const uniforms = {
      front: { value: faces[site].front.texture },
      back: { value: faces[site].back.texture },
      was: { value: faces[site].front.texture },
      size: { value: new T.Vector2(1, 1) },
      bg: { value: bg },
    }
    for (const k of ['bow', 'rad', 'fade', 'blur', 'rev']) uniforms[k] = { value: 0 }
    for (const k of ['swp', 'shade', 'alpha']) uniforms[k] = { value: 1 }
    const mesh = new T.Mesh(geometry, new T.ShaderMaterial({
      vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms, transparent: true, side: T.DoubleSide, depthTest: !fluid,
    }))
    mesh.frustumCulled = false
    scene.add(mesh)
    return {
      i, mesh, u: uniforms, site, laps: 0,
      turn: spring(), lean: spring(), lift: spring(), px: spring(), py: spring(), flip: spring(), part: spring(),
      rest: new T.Matrix4(), // where it sits in the ring
      edge: null, // its left and right on screen there
      box: null, // its box on screen when turned over
    }
  })

  /* ── Layout ── */

  let W = 1
  let H = 1
  let L = null
  const floorY = () => H - (W < 600 ? 142 : fluid ? 84 : 74)
  const depth = () => H / 2 / Math.tan((FOV * Math.PI) / 360)
  const textBottom = () => head.getBoundingClientRect().bottom - stage.getBoundingClientRect().top

  /** The ring's shape for cards `h` tall, and the room left under the heading. */
  function measure(h) {
    const tilt = TILT[ring] * RAD
    const D = depth()
    const slim = W / H < 1.1 // on phones the sides run off the screen
    const l = fluid
      ? { R: h * (slim ? 1.35 : 1.77), E: slim ? 1.1 : 0.62, h, cy: H / 2 - (floorY() - h * 0.55), tilt }
      : {
          // A true circle, just wide enough for the gap.
          R: ((CARD.gap * h) / CARD.h + ((h * CARD.w) / CARD.h) * Math.cos(STEP / 2)) / (2 * Math.sin(STEP / 2)),
          E: 1, h, cy: H / 2 - (floorY() - h * 0.5), tilt,
        }
    let highest = -1e9
    for (let a = 0; a <= 3.2; a += 0.2) {
      const z = l.E * (l.R * Math.cos(a) - l.R)
      const half = fluid ? h * deep(a) * 0.56 : h * 0.5
      highest = Math.max(highest, ((l.cy - z * Math.sin(tilt) + half) * D) / (D - z * Math.cos(tilt)))
    }
    return { l, room: H / 2 - highest - textBottom() - (fluid ? 14 : 8) }
  }
  function layout() {
    let h = CARD.h * mix(1, GROW.most, clamp((W - GROW.from) / (GROW.to - GROW.from), 0, 1))
    while (h > 90 && measure(h).room < 0) h -= 2
    const { l, room } = measure(h)
    l.cy += Math.max(0, room) / 2 // centred in what is left
    return l
  }

  /** Puts a card at angle `a` of the ring; returns its height and fade. */
  function place(mesh, a) {
    const { R, E, h, cy, tilt } = L
    if (fluid) {
      mesh.position.set(R * Math.sin(a), 0, E * (R * Math.cos(a) - R)).applyAxisAngle(X, tilt)
      mesh.position.y += cy
      mesh.quaternion.setFromAxisAngle(Y, 0.4 * Math.sin(a))
      return { h: h * deep(a), fade: 0.225 * (1 - Math.cos(a)) }
    }
    mesh.position.set(R * Math.sin(a), 0, R * Math.cos(a) - R).applyAxisAngle(X, tilt)
    mesh.position.y += cy
    mesh.quaternion.setFromAxisAngle(X, tilt).multiply(q1.setFromAxisAngle(Y, a))
    return { h, fade: 0.31 * (1 - Math.cos(a)) }
  }

  function size() {
    W = Math.max(1, stage.clientWidth)
    H = Math.max(1, stage.clientHeight)
    ren.setSize(W, H, false)
    cam.aspect = W / H
    cam.position.z = depth()
    cam.updateProjectionMatrix()
    ripple.resize(W, H)
    L = layout()
  }

  /* ── Turning the ring ── */

  let ang = 0
  let speed = 0 // archive
  let goal = null // archive: where an arrow key or click is taking it
  let target = 0 // fluid: where it is heading
  let throwX = 0 // fluid: drag speed
  let drag = null
  let t0 = null
  let last = 0
  let bow = 0
  const mouse = { on: false, x: 0, y: 0, amt: 0, nx: 0, ny: 0 }

  // Radians per pixel of travel in the fluid ring.
  const perPixel = () => STEP / (W <= 480 ? (W / 3) * 1.15 : W <= 1024 ? (W / 3) * 1.265 : (Math.min(W, 1440) / 4) * 0.92)
  const nudge = (d) => {
    chosen = -1
    if (fluid) { target += d * WHEEL * perPixel(); return }
    goal = null
    speed = clamp(speed + d * PUSH, -TOP, TOP)
  }
  const step = (d) => {
    chosen = -1
    if (fluid) target = (Math.round(target / STEP) + d) * STEP
    else { goal = (Math.round((goal ?? ang) / STEP) + d) * STEP; speed = 0 }
  }
  const bringForward = (i) => {
    const to = ang + wrap(i * STEP - ang)
    if (fluid) target = to
    else goal = to
  }
  const halt = () => { speed = 0; goal = null; target = ang }

  on(stage, 'wheel', (e) => {
    e.preventDefault()
    const unit = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? H : 1
    nudge((Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * unit)
  }, { passive: false })

  /* ── Which card is turned over ── */

  let active = -1 // turned over now
  let chosen = -1 // turned over by a tap or the keyboard
  let rested = -1 // under the resting pointer
  let since = 0
  let hot = -1 // website whose button is under the pointer

  const ray = new T.Raycaster()
  const point = new T.Vector2()
  const inverse = new T.Matrix4()
  const local = new T.Ray()
  const plane = new T.Plane(new T.Vector3(0, 0, 1), 0)
  const hit = new T.Vector3()
  // Tests each card's own rectangle where it rests: the shader sizes the cards,
  // so three.js cannot. The front card wins.
  const pick = (x, y) => {
    point.set((x / W) * 2 - 1, 1 - (y / H) * 2)
    ray.setFromCamera(point, cam)
    let best = -1
    let nearest = Infinity
    for (const o of cards) {
      local.copy(ray.ray).applyMatrix4(inverse.copy(o.rest).invert())
      const s = o.u.size.value
      if (!local.intersectPlane(plane, hit) || Math.abs(hit.x) > s.x / 2 || Math.abs(hit.y) > s.y / 2) continue
      const distance = ray.ray.origin.distanceTo(hit.applyMatrix4(o.rest))
      if (distance < nearest) { nearest = distance; best = o.i }
    }
    return best
  }
  const inBox = (b, x, y) => b && Math.abs(x - b.x) < b.w / 2 && Math.abs(y - b.y) < b.h / 2
  // A turned card owns its whole final shape, so it can't lose the pointer half way round.
  const under = (x, y) => (active >= 0 && inBox(cards[active].box, x, y) ? active : pick(x, y))
  const nearSide = (i) => i >= 0 && Math.cos(wrap(i * STEP - ang)) > 0.25

  /**
   * Where a card goes when it turns over. A side card opens outwards from its
   * neighbour nearer the middle, never on top of it. Null when the screen has
   * no room for that; a click then brings the card to the front instead.
   */
  function slot(i, force) {
    const { edge } = cards[i]
    if (!edge) return null
    // Its own size, whatever the ring's depth had made of it.
    const h = Math.round(L.h)
    const w = Math.round((L.h * CARD.w) / CARD.h)
    const a = wrap(i * STEP - ang)
    const roof = textBottom() + 8
    const floor = H - (W < 600 ? 142 : 74)
    const side = Math.abs(a) > STEP * 0.51 ? Math.sign(a) : 0
    let x = (edge.l + edge.r) / 2
    if (side) {
      const next = cards[mod(i - side, N)].edge
      const inner = (side > 0 ? next.r : W - next.l) + FLIP.gap // from the far side, so left and right work alike
      const free = W - 12 - inner
      if (free >= w) {
        const m = Math.min(Math.max(side > 0 ? x : W - x, inner + w / 2), W - 12 - w / 2)
        x = side > 0 ? m : W - m
      } else if (!force) return null
    }
    return { w, h, x: clamp(x, w / 2 + 12, W - w / 2 - 12), y: clamp(edge.y, roof + h / 2, floor - h / 2) }
  }
  const canOpen = (i) => nearSide(i) && !!slot(i)

  const overButton = (x, y) => {
    const b = active >= 0 && cards[active].box
    if (!inBox(b, x, y)) return false
    const { link } = backs[cards[active].site]
    const cx = x - b.x + b.w / 2 - link.x
    const cy = y - b.y + b.h / 2 - link.y
    return cx > 0 && cx < link.w && cy > 0 && cy < link.h
  }

  /* ── Opening a website ── */

  const ripple = createRipple(el, {
    sites,
    round: ROUND,
    pictures,
    cardFace: (n) => faces[n].back.canvas,
    onClosed: () => { mouse.on = false },
  })
  const open = (i, x, y) => {
    if (ripple.busy) return
    const o = cards[i]
    const b = o.box
    chosen = -1
    halt()
    ripple.open(i, o.site, b ?? slot(i, true), x ?? (b ? b.x : W / 2), y ?? (b ? b.y + b.h * 0.375 : H * 0.7))
  }

  /* ── Pointer and keyboard ── */

  const local2 = (e) => {
    const r = stage.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
  const setHit = (v) => { stage.toggleAttribute('data-hit', v) }

  on(stage, 'pointerdown', (e) => {
    if (e.button || drag) return
    const { x, y } = local2(e)
    drag = { id: e.pointerId, a: (x - W / 2) / L.R, x, y, lx: x, moved: false, speed: 0, t: performance.now() }
    throwX = 0
    speed = 0
    goal = null
    stage.setPointerCapture(e.pointerId)
  })
  on(stage, 'pointerleave', () => { mouse.on = false; setHit(false) })
  on(stage, 'pointermove', (e) => {
    const { x, y } = local2(e)
    mouse.on = e.pointerType === 'mouse'
    mouse.x = x
    mouse.y = y
    if (!drag) {
      if (mouse.on) setHit(under(x, y) >= 0)
      return
    }
    if (e.pointerId !== drag.id) return
    if (!drag.moved) {
      if (Math.hypot(x - drag.x, y - drag.y) < 6) return
      drag.moved = true
      chosen = -1
      drag.a = (x - W / 2) / L.R
      drag.lx = x
      stage.toggleAttribute('data-grab', true)
    }
    const t = performance.now()
    if (fluid) {
      const dx = x - drag.lx
      throwX = throwX * 0.72 + (dx / Math.max(1, t - drag.t)) * 0.28
      drag.lx = x
      drag.t = t
      target -= dx * DRAG * perPixel()
      return
    }
    const a = (x - W / 2) / L.R
    const d = wrap(a - drag.a)
    drag.speed = mix(drag.speed, ((-d / Math.max(t - drag.t, 4)) * 16.67) / TURN, 0.4)
    drag.a = a
    drag.t = t
    ang -= d
  })
  const drop = (e) => {
    if (!drag || e.pointerId !== drag.id) return
    const d = drag
    drag = null
    stage.removeAttribute('data-grab')
    if (d.moved) {
      if (performance.now() - d.t >= 80) return // let go while still
      if (fluid) target -= clamp(throwX, -3.5, 3.5) * DRAG * THROW * perPixel()
      else speed = clamp(d.speed, -TOP, TOP)
      return
    }
    if (e.type !== 'pointerup') return
    const { x, y } = local2(e)
    const i = under(x, y)
    const byMouse = e.pointerType === 'mouse'
    if (canOpen(i)) {
      if (byMouse || chosen === i) open(i, x, y)
      else chosen = i // first tap turns it over, the second opens it
      return
    }
    chosen = !byMouse && nearSide(i) ? i : -1
    if (i >= 0) bringForward(i)
  }
  on(stage, 'pointerup', drop)
  on(stage, 'pointercancel', drop)

  on(window, 'keydown', (e) => {
    if (ripple.busy || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return
    // The menu and contact panel keep their own keys.
    if (e.target !== stage && e.target !== document.body) return
    if (e.key === 'Escape') { chosen = -1; return }
    if (e.target === stage && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault()
      const n = mod(Math.round(ang / STEP), N)
      if (chosen === n) { open(n); return }
      chosen = n
      const s = sites[cards[n].site]
      el.say.textContent = `${[s.name, s.kind, s.about].filter(Boolean).join('. ').replace(/\.?$/, '.')} Press Enter to view the project.`
      return
    }
    const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]
    if (d) { e.preventDefault(); step(d) }
  })

  /* ── One frame ── */

  /** The fluid ring's sway. `sp` is its speed in pixels a second. */
  function tide(t, dt, sp) {
    const ps = clamp(sp / FAST, -1, 1)
    const fast = ps * ps
    mouse.amt += ((mouse.on ? 1 : 0) - mouse.amt) * near(3, dt)
    if (!mouse.on && mouse.amt < 0.001) mouse.amt = 0
    if (mouse.on) {
      mouse.nx += ((mouse.x / W) * 2 - 1 - mouse.nx) * near(4, dt)
      mouse.ny += ((mouse.y / H) * 2 - 1 - mouse.ny) * near(4, dt)
    }
    const P = mouse.amt
    const come = born === null ? 0 : 1 - (1 - clamp((t - born) / INTRO, 0, 1)) ** 3
    const soft = W < 600 ? 0.5 : 1
    return (o, a, h) => {
      const w = h * 0.794
      const f = (1 + Math.cos(a)) / 2
      let turn = ps * 38
      let lean = Math.sign(sp) * fast * 6
      let lift = 0
      let x = 0
      let y = 0
      if (P > 0) { // cards near the pointer turn and drift towards it
        v3.copy(o.mesh.position).project(cam)
        const dx = mouse.x - ((v3.x + 1) * W) / 2
        const dy = mouse.y - ((1 - v3.y) * H) / 2
        const r = w * 1.6
        const close = Math.exp(-(dx * dx + dy * dy) / (r * r))
        const s = Math.tanh(dx / r)
        const v = Math.tanh(dy / (h * 0.8))
        turn += s * 30 * P * (0.3 + 0.7 * close)
        lean += s * 5 * close * P
        lift = 0.05 * close * P
        x = s * 16 * close * P + mouse.nx * P * 26 * f
        y = v * 16 * close * P + mouse.ny * P * 26 * f * 0.5
      }
      const k = STIFF * (0.85 + 0.3 * ((o.i * 0.618034) % 1))
      const n = dt > 0.02 ? 2 : 1
      for (let j = 0; j < n; j++) {
        pull(o.turn, turn, k, DAMP, dt / n)
        pull(o.lean, lean, k, DAMP, dt / n)
        pull(o.lift, lift, k, DAMP, dt / n)
        pull(o.px, x, k, DAMP, dt / n)
        pull(o.py, y, k, DAMP, dt / n)
      }
      const turned = o.turn.x + 360 * come
      return {
        x: o.px.x,
        y: o.py.x + SCATTER[o.i % 8] * h * f + (1 - come) * 56,
        lean: Math.sin(((o.i - ang / STEP) / 3) * 2 * Math.PI) * SWAY + o.lean.x,
        turn: turned,
        s: (0.9 + 0.1 * come) * (1 - fast * 0.05) * (1 + o.lift.x),
        alpha: come,
        shade: mix(0.94, 1, f) * mix(0.86, 1, Math.abs(Math.cos(turned * RAD))),
        blur: ((1 - f) * (1 - f) * 3 + fast * 3.2) * soft,
      }
    }
  }

  function frame(t) {
    if (t0 === null && born !== null) t0 = t + 350
    const dt = clamp((t - last) / 1000, 0, 0.05)
    last = t
    const before = ang
    if (fluid) ang += (target - ang) * near(drag?.moved ? DRAG_GLIDE : GLIDE, dt)
    else if (goal !== null) {
      ang += (goal - ang) * near(7, dt)
      if (Math.abs(goal - ang) < 0.0004) { ang = goal; goal = null }
    } else if (!drag) {
      const k = KEEP ** (60 * dt)
      ang += (TURN * KEEP * speed * (1 - k)) / (1 - KEEP)
      speed *= k
      if (Math.abs(speed) < 0.02) speed = 0
    }
    // The bend follows the real turning speed, so scroll, drag and keys all bend alike.
    const turning = dt ? clamp((ang - before) / (dt * 60) / TURN / TOP, -1, 1) : 0
    bow += (turning * BOW - bow) * near(14, dt)
    const deal = fluid ? 1 : 1 - (1 - clamp(t0 === null ? 0 : (t - t0) / 1500, 0, 1)) ** 4 // cards deal out on load
    const sway = fluid ? tide(t, dt, dt ? (ang - before) / dt / perPixel() : 0) : null

    // A card turns over when chosen, open, or under the pointer while the ring is still.
    const still = !drag?.moved && Math.abs(ang - before) < 0.35 * dt && t0 !== null && t - t0 > 1100
    const hovered = mouse.on && still && !ripple.busy ? under(mouse.x, mouse.y) : -1
    if (hovered !== rested) { rested = hovered; since = t }
    if (ripple.card >= 0) active = ripple.card
    else if (chosen >= 0) active = chosen
    else active = canOpen(hovered) && (hovered === active || t - since > FLIP.wait) ? hovered : -1
    if (active >= 0) ripple.preload(cards[active].site)

    const nowHot = mouse.on && !ripple.busy && overButton(mouse.x, mouse.y) ? cards[active].site : -1
    if (nowHot !== hot) {
      if (hot >= 0) printBack(hot, { ...backs[hot], hot: false })
      if (nowHot >= 0) printBack(nowHot, { ...backs[nowHot], hot: true })
      hot = nowHot
    }
    if (mouse.on && !drag && still) setHit(hovered >= 0)

    const CD = cam.position.z
    const room = active >= 0 ? slot(active, true) : null
    if (room) {
      const { site } = cards[active]
      cards[active].box = room
      if (backs[site].w !== room.w || backs[site].h !== room.h) printBack(site, { ...room, hot: backs[site].hot })
    }

    for (const o of cards) {
      const { mesh, u, i } = o
      // The loop: a card takes its next website as it passes the back of the
      // ring, so the front always runs through all of them in order.
      const off = i + N * o.laps - ang / STEP
      if (Math.abs(off) > N / 2 + 0.3) {
        o.laps -= Math.round(off / N)
        const next = mod(i + N * o.laps, sites.length)
        if (next !== o.site) {
          u.was.value = u.front.value
          u.front.value = faces[next].front.texture
          u.back.value = faces[next].back.texture
          u.swp.value = 0
          o.site = next
        }
      }
      u.swp.value = Math.min(1, u.swp.value + dt / 0.3)

      const a = wrap(i * STEP - ang) * deal
      const at = place(mesh, a)
      const g = sway?.(o, a, at.h)
      const h = at.h * (g ? g.s : 1)
      const w = (h * CARD.w) / CARD.h
      if (g) {
        mesh.position.x += g.x
        mesh.position.y -= g.y
        mesh.quaternion.multiply(q1.setFromAxisAngle(Z, -g.lean * RAD)).multiply(q1.setFromAxisAngle(Y, g.turn * RAD))
      }
      u.blur.value = g ? g.blur : 0
      u.alpha.value = g ? g.alpha : 1
      u.shade.value = g ? g.shade : 0.88 + 0.12 * Math.abs(Math.cos(a))
      u.size.value.set(w, h)
      u.rad.value = h * ROUND
      u.bow.value = fluid ? 0 : bow
      u.fade.value = at.fade
      mesh.renderOrder = Math.round(mesh.position.z) + (Math.cos(a) > 0 ? 1 : 0)

      // Where it sits on screen before any turning over.
      o.rest.compose(mesh.position, mesh.quaternion, mesh.scale)
      let l = Infinity
      let r = -Infinity
      for (const sx of [-0.5, 0.5]) for (const sy of [-0.5, 0.5]) {
        v3.set(sx * w, sy * h, 0).applyMatrix4(o.rest).project(cam)
        const x = ((v3.x + 1) * W) / 2
        l = Math.min(l, x)
        r = Math.max(r, x)
      }
      v3.copy(mesh.position).project(cam)
      o.edge = { l, r, y: ((1 - v3.y) * H) / 2 }

      // Neighbours slide clear of the open card. The archive ring's edge-on side
      // cards stay tucked behind it.
      let aside = 0
      if (room && i !== active && Math.cos(a) > (fluid ? 0.25 : 0.6)) {
        aside = wrap((i - active) * STEP) > 0
          ? Math.max(0, room.x + room.w / 2 + FLIP.gap - l)
          : Math.min(0, room.x - room.w / 2 - FLIP.gap - r)
      }
      const f = o.flip
      for (let j = 0; j < 2; j++) {
        pull(o.part, aside, FLIP.k, 15, dt / 2)
        pull(f, i === active ? 1 : 0, FLIP.k, FLIP.d, dt / 2)
      }
      mesh.position.x += (o.part.x * (CD - mesh.position.z)) / CD
      if (i !== active && Math.abs(f.x) < 0.002 && Math.abs(f.v) < 0.02) { f.x = f.v = 0; o.box = null }
      u.rev.value = clamp(f.x * 5, 0, 1)

      // Turn over: swing to face the screen, back first, at its full size.
      if (f.x !== 0 && o.box) {
        const b = o.box
        const k = w / b.w
        const m = clamp(f.x, 0, 1)
        mesh.position.lerp(v3.set((b.x - W / 2) * k, (H / 2 - b.y) * k, CD - CD * k), m)
        mesh.quaternion.slerp(q1.identity(), m).multiply(q1.setFromAxisAngle(Y, (a >= 0 ? 1 : -1) * Math.PI * f.x))
        u.blur.value *= 1 - m
        u.fade.value *= 1 - m
        u.bow.value *= 1 - m
        u.shade.value = mix(u.shade.value, 1, m) * (0.8 + 0.2 * Math.abs(Math.cos(Math.PI * f.x)))
        mesh.renderOrder = 1e5 + Math.round(f.x * 100)
        if (i === ripple.card && ripple.hasCard) u.alpha.value = 0 // the card has become the sheet
      }
    }

    if (!ripple.covers) ren.render(scene, cam)
    ripple.frame(dt, ripple.card >= 0 ? cards[ripple.card] : null)
  }

  print()
  size()
  const resizer = new ResizeObserver(size)
  resizer.observe(stage)
  const unsubscribe = subscribe(frame)

  return () => {
    dead = true
    clearTimeout(showTimer)
    unsubscribe()
    resizer.disconnect()
    listeners.abort()
    ripple.destroy()
    for (const { front, back } of faces) { front.texture.dispose(); back.texture.dispose() }
    for (const o of cards) o.mesh.material.dispose()
    geometry.dispose()
    ren.dispose()
    ren.forceContextLoss()
    ren.domElement.remove()
  }
}
