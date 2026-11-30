import {defineType, defineField, defineArrayMember} from 'sanity'
import {demoLinkFields, DEMOS} from './demos'

/**
 * A live HTML demo inside a desktop browser window. Visitors scroll and click
 * the page as normal. The page shows at 1440 wide, so build the demo as an
 * ordinary desktop page; it must be served from this site for notes to work.
 *
 * Notes work as in the Phone Demo: each points at a part of the page and only
 * shows while that part is on screen. The window fills the column, so notes
 * always show as numbered pins on the page with the list underneath.
 */
export default defineType({
  name: 'browserDemo',
  title: 'Browser Demo',
  type: 'object',
  description: 'A working website demo inside a desktop browser window, with notes that follow the page.',
  fields: [
    ...demoLinkFields({required: true}).map(field =>
      field.name === 'demo'
        ? {...field, description: 'The page shown in the browser. Pick one of the demos on this site.'}
        : field.name === 'linkLabel'
          ? {...field, description: 'Text for the link under the browser that opens the demo on its own. Defaults to “Open demo in a new tab”.'}
          : field
    ),
    defineField({
      name: 'caption',
      title: 'Caption',
      type: 'string',
      description: 'Optional line under the browser.'
    }),
    defineField({
      name: 'notes',
      title: 'Notes',
      type: 'array',
      description:
        'Each note points at a part of the page and shows as a numbered pin only while that part is on screen. Leave empty for a plain browser.',
      of: [
        defineArrayMember({
          name: 'browserNote',
          title: 'Note',
          type: 'object',
          fields: [
            defineField({
              name: 'target',
              title: 'Points at',
              type: 'string',
              description:
                'The name given to that part in the demo’s HTML (data-annotate="…"), e.g. products-table.',
              validation: Rule => Rule.required().regex(/^[a-z0-9-]+$/, {name: 'lowercase name'})
            }),
            defineField({name: 'title', title: 'Title', type: 'string', validation: Rule => Rule.required()}),
            defineField({name: 'text', title: 'Text', type: 'text', rows: 3})
          ],
          preview: {
            select: {title: 'title', target: 'target'},
            prepare: ({title, target}) => ({title: title || 'Untitled note', subtitle: target || '—'})
          }
        })
      ]
    })
  ],
  preview: {
    select: {demo: 'demo', linkUrl: 'linkUrl', notes: 'notes', caption: 'caption'},
    prepare({demo, linkUrl, notes, caption}) {
      const name = DEMOS.find(d => d.value === demo)?.title || linkUrl || 'No demo yet'
      const count = notes?.length || 0
      return {title: caption || 'Browser Demo', subtitle: `${name} · ${count} note${count === 1 ? '' : 's'}`}
    }
  }
})
