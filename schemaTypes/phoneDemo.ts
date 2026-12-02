import {defineType, defineField, defineArrayMember} from 'sanity'
import {demoLinkFields, DEMOS} from './demos'

/**
 * A live HTML demo running inside an iPhone frame, with optional notes beside
 * it. Visitors use the app as normal; each note points at one part of a screen
 * and only shows while that part is on screen, so notes follow scrolling and
 * change with the screen. A screen with no notes shows none.
 *
 * The demo must be built at the iPhone screen size (402 x 874) and be served
 * from this site, so it can be shown in the frame and its parts can be found.
 *
 * "Shows" picks how the phone presents it: a mobile app opens from its icon
 * on a phone home screen; a website sits in a phone browser. Blocks saved
 * before this option existed have none and show the demo full screen.
 */
export default defineType({
  name: 'phoneDemo',
  title: 'Phone Demo',
  type: 'object',
  description: 'A working app demo inside an iPhone frame, with notes that follow the screen.',
  fields: [
    defineField({
      name: 'shows',
      title: 'Shows',
      type: 'string',
      description:
        'Mobile app: the phone starts on its home screen and visitors tap your app’s icon to open it. Website or web app: the page sits in a phone browser with its address.',
      options: {
        list: [
          {title: 'Mobile app', value: 'app'},
          {title: 'Website or web app', value: 'website'}
        ],
        layout: 'radio',
        direction: 'horizontal'
      },
      initialValue: 'app'
    }),
    defineField({
      name: 'appName',
      title: 'App name',
      type: 'string',
      description: 'Shown under the icon on the home screen. Keep it short, e.g. Sterling.',
      hidden: ({parent}) => parent?.shows !== 'app',
      validation: Rule =>
        Rule.max(14).warning('Long names get cut off under the icon.').custom((name, context) => {
          const parent = context.parent as {shows?: string} | undefined
          return parent?.shows === 'app' && !name ? 'Add the app’s name.' : true
        })
    }),
    defineField({
      name: 'appIcon',
      title: 'App icon',
      type: 'image',
      description: 'A square image, full bleed (no rounded corners: the phone rounds them). At least 180 x 180.',
      hidden: ({parent}) => parent?.shows !== 'app',
      validation: Rule =>
        Rule.custom((icon, context) => {
          const parent = context.parent as {shows?: string} | undefined
          return parent?.shows === 'app' && !(icon as {asset?: unknown} | undefined)?.asset ? 'Add the app’s icon.' : true
        })
    }),
    defineField({
      name: 'appColor',
      title: 'Launch screen colour',
      type: 'string',
      description: 'The colour behind the icon while the app opens, usually the icon’s background, e.g. #3d315b.',
      hidden: ({parent}) => parent?.shows !== 'app',
      validation: Rule => Rule.regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, {name: 'hex colour like #3d315b'})
    }),
    ...demoLinkFields({required: true}).map(field =>
      field.name === 'demo'
        ? {...field, description: 'The app shown in the phone. Pick one of the demos on this site.'}
        : field.name === 'linkLabel'
          ? {...field, description: 'Text for the link under the phone that opens the demo on its own. Defaults to “Open demo in a new tab”.'}
          : field
    ),
    defineField({
      name: 'caption',
      title: 'Caption',
      type: 'string',
      description: 'Optional line under the phone.'
    }),
    defineField({
      name: 'statusBar',
      title: 'Status bar colour',
      type: 'string',
      description:
        'The time, signal and battery icons at the top of the phone, for screens of the app that don’t set it themselves. Use light for a dark app.',
      hidden: ({parent}) => parent?.shows === 'website',
      options: {list: [{title: 'Dark', value: 'dark'}, {title: 'Light', value: 'light'}], layout: 'radio', direction: 'horizontal'},
      initialValue: 'dark'
    }),
    defineField({
      name: 'notes',
      title: 'Notes',
      type: 'array',
      description:
        'Each note points at a part of the app and shows only while that part is on screen. Leave empty for a plain phone.',
      of: [
        defineArrayMember({
          name: 'phoneNote',
          title: 'Note',
          type: 'object',
          fields: [
            defineField({
              name: 'target',
              title: 'Points at',
              type: 'string',
              description:
                'The name given to that part in the demo’s HTML (data-annotate="…"), e.g. balance. The demo’s source lists its names.',
              validation: Rule => Rule.required().regex(/^[a-z0-9-]+$/, {name: 'lowercase name'})
            }),
            defineField({name: 'title', title: 'Title', type: 'string', validation: Rule => Rule.required()}),
            defineField({name: 'text', title: 'Text', type: 'text', rows: 3}),
            defineField({
              name: 'side',
              title: 'Side',
              type: 'string',
              description: 'Which side of the phone the note sits on, on wide screens.',
              options: {list: [{title: 'Left', value: 'left'}, {title: 'Right', value: 'right'}], layout: 'radio', direction: 'horizontal'},
              initialValue: 'right'
            })
          ],
          preview: {
            select: {title: 'title', target: 'target', side: 'side'},
            prepare: ({title, target, side}) => ({title: title || 'Untitled note', subtitle: `${target || '—'} · ${side || 'right'}`})
          }
        })
      ]
    })
  ],
  preview: {
    select: {demo: 'demo', linkUrl: 'linkUrl', notes: 'notes', caption: 'caption', shows: 'shows', media: 'appIcon'},
    prepare({demo, linkUrl, notes, caption, shows, media}) {
      const name = DEMOS.find(d => d.value === demo)?.title || linkUrl || 'No demo yet'
      const count = notes?.length || 0
      const kind = shows === 'app' ? 'App' : shows === 'website' ? 'Website' : 'Full screen'
      return {title: caption || 'Phone Demo', subtitle: `${kind} · ${name} · ${count} note${count === 1 ? '' : 's'}`, media}
    }
  }
})
