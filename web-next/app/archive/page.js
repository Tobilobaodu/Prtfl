import { notFound } from 'next/navigation'
import { client } from '../../sanity/client'
import { COLLECTION_PAGE, HAS_COLLECTION } from '../../sanity/queries'
import { RINGS } from '../../lib/collection'
import Layout from '../../components/Layout'
import CardRing from '../../components/CardRing'

export const metadata = {
  title: 'Collection of websites',
  description:
    'Client websites designed by Tobiloba Odu, kept as working demos: Nedcomoaks, Refuel Energy, MotoNgen and Motomi.',
}

// So changes in the Studio show without a deploy.
export const revalidate = 60

/**
 * Opened from the "Collection of websites" row in the project lists, not from
 * the menu. Until a project with that row exists it is a 404 on the live site.
 *
 * Its ring, words and cards come from "Collection of websites" in the Studio.
 * The live site shows only what is published there. While developing, drafts
 * show too, and /archive?ring=fluid (or archive) tries a ring without changing
 * the Studio; searchParams are read only then, so the live page stays static.
 */
export default async function ArchivePage({ searchParams }) {
  const dev = process.env.NODE_ENV === 'development'
  const [listed, page] = await Promise.all([
    client.fetch(HAS_COLLECTION),
    client.fetch(COLLECTION_PAGE, {}, { perspective: dev ? 'drafts' : 'published' }),
  ])
  if (!listed && !dev) notFound()

  const ring = (dev && (await searchParams).ring) || page?.ring
  const cards = page?.cards?.map((card) => ({
    ...card,
    front: card.front && `/archive/front/${card.front.split('/').pop()}`, // see front/[file]/route.js
  }))

  return (
    <Layout>
      <CardRing
        ring={RINGS.includes(ring) ? ring : RINGS[0]}
        heading={page?.heading?.split('\n').map((line) => line.trim()).filter(Boolean)}
        intro={page?.intro}
        cards={cards}
      />
    </Layout>
  )
}
