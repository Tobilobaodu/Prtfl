/*
 * Glass carousel demo.
 *
 * A tilted, endless column of work cards driven by wheel, touch or the arrow
 * keys, with three round "glass" lenses that scroll a strip of images in step
 * with the cards and bend them at the rim.
 *
 * How it moves
 * - One number, `pos`, is the scroll position in cards (2.0 = the third work
 *   centred). Wheel input adds to `vel`; `vel` pushes `target`; `target` eases
 *   to the nearest whole card; `pos` eases to `target`. Every frame is drawn
 *   from `pos`, so the cards, the second column and the lenses can never drift
 *   apart.
 * - Fast scrolling squashes the columns and swells the lenses (more bend, more
 *   zoom, a frosted rim). The lenses also slide and shrink against the
 *   direction of travel, the big one most.
 * - Once the scroll settles on a card the title flips in, the lens shadows
 *   fade up and the arrow button takes the work's colour.
 * - Clicking the centred card (or the arrow) flips it away, sends everything
 *   else off and lands its image as a full-width banner on the work page.
 *
 * Images are borrowed from the other demos in public/, so this one has no
 * assets of its own. GSAP (from the CDN) runs the one-off tweens and the frame
 * loop.
 */
;(() => {
  'use strict'

  // ---------------------------------------------------------------- content

  const N = '/nedcomoaks-demo/img/'
  const R = '/refuel-demo/img/'
  const MG = '/motongen-demo/img/'
  const MM = '/motomi-demo/img/'
  const K = '/krfi-demo/img/'
  const S = '/sterling-demo/img/'

  /** card: the tall card. top/left/right: what each lens shows. color: the arrow. */
  const WORKS = [
    { title: 'Nedcomoaks', category: 'real estate, website', color: '#1f6fb2', card: N + 'crest-estate-tower.jpg', top: N + 'render-aerial.jpg', left: N + 'estate-lawn.jpg', right: N + 'past-pool.jpg' },
    { title: 'Refuel Energy', category: 'energy, website', color: '#e2562b', card: R + 'power-plant.jpg', top: R + 'tanker.jpg', left: R + 'fuel-station-night.jpg', right: R + 'alesat.jpg' },
    { title: 'MotoNgen', category: 'automotive, website', color: '#c8102e', card: MG + 'engine-bay.jpg', top: MG + 'gearbox-hero.jpg', left: MG + 'axle-hero.jpg', right: MG + 'accord.jpg' },
    { title: 'KRFI Mortgages', category: 'financial services, website', color: '#d99a00', card: K + 'case-designer.jpg', top: K + 'hero-couple.jpg', left: K + 'btl-hero.jpg', right: K + 'product-house.jpg' },
    { title: 'Sterling Library', category: 'education, mobile app', color: '#c2187a', card: S + '279658ef02.png', top: S + '14958f7a71.webp', left: S + '1723dd4cb0.jpg', right: S + 'f52a03f4ef.png' },
    { title: 'Motomi', category: 'automotive, website', color: '#d7262e', card: MM + 'auto-car.jpg', top: MM + 'gen-hero.jpg', left: MM + 'gen-truck.png', right: MM + 'carcare-diagram.jpg' },
    { title: 'Sterling Portraits', category: 'education, mobile app', color: '#d4471f', card: S + '4c0caeaa4f.jpg', top: S + '0eadfc168e.jpg', left: S + 'a7506acc92.jpg', right: S + 'ce1f3cb169.jpg' },
    { title: 'Nedcomoaks People', category: 'real estate, website', color: '#e0a800', card: N + 'ichechi-a.jpg', top: N + 'kennedy-a.jpg', left: N + 'hero-fog.jpg', right: N + 'render-duplex.jpg' },
    { title: 'Sterling Colour', category: 'education, mobile app', color: '#0f8a6a', card: S + '5bd24ace14.jpg', top: S + '430fc9cbfe.jpg', left: S + '464f4a1885.jpg', right: S + 'ce586e3556.jpg' },
    { title: 'Sterling Books', category: 'education, mobile app', color: '#2e6bd9', card: S + 'debd033fee.webp', top: S + 'f56c9e8625.png', left: S + '2c0e6ab8d0.png', right: S + '841ea0bfd8.png' },
  ]

  const COUNT = WORKS.length
  const HALF = Math.floor(COUNT / 2)

  // ---------------------------------------------------------------- tuning

  const PHYS = {
    friction: 0.85, // velocity kept per 60fps frame
    lerp: 0.05, // how fast pos chases target
    snap: 0.1, // how fast target settles on a whole card
    wheel: 5e-4, // cards of velocity per wheel pixel
    touch: 0.05,
    speedFloor: 1e-4,
    moveFloor: 1e-4,
    // When the scroll is about to land: the title and colour switch early, as
    // soon as the speed drops below this and the landing card is clear.
    predictSpeed: 0.008,
    predictHideSpeed: 0.015, // higher once shown, so it doesn't flicker
    predictSnap: 0.35,
    predictArrive: 0.2,
    titleCooldownFrames: 3,
  }

  const INTRO_SPEED = 0.6
  const INTRO_DISTANCE = INTRO_SPEED / (1 - PHYS.friction) // 4 cards
  const SETTLE_FRAMES = 10

  // The fan: each card turns on its vertical axis by (offset × 30 + 75)°,
  // scaled by `fan.v`, which only runs 1 → 0 during the intro.
  const FAN_STEP = 30
  const FAN_BASE = 75

  // Speed → lens intensity
  const GLASS_RAMP = { threshold: 0.2, easeIn: 0.6, easeOut: 0.4 }
  const LENS_REST = { strength: 25, zoom: 1, crop: 0.9, frost: 0 }
  const LENS_FAST = { strength: 150, zoom: 1.3, crop: 0.6, frost: 12 }

  // Speed → lens parallax
  const DRIFT = { move: 30, converge: 0.1, shrink: 0.06, threshold: 0.25, depth: 0.8 }

  const DESKTOP = window.matchMedia('(min-width: 993px)')

  // ---------------------------------------------------------------- helpers

  const mod = (a, n) => ((a % n) + n) % n
  const lerp = (a, b, t) => a + (b - a) * t
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
  const el = (tag, cls, html) => {
    const e = document.createElement(tag)
    if (cls) e.className = cls
    if (html != null) e.innerHTML = html
    return e
  }

  /** Draws an image centred and cropped into a square canvas. */
  function squareCanvas(img, size) {
    const c = document.createElement('canvas')
    c.width = c.height = size
    const s = Math.min(img.naturalWidth, img.naturalHeight)
    const sx = (img.naturalWidth - s) / 2
    const sy = (img.naturalHeight - s) / 2
    c.getContext('2d').drawImage(img, sx, sy, s, s, 0, 0, size, size)
    return c
  }

  // ---------------------------------------------------------------- glass lens

  const VERT = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`

  // The lens. Inside the circle each pixel samples the strip a little closer
  // to the centre (zoom) and, very near the rim, a lot further out (the curve
  // is steep: pow(d, 30)), which reads as the edge of a thick glass disc. The
  // rim also blurs and gets grain while it moves.
  //
  // The strip is two square images one above the other; uSplit (0..1) is how
  // far it has scrolled from the first to the second.
  const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uTop;
uniform sampler2D uBtm;
uniform float uSplit;
uniform float uSize;
uniform float uStrength;
uniform float uZoom;
uniform float uCrop;
uniform float uCurve;
uniform float uFrost;
uniform float uFrostStart;
uniform float uFalloff;
uniform float uNoise;
out vec4 outColor;

vec3 strip(vec2 p) {
  p = clamp(p, 0.0, 1.0);
  float b = 1.0 - uSplit;
  if (p.y < b) return texture(uTop, vec2(p.x, p.y + uSplit)).rgb;
  return texture(uBtm, vec2(p.x, p.y - b)).rgb;
}

vec3 lens(vec2 frag) {
  vec2 q = frag / uSize * 2.0 - 1.0;
  float d = min(length(q), 1.0);
  float profile = pow(d, uCurve);
  float zoom = 1.0 / (1.0 + (uZoom - 1.0) * (1.0 - profile));
  vec2 f = q * zoom + q * profile * uStrength;
  return strip(0.5 + f * 0.5 * uCrop);
}

float hash(vec2 c) {
  return fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  vec2 frag = vec2(gl_FragCoord.x, uSize - gl_FragCoord.y);
  vec2 q = frag / uSize * 2.0 - 1.0;
  float d = length(q);
  vec3 col = lens(frag);

  if (uFrost > 0.0 && d > uFrostStart && d < 1.0) {
    float t = (d - uFrostStart) / (1.0 - uFrostStart);
    float r = t * uFrost;
    vec3 sum = col;
    for (int i = 0; i < 12; i++) {
      float a = float(i) * 0.5235988;
      float rr = (i % 2 == 0) ? r : r * 0.5;
      sum += lens(frag + vec2(cos(a), sin(a)) * rr);
    }
    vec3 blurred = sum / 13.0;
    float ti = clamp(t * uFalloff, 0.0, 1.0);
    float s = ti * ti * (3.0 - 2.0 * ti);
    col = mix(col, blurred, s);
    col += (hash(gl_FragCoord.xy * 1e-3) - 0.5) * uNoise * s;
  }

  outColor = vec4(col, 1.0);
}`

  const FROST_START = 0.9 - 16 * 0.0085
  const FROST_FALLOFF = 0.9
  const NOISE = 0.02
  const CURVE = 30

  class Lens {
    /**
     * @param {'top'|'left'|'right'} key — which of a work's images it shows
     * @param {number} texSize — CSS size of its largest layout, for the textures
     * @param {1|-1} direction — 1 scrolls up with the cards, -1 against them
     */
    constructor(key, texSize, direction) {
      this.key = key
      this.direction = direction
      this.texSize = Math.round(texSize * Math.min(window.devicePixelRatio || 1, 2))
      this.sources = new Array(COUNT).fill(null)
      this.textures = new Array(COUNT).fill(null)
      this.smoothed = 0
      this.applied = -1
      this.lastPos = -Infinity
      this.pos = 0
      this.params = { ...LENS_REST }
      this.shown = false
      this.shadowFront = 0
      this.shadowWork = -1
      this.shadowTween = null

      this.container = el('div', `lens-container lens-container--${key}`)
      this.wrap = el('div', 'lens-wrap')
      const rotator = el('div', 'lens-rotator')
      this.root = el('div', 'lens')
      this.shadow = el('div', 'lens__shadow')
      this.shadowLayers = [0, 1].map(() => {
        const layer = el('div', 'lens__shadow-layer')
        const blob = el('div', 'lens__shadow-blob')
        layer.append(blob)
        this.shadow.append(layer)
        return { layer, blob }
      })
      this.circle = el('div', 'lens__circle')
      this.canvas = el('canvas', 'lens__canvas')
      this.circle.append(this.canvas)
      this.root.append(this.shadow, this.circle)
      rotator.append(this.root)
      this.wrap.append(rotator)
      this.container.append(this.wrap)

      this.initGL()
      this.bindTilt()
      this.load()
    }

    initGL() {
      const gl = this.canvas.getContext('webgl2', { antialias: false, depth: false, stencil: false })
      if (!gl) {
        this.ctx = this.canvas.getContext('2d')
        return
      }
      this.gl = gl
      const compile = (type, src) => {
        const sh = gl.createShader(type)
        gl.shaderSource(sh, src)
        gl.compileShader(sh)
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(sh))
        return sh
      }
      const prog = gl.createProgram()
      gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT))
      gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG))
      gl.linkProgram(prog)
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        console.error(gl.getProgramInfoLog(prog))
        this.gl = null
        return
      }
      this.prog = prog
      this.u = {}
      for (const name of ['uTop', 'uBtm', 'uSplit', 'uSize', 'uStrength', 'uZoom', 'uCrop', 'uCurve', 'uFrost', 'uFrostStart', 'uFalloff', 'uNoise']) {
        this.u[name] = gl.getUniformLocation(prog, name)
      }
      gl.useProgram(prog)
      gl.uniform1i(this.u.uTop, 0)
      gl.uniform1i(this.u.uBtm, 1)
      gl.uniform1f(this.u.uCurve, CURVE)
      gl.uniform1f(this.u.uFrostStart, FROST_START)
      gl.uniform1f(this.u.uFalloff, FROST_FALLOFF)
      gl.uniform1f(this.u.uNoise, NOISE)

      this.placeholder = this.makeTexture(null)
    }

    makeTexture(source) {
      const gl = this.gl
      const tex = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, tex)
      if (source) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
      } else {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([242, 242, 242, 255]))
      }
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      return tex
    }

    load() {
      WORKS.forEach((work, i) => {
        const img = new Image()
        img.decoding = 'async'
        img.onload = () => {
          this.sources[i] = squareCanvas(img, this.texSize)
          if (this.gl) this.textures[i] = this.makeTexture(this.sources[i])
          this.render(this.pos)
        }
        img.src = work[this.key]
      })
    }

    resize() {
      const w = this.circle.clientWidth
      if (!w) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const px = Math.round(w * dpr)
      if (this.canvas.width !== px) {
        this.canvas.width = this.canvas.height = px
      }
      // Bend strength is in device pixels at the rim, as a share of the radius.
      this.radius = px / 2
      this.shadow.style.setProperty('--shadow-blur', `${Math.round(w * 0.09)}px`)
      this.render(this.pos)
    }

    /** Called every frame the scroll moves. `intensity` is 0 at rest, 1 at speed. */
    update(pos, intensity) {
      this.smoothed += (intensity - this.smoothed) * (intensity > this.smoothed ? 0.3 : 0.08)
      if (Math.abs(this.smoothed - intensity) < 0.001) this.smoothed = intensity
      if (Math.abs(pos - this.lastPos) < 0.001 && this.smoothed === this.applied) return
      this.lastPos = pos
      if (this.smoothed !== this.applied) {
        this.applied = this.smoothed
        const t = this.smoothed
        for (const k in LENS_REST) this.params[k] = lerp(LENS_REST[k], LENS_FAST[k], t)
      }
      this.render(pos)
    }

    isSmoothing() {
      return this.smoothed > 0.001
    }

    /** Picks the two works either side of `pos` and how far between them. */
    frame(pos) {
      const b = Math.floor(pos)
      const f = pos - b
      const a = mod(b, COUNT)
      const c = mod(b + 1, COUNT)
      return this.direction >= 0 ? { top: a, btm: c, split: f } : { top: c, btm: a, split: 1 - f }
    }

    render(pos) {
      this.pos = pos
      if (!this.canvas.width) return
      const { top, btm, split } = this.frame(pos)

      if (this.ctx) {
        // No WebGL2: the strip without the glass.
        const ctx = this.ctx
        const W = this.canvas.width
        const a = this.sources[top]
        const b = this.sources[btm]
        const S = this.texSize
        ctx.fillStyle = '#f2f2f2'
        ctx.fillRect(0, 0, W, W)
        if (a && split < 1) ctx.drawImage(a, 0, split * S, S, (1 - split) * S, 0, 0, W, (1 - split) * W)
        if (b && split > 0) ctx.drawImage(b, 0, 0, S, split * S, 0, (1 - split) * W, W, split * W)
        return
      }

      const gl = this.gl
      if (!gl) return
      const p = this.params
      gl.viewport(0, 0, this.canvas.width, this.canvas.height)
      gl.useProgram(this.prog)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, this.textures[top] || this.placeholder)
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, (split === 0 ? this.textures[top] : this.textures[btm]) || this.placeholder)
      gl.uniform1f(this.u.uSplit, split)
      gl.uniform1f(this.u.uSize, this.canvas.width)
      gl.uniform1f(this.u.uStrength, p.strength / this.radius)
      gl.uniform1f(this.u.uZoom, p.zoom)
      gl.uniform1f(this.u.uCrop, p.crop)
      gl.uniform1f(this.u.uFrost, p.frost * 0.4)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }

    // -------- pop in / out

    show(pos, idle) {
      this.shown = true
      this.root.classList.add('is-display')
      this.lastPos = -Infinity
      this.update(pos, 0)
      gsap.killTweensOf(this.root)
      gsap.set(this.root, { opacity: 0, scale: 0, filter: 'none' })
      gsap.to(this.root, { duration: 0.7, opacity: 1, ease: 'power2.out' })
      gsap.to(this.root, { duration: 1.5, scale: 1, ease: 'elastic.out(1.1, 0.9)' })
      gsap.set(this.shadow, { opacity: 0, scale: 0.8 })
      if (idle) this.showShadow()
    }

    hide() {
      if (!this.shown) return
      this.shown = false
      gsap.killTweensOf(this.root)
      gsap.set(this.root, { filter: 'blur(0px)' })
      gsap.to(this.root, { duration: 0.45, scale: 0, ease: 'back.in(2)' })
      gsap.to(this.root, {
        duration: 0.35,
        opacity: 0,
        filter: 'blur(6px)',
        delay: 0.1,
        ease: 'power2.in',
        onComplete: () => this.root.classList.remove('is-display'),
      })
    }

    reset() {
      this.shown = false
      gsap.killTweensOf(this.root)
      gsap.set(this.root, { opacity: 0, scale: 0, filter: 'none' })
      this.root.classList.remove('is-display')
    }

    // -------- shadow

    showShadow() {
      this.shadowTween?.kill()
      this.shadowTween = gsap.to(this.shadow, { duration: 1.5, opacity: 1, scale: 1, ease: 'circ.out' })
    }

    hideShadow() {
      this.shadowTween?.kill()
      this.shadowTween = gsap.to(this.shadow, { duration: 1.5, opacity: 0, scale: 0.8, ease: 'circ.out' })
    }

    setIdle(idle) {
      idle ? this.showShadow() : this.hideShadow()
    }

    /** Cross-fades the shadow to the work about to land. */
    setPredicted(index) {
      if (index === this.shadowWork) return
      const url = `url("${WORKS[index][this.key]}")`
      if (this.shadowWork < 0) {
        this.shadowLayers[0].blob.style.backgroundImage = url
        gsap.set(this.shadowLayers[0].layer, { opacity: 1 })
        gsap.set(this.shadowLayers[1].layer, { opacity: 0 })
        this.shadowFront = 0
        this.shadowWork = index
        return
      }
      const from = this.shadowLayers[this.shadowFront]
      const to = this.shadowLayers[1 - this.shadowFront]
      to.blob.style.backgroundImage = url
      gsap.killTweensOf([from.layer, to.layer])
      if (gsap.getProperty(this.shadow, 'opacity') > 0.02) {
        gsap.to(from.layer, { opacity: 0, duration: 0.4, ease: 'power1.inOut' })
        gsap.to(to.layer, { opacity: 1, duration: 0.4, ease: 'power1.inOut' })
      } else {
        gsap.set(from.layer, { opacity: 0 })
        gsap.set(to.layer, { opacity: 1 })
      }
      this.shadowFront = 1 - this.shadowFront
      this.shadowWork = index
    }

    // -------- hover tilt

    bindTilt() {
      if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
      const c = this.circle
      const base = { duration: 0.5, transformPerspective: 800, ease: 'power2.out', overwrite: 'auto' }
      c.addEventListener('mouseenter', () => gsap.to(c, { ...base, scale: 1.05 }))
      c.addEventListener('mousemove', (e) => {
        const r = c.getBoundingClientRect()
        const x = (e.clientX - r.left - r.width / 2) / (r.width / 2)
        const y = (e.clientY - r.top - r.height / 2) / (r.height / 2)
        gsap.to(c, { ...base, duration: 0.7, rotateX: -y * 20, rotateY: x * 20, scale: 1.05 })
      })
      c.addEventListener('mouseleave', () =>
        gsap.to(c, { ...base, duration: 1, rotateX: 0, rotateY: 0, scale: 1, ease: 'power3.out' })
      )
    }
  }

  // ---------------------------------------------------------------- build

  const stage = document.getElementById('stage')
  const controller = document.getElementById('controller')
  const indexEl = document.getElementById('index')

  function buildColumn(kind) {
    const column = el('div', `column column--${kind}`)
    const slider = el('div', 'slider')
    const container = el('div', `slider-container slider-container--${kind}`)
    const track = el('div', 'slider-track')
    container.append(track)
    slider.append(container)
    column.append(slider)

    const slides = []
    const cards = []
    for (let slot = 0; slot < COUNT; slot++) {
      // The second column starts half the list along, so it never shows the
      // same work beside the main one.
      const workIndex = kind === 'sub' ? (slot + HALF) % COUNT : slot
      const work = WORKS[workIndex]
      const slide = el('div', 'slide')
      const cc = el('div', 'card-container')
      const card = el('button', `card card--${kind}`)
      card.type = 'button'
      card.setAttribute('aria-label', work.title)
      const img = el('img')
      img.src = work.card
      img.alt = ''
      img.decoding = 'async'
      card.append(img)
      card.addEventListener('click', () => onCardClick(workIndex))
      cc.append(card)
      slide.append(cc)
      track.append(slide)
      slides.push(slide)
      cards.push(card)
    }
    return { column, container, track, slides, cards, visible: new Set() }
  }

  const sub = buildColumn('sub')
  const main = buildColumn('main')

  const buttonContainer = el('div', 'button-container')
  const button = el('button', 'nav-button')
  button.type = 'button'
  buttonContainer.append(button)
  main.track.append(buttonContainer)
  button.addEventListener('click', () => onCardClick(current))

  const lenses = {
    top: new Lens('top', 460, -1),
    left: new Lens('left', 300, 1),
    right: new Lens('right', 600, 1),
  }
  const lensList = [lenses.top, lenses.left, lenses.right]

  const contents = el('div', 'contents')
  const titleContainer = el('div', 'title-container')
  const titleLandscape = el('div', 'title-group title-group--landscape')
  const titlePortrait = el('div', 'title-group title-group--portrait')
  titleContainer.append(titleLandscape, titlePortrait)
  contents.append(titleContainer)

  stage.append(sub.column, main.column, lenses.top.container, lenses.left.container, lenses.right.container, contents)

  // ---------------------------------------------------------------- state

  let start = 0 // the work the intro lands on
  let pos = 0
  let target = 0
  let vel = 0
  let lastPos = 0
  let introRunning = false
  let introFrames = 0
  let touching = false
  let touchY = 0
  let touchT = 0
  let idleFrames = 0
  let cooldown = 0
  let velSmooth = 0
  let prevGlass = 0
  let lastSign = 1

  let current = 0 // centred card
  let predicted = 0 // where the scroll will land; drives title, colour, shadows
  let isIdle = false
  let started = false
  let revealed = false // lenses and button have popped in
  let titlesAllowed = false
  let opening = false
  let buttonColored = false
  let buttonTween = null

  let slideH = 0
  const fan = { v: 0 }
  let driftTargets = []

  const columnsVisible = () => (DESKTOP.matches ? [main, sub] : [main])
  const visibleRange = () => (DESKTOP.matches ? 3 : 2)

  const squashers = [main.container, sub.container].map((c) => ({
    x: gsap.quickSetter(c, 'scaleX'),
    y: gsap.quickSetter(c, 'scaleY'),
  }))

  // ---------------------------------------------------------------- layout

  function placeColumn(col) {
    const range = visibleRange()
    const seen = new Set()
    for (let i = 0; i < COUNT; i++) {
      const off = mod(i - pos + COUNT / 2, COUNT) - COUNT / 2
      const slide = col.slides[i]
      if (Math.abs(off) > range) {
        if (col.visible.has(i)) slide.style.visibility = 'hidden'
        continue
      }
      seen.add(i)
      if (!col.visible.has(i)) slide.style.visibility = 'visible'
      const turn = (off * FAN_STEP + FAN_BASE) * fan.v
      slide.style.transform = `translate3d(0,${off * slideH}px,0) rotateY(${turn}deg)`
    }
    col.visible = seen
  }

  function glassIntensity() {
    const b = Math.min(1, Math.abs(vel) / GLASS_RAMP.threshold)
    const e = b >= prevGlass ? GLASS_RAMP.easeIn : GLASS_RAMP.easeOut
    prevGlass = b
    return Math.pow(b, e)
  }

  function layout() {
    if (!slideH) return
    placeColumn(main)
    const g = glassIntensity()
    for (const l of lensList) l.update(pos, g)
    if (DESKTOP.matches) placeColumn(sub)
  }

  function measure() {
    document.documentElement.style.setProperty('--vh', `${window.innerHeight}px`)
    document.documentElement.style.setProperty('--vw', `${window.innerWidth}px`)
    slideH = main.slides[0].offsetHeight
    for (const l of lensList) l.resize()
    measureDrift()
    layout()
  }

  // The lenses slide against the scroll and gather towards their middle, the
  // big one most, so they read as nearer than the cards.
  function measureDrift() {
    const items = lensList.map((l) => {
      const t = l.wrap.style.transform
      l.wrap.style.transform = ''
      const r = l.wrap.getBoundingClientRect()
      l.wrap.style.transform = t
      return { el: l.wrap, cx: r.left + r.width / 2, w: r.width }
    })
    const cx = items.reduce((s, i) => s + i.cx, 0) / items.length
    const w = items.reduce((s, i) => s + i.w, 0) / items.length || 1
    driftTargets = items.map((i) => ({ el: i.el, dx: cx - i.cx, wRatio: i.w / w }))
  }

  function applyDrift() {
    const t = velSmooth
    const a = Math.abs(t)
    const scale = (1 - a * DRIFT.shrink).toFixed(4)
    for (const d of driftTargets) {
      const depth = 1 + (d.wRatio - 1) * DRIFT.depth
      const y = (-t * DRIFT.move * depth).toFixed(2)
      const x = (d.dx * DRIFT.converge * a * depth).toFixed(2)
      d.el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`
    }
  }

  function markActive() {
    main.cards.forEach((c, i) => c.classList.toggle('card--active', i === current))
  }

  // ---------------------------------------------------------------- titles

  let titleShown = false
  let titleItems = null

  function titleSign() {
    return lastSign === 0 ? 1 : lastSign
  }

  function enterTitles(work) {
    const sign = titleSign()

    const land = el('div', 'title-item')
    const lt = el('h2', 'title')
    const ld = el('p', 'date')
    lt.textContent = work.title
    ld.textContent = work.category
    land.append(lt, ld)
    titleLandscape.append(land)
    gsap.set(lt, { y: `${sign * 100}%`, rotateX: sign * -90, opacity: 0, transformPerspective: 800 })
    gsap.set(ld, { y: sign * 5, opacity: 0 })
    gsap.to(lt, { duration: 0.5, y: 0, rotateX: 0, opacity: 1, ease: 'power1.inOut' })
    gsap.to(ld, { duration: 0.6, delay: 0.4, y: 0, opacity: 1 })

    const port = el('div', 'title-item')
    const pt = el('h2', 'title')
    pt.textContent = work.title
    port.append(pt)
    titlePortrait.append(port)
    gsap.fromTo(
      port,
      { transformOrigin: `${sign === 1 ? 'top' : 'bottom'} center`, y: `${sign * 150}%`, rotateX: sign * -90, opacity: 0 },
      { duration: 0.5, y: '0%', rotateX: 0, opacity: 1, ease: 'expo.out' }
    )

    return { land, lt, ld, port, pt }
  }

  function leaveTitles(items) {
    const sign = titleSign()
    gsap.to(items.lt, {
      duration: 0.6,
      y: `${sign * -100}%`,
      rotateX: sign * 90,
      opacity: 0,
      ease: 'power1.inOut',
      onComplete: () => items.land.remove(),
    })
    gsap.to(items.ld, { duration: 0.6, y: sign * -5, opacity: 0 })
    gsap.set(items.port, { transformOrigin: `${sign === 1 ? 'bottom' : 'top'} center` })
    gsap.to(items.port, {
      duration: 0.5,
      y: `${sign * -150}%`,
      rotateX: sign * 90,
      opacity: 0,
      ease: 'expo.out',
      onComplete: () => items.port.remove(),
    })
  }

  function updateTitles() {
    const want = isIdle && titlesAllowed
    if (want && !titleShown) {
      titleItems = enterTitles(WORKS[predicted])
    } else if (!want && titleShown) {
      leaveTitles(titleItems)
      titleItems = null
    } else if (want && titleItems) {
      // Already up and the landing card changed under it: swap the words.
      titleItems.lt.textContent = WORKS[predicted].title
      titleItems.ld.textContent = WORKS[predicted].category
      titleItems.pt.textContent = WORKS[predicted].title
    }
    titleShown = want
  }

  // ---------------------------------------------------------------- landing

  function setPredicted(i) {
    if (i === predicted && buttonColored) return
    predicted = i
    for (const l of lensList) l.setPredicted(i)
    const color = WORKS[i].color
    buttonTween?.kill()
    if (!buttonColored) {
      gsap.set(button, { backgroundColor: color })
      buttonColored = true
    } else {
      buttonTween = gsap.to(button, { duration: 0.4, backgroundColor: color, ease: 'none' })
    }
    button.setAttribute('aria-label', `Open ${WORKS[i].title}`)
    updateTitles()
  }

  function setIdle(v) {
    if (v === isIdle) return
    isIdle = v
    for (const l of lensList) l.setIdle(v)
    updateTitles()
    if (v && !revealed) {
      revealed = true
      introRunning = false
      reveal()
    }
  }

  /** First landing: the lenses pop in one by one, then the arrow, then the title. */
  function reveal() {
    const tl = gsap.timeline()
    tl.call(() => lenses.right.show(pos, isIdle), null, 0)
    tl.call(() => lenses.top.show(pos, isIdle), null, 0.18)
    tl.call(() => lenses.left.show(pos, isIdle), null, 0.36)
    tl.to(button, { opacity: 1, scale: 1, duration: 0.6, ease: 'back.out(1.7)' }, 0.45)
    tl.call(() => {
      titlesAllowed = true
      updateTitles()
    }, null, 0.5)
  }

  // ---------------------------------------------------------------- frame loop

  let ticking = false
  const startLoop = () => {
    if (!ticking) {
      ticking = true
      gsap.ticker.add(tick)
    }
  }
  const stopLoop = () => {
    if (ticking) {
      ticking = false
      gsap.ticker.remove(tick)
    }
  }

  function tick(time, deltaMs) {
    const d = Math.min(deltaMs / 16.667, 4)

    if (!touching) {
      if (introRunning) {
        // The intro is a flick replayed: it starts four cards back at a fixed
        // speed and decays with the same friction, so it lands exactly.
        introFrames += d
        const f = Math.pow(PHYS.friction, introFrames)
        vel = INTRO_SPEED * f
        target = start - INTRO_DISTANCE * f
        if (vel < PHYS.speedFloor) {
          vel = 0
          target = start
          introRunning = false
        }
      } else {
        target += vel * d
        vel *= Math.pow(PHYS.friction, d)
        if (Math.abs(vel) < PHYS.speedFloor) vel = 0
      }
    }
    if (!introRunning) target = lerp(target, Math.round(target), 1 - Math.pow(1 - PHYS.snap, d))
    pos = lerp(pos, target, 1 - Math.pow(1 - PHYS.lerp, d))

    const sign = Math.sign(vel)
    if (sign !== 0) lastSign = sign

    const v = clamp(vel / DRIFT.threshold, -1, 1)
    velSmooth += (v - velSmooth) * (Math.abs(v) > Math.abs(velSmooth) ? 0.3 : 0.08)
    if (Math.abs(velSmooth - v) < 5e-4) velSmooth = v
    applyDrift()
    if (cooldown > 0) cooldown--

    const moved = pos - lastPos
    if (Math.abs(moved) > PHYS.moveFloor) {
      const c = mod(Math.round(pos), COUNT)
      if (c !== current) {
        current = c
        markActive()
      }
      layout()
      lastPos = pos
      idleFrames = 0

      // Squash: the faster the cards pass, the more the columns shrink.
      const pxPerMs = (Math.abs(moved) * slideH) / (d * 16.667)
      const s = Math.max(0.6, 1 - pxPerMs * 0.05)
      for (const q of squashers) {
        q.x(s)
        q.y(s)
      }

      const landing = mod(Math.round(target), COUNT)
      const off = Math.abs(target - Math.round(target))
      const limit = isIdle ? PHYS.predictHideSpeed : PHYS.predictSpeed
      if (
        Math.abs(vel) < limit &&
        off < PHYS.predictSnap &&
        (!revealed || Math.abs(pos - target) < PHYS.predictArrive) &&
        cooldown === 0
      ) {
        setPredicted(landing)
        if (started) setIdle(true)
      } else {
        if (isIdle) cooldown = PHYS.titleCooldownFrames
        setIdle(false)
      }
    } else {
      idleFrames++
      const g = glassIntensity()
      for (const l of lensList) l.update(pos, g)
      const smoothing = lensList.some((l) => l.isSmoothing())
      if (started && idleFrames >= SETTLE_FRAMES && vel === 0 && !smoothing && Math.abs(velSmooth) < 0.001) {
        pos = Math.round(target)
        target = pos
        lastPos = pos
        current = mod(pos, COUNT)
        markActive()
        setPredicted(current)
        setIdle(true)
        layout()
        gsap.to([main.container, sub.container], { scale: 1, duration: 0.3, ease: 'power2.out', overwrite: 'auto' })
        stopLoop()
      }
    }
  }

  // ---------------------------------------------------------------- intro

  function intro() {
    started = true
    const t = start - INTRO_DISTANCE
    pos = target = lastPos = t
    vel = INTRO_SPEED
    introFrames = 0
    introRunning = true
    current = mod(Math.round(pos), COUNT)
    markActive()

    gsap.to(columnsVisible().map((c) => c.column), { opacity: 1, duration: 0.3, ease: 'power2.out' })
    gsap.fromTo(
      [main.track, sub.track],
      { scaleX: 0.85, scaleY: 1.18 },
      { scaleX: 1, scaleY: 1, duration: 0.6, ease: 'power2.out' }
    )
    fan.v = 1
    gsap.to(fan, { v: 0, duration: 1, ease: 'power2.out', onUpdate: layout })
    gsap.set(button, { opacity: 0, scale: 0.5 })
    layout()
    startLoop()
  }

  // ---------------------------------------------------------------- input

  controller.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      if (opening) return
      introRunning = false
      let dy = e.deltaY
      if (e.deltaMode === 1) dy *= 40
      if (e.deltaMode === 2) dy *= window.innerHeight || 800
      vel += dy * PHYS.wheel
      idleFrames = 0
      startLoop()
    },
    { passive: false }
  )

  controller.addEventListener(
    'touchstart',
    (e) => {
      if (opening) return
      introRunning = false
      touching = true
      vel = 0
      touchY = e.touches[0].pageY
      touchT = e.timeStamp
      idleFrames = 0
      startLoop()
    },
    { passive: true }
  )

  controller.addEventListener(
    'touchmove',
    (e) => {
      e.preventDefault()
      if (opening) return
      const y = e.touches[0].pageY
      const dy = touchY - y
      const dt = Math.max(e.timeStamp - touchT, 1)
      const h = window.innerHeight || 800
      target += (dy / h) * PHYS.touch * 100
      vel = (dy / h) * (16 / dt) * PHYS.touch * 40
      touchY = y
      touchT = e.timeStamp
    },
    { passive: false }
  )

  controller.addEventListener('touchend', () => (touching = false), { passive: true })

  window.addEventListener('keydown', (e) => {
    if (opening) return
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault()
      introRunning = false
      vel += e.key === 'ArrowDown' ? 0.24 : -0.24
      idleFrames = 0
      startLoop()
    }
  })

  function scrollToWork(i) {
    const g = mod(pos, COUNT)
    let s = i - g
    while (s > COUNT / 2) s -= COUNT
    while (s < -COUNT / 2) s += COUNT
    introRunning = false
    target = pos + s
    vel = 0
    idleFrames = 0
    startLoop()
  }

  function onCardClick(i) {
    if (opening) return
    if (i === current) openWork()
    else scrollToWork(i)
  }

  // ---------------------------------------------------------------- opening a work

  const workPage = document.getElementById('work-page')
  const workTitle = document.getElementById('work-title')
  const workCategory = document.getElementById('work-category')
  const workBack = document.getElementById('work-back')
  let overlay = null

  function openWork() {
    opening = true
    vel = 0
    target = Math.round(pos)
    const work = WORKS[current]

    // Preload the banner while everything leaves.
    const img = new Image()
    img.src = work.card
    const ready = img.decode ? img.decode().catch(() => {}) : Promise.resolve()

    const card = main.cards[current]
    const r = card.getBoundingClientRect()
    const cx = r.left + r.width / 2
    const cy = r.top + r.height / 2

    // The card tips back and away, edge-on.
    gsap.to(card, {
      duration: 0.3,
      rotateX: -90,
      rotateY: 20,
      ease: 'power1.in',
      onComplete: async () => {
        await Promise.race([ready, new Promise((res) => setTimeout(res, 300))])
        landOverlay(work, cx - window.innerWidth / 2, cy - window.innerHeight / 2)
      },
    })

    gsap.to(button, { duration: 0.3, opacity: 0, scale: 0.85, ease: 'power2.in' })
    gsap.to(titleContainer, { duration: 0.3, opacity: 0, ease: 'power2.in' })
    lenses.left.hide()
    gsap.delayedCall(0.06, () => lenses.top.hide())
    gsap.delayedCall(0.12, () => lenses.right.hide())
    const containers = [main.container, sub.container]
    gsap.set(containers, { filter: 'blur(0px)' })
    gsap.to(containers, { duration: 0.5, delay: 0.1, y: 30, opacity: 0, filter: 'blur(8px)', ease: 'power2.in' })
  }

  /**
   * The same image comes back from where the card was, tipped the same way,
   * swings flat to the centre, grows to fill the screen, then drops into a
   * banner with a slight sag along its bottom edge that springs straight.
   */
  function landOverlay(work, ox, oy) {
    const vw = window.innerWidth
    const vh = window.innerHeight
    overlay = el('div', 'overlay')
    const thumb = el('div', 'overlay__thumbnail')
    const mask = el('div', 'overlay__mask')
    const img = el('img', 'overlay__image')
    img.src = work.card
    img.alt = ''
    mask.append(img)
    thumb.append(mask)
    overlay.append(thumb)
    document.body.append(overlay)

    gsap.set(thumb, { rotateX: -90, rotateY: 20, x: ox, y: oy })
    gsap.set(img, { height: vh })

    const narrow = vw <= 768
    const s = 1 - clamp((vw - 375) / 1065, 0, 1)
    const sag = 0.8 + s * 0.05
    const stretch = 1.025 - s * 0.005
    const path = document.querySelector('.thumbnail-clip-path')
    gsap.set(path, { attr: { d: 'M0,0 H1 V1 Q0.5,1 0,1 Z' } })

    const tl = gsap.timeline({ onComplete: () => showWorkPage(work) })
    tl.to(thumb, { duration: 0.6, x: 0, y: 0, rotateX: 0, rotateY: 0, ease: 'expo.out' }, 'start')
    tl.to(mask, { duration: 0.6, width: '100%', height: '100%', borderRadius: 0, ease: 'expo.in' }, 'start')
    tl.set(thumb, { clipPath: 'url(#thumbnail-clip-path)', transformOrigin: 'top center' }, 'set')
    tl.to(thumb, { duration: 0.8, height: narrow ? 300 : 512, ease: 'expo.out' }, 'end')
    tl.to(img, { duration: 0.8, height: vw, ease: 'expo.out' }, 'end')
    tl.to(path, { duration: 0.28, attr: { d: `M0,0 H1 V1 Q0.5,${sag} 0,1 Z` }, ease: 'sine.inOut' }, 'end')
    tl.to(thumb, { duration: 0.28, scaleY: stretch, ease: 'sine.inOut' }, 'end')
    tl.to(path, { duration: 0.36, attr: { d: 'M0,0 H1 V1 Q0.5,1 0,1 Z' }, ease: 'sine.inOut' }, 'end+=0.28')
    tl.to(thumb, { duration: 0.36, scaleY: 1, ease: 'sine.inOut' }, 'end+=0.28')
  }

  function showWorkPage(work) {
    workTitle.textContent = work.title
    workCategory.textContent = work.category
    workPage.hidden = false
    indexEl.style.visibility = 'hidden'
    stopLoop()
    gsap.fromTo(
      workPage.querySelector('.work-page__body').children,
      { opacity: 0, y: 20 },
      { opacity: 1, y: 0, duration: 0.6, stagger: 0.08, ease: 'power2.out' }
    )
    workBack.focus({ preventScroll: true })
  }

  /** Back to the list: everything resets and the intro replays onto this work. */
  function closeWork() {
    gsap.to([workPage, overlay], {
      opacity: 0,
      duration: 0.35,
      ease: 'power2.in',
      onComplete: () => {
        overlay?.remove()
        overlay = null
        workPage.hidden = true
        gsap.set(workPage, { clearProps: 'opacity' })
        resetIndex()
        intro()
      },
    })
  }

  function resetIndex() {
    start = current
    opening = false
    revealed = false
    titlesAllowed = false
    isIdle = false
    cooldown = 0
    velSmooth = 0
    prevGlass = 0
    for (const l of lensList) l.reset()
    if (titleItems) {
      titleItems.land.remove()
      titleItems.port.remove()
    }
    titleItems = null
    titleShown = false
    gsap.set(titleContainer, { clearProps: 'opacity' })
    gsap.set(main.cards[current], { clearProps: 'transform' })
    gsap.set([main.container, sub.container], { y: 0, opacity: 1, filter: 'none', scale: 1 })
    gsap.set([main.column, sub.column], { opacity: 0 })
    indexEl.style.visibility = ''
  }

  workBack.addEventListener('click', closeWork)

  // ---------------------------------------------------------------- header pill

  function initNav() {
    const nav = document.querySelector('.header-nav')
    const bg = nav.querySelector('.header-nav__bg')
    const links = [...nav.querySelectorAll('.header-nav__link')]
    const active = nav.querySelector('.is-active')
    const moveTo = (link) => {
      bg.style.width = `${link.offsetWidth}px`
      bg.style.transform = `translateX(${link.offsetLeft}px)`
      links.forEach((l) => l.classList.toggle('is-pill', l === link))
    }
    links.forEach((l) => l.addEventListener('mouseenter', () => moveTo(l)))
    nav.addEventListener('mouseleave', () => moveTo(active))
    document.fonts?.ready.then(() => moveTo(active))
    moveTo(active)
  }

  // ---------------------------------------------------------------- go

  let resizeFrame = 0
  window.addEventListener('resize', () => {
    cancelAnimationFrame(resizeFrame)
    resizeFrame = requestAnimationFrame(() => {
      measure()
      gsap.set(columnsVisible().map((c) => c.column), { opacity: started ? 1 : 0 })
    })
  })

  initNav()
  measure()
  setPredicted(start)
  intro()
})()
