import {defineConfig} from 'sanity'
import {structureTool} from 'sanity/structure'
import {visionTool} from '@sanity/vision'
import {colorInput} from '@sanity/color-input'
import {schemaTypes} from './schemaTypes'
import {structure} from './structure'

// Single documents, opened from the sidebar (structure.ts).
const SINGLES = ['projectOrder', 'websiteCollection']

export default defineConfig({
  name: 'default',
  title: 'prftl',

  projectId: 'bhfv0qe4',
  dataset: 'production',

  plugins: [structureTool({structure}), visionTool(), colorInput()],

  schema: {
    types: schemaTypes,
    // Keep the single documents out of "Create new".
    templates: (templates) => templates.filter(({schemaType}) => !SINGLES.includes(schemaType)),
  },

  document: {
    // ...and stop them being duplicated or deleted from their own menus.
    actions: (actions, {schemaType}) =>
      SINGLES.includes(schemaType)
        ? actions.filter(({action}) => action !== 'duplicate' && action !== 'delete' && action !== 'unpublish')
        : actions,
  },
})
