import {defineType, defineField} from 'sanity'
import {demoLinkFields, DEMOS} from './demos'

/**
 * A short prompt to open a demo: a heading, an optional line under it, and a
 * dark button with an offset accent shadow. Usually sits under a Phone or
 * Browser Demo ("Click above to explore"). The whole block aligns left,
 * centre or right, text and button together.
 */
export default defineType({
  name: 'demoPrompt',
  title: 'Demo Prompt',
  type: 'object',
  description: 'A heading, a line of text and a button that opens a demo.',
  fields: [
    defineField({
      name: 'heading',
      title: 'Heading',
      type: 'string',
      description: 'Defaults to “Click above to explore”.'
    }),
    defineField({
      name: 'text',
      title: 'Text',
      type: 'string',
      description: 'Optional line under the heading, e.g. Open the KRFI prototype.'
    }),
    ...demoLinkFields({required: true}).map(field =>
      field.name === 'linkLabel'
        ? {...field, title: 'Button label', description: 'Text on the button. Defaults to “Click here”.'}
        : field
    ),
    defineField({
      name: 'align',
      title: 'Alignment',
      type: 'string',
      description: 'Where the heading, text and button sit in the content column.',
      options: {
        list: [
          {title: 'Left', value: 'left'},
          {title: 'Centre', value: 'center'},
          {title: 'Right', value: 'right'}
        ],
        layout: 'radio',
        direction: 'horizontal'
      },
      initialValue: 'center'
    })
  ],
  preview: {
    select: {heading: 'heading', demo: 'demo', linkUrl: 'linkUrl', align: 'align'},
    prepare({heading, demo, linkUrl, align}) {
      const name = DEMOS.find(d => d.value === demo)?.title || linkUrl || 'No link yet'
      return {title: heading || 'Click above to explore', subtitle: `${name} · ${align || 'center'}`}
    }
  }
})
