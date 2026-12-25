import {defineField} from 'sanity'

/**
 * The static HTML demos served from web-next/public/<folder>/. Each one shows
 * up in the "Live demo" dropdown on blocks that can link to a demo, and on a
 * project set to open a live demo instead of a case study.
 *
 * To add a demo: put its folder in web-next/public/, add its rewrites in
 * web-next/next.config.mjs, then add a line here and redeploy the Studio.
 */
export const DEMOS = [
  {title: 'KRFI: Residential landing page', value: '/krfi-demo'},
  {title: 'KRFI: Residential products page', value: '/krfi-demo/products'},
  {title: 'KRFI: Buy to let products page', value: '/krfi-demo/buy-to-let'},
  {title: 'Refuel Energy: Home page', value: '/refuel-demo'},
  {title: 'Refuel Energy: About page', value: '/refuel-demo/about'},
  {title: 'Refuel Energy: Services page', value: '/refuel-demo/services'},
  {title: 'Refuel Energy: Contact page', value: '/refuel-demo/contact'},
  {title: 'MotoNgen: Home page', value: '/motongen-demo'},
  {title: 'MotoNgen: About page', value: '/motongen-demo/about'},
  {title: 'MotoNgen: Engine page', value: '/motongen-demo/engine'},
  {title: 'MotoNgen: Gearbox page', value: '/motongen-demo/gearbox'},
  {title: 'MotoNgen: Axle and differentials page', value: '/motongen-demo/axles'},
  {title: 'MotoNgen: Academy page', value: '/motongen-demo/academy'},
  {title: 'MotoNgen: Find an installer page', value: '/motongen-demo/installer'},
  {title: 'MotoNgen: Contact page', value: '/motongen-demo/contact'},
  {title: 'Motomi: Home page', value: '/motomi-demo'},
  {title: 'Motomi: About page', value: '/motomi-demo/about'},
  {title: 'Motomi: Auto repairs page', value: '/motomi-demo/auto-repairs'},
  {title: 'Motomi: Diesel and generator repairs page', value: '/motomi-demo/generators'},
  {title: 'Motomi: Engine rebuild page', value: '/motomi-demo/engine-rebuild'},
  {title: 'Motomi: Car care page', value: '/motomi-demo/car-care'},
  {title: 'Motomi: Contact page', value: '/motomi-demo/contact'},
  {title: 'Nedcomoaks: Home page', value: '/nedcomoaks-demo'},
  {title: 'Nedcomoaks: About page', value: '/nedcomoaks-demo/about'},
  {title: 'Nedcomoaks: Projects page', value: '/nedcomoaks-demo/projects'},
  {title: 'Nedcomoaks: Contact page', value: '/nedcomoaks-demo/contact'},
  {title: 'Sample mobile app (placeholder for the Phone Demo block)', value: '/sample-app-demo'},
  {title: 'Sterling University: Student app (Phone Demo)', value: '/sterling-demo'},
  {title: 'Glass carousel: Works index motion study', value: '/glass-carousel-demo'},
]

/**
 * The link fields shared by the Live Demo Link block and the Before and After
 * Slider: pick a demo, or type any other URL, plus an optional label.
 */
export const demoLinkFields = ({required = false} = {}) => [
  defineField({
    name: 'demo',
    title: 'Live demo',
    type: 'string',
    description: 'Opens in a new tab.',
    options: {list: DEMOS, layout: 'dropdown'},
    validation: Rule =>
      Rule.custom((demo, context) => {
        const parent = context.parent as {linkUrl?: string} | undefined
        return !required || demo || parent?.linkUrl
          ? true
          : 'Pick a demo, or fill in Other link URL.'
      })
  }),
  defineField({
    name: 'linkUrl',
    title: 'Other link URL',
    type: 'url',
    description: 'For a link that is not in the demo list: a path on this site or a full URL.',
    hidden: ({parent}) => Boolean(parent?.demo),
    validation: Rule => Rule.uri({allowRelative: true, scheme: ['http', 'https']})
  }),
  defineField({
    name: 'linkLabel',
    title: 'Link label',
    type: 'string',
    description: 'Text for the link. Defaults to “View live demo”.',
    hidden: ({parent}) => !parent?.demo && !parent?.linkUrl
  })
]
