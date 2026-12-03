import {defineType, defineField} from 'sanity'
import {DEMOS} from './demos'

const opensDemo = ({parent}: {parent?: {opens?: string}}) => parent?.opens === 'demo'

export default defineType({
  name: 'project',
  title: 'Project',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Project Title',
      type: 'string',
      validation: Rule => Rule.required()
    }),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      options: {
        source: 'title',
        maxLength: 96
      }
    }),
    defineField({
      name: 'opens',
      title: 'Opens',
      type: 'string',
      description:
        'What the project opens from the homepage, Portfolio, Sandbox and "More projects" lists. A live demo opens in a new tab and needs no case study.',
      options: {
        list: [
          {title: 'Case study', value: 'caseStudy'},
          {title: 'Live demo', value: 'demo'}
        ],
        layout: 'radio',
        direction: 'horizontal'
      },
      initialValue: 'caseStudy'
    }),
    defineField({
      name: 'demo',
      title: 'Live demo',
      type: 'string',
      options: {list: DEMOS, layout: 'dropdown'},
      hidden: ({parent}) => !opensDemo({parent}),
      validation: Rule =>
        Rule.custom((demo, context) => {
          const parent = context.parent as {opens?: string; linkUrl?: string} | undefined
          return parent?.opens !== 'demo' || demo || parent?.linkUrl
            ? true
            : 'Pick a demo, or fill in Other link URL.'
        })
    }),
    defineField({
      name: 'linkUrl',
      title: 'Other link URL',
      type: 'url',
      description: 'For a demo that is not in the list: a path on this site or a full URL.',
      hidden: ({parent}) => !opensDemo({parent}) || Boolean(parent?.demo),
      validation: Rule => Rule.uri({allowRelative: true, scheme: ['http', 'https']})
    }),
    defineField({
      name: 'client',
      title: 'Client/Brand',
      type: 'string',
      validation: Rule => Rule.required()
    }),
    defineField({
      name: 'year',
      title: 'Year',
      type: 'string',
      validation: Rule => Rule.required()
    }),
    defineField({
      name: 'projectType',
      title: 'Project Type',
      type: 'string',
      description: 'e.g., "Mobile & Desktop", "Web Application"'
    }),
    defineField({
      name: 'heroImage',
      title: 'Case Study Hero Image',
      type: 'image',
      options: {hotspot: true},
      validation: Rule => Rule.required(),
      description: 'Image displayed at the top of the case study page (full width × 434px). Also used on the Portfolio cards and, without a hover image, the homepage hover preview, so a live demo project needs one too.'
    }),
    defineField({
      name: 'hoverImage',
      title: 'Homepage Hover Image',
      type: 'image',
      options: {hotspot: true},
      description: 'Image shown on homepage hover preview (1000×500px). If not provided, hero image will be used.'
    }),
    defineField({
      name: 'introText',
      title: 'Intro Text',
      type: 'text',
      description: 'First paragraph shown on case study page',
      hidden: opensDemo
    }),
    defineField({
      name: 'shortDescription',
      title: 'Short Description',
      type: 'text',
      description: 'Used on portfolio/sandbox listing pages'
    }),
    defineField({
      name: 'locked',
      title: 'Locked Project',
      type: 'boolean',
      description: 'Requires password to view full case study',
      // A demo is a public HTML page, so a password would guard nothing.
      hidden: opensDemo
    }),
    defineField({
      name: 'password',
      title: 'Access Password',
      type: 'string',
      description: 'Password required to access this case study (leave blank for public access)',
      hidden: opensDemo
    }),
    defineField({
      name: 'featured',
      title: 'Featured on Portfolio',
      type: 'boolean',
      description: 'Show on the Work page. Set where it sits in Project order.'
    }),
    // Replaced by the Homepage list in Project order. Kept, hidden, because
    // the site falls back to it while that list has never been set.
    defineField({
      name: 'showOnHomepage',
      title: 'Show on Homepage',
      type: 'boolean',
      hidden: true
    }),
    defineField({
      name: 'showOnSandbox',
      title: 'Show on Sandbox',
      type: 'boolean',
      description: 'Show on the Sandbox page. Set where it sits in Project order.'
    })
  ],
  preview: {
    select: {
      title: 'title',
      client: 'client',
      year: 'year',
      heroImage: 'heroImage',
      hoverImage: 'hoverImage',
      locked: 'locked',
      opens: 'opens'
    },
    prepare({title, client, year, heroImage, hoverImage, locked, opens}) {
      const mark = opens === 'demo' ? '↗' : locked ? '🔒' : ''
      return {
        title: `${title} ${mark}`,
        subtitle: `${client} • ${year}`,
        media: hoverImage || heroImage
      }
    }
  }
})
