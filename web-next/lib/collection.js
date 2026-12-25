/**
 * The Collection of websites page (app/archive, components/CardRing.js).
 *
 * Its words and cards are edited in the Studio, under "Collection of websites"
 * (schemaTypes/websiteCollection.ts). What is here is used until that document
 * exists, and for anything left empty in it.
 */
export const HEADING = ['Archive of', 'decommissioned', 'website']
export const INTRO =
  'A curated archive of client websites that were abandoned or left unpaid, preserved for future reference and record.'

export const RINGS = ['archive', 'fluid']

/** The link on the back of every card. */
export const CTA_LABEL = 'View project'

/** Shown on a front that has no design yet, under the website's logo. */
export const CARD_TEXT = ['Here is a collection', 'of photos taken on', 'my phone.']

/**
 * The websites a card can open, and how its card turns into each of them.
 *
 *   src      a demo in public/<name>-demo
 *   kind     the category over the name on the back
 *   front    the designed front, 200 x 252 or a multiple of it
 *   logo     drawn on the plain front while there is no design, in the card's
 *            own 200 x 252 units
 *   picture  the website's opening picture, which the card turns into
 *   ground, after, bar, tint   the website's colours around that picture, below
 *            it, in the demo bar, and the shade over the picture
 *   py       0 pins the picture to its top edge, .5 centres it
 *   land     where the picture sits once the website has loaded, so the card
 *            lands on it exactly. No answer means it simply fades in.
 */
const box = (doc, selector) => doc.querySelector(selector).getBoundingClientRect()

export const SITES = [
  {
    name: 'NedcomOaks',
    src: '/nedcomoaks-demo',
    kind: 'Real Estate',
    about: 'A website for a property developer based in Nigeria',
    front: '/collection/nedcomoaks-front.webp',
    logo: [{ src: '/collection/nedcomoaks.png', x: 12, y: 15, w: 110 }],
    picture: '/nedcomoaks-demo/img/hero-fog.jpg',
    bar: '#0f0f0f', ground: '#ffffff', after: '#1c1c1c', tint: ['#1c1c1c', 0.35], py: 0.5,
    land: (doc) => {
      const h = box(doc, '.hero')
      return { pic: [0, h.top, h.width, h.height], clip: [0, h.top, h.width, h.bottom], band: box(doc, '.intro').bottom }
    },
  },
  {
    name: 'Refuel Energy',
    src: '/refuel-demo',
    kind: 'Oil and Gas',
    about: 'A website for an oil and gas company based in Nigeria',
    logo: [{ src: '/collection/refuel.png', x: 12, y: 13, w: 110 }],
    picture: '/refuel-demo/img/tanker.jpg',
    bar: '#1f1f20', ground: '#ffffff', after: '#f7f9f9', tint: ['#000000', 0], py: 0.5,
    land: (doc, win) => {
      const i = box(doc, '.mosaic--hero .cut:nth-last-child(2)')
      const z = i.width / 684
      if (!i.width || i.left + 171 * z > win.innerWidth - 60) return null
      return {
        pic: [i.left, i.top, i.width, i.height],
        clip: [i.left + 171 * z, i.top + 9 * z, i.left + 471 * z, i.top + 308 * z],
        band: box(doc, '.band--home').top,
      }
    },
  },
  {
    name: 'MotoNgen',
    src: '/motongen-demo',
    kind: 'Automotive',
    about: 'A website for an engine and gearbox remanufacturer based in Nigeria',
    logo: [
      { src: '/motongen-demo/img/logo-mark.png', x: 12, y: 15, w: 26 },
      // The wordmark file is white, so it is redrawn in the card's ink.
      { src: '/motongen-demo/img/logo-wordmark-white.png', x: 43, y: 17, w: 84, ink: '#1d1c1c' },
    ],
    picture: '/motongen-demo/img/home-hero.jpg',
    bar: '#1f1f20', ground: '#e4f1fe', after: '#e4f1fe', tint: ['#232528', 0.6], py: 0.5,
    land: (doc, win) => {
      const h = box(doc, '.home-hero')
      const s = win.getComputedStyle(doc.querySelector('.home-hero'), '::before')
      const t = parseFloat(s.height)
      const left = /polygon\(.*?([\d.]+)%\)$/.exec(s.clipPath)
      return {
        pic: [0, h.top, h.width, t],
        clip: [0, h.top, h.width, h.top + t],
        slope: t * (1 - (left ? left[1] : 100) / 100), // its bottom edge is cut at an angle
        band: 1e5,
      }
    },
  },
  {
    name: 'Motomi',
    src: '/motomi-demo',
    kind: 'Automotive',
    about: 'A website for a vehicle and generator repair company based in Nigeria',
    logo: [{ src: '/motomi-demo/img/logo.png', x: 12, y: 14, w: 104 }],
    picture: '/motomi-demo/img/hero.jpg',
    bar: '#1f1f20', ground: '#000000', after: '#000000', tint: ['#000000', 0.3], py: 0,
    land: (doc, win) => {
      if (win.innerWidth < 761) return null // phones get a different picture
      const i = box(doc, '.home-hero__bg img')
      const b = box(doc, '.home-hero__bg')
      return { pic: [i.left, i.top, i.width, i.height], clip: [0, b.top, b.width, b.bottom], band: 1e5 }
    },
  },
]

// A website added in the Studio that is not above still works: its card turns
// into its own front, which then fades into the website.
const plain = { logo: [], bar: '#1f1f20', ground: '#161616', after: '#161616', tint: ['#000000', 0], py: 0.5, land: () => null }

/**
 * The cards in the loop: the Studio's list, each filled in from SITES where it
 * leaves something empty, or SITES itself when there is no list.
 *
 * @param {{src: string, name?: string, kind?: string, about?: string, front?: string}[]} [list]
 */
export function toCards(list) {
  const chosen = (list ?? []).filter((c) => c?.src)
  if (!chosen.length) return SITES
  return chosen.map((c) => {
    const site = SITES.find((s) => s.src === c.src) ?? plain
    const front = c.front || site.front
    return {
      ...site,
      src: c.src,
      name: c.name || site.name || 'Website',
      kind: c.kind || site.kind || '',
      about: c.about || site.about || '',
      front,
      picture: site.picture ?? front,
    }
  })
}
