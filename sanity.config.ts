import {defineConfig} from 'sanity'
import {structureTool} from 'sanity/structure'
import {visionTool} from '@sanity/vision'
import {colorInput} from '@sanity/color-input'
import {schemaTypes} from './schemaTypes'
import {structure} from './structure'

export default defineConfig({
  name: 'default',
  title: 'prftl',

  projectId: 'bhfv0qe4',
  dataset: 'production',

  plugins: [structureTool({structure}), visionTool(), colorInput()],

  schema: {
    types: schemaTypes,
    // Project order is a single document, opened from the sidebar
    // (structure.ts): keep it out of "Create new".
    templates: (templates) => templates.filter(({schemaType}) => schemaType !== 'projectOrder'),
  },

  document: {
    // ...and stop it being duplicated or deleted from its own menu.
    actions: (actions, {schemaType}) =>
      schemaType === 'projectOrder'
        ? actions.filter(({action}) => action !== 'duplicate' && action !== 'delete' && action !== 'unpublish')
        : actions,
  },
})
