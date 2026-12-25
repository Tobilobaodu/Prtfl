import {defineArrayMember, defineField, defineType} from 'sanity'
import {DEMOS} from './demos'

/**
 * Collection of websites: one document (id "websiteCollection") with the ring
 * of cards at /archive. structure.ts pins it to the sidebar and
 * sanity.config.ts stops a second one being created. The row that leads there
 * is an ordinary project whose "Opens" is Collection of websites.
 *
 * Anything left empty falls back to web-next/lib/collection.js, which also says
 * how each website's card turns into it. A website missing there still works,
 * with a plainer change.
 */
export const WEBSITE_COLLECTION_ID = 'websiteCollection'

const HOME_PAGES = DEMOS.filter(({title}) => title.endsWith(': Home page')).map(({title, value}) => ({
  title: title.replace(': Home page', ''),
  value,
}))

export default defineType({
  name: 'websiteCollection',
  title: 'Collection of websites',
  type: 'document',
  fields: [
    defineField({
      name: 'ring',
      title: 'Ring',
      type: 'string',
      description:
        'How the cards are arranged. Archive ring: a true circle of cards. Fluid ring: loose cards that sway as they pass.',
      options: {
        list: [
          {title: 'Archive ring', value: 'archive'},
          {title: 'Fluid ring', value: 'fluid'},
        ],
        layout: 'radio',
        direction: 'horizontal',
      },
      initialValue: 'archive',
    }),
    defineField({
      name: 'cards',
      title: 'Cards',
      type: 'array',
      description:
        'The websites, in the order they come round. The ring always shows ten cards and repeats these. Drag to reorder.',
      validation: (Rule) => Rule.min(1),
      of: [
        defineArrayMember({
          name: 'websiteCard',
          title: 'Card',
          type: 'object',
          fields: [
            defineField({
              name: 'front',
              title: 'Front design',
              type: 'image',
              description:
                'The whole front as one picture, PNG or JPG. Design it at 200 x 252 and export at 4x (800 x 1008) or more so it stays sharp. Leave the corners square: the page rounds them.',
              validation: (Rule) =>
                Rule.custom((image) => {
                  const size = /-(\d+)x(\d+)-\w+$/.exec((image as {asset?: {_ref?: string}} | undefined)?.asset?._ref ?? '')
                  if (!size) return true
                  const [w, h] = [Number(size[1]), Number(size[2])]
                  if (w < 800) return `This picture is ${w} x ${h}, so it will look soft. Export it at 4x or more.`
                  return Math.abs(w / h - 200 / 252) > 0.02 ? 'Not the shape of the card (200 x 252), so its edges will be trimmed.' : true
                }).warning(),
            }),
            defineField({name: 'name', title: 'Name', type: 'string', validation: (Rule) => Rule.required()}),
            defineField({
              name: 'category',
              title: 'Category',
              type: 'string',
              description: 'The small orange line over the name on the back, such as Real Estate.',
            }),
            defineField({
              name: 'website',
              title: 'Website it opens',
              type: 'string',
              options: {list: HOME_PAGES, layout: 'dropdown'},
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: 'description',
              title: 'Text on the back',
              type: 'text',
              rows: 3,
              description: 'One short sentence under the name. The design has room for about six lines.',
              validation: (Rule) => Rule.max(130).warning('Long for the card: on small screens the end may be cut off.'),
            }),
          ],
          preview: {select: {title: 'name', subtitle: 'website', media: 'front'}},
        }),
      ],
      initialValue: [
        {
          _type: 'websiteCard',
          _key: 'nedcomoaks',
          name: 'NedcomOaks',
          category: 'Real Estate',
          website: '/nedcomoaks-demo',
          description: 'A website for a property developer based in Nigeria',
        },
        {
          _type: 'websiteCard',
          _key: 'refuel',
          name: 'Refuel Energy',
          category: 'Oil and Gas',
          website: '/refuel-demo',
          description: 'A website for an oil and gas company based in Nigeria',
        },
        {
          _type: 'websiteCard',
          _key: 'motongen',
          name: 'MotoNgen',
          category: 'Automotive',
          website: '/motongen-demo',
          description: 'A website for an engine and gearbox remanufacturer based in Nigeria',
        },
        {
          _type: 'websiteCard',
          _key: 'motomi',
          name: 'Motomi',
          category: 'Automotive',
          website: '/motomi-demo',
          description: 'A website for a vehicle and generator repair company based in Nigeria',
        },
      ],
    }),
    defineField({
      name: 'heading',
      title: 'Heading',
      type: 'text',
      rows: 3,
      description: 'Each line here is a line on the page. The cards are sized for three.',
      initialValue: 'Archive of\ndecommissioned\nwebsite',
    }),
    defineField({
      name: 'intro',
      title: 'Text under the heading',
      type: 'text',
      rows: 3,
      initialValue:
        'A curated archive of client websites that were abandoned or left unpaid, preserved for future reference and record.',
    }),
  ],
  preview: {
    prepare: () => ({title: 'Collection of websites'}),
  },
})
