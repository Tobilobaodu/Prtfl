import {defineType, defineField, defineArrayMember} from 'sanity'

/**
 * Project order: one document (id "projectOrder") holding the order of the
 * projects on the homepage, the Work page and the Sandbox, each independent
 * of the others. structure.ts pins it to the top of the sidebar and
 * sanity.config.ts stops a second one being created.
 *
 * - Homepage: the list IS the homepage. Membership and order, up to 10.
 * - Work / Sandbox: the first 10, in order. Every other project with the
 *   page's switch on ("Featured on Portfolio" / "Show on Sandbox") follows,
 *   newest year first. See web-next/sanity/queries.js.
 */
export const PROJECT_ORDER_ID = 'projectOrder'

const MAX = 10

const projectList = (
  name: string,
  title: string,
  description: string,
  // The switch a project needs before it can be picked, if any.
  needs?: {field: 'featured' | 'showOnSandbox'; label: string}
) =>
  defineField({
    name,
    title,
    description,
    type: 'array',
    of: [
      defineArrayMember({
        type: 'reference',
        to: [{type: 'project'}],
        options: {
          disableNew: true,
          ...(needs && {filter: `${needs.field} == true`}),
        },
      }),
    ],
    validation: (Rule) => [
      Rule.max(MAX).error(`At most ${MAX} projects.`),
      Rule.unique().error('A project is in the list twice.'),
      // The picker only offers projects with the switch on, but the switch
      // can be turned off later. Such a project is skipped on the site.
      Rule.custom(async (refs: {_ref?: string}[] | undefined, {getClient}) => {
        if (!needs || !refs?.length) return true
        const ids = refs.map((r) => r._ref).filter(Boolean)
        const off: string[] = await getClient({apiVersion: '2024-01-01'}).fetch(
          `*[_id in $ids && ${needs.field} != true].title`,
          {ids}
        )
        return off.length
          ? `Not shown, because "${needs.label}" is off: ${off.join(', ')}`
          : true
      }).warning(),
    ],
  })

export default defineType({
  name: 'projectOrder',
  title: 'Project order',
  type: 'document',
  groups: [
    {name: 'homepage', title: 'Homepage', default: true},
    {name: 'work', title: 'Work'},
    {name: 'sandbox', title: 'Sandbox'},
  ],
  fields: [
    {
      ...projectList(
        'homepage',
        'Homepage projects',
        'Exactly what the homepage shows, in this order. Up to 10. Drag to reorder; add a project to put it on the homepage, remove it to take it off.'
      ),
      group: 'homepage',
    },
    {
      ...projectList(
        'work',
        'Work: top 10',
        'The first 10 on the Work page, in this order. Any other project with "Featured on Portfolio" on still shows, after these, newest year first. Only projects with that switch on can be picked.',
        {field: 'featured', label: 'Featured on Portfolio'}
      ),
      group: 'work',
    },
    {
      ...projectList(
        'sandbox',
        'Sandbox: top 10',
        'The first 10 on the Sandbox page, in this order. Any other project with "Show on Sandbox" on still shows, after these, newest year first. Only projects with that switch on can be picked.',
        {field: 'showOnSandbox', label: 'Show on Sandbox'}
      ),
      group: 'sandbox',
    },
  ],
  preview: {
    prepare: () => ({title: 'Project order'}),
  },
})
