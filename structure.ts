import { StructureBuilder } from 'sanity/structure'
import {DocumentTextIcon} from '@sanity/icons/DocumentText'
import {DocumentsIcon} from '@sanity/icons/Documents'
import {DocumentIcon} from '@sanity/icons/Document'
import {ImageIcon} from '@sanity/icons/Image'
import {CalendarIcon} from '@sanity/icons/Calendar'
import {SortIcon} from '@sanity/icons/Sort'
import {PROJECT_ORDER_ID} from './schemaTypes/projectOrder'
import {WEBSITE_COLLECTION_ID} from './schemaTypes/websiteCollection'

export const structure = (S: StructureBuilder) =>
  S.list()
    .title('Content')
    .items([
      // One document: the order of projects on the homepage, Work and Sandbox.
      S.listItem()
        .title('Project order')
        .icon(SortIcon)
        .child(
          S.document()
            .schemaType('projectOrder')
            .documentId(PROJECT_ORDER_ID)
            .title('Project order')
        ),

      // One document: the ring of website cards at /archive.
      S.listItem()
        .title('Collection of websites')
        .icon(DocumentsIcon)
        .child(
          S.document()
            .schemaType('websiteCollection')
            .documentId(WEBSITE_COLLECTION_ID)
            .title('Collection of websites')
        ),

      S.divider(),

      // Main Content Types
      S.listItem()
        .title('Projects')
        .icon(DocumentTextIcon)
        .child(
          S.documentTypeList('project')
            .title('Projects')
            .child((documentId) =>
              S.document()
                .documentId(documentId)
                .schemaType('project')
            )
        ),

      S.listItem()
        .title('Case Studies')
        .icon(DocumentsIcon)
        .child(
          S.documentTypeList('caseStudy')
            .title('Case Studies')
            .child((documentId) =>
              S.document()
                .documentId(documentId)
                .schemaType('caseStudy')
            )
        ),

      S.listItem()
        .title('Experience')
        .icon(CalendarIcon)
        .child(
          S.documentTypeList('experience')
            .title('Experience')
            .child((documentId) =>
              S.document()
                .documentId(documentId)
                .schemaType('experience')
            )
        ),

      S.listItem()
        .title('Photography')
        .icon(ImageIcon)
        .child(
          S.documentTypeList('photography')
            .title('Photography')
            .child((documentId) =>
              S.document()
                .documentId(documentId)
                .schemaType('photography')
            )
        ),

      // Schema Types
      S.listItem()
        .title('Schema Types')
        .icon(DocumentIcon)
        .child(
          S.list()
            .title('Schema Types')
            .items([
              S.listItem()
                .title('Text Blocks')
                .schemaType('textBlock'),
              S.listItem()
                .title('Section Title Blocks')
                .schemaType('sectionTitleBlock'),
              S.listItem()
                .title('Tag Blocks')
                .schemaType('tagBlock'),
              S.listItem()
                .title('Image Components')
                .schemaType('imageComponent'),
              S.listItem()
                .title('Video Components')
                .schemaType('videoComponent'),
              S.listItem()
                .title('Icon Heading Blocks')
                .schemaType('iconHeadingBlock'),
              S.listItem()
                .title('Spacers')
                .schemaType('spacer'),
              S.listItem()
                .title('Section Dividers')
                .schemaType('sectionDivider')
            ])
        )
    ])
